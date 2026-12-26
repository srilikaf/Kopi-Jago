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
        $status = $request->string('status')->toString();
        $zone = $request->string('zone')->toString();

        $outlets = Outlet::query()
            ->with('staff')
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('code', 'like', "%{$search}%")
                ->orWhere('name', 'like', "%{$search}%")
                ->orWhereHas('staff', fn ($staff) => $staff->where('name', 'like', "%{$search}%"))))
            ->when($status !== '', fn ($query) => $query->where('status', $status))
            ->when($zone !== '', fn ($query) => $query->where('zone', $zone))
            ->orderBy('id')
            ->paginate(7);

        return response()->json([
            ...$outlets->toArray(),
            'fleet' => Outlet::count(),
            'zones' => Outlet::whereNotNull('zone')->distinct()->orderBy('zone')->pluck('zone'),
        ]);
    }

    public function show(Outlet $outlet)
    {
        return $outlet->load('staff');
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