<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StaffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isAdmin();
    }

    public function rules(): array
    {
        $staff = $this->route('staff');

        return [
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($staff)],
            'password' => [$staff ? 'nullable' : 'required', 'string', 'min:8'],
            'outlet_id' => [
                'nullable',
                Rule::exists('outlets', 'id')->where(fn ($query) => $query
                    ->where('status', '!=', 'inactive')
                    ->orWhere('id', $staff?->outlet_id)),
            ],
            'active' => ['required', 'boolean'],
            'phone' => ['nullable', 'string', 'max:20', 'regex:/^\+?[0-9 \-]{8,}$/'],
            'job_title' => ['required', Rule::in(['kepala_outlet', 'barista'])],
            'duty_status' => ['required', Rule::in(['on_shift', 'off_duty', 'on_leave'])],
            'shift_start' => ['nullable', 'required_with:shift_end', 'date_format:H:i'],
            'shift_end' => ['nullable', 'required_with:shift_start', 'date_format:H:i'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => 'Kolom ini wajib diisi.',
            'email' => 'Format email tidak valid.',
            'phone.regex' => 'Nomor telepon tidak valid.',
            'required_with' => 'Jam mulai dan selesai harus diisi berpasangan.',
            'date_format' => 'Format jam tidak valid.',
            'max' => 'Maksimal :max karakter.',
            'password.min' => 'Kata sandi minimal :min karakter.',
            'email.unique' => 'Email sudah dipakai.',
            'outlet_id.exists' => 'Outlet tidak tersedia.',
        ];
    }
}