<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isAdmin();
    }

    public function rules(): array
    {
        return [
            'category_id' => ['required', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:100', Rule::unique('products')->ignore($this->route('product'))],
            'price' => ['required', 'numeric', 'min:0', 'max:9999999999'],
            'unit_cost' => ['required', 'numeric', 'min:0', 'max:9999999999'],
            'active' => ['required', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => 'Kolom ini wajib diisi.',
            'numeric' => 'Harus berupa angka.',
            'name.max' => 'Maksimal :max karakter.',
            'min' => 'Tidak boleh kurang dari :min.',
            'price.max' => 'Nilai terlalu besar.',
            'unit_cost.max' => 'Nilai terlalu besar.',
            'name.unique' => 'Nama produk sudah ada.',
            'category_id.exists' => 'Kategori tidak ditemukan.',
        ];
    }
}