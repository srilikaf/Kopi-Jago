<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Outlet extends Model
{
    protected $fillable = [
        'code', 'name', 'route_description', 'status',
        'zone', 'cart_unit_id', 'shift_start', 'shift_end',
    ];

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function staff(): HasMany
    {
        return $this->users()
            ->select('id', 'name', 'outlet_id')
            ->where('role', 'petugas')
            ->where('active', true);
    }
}