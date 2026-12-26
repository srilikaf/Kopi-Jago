import { useEffect, useState } from "react";
import {
    CalendarOff,
    Download,
    Search,
    UserCheck,
    UserCog,
    UserPlus,
    Users,
} from "lucide-react";
import api from "../services/api";
import StaffForm, { duties, jobs } from "../components/StaffForm";
import { control, outline, primary } from "../components/ui";

const initials = (name) =>
    name
        .split(" ")
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

function Status({ user }) {
    const [label, style] = !user.active
        ? ["Nonaktif", "bg-danger-soft text-danger-ink"]
        : user.role === "admin"
          ? ["Aktif", "bg-success-soft text-success-ink"]
          : [
                duties[user.duty_status],
                {
                    on_shift: "bg-success-soft text-success-ink",
                    off_duty: "bg-surface-muted text-muted",
                    on_leave: "bg-warning-soft text-warning-ink",
                }[user.duty_status],
            ];

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${style}`}
        >
            <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-current"
            />
            {label}
        </span>
    );
}

export default function Staff() {
    const [result, setResult] = useState(null);
    const [filter, setFilter] = useState({
        search: "",
        outlet: "",
        role: "",
        status: "",
        page: 1,
    });
    const [version, setVersion] = useState(0);
    const [error, setError] = useState("");
    const [editing, setEditing] = useState(undefined);

    const update = (name) => (e) =>
        setFilter({ ...filter, [name]: e.target.value, page: 1 });
    const goTo = (page) => setFilter({ ...filter, page });

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const { data } = await api.get("/staff", { params: filter });
                if (!cancelled) {
                    setResult(data);
                    setError("");
                }
            } catch {
                if (!cancelled) setError("Gagal memuat data petugas.");
            }
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [filter, version]);

    const summary = result?.summary;
    const cards = summary && [
        [
            "Total petugas",
            summary.total,
            `${summary.admins} admin · ${summary.total - summary.admins} petugas outlet`,
            Users,
            "bg-accent text-primary",
        ],
        [
            "Bertugas hari ini",
            summary.on_shift,
            "Petugas outlet yang aktif",
            UserCheck,
            "bg-success-soft text-success-ink",
        ],
        [
            "Libur / cuti",
            summary.off_duty + summary.on_leave,
            `${summary.off_duty} libur · ${summary.on_leave} cuti`,
            CalendarOff,
            "bg-surface-muted text-ink",
        ],
        [
            "Belum ditugaskan",
            summary.unassigned,
            "Menunggu penempatan outlet",
            UserCog,
            "bg-warning-soft text-warning-ink",
        ],
    ];

    return (
        <section className="space-y-6">
            <p className="text-muted">
                Operasional › <span className="text-ink">Kelola petugas</span>
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">Kelola petugas</h1>
                    <p className="text-muted">
                        Kelola akun, penugasan outlet, peran, dan jadwal shift.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <a
                        href={`/api/staff/export?${new URLSearchParams(filter)}`}
                        className={outline}
                    >
                        <Download size={18} aria-hidden="true" /> Ekspor daftar
                    </a>
                    <button
                        onClick={() => setEditing(null)}
                        disabled={!result}
                        className={primary}
                    >
                        <UserPlus size={18} aria-hidden="true" /> Tambah petugas
                    </button>
                </div>
            </div>

            {cards && (
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    {cards.map(([label, value, note, Icon, style]) => (
                        <div
                            key={label}
                            className="rounded-xl border border-line bg-surface p-4"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs text-muted">{label}</p>
                                <span className={`rounded-lg p-2 ${style}`}>
                                    <Icon size={16} aria-hidden="true" />
                                </span>
                            </div>
                            <p className="mt-2 text-2xl font-semibold tabular-nums">
                                {value}
                            </p>
                            <p className="text-muted">{note}</p>
                        </div>
                    ))}
                </div>
            )}

            <div className="grid gap-2 sm:grid-cols-3 lg:flex">
                <label className="relative sm:col-span-3 lg:w-80">
                    <span className="sr-only">Cari petugas</span>
                    <Search
                        size={16}
                        aria-hidden="true"
                        className="absolute left-3 top-3.5 text-muted"
                    />
                    <input
                        type="search"
                        className={`${control} pl-9`}
                        placeholder="Cari nama, kode, atau telepon..."
                        value={filter.search}
                        onChange={update("search")}
                    />
                </label>
                <select
                    aria-label="Outlet"
                    className={`${control} lg:w-44`}
                    value={filter.outlet}
                    onChange={update("outlet")}
                >
                    <option value="">Semua outlet</option>
                    <option value="none">Belum ditugaskan</option>
                    {result?.outlets.map((o) => (
                        <option key={o.id} value={o.id}>
                            {o.code} - {o.name}
                        </option>
                    ))}
                </select>
                <select
                    aria-label="Peran"
                    className={`${control} lg:w-40`}
                    value={filter.role}
                    onChange={update("role")}
                >
                    <option value="">Semua peran</option>
                    <option value="admin">Admin / Pemilik</option>
                    {Object.entries(jobs).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                <select
                    aria-label="Status"
                    className={`${control} lg:w-44`}
                    value={filter.status}
                    onChange={update("status")}
                >
                    <option value="">Semua status</option>
                    {Object.entries(duties).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                    <option value="inactive">Nonaktif</option>
                </select>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                >
                    {error}
                </p>
            )}

            {!result ? (
                !error && <p className="text-muted">Memuat...</p>
            ) : (
                <div>
                    <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-semibold">
                                Daftar petugas
                            </h2>
                            <p className="text-muted">
                                Penugasan outlet, jadwal shift, dan penjualan
                                harian.
                            </p>
                        </div>
                        <p className="text-xs text-muted">
                            Menampilkan {result.data.length} dari {result.total}{" "}
                            petugas
                        </p>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                        <table className="w-full min-w-[900px] text-left tabular-nums">
                            <thead className="bg-surface-muted text-xs">
                                <tr>
                                    {[
                                        "Petugas",
                                        "Peran",
                                        "Outlet",
                                        "Jadwal shift",
                                        "Penjualan hari ini",
                                        "Status",
                                        "Aksi",
                                    ].map((h) => (
                                        <th
                                            key={h}
                                            className="px-4 py-3 font-medium"
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {result.data.map((user) => (
                                    <tr key={user.id}>
                                        <td className="px-4 py-2">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    aria-hidden="true"
                                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary"
                                                >
                                                    {initials(user.name)}
                                                </span>
                                                <div>
                                                    <p className="font-medium">
                                                        {user.name}
                                                    </p>
                                                    <p className="whitespace-nowrap font-mono text-xs text-muted">
                                                        {[
                                                            user.staff_code,
                                                            user.phone,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(" · ")}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2">
                                            {user.role === "admin"
                                                ? "Admin / Pemilik"
                                                : jobs[user.job_title]}
                                        </td>
                                        <td className="px-4 py-2">
                                            {user.outlet ? (
                                                `${user.outlet.code} ${user.outlet.name}`
                                            ) : (
                                                <span className="text-muted">
                                                    {user.role === "admin"
                                                        ? "Pusat"
                                                        : "Belum ditugaskan"}
                                                </span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-muted">
                                            {user.shift_start
                                                ? `${user.shift_start.slice(0, 5)} – ${user.shift_end.slice(0, 5)}`
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            —
                                        </td>
                                        <td className="px-4 py-2">
                                            <Status user={user} />
                                        </td>
                                        <td className="px-4 py-2">
                                            {user.role === "petugas" ? (
                                                <button
                                                    onClick={() =>
                                                        setEditing(user)
                                                    }
                                                    aria-label={`Ubah ${user.name}`}
                                                    className={outline}
                                                >
                                                    Ubah
                                                </button>
                                            ) : (
                                                <span className="text-muted">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {result.data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            className="px-4 py-6 text-muted"
                                        >
                                            Belum ada petugas yang cocok.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {result.last_page > 1 && (
                        <div className="mt-2 flex items-center justify-end gap-2">
                            <button
                                className={outline}
                                disabled={filter.page <= 1}
                                onClick={() => goTo(filter.page - 1)}
                            >
                                Sebelumnya
                            </button>
                            <span>
                                {result.current_page} / {result.last_page}
                            </span>
                            <button
                                className={outline}
                                disabled={filter.page >= result.last_page}
                                onClick={() => goTo(filter.page + 1)}
                            >
                                Berikutnya
                            </button>
                        </div>
                    )}
                </div>
            )}

            {editing !== undefined && (
                <StaffForm
                    staff={editing}
                    outlets={result.outlets}
                    onClose={() => setEditing(undefined)}
                    onSaved={() => {
                        setEditing(undefined);
                        setVersion((v) => v + 1);
                    }}
                />
            )}
        </section>
    );
}
