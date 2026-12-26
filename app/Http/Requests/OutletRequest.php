<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OutletRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isAdmin();
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['code' => strtoupper(trim((string) $this->input('code')))]);
    }

    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:20', Rule::unique('outlets')->ignore($this->route('outlet'))],
            'name' => ['required', 'string', 'max:100'],
            'route_description' => ['nullable', 'string', 'max:255'],
            'status' => ['required', Rule::in(['active', 'maintenance', 'inactive'])],
            'zone' => ['nullable', 'string', 'max:50'],
            'cart_unit_id' => ['nullable', 'string', 'max:30'],
            'shift_start' => ['nullable', 'required_with:shift_end', 'date_format:H:i'],
            'shift_end' => ['nullable', 'required_with:shift_start', 'date_format:H:i'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => 'Kolom ini wajib diisi.',
            'required_with' => 'Jam mulai dan selesai harus diisi berpasangan.',
            'max' => 'Maksimal :max karakter.',
            'date_format' => 'Format jam tidak valid.',
            'code.unique' => 'Kode outlet sudah dipakai.',
        ];
    }
}