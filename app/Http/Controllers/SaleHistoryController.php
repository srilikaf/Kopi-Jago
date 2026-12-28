<?php

namespace App\Http\Controllers;

use App\Models\Outlet;
use App\Models\Sale;
use App\Services\SaleService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class SaleHistoryController extends Controller
{
    public function index(Request $request)
    {
        $this->validateDates($request);

        $sales = $this->filtered($request)
            ->with(['outlet:id,code,name', 'user:id,name', 'items:id,sale_id,product_id,quantity', 'items.product:id,name'])
            ->orderBy('id', $request->input('sort') === 'newest' ? 'desc' : 'asc')
            ->paginate(8);

        return response()->json([
            ...$sales->toArray(),
            'summary' => $this->summary($request),
            'outlets' => $request->user()->isAdmin()
                ? Outlet::orderBy('id')->get(['id', 'code', 'name'])
                : [],
        ]);
    }

    public function export(Request $request)
    {
        $this->validateDates($request);

        $query = $this->filtered($request)
            ->with(['outlet:id,code,name', 'user:id,name', 'items:id,sale_id,product_id,quantity', 'items.product:id,name']);

        return response()->streamDownload(function () use ($query) {
            $file = fopen('php://output', 'w');
            fwrite($file, "\xEF\xBB\xBF"); // agar Excel membaca UTF-8
            fputcsv($file, ['Nomor transaksi', 'Waktu', 'Outlet', 'Kasir', 'Item', 'Pembayaran', 'Total', 'Status', 'Alasan batal'], ';');

            $methods = ['cash' => 'Tunai', 'qris' => 'QRIS', 'debit' => 'Debit'];

            foreach ($query->lazyById(500) as $sale) {
                $cells = [
                    $sale->invoice_no,
                    $sale->sold_at->format('d/m/Y H:i'),
                    "{$sale->outlet->code} {$sale->outlet->name}",
                    $sale->user->name,
                    $sale->items->map(fn ($i) => "{$i->quantity}x {$i->product->name}")->implode(', '),
                    $methods[$sale->payment_method],
                    (int) round($sale->total),
                    $sale->status === 'completed' ? 'Selesai' : 'Dibatalkan',
                    $sale->cancel_reason,
                ];

                // Cegah isi sel dijalankan sebagai rumus oleh Excel.
                fputcsv($file, array_map(
                    fn ($value) => preg_match('/^[=+\-@]/', (string) $value) ? "\t".$value : $value,
                    $cells
                ), ';');
            }

            fclose($file);
        }, 'transaksi-penjualan.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function show(Request $request, Sale $sale)
    {
        // Petugas tidak boleh membuka transaksi orang lain.
        $sale = $this->visible($request)->whereKey($sale->id)->firstOrFail();

        return $sale->load([
            'outlet:id,code,name',
            'user:id,name',
            'canceller:id,name',
            'items:id,sale_id,product_id,quantity,unit_price,subtotal', // tanpa biaya pokok
            'items.product:id,name',
        ]);
    }

    public function cancel(Request $request, Sale $sale, SaleService $service)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:255'],
            'restock' => ['required', 'boolean'],
        ], [
            'reason.required' => 'Alasan wajib diisi.',
            'reason.min' => 'Alasan minimal :min karakter.',
            'reason.max' => 'Alasan maksimal :max karakter.',
        ]);

        $service->cancel($sale, $request->user(), $data['reason'], $request->boolean('restock'));

        return response()->noContent();
    }

    private function visible(Request $request): Builder
    {
        $user = $request->user();

        return Sale::query()->when(! $user->isAdmin(), fn ($q) => $q->where('user_id', $user->id));
    }

    private function validateDates(Request $request): void
    {
        $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
        ]);
    }

    // Batasan periode dan outlet, dipakai oleh tabel maupun kartu ringkasan.
    private function scoped(Request $request, ?Carbon $from, ?Carbon $to): Builder
    {
        return $this->visible($request)
            ->when($from, fn ($q) => $q->where('sold_at', '>=', $from->copy()->startOfDay()))
            ->when($to, fn ($q) => $q->where('sold_at', '<=', $to->copy()->endOfDay()))
            ->when($request->user()->isAdmin() && $request->filled('outlet_id'),
                fn ($q) => $q->where('outlet_id', $request->integer('outlet_id')));
    }

    private function date(Request $request, string $key): ?Carbon
    {
        return $request->filled($key) ? Carbon::parse($request->input($key))->startOfDay() : null;
    }

    private function filtered(Request $request): Builder
    {
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();
        $payment = $request->string('payment')->toString();

        return $this->scoped($request, $this->date($request, 'from'), $this->date($request, 'to'))
            ->when($search !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('invoice_no', 'like', "%{$search}%")
                ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%"))))
            ->when(in_array($status, ['completed', 'cancelled'], true), fn ($q) => $q->where('status', $status))
            ->when(in_array($payment, ['cash', 'qris', 'debit'], true), fn ($q) => $q->where('payment_method', $payment));
    }

    private function summary(Request $request): array
    {
        $from = $this->date($request, 'from');
        $to = $this->date($request, 'to');
        $base = $this->scoped($request, $from, $to);

        $completed = (clone $base)->where('status', 'completed');
        $cashless = (clone $completed)->whereIn('payment_method', ['qris', 'debit']);
        $cancelled = (clone $base)->where('status', 'cancelled');

        // Pembanding: periode sebelumnya dengan jumlah hari yang sama.
        $previous = null;

        if ($from && $to && $from->lte($to)) {
            $days = (int) round(abs($from->diffInDays($to))) + 1;
            $previous = (float) $this->scoped($request, $from->copy()->subDays($days), $to->copy()->subDays($days))
                ->where('status', 'completed')
                ->sum('total');
        }

        return [
            'total' => (float) (clone $completed)->sum('total'),
            'previous' => $previous,
            'count' => (clone $completed)->count(),
            'cashless_total' => (float) (clone $cashless)->sum('total'),
            'cashless_count' => $cashless->count(),
            'cancelled_count' => (clone $cancelled)->count(),
            'cancelled_total' => (float) $cancelled->sum('total'),
        ];
    }
}