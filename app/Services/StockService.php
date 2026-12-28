<?php

namespace App\Services;

use App\Models\OutletStock;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StockService
{
    public function record(int $outletId, int $productId, string $type, int $quantity, ?string $note, User $user): void
    {
        $key = ['outlet_id' => $outletId, 'product_id' => $productId];

        OutletStock::firstOrCreate($key);

        DB::transaction(function () use ($key, $type, $quantity, $note, $user) {
            // Kunci baris supaya dua perubahan bersamaan tidak saling menimpa.
            $stock = OutletStock::where($key)->lockForUpdate()->firstOrFail();

            if ($type === 'initial' && StockMovement::where($key)->exists()) {
                throw ValidationException::withMessages(['type' => 'Stok awal sudah pernah dicatat.']);
            }

            $delta = match ($type) {
                'initial', 'in' => $quantity,
                'out' => -$quantity,
                'adjustment' => $quantity - $stock->quantity,
            };

            if ($stock->quantity + $delta < 0) {
                throw ValidationException::withMessages(['quantity' => "Stok tidak cukup. Tersisa {$stock->quantity}."]);
            }

            $stock->update(['quantity' => $stock->quantity + $delta]);

            StockMovement::create([
                ...$key,
                'type' => $type,
                'quantity' => $delta,
                'reference' => $note,
                'user_id' => $user->id,
            ]);
        });
    }
}