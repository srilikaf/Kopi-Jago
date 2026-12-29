<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SettingController extends Controller
{
    public function show()
    {
        return response()->json(Setting::current());
    }

    // Hanya yang diperlukan kasir.
    public function pos()
    {
        return response()->json([
            ...collect(Setting::current())->only(['brand_name', 'legal_name', 'hotline', 'receipt_footer', 'qris_nmid', 'auto_print']),
            'methods' => Setting::paymentMethods(),
        ]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'brand_name' => ['required', 'string', 'max:100'],
            'legal_name' => ['nullable', 'string', 'max:100'],
            'hotline' => ['nullable', 'string', 'max:30'],
            'receipt_footer' => ['nullable', 'string', 'max:150'],
            'qris_nmid' => ['nullable', 'string', 'max:40'],
            'pay_cash' => ['required', 'boolean'],
            'pay_qris' => ['required', 'boolean'],
            'pay_debit' => ['required', 'boolean'],
            'auto_print' => ['required', 'boolean'],
            'staff_expense' => ['required', 'boolean'],
            'low_stock_alert' => ['required', 'boolean'],
        ], ['brand_name.required' => 'Nama usaha wajib diisi.']);

        if (! $data['pay_cash'] && ! $data['pay_qris'] && ! $data['pay_debit']) {
            throw ValidationException::withMessages(['pay_cash' => 'Minimal satu metode pembayaran harus aktif.']);
        }

        DB::transaction(function () use ($data) {
            foreach ($data as $key => $value) {
                Setting::updateOrCreate(['key' => $key], ['value' => is_bool(Setting::DEFAULTS[$key]) ? (bool) $value : (string) $value]);
            }
        });

        return response()->json(Setting::current());
    }

    // Keluarkan semua petugas dari semua perangkat.
    public function signOutStaff(Request $request)
    {
        abort_unless(config('session.driver') === 'database', 422, 'Fitur ini memerlukan SESSION_DRIVER=database di file .env.');

        $staff = User::where('role', 'petugas')->get();

        DB::transaction(function () use ($staff, $request) {
            // Ganti token "ingat saya" supaya tidak bisa masuk kembali otomatis.
            foreach ($staff as $user) {
                $user->forceFill(['remember_token' => Str::random(60)])->save();
            }

            DB::table(config('session.table', 'sessions'))->whereIn('user_id', $staff->pluck('id'))->delete();

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => 'sign_out_staff',
                'entity' => 'user',
                'entity_id' => $request->user()->id,
                'reason' => 'Keluarkan semua petugas',
            ]);
        });

        return response()->json(['count' => $staff->count()]);
    }
}