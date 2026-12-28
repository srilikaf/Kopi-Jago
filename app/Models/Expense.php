<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Expense extends Model
{
    public const CATEGORIES = [
        'bahan_baku' => 'Bahan baku & susu',
        'es_batu' => 'Es batu & kemasan',
        'bensin' => 'Bensin & transportasi',
        'parkir' => 'Parkir',
        'perawatan' => 'Perawatan gerobak',
        'gaji' => 'Gaji',
        'sewa' => 'Sewa',
        'izin' => 'Izin & retribusi',
        'lain' => 'Lain-lain',
    ];

    // Hanya admin yang boleh mencatat kategori ini.
    public const ADMIN_ONLY = ['gaji', 'sewa'];

    protected $fillable = [
        'outlet_id', 'user_id', 'category', 'amount', 'description', 'expense_date',
        'proof_path', 'status', 'verified_by', 'verified_at', 'rejection_reason',
    ];

    protected $hidden = ['proof_path'];

    protected $appends = ['has_proof', 'code'];

    protected function casts(): array
    {
        return [
            'expense_date' => 'date:Y-m-d',
            'verified_at' => 'datetime',
        ];
    }

    public function getHasProofAttribute(): bool
    {
        return $this->proof_path !== null;
    }

    // Contoh: EXP-202612-001
    public function getCodeAttribute(): string
    {
        return sprintf('EXP-%s-%03d', $this->expense_date->format('Ym'), $this->id);
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}