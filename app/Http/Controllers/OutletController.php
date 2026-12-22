<?php

namespace App\Http\Controllers;

use App\Http\Requests\OutletRequest;
use App\Models\Outlet;
use Illuminate\Http\Request;

class OutletController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->string('search')->trim()->toString();

        return Outlet::query()
            ->with(['users' => fn ($query) => $query
                ->select('id', 'name', 'outlet_id')
                ->where('role', 'petugas')
                ->where('active', true)])
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('code', 'like', "%{$search}%")
                ->orWhere('name', 'like', "%{$search}%")))
            ->orderBy('code')
            ->paginate(10);
    }

    public function store(OutletRequest $request)
    {
        return response()->json(Outlet::create($request->validated()), 201);
    }

    public function update(OutletRequest $request, Outlet $outlet)
    {
        $outlet->update($request->validated());

        return $outlet;
    }
}