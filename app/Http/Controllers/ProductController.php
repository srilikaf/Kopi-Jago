<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProductRequest;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->string('search')->trim()->toString();
        $category = $request->string('category')->toString();
        $status = $request->string('status')->toString();

        $products = Product::query()
            ->with('category:id,name')
            ->withSum('stocks as stock', 'quantity')
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->when(ctype_digit($category), fn ($query) => $query->where('category_id', $category))
            ->when(in_array($status, ['1', '0'], true), fn ($query) => $query->where('active', $status === '1'))
            ->orderBy('id')
            ->paginate(10);

        return response()->json([
            ...$products->toArray(),
            'categories' => Category::withCount('products')->orderBy('id')->get(),
        ]);
    }

    public function store(ProductRequest $request)
    {
        return response()->json(Product::create($request->validated()), 201);
    }

    public function update(ProductRequest $request, Product $product)
    {
        $product->update($request->validated());

        return $product;
    }
}