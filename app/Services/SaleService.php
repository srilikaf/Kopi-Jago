<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\OutletStock;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaleService
{
    public function create(User $user, array $data): Sale
    {
        if ($existing = $this->find($user, $data['client_key'])) {
            return $existing;
        }

        try {
            return DB::transaction(fn () => $this->save($user, $data), 3);
        } catch (UniqueConstraintViolationException $e) {
            return $this->find($user, $data['client_key']) ?? throw $e;
        }
    }

    public function cancel(Sale $sale, User $admin, string $reason, bool $restock): void
    {
        DB::transaction(function () use ($sale, $admin, $reason, $restock) {
            // Kunci transaksi supaya tidak bisa dibatalkan dua kali.
            $sale = Sale::whereKey($sale->id)->lockForUpdate()->firstOrFail();

            if ($sale->status !== 'completed') {
                $this->fail('Transaksi ini sudah dibatalkan.');
            }

            $sale->update([
                'status' => 'cancelled',
                'cancelled_by' => $admin->id,
                'cancel_reason' => $reason,
                'cancelled_at' => now(),
            ]);

            if ($restock) {
                foreach ($sale->items()->orderBy('product_id')->get() as $item) {
                    $key = ['outlet_id' => $sale->outlet_id, 'product_id' => $item->product_id];

                    OutletStock::where($key)->lockForUpdate()->firstOrFail()->increment('quantity', $item->quantity);

                    StockMovement::create([
                        ...$key,
                        'type' => 'cancel',
                        'quantity' => $item->quantity,
                        'reference' => $sale->invoice_no,
                        'user_id' => $admin->id,
                    ]);
                }
            }

            AuditLog::create([
                'user_id' => $admin->id,
                'action' => $restock ? 'cancel_restock' : 'cancel_no_restock',
                'entity' => 'sale',
                'entity_id' => $sale->id,
                'reason' => $reason,
            ]);
        }, 3);
    }

    private function find(User $user, string $key): ?Sale
    {
        return Sale::where('client_key', $key)->where('user_id', $user->id)->first();
    }

    private function save(User $user, array $data): Sale
    {
        $items = collect($data['items']);

        // Kunci stok lebih dulu, berurutan, supaya dua kasir tidak menjual stok yang sama.
        $stocks = OutletStock::where('outlet_id', $user->outlet_id)
            ->whereIn('product_id', $items->pluck('product_id'))
            ->orderBy('product_id')
            ->lockForUpdate()
            ->get()
            ->keyBy('product_id');

        // Permintaan yang sama mungkin baru saja tersimpan saat kita menunggu kunci.
        if ($existing = $this->find($user, $data['client_key'])) {
            return $existing;
        }

        $products = Product::whereIn('id', $items->pluck('product_id'))
            ->where('active', true)
            ->get()
            ->keyBy('id');

        // Uang dihitung dalam sen (bilangan bulat) agar tidak ada selisih pembulatan.
        $total = 0;
        $lines = [];

        foreach ($items as $item) {
            $product = $products->get($item['product_id']);

            if (! $product) {
                $this->fail('Ada produk yang sudah tidak dijual. Muat ulang daftar menu.');
            }

            $stock = $stocks->get($product->id);
            $available = $stock?->quantity ?? 0;

            if ($available < $item['quantity']) {
                $this->fail("Stok {$product->name} tidak cukup. Tersisa {$available} cup.");
            }

            $subtotal = (int) round($product->price * 100) * (int) $item['quantity'];
            $total += $subtotal;
            $lines[] = [$product, $stock, (int) $item['quantity'], $subtotal];
        }

        if ((int) round($data['total'] * 100) !== $total) {
            $this->fail('Harga menu berubah. Periksa lagi total belanja.');
        }

        $paid = $data['payment_method'] === 'cash'
            ? (int) round(($data['amount_paid'] ?? 0) * 100)
            : $total;

        if ($paid < $total) {
            $this->fail('Uang yang dibayar kurang.');
        }

        $sale = Sale::create([
            'client_key' => $data['client_key'],
            'outlet_id' => $user->outlet_id,
            'user_id' => $user->id,
            'total' => $total / 100,
            'payment_method' => $data['payment_method'],
            'amount_paid' => $paid / 100,
            'sold_at' => now(),
        ]);

        // ID database sudah unik, jadi nomor invoice juga pasti unik.
        $sale->update([
            'invoice_no' => sprintf('INV-%s-%04d', $sale->sold_at->format('Ymd'), $sale->id),
        ]);

        foreach ($lines as [$product, $stock, $quantity, $subtotal]) {
            $sale->items()->create([
                'product_id' => $product->id,
                'quantity' => $quantity,
                'unit_price' => $product->price, // harga saat transaksi
                'unit_cost' => $product->unit_cost,
                'subtotal' => $subtotal / 100,
            ]);

            $stock->decrement('quantity', $quantity);

            StockMovement::create([
                'outlet_id' => $user->outlet_id,
                'product_id' => $product->id,
                'type' => 'sale',
                'quantity' => -$quantity,
                'reference' => $sale->invoice_no,
                'user_id' => $user->id,
            ]);
        }

        return $sale;
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['sale' => $message]);
    }
}