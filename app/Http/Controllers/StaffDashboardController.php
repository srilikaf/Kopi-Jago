<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\OutletStock;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Setting;
use Illuminate\Http\Request;

// Dasbor petugas: hanya data miliknya sendiri dan stok outletnya. Tanpa modal dan laba.
class StaffDashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $outlet = $user->outlet;
        $today = [today(), today()->endOfDay()];

        $sales = fn () => Sale::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('sold_at', $today);

        $expenses = Expense::query()
            ->where('user_id', $user->id)
            ->where('status', '!=', 'rejected')
            ->whereDate('expense_date', today()->toDateString());

        $lowStock = OutletStock::query()
            ->join('products', 'products.id', '=', 'outlet_stocks.product_id')
            ->where('products.active', true)
            ->where('outlet_stocks.outlet_id', $user->outlet_id)
            ->whereColumn('outlet_stocks.quantity', '<=', 'outlet_stocks.minimum_stock');

        return response()->json([
            'outlet' => $outlet ? ['name' => "{$outlet->code} {$outlet->name}", 'status' => $outlet->status] : null,
            'shift' => $user->shift_start && $user->shift_end
                ? substr($user->shift_start, 0, 5).' – '.substr($user->shift_end, 0, 5)
                : null,
            'revenue' => (float) $sales()->sum('total'),
            'yesterday' => (float) Sale::query()
                ->where('user_id', $user->id)
                ->where('status', 'completed')
                ->whereBetween('sold_at', [today()->subDay(), today()->subDay()->endOfDay()])
                ->sum('total'),
            'transactions' => $sales()->count(),
            'cups' => (int) SaleItem::query()
                ->whereIn('sale_id', $sales()->select('id'))
                ->sum('quantity'),
            'cash' => (float) $sales()->where('payment_method', 'cash')->sum('total'),
            'expenses' => (float) (clone $expenses)->sum('amount'),
            'pending_expenses' => (clone $expenses)->where('status', 'pending')->count(),
            'can_add_expense' => (bool) Setting::current()['staff_expense'],
            'low_stock_count' => (clone $lowStock)->count(),
            'low_stock' => $lowStock
                ->orderBy('outlet_stocks.quantity')
                ->orderBy('outlet_stocks.id')
                ->limit(5)
                ->get(['outlet_stocks.id', 'outlet_stocks.quantity', 'outlet_stocks.minimum_stock', 'products.name']),
            // 5 transaksi terakhir hari ini, ditampilkan dari yang terlama.
            'recent' => $sales()
                ->with(['items:id,sale_id,product_id,quantity', 'items.product:id,name'])
                ->orderByDesc('id')
                ->limit(5)
                ->get()
                ->reverse()
                ->values(),
        ]);
    }
}