<?php

namespace App\Http\Controllers;

use App\Http\Requests\StaffRequest;
use App\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class StaffController extends Controller
{
    public function index(Request $request)
    {
        $staff = $this->filtered($request)->paginate(8);
        $active = fn () => User::where('active', true)->where('role', 'petugas');

        return response()->json([
            ...$staff->toArray(),
            'outlets' => Outlet::orderBy('code')->get(['id', 'code', 'name', 'status']),
            'summary' => [
                'total' => User::count(),
                'admins' => User::where('role', 'admin')->count(),
                'on_shift' => $active()->where('duty_status', 'on_shift')->count(),
                'off_duty' => $active()->where('duty_status', 'off_duty')->count(),
                'on_leave' => $active()->where('duty_status', 'on_leave')->count(),
                'unassigned' => $active()->whereNull('outlet_id')->count(),
            ],
        ]);
    }

    public function export(Request $request)
    {
        $rows = $this->filtered($request)->get();

        return response()->streamDownload(function () use ($rows) {
            $file = fopen('php://output', 'w');
            fwrite($file, "\xEF\xBB\xBF"); // agar Excel membaca UTF-8
            // Titik koma: pemisah yang dibaca Excel berpengaturan Indonesia.
            fputcsv($file, ['Kode', 'Nama', 'Email', 'Telepon', 'Peran', 'Outlet', 'Shift', 'Status'], ';');

            $duty = ['on_shift' => 'Sedang bertugas', 'off_duty' => 'Libur', 'on_leave' => 'Cuti'];

            foreach ($rows as $user) {
                $cells = [
                    $user->staff_code,
                    $user->name,
                    $user->email,
                    $user->phone,
                    $user->role === 'admin' ? 'Admin / Pemilik' : ($user->job_title === 'kepala_outlet' ? 'Kepala outlet' : 'Barista'),
                    $user->outlet?->name,
                    $user->shift_start ? substr($user->shift_start, 0, 5).' - '.substr($user->shift_end, 0, 5) : '',
                    ! $user->active ? 'Nonaktif' : ($user->role === 'admin' ? 'Aktif' : $duty[$user->duty_status]),
                ];

                // Cegah isi sel dijalankan sebagai rumus oleh Excel.
                fputcsv($file, array_map(
                    fn ($value) => preg_match('/^[=+\-@]/', (string) $value) ? "\t".$value : $value,
                    $cells
                ), ';');
            }

            fclose($file);
        }, 'daftar-petugas.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function store(StaffRequest $request)
    {
        $user = User::create([...$request->validated(), 'role' => 'petugas']);

        return response()->json($user, 201);
    }

    public function update(StaffRequest $request, User $staff)
    {
        // Akun admin tidak boleh diubah lewat halaman petugas.
        abort_unless($staff->role === 'petugas', 404);

        $data = $request->validated();

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $staff->update($data);

        return $staff;
    }

    private function filtered(Request $request): Builder
    {
        $search = $request->string('search')->trim()->toString();
        $outlet = $request->string('outlet')->toString();
        $role = $request->string('role')->toString();
        $status = $request->string('status')->toString();

        return User::query()
            ->with('outlet:id,code,name')
            ->when($search !== '', fn ($query) => $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")->orWhere('phone', 'like', "%{$search}%");

                if (preg_match('/^STF-?0*(\d+)$/i', $search, $match)) {
                    $q->orWhere('id', $match[1]);
                }
            }))
            ->when($outlet === 'none', fn ($query) => $query->where('role', 'petugas')->whereNull('outlet_id'))
            ->when(ctype_digit($outlet), fn ($query) => $query->where('outlet_id', $outlet))
            ->when($role === 'admin', fn ($query) => $query->where('role', 'admin'))
            ->when(in_array($role, ['kepala_outlet', 'barista'], true), fn ($query) => $query
                ->where('role', 'petugas')->where('job_title', $role))
            ->when($status === 'inactive', fn ($query) => $query->where('active', false))
            ->when(in_array($status, ['on_shift', 'off_duty', 'on_leave'], true), fn ($query) => $query
                ->where('role', 'petugas')->where('active', true)->where('duty_status', $status))
            ->orderBy('id');
    }
}