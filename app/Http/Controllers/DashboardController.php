<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\Outlet;
use App\Models\OutletStock;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Setting;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        [$days, $outletId] = $this->filters($request);
        [$from, $to] = [today()->subDays($days - 1), today()->endOfDay()];

        $current = $this->figures($from, $to, $outletId);
        $previous = $this->figures($from->copy()->subDays($days), $to->copy()->subDays($days), $outletId);

        $lowStock = $this->lowStock($outletId);

        // 5 transaksi terakhir, ditampilkan dari yang terlama.
        $recent = Sale::query()
            ->with(['outlet:id,code,name', 'items:id,sale_id,product_id,quantity', 'items.product:id,name'])
            ->where('status', 'completed')
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->reverse()
            ->values();

        return response()->json([
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'totals' => $current['totals'],
            'previous' => $previous['totals'],
            'performance' => $this->performance($current, $outletId),
            'central_expenses' => $outletId ? 0 : (float) ($current['expenses'][''] ?? 0),
            'trend' => $this->trend($request->input('group', 'daily'), $days, $outletId),
            'low_stock_count' => (clone $lowStock)->count(),
            'low_stock' => $lowStock
                ->orderBy('outlet_stocks.quantity')
                ->orderBy('outlet_stocks.id')
                ->limit(4)
                ->get(['outlet_stocks.id', 'outlet_stocks.quantity', 'outlet_stocks.minimum_stock',
                    'products.name as product_name', 'outlets.code', 'outlets.name as outlet_name']),
            'recent' => $recent,
            'outlets' => Outlet::orderBy('id')->get(['id', 'code', 'name', 'status']),
        ]);
    }

    // Ringkasan kecil untuk bar atas dan menu Stok.
    public function status()
    {
        return response()->json([
            'active' => Outlet::where('status', 'active')->count(),
            'open' => Outlet::where('status', '!=', 'inactive')->count(),
            'low_stock' => Setting::current()['low_stock_alert'] ? $this->lowStock(null)->count() : 0,
        ]);
    }

    public function export(Request $request)
    {
        [$days, $outletId] = $this->filters($request);
        [$from, $to] = [today()->subDays($days - 1), today()->endOfDay()];

        $figures = $this->figures($from, $to, $outletId);
        $rows = $this->performance($figures, $outletId);
        $central = $outletId ? 0 : (float) ($figures['expenses'][''] ?? 0);

        return response()->streamDownload(function () use ($from, $to, $figures, $rows, $central) {
            $file = fopen('php://output', 'w');
            fwrite($file, "\xEF\xBB\xBF"); // agar Excel membaca UTF-8

            $write = fn (array $cells) => fputcsv($file, array_map(
                // Cegah isi sel dijalankan sebagai rumus oleh Excel.
                fn ($value) => is_string($value) && preg_match('/^[=+\-@]/', $value) ? "\t".$value : $value,
                $cells
            ), ';');

            $write(['Ringkasan', $from->format('d/m/Y').' s.d. '.$to->format('d/m/Y')]);
            $write(['Outlet', 'Petugas', 'Penjualan', 'Transaksi', 'HPP', 'Pengeluaran', 'Laba operasional']);

            foreach ($rows as $row) {
                $write(["{$row['code']} {$row['name']}", $row['staff'], (int) round($row['revenue']),
                    $row['transactions'], (int) round($row['cogs']), (int) round($row['expenses']), (int) round($row['profit'])]);
            }

            if ($central > 0) {
                $write(['Pusat', '', 0, 0, 0, (int) round($central), (int) round(-$central)]);
            }

            $total = $figures['totals'];
            $write(['TOTAL', '', (int) round($total['revenue']), $total['transactions'],
                (int) round($total['cogs']), (int) round($total['expenses']), (int) round($total['profit'])]);

            fclose($file);
        }, 'ringkasan.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function lowStock(?int $outletId): Builder
    {
        return OutletStock::query()
            ->join('outlets', 'outlets.id', '=', 'outlet_stocks.outlet_id')
            ->join('products', 'products.id', '=', 'outlet_stocks.product_id')
            ->where('products.active', true)
            ->where('outlets.status', '!=', 'inactive')
            ->whereColumn('outlet_stocks.quantity', '<=', 'outlet_stocks.minimum_stock')
            ->when($outletId, fn ($q) => $q->where('outlets.id', $outletId));
    }

    private function filters(Request $request): array
    {
        $data = $request->validate([
            'days' => ['nullable', 'in:1,7,30'],
            'group' => ['nullable', 'in:daily,weekly,monthly'],
            'outlet_id' => ['nullable', 'integer', 'exists:outlets,id'],
        ]);

        return [(int) ($data['days'] ?? 7), isset($data['outlet_id']) ? (int) $data['outlet_id'] : null];
    }

    // Laba operasional = penjualan - HPP - pengeluaran. Yang batal/ditolak tidak dihitung.
    private function figures(Carbon $from, Carbon $to, ?int $outletId): array
    {
        $sales = Sale::query()
            ->where('status', 'completed')
            ->whereBetween('sold_at', [$from, $to])
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->selectRaw('outlet_id, SUM(total) as revenue, COUNT(*) as transactions')
            ->groupBy('outlet_id')
            ->get()
            ->keyBy('outlet_id');

        $cogs = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->where('sales.status', 'completed')
            ->whereBetween('sales.sold_at', [$from, $to])
            ->when($outletId, fn ($q) => $q->where('sales.outlet_id', $outletId))
            ->selectRaw('sales.outlet_id, SUM(sale_items.quantity * sale_items.unit_cost) as cogs')
            ->groupBy('sales.outlet_id')
            ->pluck('cogs', 'outlet_id');

        // Kunci kosong ('') berarti pengeluaran pusat.
        $expenses = Expense::query()
            ->where('status', '!=', 'rejected')
            ->whereDate('expense_date', '>=', $from->toDateString())
            ->whereDate('expense_date', '<=', $to->toDateString())
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->selectRaw('outlet_id, SUM(amount) as total')
            ->groupBy('outlet_id')
            ->pluck('total', 'outlet_id');

        $totals = [
            'revenue' => (float) $sales->sum('revenue'),
            'transactions' => (int) $sales->sum('transactions'),
            'cogs' => (float) $cogs->sum(),
            'expenses' => (float) $expenses->sum(),
        ];
        $totals['profit'] = $totals['revenue'] - $totals['cogs'] - $totals['expenses'];

        return compact('totals', 'sales', 'cogs', 'expenses');
    }

    private function performance(array $figures, ?int $outletId): array
    {
        ['sales' => $sales, 'cogs' => $cogs, 'expenses' => $expenses] = $figures;

        return Outlet::query()
            ->with('staff')
            ->when($outletId, fn ($q) => $q->where('id', $outletId))
            ->orderBy('id')
            ->get()
            ->filter(fn ($o) => $o->status !== 'inactive' || isset($sales[$o->id]) || isset($expenses[$o->id]))
            ->map(function ($o) use ($sales, $cogs, $expenses) {
                $revenue = (float) ($sales[$o->id]->revenue ?? 0);
                $cost = (float) ($cogs[$o->id] ?? 0);
                $spent = (float) ($expenses[$o->id] ?? 0);

                return [
                    'id' => $o->id,
                    'code' => $o->code,
                    'name' => $o->name,
                    'status' => $o->status,
                    'staff' => $o->staff->pluck('name')->implode(', '),
                    'revenue' => $revenue,
                    'transactions' => (int) ($sales[$o->id]->transactions ?? 0),
                    'cogs' => $cost,
                    'expenses' => $spent,
                    'profit' => $revenue - $cost - $spent,
                ];
            })
            ->values()
            ->all();
    }

    private function trend(string $group, int $days, ?int $outletId): array
    {
        $start = match ($group) {
            'weekly' => today()->startOfWeek()->subWeeks(7),
            'monthly' => today()->startOfMonth()->subMonths(5),
            default => today()->subDays(max($days, 7) - 1),
        };

        $key = fn (Carbon $date) => match ($group) {
            'weekly' => $date->copy()->startOfWeek()->toDateString(),
            'monthly' => $date->copy()->startOfMonth()->toDateString(),
            default => $date->toDateString(),
        };

        // Isi semua periode dengan 0 supaya hari tanpa penjualan tetap tampil.
        $buckets = [];

        for ($date = $start->copy(); $date->lte(today()); $date->addDay()) {
            $buckets[$key($date)] = 0;
        }

        Sale::query()
            ->where('status', 'completed')
            ->where('sold_at', '>=', $start)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->selectRaw('DATE(sold_at) as day, SUM(total) as total')
            ->groupByRaw('DATE(sold_at)')
            ->get()
            ->each(function ($row) use (&$buckets, $key) {
                $bucket = $key(Carbon::parse($row->day));

                if (isset($buckets[$bucket])) {
                    $buckets[$bucket] += (float) $row->total;
                }
            });

        return collect($buckets)->map(fn ($total, $date) => ['date' => $date, 'total' => $total])->values()->all();
    }
}