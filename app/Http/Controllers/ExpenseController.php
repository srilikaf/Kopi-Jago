<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Expense;
use App\Models\Outlet;
use App\Models\Sale;
use App\Models\Setting;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $this->validateDates($request);

        $expenses = $this->filtered($request)
            ->with(['outlet:id,code,name', 'user:id,name'])
            ->orderBy('id', $request->input('sort') === 'newest' ? 'desc' : 'asc')
            ->paginate(8);

        $isAdmin = $request->user()->isAdmin();

        return response()->json([
            ...$expenses->toArray(),
            'can_add' => $isAdmin || Setting::current()['staff_expense'],
            'summary' => $this->summary($request),
            'categories' => $isAdmin
                ? Expense::CATEGORIES
                : array_diff_key(Expense::CATEGORIES, array_flip(Expense::ADMIN_ONLY)),
            'outlets' => $isAdmin
                ? Outlet::orderBy('id')->get(['id', 'code', 'name'])
                : [],
        ]);
    }

    public function export(Request $request)
    {
        $this->validateDates($request);

        $query = $this->filtered($request)->with(['outlet:id,code,name', 'user:id,name']);

        return response()->streamDownload(function () use ($query) {
            $file = fopen('php://output', 'w');
            fwrite($file, "\xEF\xBB\xBF"); // agar Excel membaca UTF-8
            fputcsv($file, ['ID', 'Tanggal', 'Outlet', 'Kategori', 'Keterangan', 'Dicatat oleh', 'Nominal', 'Status', 'Alasan ditolak'], ';');

            $statuses = ['pending' => 'Menunggu', 'verified' => 'Terverifikasi', 'rejected' => 'Ditolak'];

            foreach ($query->lazyById(500) as $expense) {
                $cells = [
                    $expense->code,
                    $expense->expense_date->format('d/m/Y'),
                    $expense->outlet ? "{$expense->outlet->code} {$expense->outlet->name}" : 'Pusat',
                    Expense::CATEGORIES[$expense->category] ?? $expense->category,
                    $expense->description,
                    $expense->user->name,
                    (int) round($expense->amount),
                    $statuses[$expense->status],
                    $expense->rejection_reason,
                ];

                // Cegah isi sel dijalankan sebagai rumus oleh Excel.
                fputcsv($file, array_map(
                    fn ($value) => preg_match('/^[=+\-@]/', (string) $value) ? "\t".$value : $value,
                    $cells
                ), ';');
            }

            fclose($file);
        }, 'pengeluaran.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();

        abort_if(! $isAdmin && $user->outlet_id === null, 403, 'Anda belum ditugaskan ke outlet.');

        abort_if(! $isAdmin && ! Setting::current()['staff_expense'], 403, 'Pencatatan pengeluaran oleh petugas sedang dinonaktifkan.');

        $categories = array_keys(Expense::CATEGORIES);

        if (! $isAdmin) {
            $categories = array_values(array_diff($categories, Expense::ADMIN_ONLY));
        }

        $data = $request->validate([
            'outlet_id' => $isAdmin ? ['present', 'nullable', 'exists:outlets,id'] : ['exclude'],
            'category' => ['required', Rule::in($categories)],
            'amount' => ['required', 'numeric', 'min:1', 'max:999999999'],
            'description' => ['nullable', 'required_if:category,lain', 'string', 'max:255'],
            'expense_date' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'proof' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
        ], [
            'required' => 'Kolom ini wajib diisi.',
            'description.required_if' => 'Keterangan wajib diisi untuk kategori Lain-lain.',
            'amount.min' => 'Nominal minimal Rp 1.',
            'amount.max' => 'Nominal terlalu besar.',
            'expense_date.before_or_equal' => 'Tanggal tidak boleh di masa depan.',
            'proof.mimes' => 'Bukti harus berupa JPG, PNG, atau PDF.',
            'proof.max' => 'Ukuran bukti maksimal 2 MB.',
            'proof.uploaded' => 'Bukti gagal diunggah. Ukuran maksimal 2 MB.',
            'category.in' => 'Kategori tidak tersedia.',
        ]);

        unset($data['proof']);

        $expense = Expense::create([
            ...$data,
            'outlet_id' => $isAdmin ? $data['outlet_id'] : $user->outlet_id,
            'user_id' => $user->id,
            // Disimpan di penyimpanan privat, tidak bisa dibuka lewat URL publik.
            'proof_path' => $request->file('proof')?->store('expense-proofs', 'local'),
            'status' => $isAdmin ? 'verified' : 'pending',
            'verified_by' => $isAdmin ? $user->id : null,
            'verified_at' => $isAdmin ? now() : null,
        ]);

        return response()->json($expense, 201);
    }

    public function proof(Request $request, Expense $expense)
    {
        $expense = $this->visible($request)->whereKey($expense->id)->firstOrFail();

        abort_unless($expense->proof_path && Storage::disk('local')->exists($expense->proof_path), 404);

        return Storage::disk('local')->response($expense->proof_path);
    }

    public function review(Request $request, Expense $expense)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['verified', 'rejected'])],
            'reason' => ['nullable', 'required_if:status,rejected', 'string', 'max:255'],
        ], [
            'reason.required_if' => 'Alasan penolakan wajib diisi.',
        ]);

        DB::transaction(function () use ($request, $expense, $data) {
            $expense = Expense::whereKey($expense->id)->lockForUpdate()->firstOrFail();

            abort_if($expense->status !== 'pending', 409, 'Pengeluaran ini sudah diperiksa.');

            $expense->update([
                'status' => $data['status'],
                'verified_by' => $request->user()->id,
                'verified_at' => now(),
                'rejection_reason' => $data['status'] === 'rejected' ? $data['reason'] : null,
            ]);

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => $data['status'],
                'entity' => 'expense',
                'entity_id' => $expense->id,
                'reason' => $expense->rejection_reason,
            ]);
        });

        return response()->noContent();
    }

    private function visible(Request $request): Builder
    {
        $user = $request->user();

        return Expense::query()->when(! $user->isAdmin(), fn ($q) => $q->where('user_id', $user->id));
    }

    private function validateDates(Request $request): void
    {
        $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
        ]);
    }

    // Periode dan outlet, dipakai oleh tabel maupun kartu ringkasan.
    private function scoped(Request $request): Builder
    {
        $outlet = $request->user()->isAdmin() ? $request->string('outlet_id')->toString() : '';

        return $this->visible($request)
            ->when($request->filled('from'), fn ($q) => $q->whereDate('expense_date', '>=', $request->input('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('expense_date', '<=', $request->input('to')))
            ->when($outlet === 'pusat', fn ($q) => $q->whereNull('outlet_id'))
            ->when(ctype_digit($outlet), fn ($q) => $q->where('outlet_id', $outlet));
    }

    private function filtered(Request $request): Builder
    {
        $search = $request->string('search')->trim()->toString();

        return $this->scoped($request)
            ->when($request->filled('category'), fn ($q) => $q->where('category', $request->input('category')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search) {
                $w->where('description', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%"));

                if (preg_match('/^EXP-\d{6}-0*(\d+)$/i', $search, $match)) {
                    $w->orWhere('id', $match[1]);
                }
            }));
    }

    private function summary(Request $request): array
    {
        $valid = $this->scoped($request)->where('status', '!=', 'rejected');
        $pending = $this->scoped($request)->where('status', 'pending');
        $revenue = null;

        if ($request->user()->isAdmin()) {
            $outlet = $request->string('outlet_id')->toString();

            $revenue = (float) Sale::query()
                ->where('status', 'completed')
                ->when($request->filled('from'), fn ($q) => $q->whereDate('sold_at', '>=', $request->input('from')))
                ->when($request->filled('to'), fn ($q) => $q->whereDate('sold_at', '<=', $request->input('to')))
                ->when($outlet === 'pusat', fn ($q) => $q->whereRaw('1 = 0'))
                ->when(ctype_digit($outlet), fn ($q) => $q->where('outlet_id', $outlet))
                ->sum('total');
        }

        return [
            'total' => (float) (clone $valid)->sum('amount'),
            'revenue' => $revenue,
            'supplies' => (float) (clone $valid)->whereIn('category', ['bahan_baku', 'es_batu'])->sum('amount'),
            'fuel' => (float) (clone $valid)->whereIn('category', ['bensin', 'perawatan'])->sum('amount'),
            'fuel_outlets' => (clone $valid)->whereIn('category', ['bensin', 'perawatan'])->distinct()->count('outlet_id'),
            'pending_count' => (clone $pending)->count(),
            'pending_total' => (float) $pending->sum('amount'),
        ];
    }
}