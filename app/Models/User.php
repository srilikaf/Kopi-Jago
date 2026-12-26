<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = [
        'name', 'email', 'password', 'role', 'outlet_id', 'active',
        'phone', 'job_title', 'shift_start', 'shift_end', 'duty_status',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected $appends = ['staff_code'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'active' => 'boolean',
        ];
    }

    // Kode petugas dibuat dari ID, misalnya STF-004.
    public function getStaffCodeAttribute(): string
    {
        return 'STF-'.str_pad((string) $this->id, 3, '0', STR_PAD_LEFT);
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }
}