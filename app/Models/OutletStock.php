<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OutletStock extends Model
{
    protected $fillable = ['outlet_id', 'product_id', 'quantity', 'minimum_stock'];
}