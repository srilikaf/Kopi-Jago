<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function store(Request $request)
    {
        return response()->json(Category::create($this->validated($request)), 201);
    }

    public function update(Request $request, Category $category)
    {
        $category->update($this->validated($request, $category));

        return $category;
    }

    public function destroy(Category $category)
    {
        abort_if($category->products()->exists(), 409, 'Kategori masih dipakai produk.');

        $category->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?Category $category = null): array
    {
        return $request->validate(
            ['name' => ['required', 'string', 'max:50', Rule::unique('categories')->ignore($category)]],
            [
                'name.required' => 'Nama kategori wajib diisi.',
                'name.max' => 'Maksimal :max karakter.',
                'name.unique' => 'Kategori sudah ada.',
            ]
        );
    }
}