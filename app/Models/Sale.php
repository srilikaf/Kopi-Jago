<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sale extends Model
{
    protected $fillable = [
        'invoice_no', 'client_key', 'outlet_id', 'user_id', 'total',
        'payment_method', 'amount_paid', 'status', 'sold_at',
        'cancelled_by', 'cancel_reason', 'cancelled_at',
    ];

    protected function casts(): array
    {
        return ['sold_at' => 'datetime', 'cancelled_at' => 'datetime'];
    }

    public function items(): HasMany
    {
        return $this->hasMany(SaleItem::class);
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function canceller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}