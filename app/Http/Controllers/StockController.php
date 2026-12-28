<?php

namespace App\Http\Controllers;

use App\Models\Outlet;
use App\Models\OutletStock;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\StockService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StockController extends Controller
{
    public function index(Request $request)
    {
        $outletId = $this->outletId($request);
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();

        // Total masuk dan keluar selama 7 hari terakhir, termasuk hari ini.
        $week = StockMovement::query()
            ->selectRaw('outlet_id, product_id')
            ->selectRaw('SUM(CASE WHEN quantity > 0 THEN quantity ELSE 0 END) as incoming')
            ->selectRaw('SUM(CASE WHEN quantity < 0 THEN -quantity ELSE 0 END) as outgoing')
            ->where('created_at', '>=', now()->subDays(6)->startOfDay())
            ->groupBy('outlet_id', 'product_id');

        $stocks = DB::table('outlets')
            ->crossJoin('products')
            ->leftJoin('outlet_stocks as s', fn ($join) => $join
                ->on('s.outlet_id', '=', 'outlets.id')
                ->on('s.product_id', '=', 'products.id'))
            ->leftJoinSub($week, 'w', fn ($join) => $join
                ->on('w.outlet_id', '=', 'outlets.id')
                ->on('w.product_id', '=', 'products.id'))
            ->where('outlets.status', '!=', 'inactive')
            ->where(fn ($q) => $q->where('products.active', true)->orWhereNotNull('s.id'))
            ->when($outletId, fn ($q) => $q->where('outlets.id', $outletId))
            ->when($search !== '', fn ($q) => $q->where('products.name', 'like', "%{$search}%"))
            ->when($status === 'empty', fn ($q) => $q->whereRaw('COALESCE(s.quantity, 0) = 0'))
            ->when($status === 'low', fn ($q) => $q->whereRaw('s.quantity > 0 AND s.quantity <= s.minimum_stock'))
            ->when($status === 'available', fn ($q) => $q->whereRaw('s.quantity > 0 AND s.quantity > s.minimum_stock'))
            ->select('outlets.id as outlet_id', 'outlets.code', 'outlets.name as outlet_name', 'products.id as product_id', 'products.name as product_name')
            ->selectRaw('COALESCE(s.quantity, 0) as quantity, COALESCE(s.minimum_stock, 0) as minimum_stock')
            ->selectRaw('COALESCE(w.incoming, 0) as incoming, COALESCE(w.outgoing, 0) as outgoing')
            ->orderBy('outlets.id')
            ->orderBy('products.id')
            ->paginate(10);

        $user = $request->user();

        return response()->json([
            ...$stocks->toArray(),
            'outlets' => Outlet::query()
                ->where('status', '!=', 'inactive')
                ->when(! $user->isAdmin(), fn ($q) => $q->where('id', $user->outlet_id))
                ->orderBy('id')
                ->get(['id', 'code', 'name']),
            // Termasuk produk nonaktif, supaya sisa stoknya tetap bisa disesuaikan.
            'products' => Product::orderBy('id')->get(['id', 'name']),
        ]);
    }

    public function movements(Request $request)
    {
        $outletId = $this->outletId($request);

        return StockMovement::query()
            ->with(['outlet:id,code,name', 'product:id,name', 'user:id,name'])
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->orderBy('id')
            ->paginate(10);
    }

    public function store(Request $request, StockService $service)
    {
        $data = $request->validate([
            ...$this->targetRules(),
            'type' => ['required', Rule::in(['initial', 'in', 'out', 'adjustment'])],
            'quantity' => ['required', 'integer', 'max:100000',
                in_array($request->input('type'), ['in', 'out'], true) ? 'min:1' : 'min:0'],
            'note' => ['nullable', 'required_if:type,out,adjustment', 'string', 'max:255'],
        ], $this->messages());

        $service->record(
            (int) $data['outlet_id'],
            (int) $data['product_id'],
            $data['type'],
            (int) $data['quantity'],
            $data['note'] ?? null,
            $request->user(),
        );

        return response()->noContent();
    }

    public function minimum(Request $request)
    {
        $data = $request->validate([
            ...$this->targetRules(),
            'minimum_stock' => ['required', 'integer', 'min:0', 'max:100000'],
        ], $this->messages());

        OutletStock::updateOrCreate(
            ['outlet_id' => $data['outlet_id'], 'product_id' => $data['product_id']],
            ['minimum_stock' => $data['minimum_stock']],
        );

        return response()->noContent();
    }

    // Petugas selalu dibatasi ke outletnya sendiri, apa pun isi permintaannya.
    private function outletId(Request $request): ?int
    {
        $user = $request->user();

        if (! $user->isAdmin()) {
            abort_if($user->outlet_id === null, 403, 'Anda belum ditugaskan ke outlet.');

            return $user->outlet_id;
        }

        // Admin: kosong berarti semua outlet.
        return $request->integer('outlet_id') ?: null;
    }

    private function targetRules(): array
    {
        return [
            'outlet_id' => ['required', Rule::exists('outlets', 'id')->where(fn ($q) => $q->where('status', '!=', 'inactive'))],
            'product_id' => ['required', 'exists:products,id'],
        ];
    }

    private function messages(): array
    {
        return [
            'required' => 'Kolom ini wajib diisi.',
            'note.required_if' => 'Keterangan wajib diisi.',
            'integer' => 'Harus berupa angka bulat.',
            'min' => 'Minimal :min.',
            'quantity.max' => 'Maksimal :max.',
            'minimum_stock.max' => 'Maksimal :max.',
            'note.max' => 'Maksimal :max karakter.',
            'exists' => 'Data tidak tersedia.',
        ];
    }
}