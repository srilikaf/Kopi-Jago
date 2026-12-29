<?php

namespace App\Http\Controllers;

use App\Models\Outlet;
use App\Models\Product;
use App\Models\Setting;
use App\Services\SaleService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SaleController extends Controller
{
    // Daftar menu untuk kasir. Biaya pokok sengaja tidak dikirim ke petugas.
    public function catalog(Request $request)
    {
        $outlet = $this->outlet($request);

        $products = Product::query()
            ->where('active', true)
            ->with(['category:id,name', 'stocks' => fn ($q) => $q->where('outlet_id', $outlet->id)])
            ->orderBy('id')
            ->get()
            ->map(fn (Product $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'category' => $p->category->name,
                'price' => (float) $p->price,
                'stock' => $p->stocks->first()?->quantity ?? 0,
            ]);

        return response()->json($products);
    }

    public function store(Request $request, SaleService $service)
    {
        $outlet = $this->outlet($request);

        $data = $request->validate([
            'client_key' => ['required', 'uuid'],
            'payment_method' => ['required', Rule::in(Setting::paymentMethods())],
            'amount_paid' => ['nullable', 'required_if:payment_method,cash', 'numeric', 'min:0', 'max:999999999'],
            'total' => ['required', 'numeric', 'min:0'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:1000'],
        ], [
            'payment_method.in' => 'Metode pembayaran ini sedang dinonaktifkan.',
            'amount_paid.required_if' => 'Isi uang yang dibayar.',
            'items.required' => 'Keranjang masih kosong.',
            'items.*.quantity.max' => 'Jumlah per produk maksimal :max.',
        ]);

        $sale = $service->create($request->user(), $data)->load(['items.product:id,name', 'user:id,name']);

        return response()->json([
            'invoice_no' => $sale->invoice_no,
            'sold_at' => $sale->sold_at,
            'outlet' => "{$outlet->code} {$outlet->name}",
            'cashier' => $sale->user->name,
            'payment_method' => $sale->payment_method,
            'total' => (float) $sale->total,
            'amount_paid' => (float) $sale->amount_paid,
            'change' => (float) $sale->amount_paid - (float) $sale->total,
            'items' => $sale->items->map(fn ($item) => [
                'name' => $item->product->name,
                'quantity' => $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'subtotal' => (float) $item->subtotal,
            ]),
        ], 201);
    }

    private function outlet(Request $request): Outlet
    {
        $outlet = $request->user()->outlet;

        abort_if($outlet === null, 403, 'Anda belum ditugaskan ke outlet.');
        abort_if($outlet->status !== 'active', 403, 'Outlet sedang tidak aktif, transaksi tidak bisa dibuat.');

        return $outlet;
    }
}