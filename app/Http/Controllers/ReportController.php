<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\Outlet;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReportController extends Controller
{
    private const METHODS = ['cash' => 'Tunai', 'qris' => 'QRIS', 'debit' => 'Debit'];

    public function index(Request $request)
    {
        return response()->json([
            ...$this->report($request),
            'outlet_options' => Outlet::orderBy('id')->get(['id', 'code', 'name']),
        ]);
    }

    public function export(Request $request)
    {
        $report = $this->report($request);

        return response()->streamDownload(function () use ($report) {
            $file = fopen('php://output', 'w');
            fwrite($file, "\xEF\xBB\xBF"); // agar Excel membaca UTF-8

            $write = fn (array $cells) => fputcsv($file, array_map(
                // Cegah isi sel dijalankan sebagai rumus oleh Excel.
                fn ($value) => is_string($value) && preg_match('/^[=+\-@]/', $value) ? "\t".$value : $value,
                $cells
            ), ';');
            $money = fn ($value) => (int) round($value);
            $s = $report['summary'];

            $write(['Laporan keuangan '.$report['brand']]);
            $write(['Periode', $report['from'].' s.d. '.$report['to']]);
            $write(['Outlet', $report['outlet_name']]);
            $write([]);
            $write(['LABA RUGI']);
            $write(['Penjualan bersih', $money($s['revenue'])]);
            $write(['HPP', $money($s['cogs'])]);
            $write(['Laba kotor', $money($s['gross_profit'])]);

            foreach ($report['expense_categories'] as $row) {
                $write(['Pengeluaran: '.$row['label'], $money($row['total'])]);
            }

            $write(['Total pengeluaran', $money($s['expenses'])]);
            $write(['Laba operasional', $money($s['profit'])]);

            $write([]);
            $write(['HARIAN']);
            $write(['Tanggal', 'Transaksi', 'Penjualan', 'HPP', 'Pengeluaran', 'Laba']);
            foreach ($report['daily'] as $r) {
                $write([$r['date'], $r['transactions'], $money($r['revenue']), $money($r['cogs']), $money($r['expenses']), $money($r['profit'])]);
            }

            $write([]);
            $write(['PER OUTLET']);
            $write(['Outlet', 'Transaksi', 'Penjualan', 'HPP', 'Pengeluaran', 'Laba']);
            foreach ($report['outlets'] as $r) {
                $write([$r['name'], $r['transactions'], $money($r['revenue']), $money($r['cogs']), $money($r['expenses']), $money($r['profit'])]);
            }

            $write([]);
            $write(['PER PRODUK']);
            $write(['Produk', 'Terjual', 'Penjualan', 'HPP', 'Laba kotor']);
            foreach ($report['products'] as $r) {
                $write([$r['name'], $r['quantity'], $money($r['revenue']), $money($r['cogs']), $money($r['revenue'] - $r['cogs'])]);
            }

            fclose($file);
        }, "laporan-{$report['from']}-{$report['to']}.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    // Penjualan batal dan pengeluaran ditolak tidak dihitung.
    private function report(Request $request): array
    {
        $data = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'outlet_id' => ['nullable', 'integer', 'exists:outlets,id'],
        ]);

        $to = isset($data['to']) ? Carbon::parse($data['to']) : today();
        $from = isset($data['from']) ? Carbon::parse($data['from']) : $to->copy()->startOfMonth();

        if ($from->gt($to) || $from->diffInDays($to) > 366) {
            throw ValidationException::withMessages([
                'from' => 'Tanggal awal harus sebelum tanggal akhir, dengan rentang paling lama 1 tahun.',
            ]);
        }

        $outletId = isset($data['outlet_id']) ? (int) $data['outlet_id'] : null;
        $range = [$from->copy()->startOfDay(), $to->copy()->endOfDay()];

        $sales = fn () => Sale::query()
            ->where('sales.status', 'completed')
            ->whereBetween('sales.sold_at', $range)
            ->when($outletId, fn ($q) => $q->where('sales.outlet_id', $outletId));

        $items = fn () => SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->where('sales.status', 'completed')
            ->whereBetween('sales.sold_at', $range)
            ->when($outletId, fn ($q) => $q->where('sales.outlet_id', $outletId));

        $expenses = fn () => Expense::query()
            ->where('status', '!=', 'rejected')
            ->whereDate('expense_date', '>=', $from->toDateString())
            ->whereDate('expense_date', '<=', $to->toDateString())
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId));

        // Gabungkan penjualan, HPP, dan pengeluaran berdasarkan tanggal atau outlet.
        $combine = function (string $saleKey, string $expenseKey) use ($sales, $items, $expenses) {
            $rows = [];
            $empty = ['transactions' => 0, 'revenue' => 0, 'cogs' => 0, 'expenses' => 0];

            foreach ($sales()->selectRaw("$saleKey as k, COUNT(*) as n, SUM(total) as t")->groupByRaw($saleKey)->get() as $r) {
                $rows[$r->k ?? ''] = [...$empty, 'transactions' => (int) $r->n, 'revenue' => (float) $r->t];
            }

            foreach ($items()->selectRaw("$saleKey as k, SUM(sale_items.quantity * sale_items.unit_cost) as t")->groupByRaw($saleKey)->get() as $r) {
                $rows[$r->k ?? ''] ??= $empty;
                $rows[$r->k ?? '']['cogs'] = (float) $r->t;
            }

            foreach ($expenses()->selectRaw("$expenseKey as k, SUM(amount) as t")->groupByRaw($expenseKey)->get() as $r) {
                $rows[$r->k ?? ''] ??= $empty;
                $rows[$r->k ?? '']['expenses'] = (float) $r->t;
            }

            return array_map(fn ($r) => [...$r, 'profit' => $r['revenue'] - $r['cogs'] - $r['expenses']], $rows);
        };

        $daily = $combine('DATE(sales.sold_at)', 'DATE(expense_date)');
        ksort($daily);

        $names = Outlet::orderBy('id')->get()->mapWithKeys(fn ($o) => [$o->id => "{$o->code} {$o->name}"]);
        $names[''] = 'Pusat';
        $byOutlet = $combine('sales.outlet_id', 'outlet_id');
        ksort($byOutlet, SORT_NUMERIC);

        $revenue = (float) $sales()->sum('total');
        $cogs = (float) $items()->sum(DB::raw('sale_items.quantity * sale_items.unit_cost'));
        $spent = (float) $expenses()->sum('amount');
        $cancelled = Sale::query()
            ->where('status', 'cancelled')
            ->whereBetween('sold_at', $range)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId));

        // Pembanding: bulan sebelumnya pada tanggal yang sama, atau periode sepanjang itu sebelumnya.
        if ($from->day === 1) {
            $prevFrom = $from->copy()->subMonthsNoOverflow(1);
            $prevTo = $to->isSameDay($to->copy()->endOfMonth())
                ? $to->copy()->startOfMonth()->subDay()
                : $to->copy()->subMonthsNoOverflow(1);
        } else {
            $prevTo = $from->copy()->subDay();
            $prevFrom = $prevTo->copy()->subDays((int) $from->diffInDays($to));
        }

        $previousRevenue = (float) Sale::query()
            ->where('status', 'completed')
            ->whereBetween('sold_at', [$prevFrom->startOfDay(), $prevTo->endOfDay()])
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->sum('total');

        // Pengeluaran dibagi tiga kelompok; jumlahnya sama dengan total pengeluaran.
        $fuel = (float) $expenses()->whereIn('category', ['bensin', 'perawatan'])->sum('amount');
        $overhead = (float) $expenses()
            ->whereNotIn('category', ['bensin', 'perawatan'])
            ->where(fn ($q) => $q->where('category', 'izin')->orWhereNull('outlet_id'))
            ->sum('amount');

        return [
            'brand' => Setting::current()['brand_name'],
            'previous_revenue' => $previousRevenue,
            'allocation' => ['fuel' => $fuel, 'overhead' => $overhead, 'other' => $spent - $fuel - $overhead],
            'trend' => $this->trend($to, $outletId),
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'outlet_name' => $outletId ? $names[$outletId] : 'Semua outlet',
            'summary' => [
                'revenue' => $revenue,
                'transactions' => $sales()->count(),
                'cogs' => $cogs,
                'gross_profit' => $revenue - $cogs,
                'expenses' => $spent,
                'profit' => $revenue - $cogs - $spent,
                'cancelled_count' => (clone $cancelled)->count(),
                'cancelled_total' => (float) $cancelled->sum('total'),
                'pending_expenses' => (float) $expenses()->where('status', 'pending')->sum('amount'),
            ],
            'expense_categories' => $expenses()
                ->selectRaw('category, SUM(amount) as total')
                ->groupBy('category')
                ->orderBy('category')
                ->get()
                ->map(fn ($r) => ['label' => Expense::CATEGORIES[$r->category] ?? $r->category, 'total' => (float) $r->total])
                ->values()
                ->all(),
            'payments' => $sales()
                ->selectRaw('payment_method, COUNT(*) as n, SUM(total) as total')
                ->groupBy('payment_method')
                ->get()
                ->map(fn ($r) => ['label' => self::METHODS[$r->payment_method] ?? $r->payment_method, 'transactions' => (int) $r->n, 'total' => (float) $r->total])
                ->values()
                ->all(),
            'daily' => collect($daily)->map(fn ($r, $date) => ['date' => $date, ...$r])->values()->all(),
            'outlets' => collect($byOutlet)->map(fn ($r, $id) => ['name' => $names[$id] ?? '-', ...$r])->values()->all(),
            'products' => $items()
                ->join('products', 'products.id', '=', 'sale_items.product_id')
                ->selectRaw('products.id, products.name, SUM(sale_items.quantity) as quantity')
                ->selectRaw('SUM(sale_items.quantity * sale_items.unit_price) as revenue')
                ->selectRaw('SUM(sale_items.quantity * sale_items.unit_cost) as cogs')
                ->groupBy('products.id', 'products.name')
                ->orderBy('products.id')
                ->get()
                ->map(fn ($r) => ['name' => $r->name, 'quantity' => (int) $r->quantity, 'revenue' => (float) $r->revenue, 'cogs' => (float) $r->cogs])
                ->all(),
        ];
    }

    // Enam bulan sampai bulan tanggal akhir: penjualan dibanding HPP + pengeluaran.
    private function trend(Carbon $to, ?int $outletId): array
    {
        $months = [];

        for ($i = 5; $i >= 0; $i--) {
            $start = $to->copy()->startOfMonth()->subMonthsNoOverflow($i);
            $end = $i === 0 ? $to->copy()->endOfDay() : $start->copy()->endOfMonth();

            $revenue = (float) Sale::query()
                ->where('status', 'completed')
                ->whereBetween('sold_at', [$start, $end])
                ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
                ->sum('total');

            $cogs = (float) SaleItem::query()
                ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->where('sales.status', 'completed')
                ->whereBetween('sales.sold_at', [$start, $end])
                ->when($outletId, fn ($q) => $q->where('sales.outlet_id', $outletId))
                ->sum(DB::raw('sale_items.quantity * sale_items.unit_cost'));

            $spent = (float) Expense::query()
                ->where('status', '!=', 'rejected')
                ->whereDate('expense_date', '>=', $start->toDateString())
                ->whereDate('expense_date', '<=', $end->toDateString())
                ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
                ->sum('amount');

            $months[] = ['month' => $start->toDateString(), 'revenue' => $revenue, 'costs' => $cogs + $spent];
        }

        return $months;
    }
}