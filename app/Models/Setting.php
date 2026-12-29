<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    public const DEFAULTS = [
        'brand_name' => 'Kopi Jago Keliling',
        'legal_name' => '',
        'hotline' => '',
        'receipt_footer' => 'Terima kasih',
        'qris_nmid' => '',
        'pay_cash' => true,
        'pay_qris' => true,
        'pay_debit' => true,
        'auto_print' => false,
        'staff_expense' => true,
        'low_stock_alert' => true,
    ];

    public $timestamps = false;

    public $incrementing = false;

    protected $primaryKey = 'key';

    protected $keyType = 'string';

    protected $fillable = ['key', 'value'];

    protected function casts(): array
    {
        return ['value' => 'json'];
    }

    // Nilai tersimpan, dilengkapi nilai bawaan untuk yang belum pernah diubah.
    public static function current(): array
    {
        return array_merge(self::DEFAULTS, static::query()->pluck('value', 'key')->all());
    }

    public static function paymentMethods(): array
    {
        $settings = self::current();

        return array_values(array_filter(['cash', 'qris', 'debit'], fn ($m) => $settings["pay_{$m}"]));
    }
}