import { useEffect, useRef, useState } from "react";
import {
    Clock,
    Download,
    Paperclip,
    Plus,
    Search,
    Wallet,
    Wrench,
    Package,
} from "lucide-react";
import api from "../services/api";
import { control, input, outline, primary } from "../components/ui";

const rupiah = (value) => `Rp ${Number(value).toLocaleString("id-ID")}`;
const day = (value) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
        dateStyle: "medium",
    });
const place = (outlet) => (outlet ? `${outlet.code} ${outlet.name}` : "Pusat");
const today = () => new Date().toLocaleDateString("en-CA"); // format YYYY-MM-DD

const statuses = {
    pending: ["Menunggu", "bg-warning-soft text-warning-ink"],
    verified: ["Terverifikasi", "bg-success-soft text-success-ink"],
    rejected: ["Ditolak", "bg-danger-soft text-danger-ink"],
};

const failure = (err) =>
    err.response?.status === 422
        ? Object.values(err.response.data.errors)[0][0]
        : err.response?.data?.message || "Gagal menyimpan. Coba lagi.";

function Modal({ title, onClose, children }) {
    const dialog = useRef(null);

    useEffect(() => {
        if (!dialog.current.open) dialog.current.showModal();
    }, []);

    return (
        <dialog
            ref={dialog}
            onClose={onClose}
            aria-label={title}
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-surface p-6 shadow-sm backdrop:bg-black/40"
        >
            <h2 className="mb-4 text-lg font-semibold">{title}</h2>
            {children}
        </dialog>
    );
}

function ExpenseForm({ isAdmin, outlets, categories, onClose, onSaved }) {
    const [form, setForm] = useState({
        outlet_id: "",
        category: "",
        amount: "",
        expense_date: today(),
        description: "",
    });
    const [proof, setProof] = useState(null);
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setMessage("");
        const body = new FormData();
        Object.entries(form).forEach(([name, value]) =>
            body.append(name, value === "pusat" ? "" : value),
        );
        if (proof) body.append("proof", proof);
        try {
            await api.post("/expenses", body);
            onSaved();
        } catch (err) {
            setMessage(failure(err));
            setSaving(false);
        }
    }

    return (
        <Modal title="Catat pengeluaran" onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                {message && (
                    <p
                        role="alert"
                        className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                    >
                        {message}
                    </p>
                )}
                {isAdmin && (
                    <label className="block">
                        Outlet
                        <select
                            className={input}
                            name="outlet_id"
                            required
                            value={form.outlet_id}
                            onChange={change}
                        >
                            <option value="">Pilih outlet</option>
                            <option value="pusat">Pusat (kantor)</option>
                            {outlets.map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.code} - {o.name}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <label className="block">
                    Kategori
                    <select
                        className={input}
                        name="category"
                        required
                        value={form.category}
                        onChange={change}
                    >
                        <option value="">Pilih kategori</option>
                        {Object.entries(categories).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
                <div className="grid grid-cols-2 gap-4">
                    <label className="block">
                        Nominal (Rp)
                        <input
                            className={input}
                            type="number"
                            inputMode="numeric"
                            name="amount"
                            min="1"
                            step="1"
                            required
                            value={form.amount}
                            onChange={change}
                        />
                    </label>
                    <label className="block">
                        Tanggal
                        <input
                            className={input}
                            type="date"
                            name="expense_date"
                            max={today()}
                            required
                            value={form.expense_date}
                            onChange={change}
                        />
                    </label>
                </div>
                <label className="block">
                    Keterangan{form.category === "lain" ? "" : " (opsional)"}
                    <input
                        className={input}
                        name="description"
                        maxLength="255"
                        required={form.category === "lain"}
                        value={form.description}
                        onChange={change}
                    />
                </label>
                <label className="block">
                    Foto nota (opsional, JPG/PNG/PDF, maks. 2 MB)
                    <input
                        className={`${input} py-2`}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => setProof(e.target.files[0] ?? null)}
                    />
                </label>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={outline}>
                        Batal
                    </button>
                    <button disabled={saving} className={primary}>
                        {saving ? "Menyimpan..." : "Simpan"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

function Review({ expense, categories, onClose, onDone }) {
    const [reason, setReason] = useState("");
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    async function send(status) {
        if (status === "rejected" && !reason.trim()) {
            setMessage("Alasan penolakan wajib diisi.");
            return;
        }
        setSaving(true);
        setMessage("");
        try {
            await api.post(`/expenses/${expense.id}/review`, {
                status,
                reason,
            });
            onDone();
        } catch (err) {
            setMessage(failure(err));
            setSaving(false);
        }
    }

    return (
        <Modal title="Periksa pengeluaran" onClose={onClose}>
            <div className="space-y-4">
                {message && (
                    <p
                        role="alert"
                        className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                    >
                        {message}
                    </p>
                )}
                <p>
                    <span className="font-semibold">
                        {categories[expense.category]} ·{" "}
                        {rupiah(expense.amount)}
                    </span>
                    <br />
                    <span className="text-muted">
                        {day(expense.expense_date)} · {place(expense.outlet)} ·{" "}
                        {expense.user.name}
                    </span>
                    <br />
                    {expense.description}
                </p>
                <label className="block">
                    Alasan (wajib jika ditolak)
                    <input
                        className={input}
                        maxLength="255"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                    />
                </label>
                <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={onClose} className={outline}>
                        Batal
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => send("rejected")}
                        className={`${outline} text-danger`}
                    >
                        Tolak
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => send("verified")}
                        className={primary}
                    >
                        Verifikasi
                    </button>
                </div>
            </div>
        </Modal>
    );
}

export default function Expenses({ isAdmin }) {
    const [filter, setFilter] = useState(() => ({
        search: "",
        outlet_id: "",
        category: "",
        status: "",
        from: `${today().slice(0, 8)}01`,
        to: today(),
        sort: "oldest",
        page: 1,
    }));
    const [result, setResult] = useState(null);
    const [version, setVersion] = useState(0);
    const [error, setError] = useState("");
    const [adding, setAdding] = useState(false);
    const [reviewing, setReviewing] = useState(null);

    const update = (name) => (e) =>
        setFilter({ ...filter, [name]: e.target.value, page: 1 });
    const goTo = (page) => setFilter({ ...filter, page });
    const reload = () => setVersion((v) => v + 1);

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const { data } = await api.get("/expenses", { params: filter });
                if (!cancelled) {
                    setResult(data);
                    setError("");
                }
            } catch {
                if (!cancelled) setError("Gagal memuat pengeluaran.");
            }
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [filter, version]);

    let cards = [];

    if (result) {
        const s = result.summary;
        const share = (part, whole) =>
            whole
                ? `${((part / whole) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`
                : null;
        const ofRevenue = share(s.total, s.revenue);
        const ofTotal = share(s.supplies, s.total);

        cards = [
            [
                "Total pengeluaran",
                rupiah(s.total),
                ofRevenue
                    ? `${ofRevenue} dari penjualan kotor`
                    : "Tidak termasuk yang ditolak",
                Wallet,
                "bg-accent text-primary",
            ],
            [
                "Bahan baku & es",
                rupiah(s.supplies),
                ofTotal
                    ? `${ofTotal} dari total pengeluaran`
                    : "Belum ada pengeluaran",
                Package,
                "bg-surface-muted text-ink",
            ],
            [
                "Bensin & perawatan",
                rupiah(s.fuel),
                `Dari ${s.fuel_outlets} outlet`,
                Wrench,
                "bg-surface-muted text-ink",
            ],
            [
                "Menunggu persetujuan",
                s.pending_count,
                `${rupiah(s.pending_total)} belum diperiksa`,
                Clock,
                "bg-warning-soft text-warning-ink",
            ],
        ];
    }

    return (
        <section className="space-y-6">
            <p className="text-muted">
                Operasional ›{" "}
                <span className="text-ink">Kelola pengeluaran</span>
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">
                        Kelola pengeluaran
                    </h1>
                    <p className="max-w-md text-muted">
                        {isAdmin
                            ? "Catat dan setujui biaya bahan, es, bensin, perawatan, dan izin di semua outlet."
                            : result?.can_add === false
                              ? "Pencatatan oleh petugas sedang dinonaktifkan admin."
                              : "Catat biaya operasional outlet Anda."}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <a
                        href={`/api/expenses/export?${new URLSearchParams(filter)}`}
                        className={outline}
                    >
                        <Download size={18} aria-hidden="true" /> Ekspor CSV
                    </a>
                    <button
                        onClick={() => setAdding(true)}
                        disabled={!result || result.can_add === false}
                        className={primary}
                    >
                        <Plus size={18} aria-hidden="true" /> Catat pengeluaran
                    </button>
                </div>
            </div>

            {result && (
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
                            <p className="mt-2 text-xl font-semibold tabular-nums sm:text-2xl">
                                {value}
                            </p>
                            <p className="text-muted">{note}</p>
                        </div>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:items-end">
                <label className="relative col-span-2 lg:w-80">
                    <span className="sr-only">Cari pengeluaran</span>
                    <Search
                        size={16}
                        aria-hidden="true"
                        className="absolute left-3 top-3.5 text-muted"
                    />
                    <input
                        type="search"
                        className={`${control} pl-9`}
                        placeholder="Cari ID, keterangan, atau petugas..."
                        value={filter.search}
                        onChange={update("search")}
                    />
                </label>
                <label className="text-xs text-muted">
                    Dari
                    <input
                        type="date"
                        className={`${control} text-sm text-ink`}
                        value={filter.from}
                        onChange={update("from")}
                    />
                </label>
                <label className="text-xs text-muted">
                    Sampai
                    <input
                        type="date"
                        className={`${control} text-sm text-ink`}
                        value={filter.to}
                        onChange={update("to")}
                    />
                </label>
                {isAdmin && (
                    <select
                        aria-label="Outlet"
                        className={`${control} lg:w-48`}
                        value={filter.outlet_id}
                        onChange={update("outlet_id")}
                    >
                        <option value="">Semua outlet</option>
                        <option value="pusat">Pusat</option>
                        {result?.outlets.map((o) => (
                            <option key={o.id} value={o.id}>
                                {o.code} - {o.name}
                            </option>
                        ))}
                    </select>
                )}
                <select
                    aria-label="Kategori"
                    className={`${control} lg:w-48`}
                    value={filter.category}
                    onChange={update("category")}
                >
                    <option value="">Semua kategori</option>
                    {result &&
                        Object.entries(result.categories).map(
                            ([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ),
                        )}
                </select>
                <select
                    aria-label="Status"
                    className={`${control} lg:w-44`}
                    value={filter.status}
                    onChange={update("status")}
                >
                    <option value="">Semua status</option>
                    {Object.entries(statuses).map(([value, [label]]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                <select
                    aria-label="Urutan"
                    className={`${control} lg:w-40`}
                    value={filter.sort}
                    onChange={update("sort")}
                >
                    <option value="oldest">Terlama dulu</option>
                    <option value="newest">Terbaru dulu</option>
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
                                Buku pengeluaran
                            </h2>
                            <p className="text-muted">
                                Klaim kas outlet dan belanja pusat.
                            </p>
                        </div>
                        <p className="text-xs text-muted">
                            Menampilkan {result.data.length} dari {result.total}{" "}
                            pengeluaran
                        </p>
                    </div>
                    <div className="overflow-hidden rounded-xl border border-line bg-surface">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1100px] text-left tabular-nums">
                                <thead className="bg-surface-muted text-xs">
                                    <tr>
                                        {[
                                            "ID",
                                            "Tanggal",
                                            "Outlet",
                                            "Kategori",
                                            "Keterangan",
                                            "Dicatat oleh",
                                            "Nominal",
                                            "Bukti",
                                            "Status",
                                            ...(isAdmin ? ["Aksi"] : []),
                                        ].map((h) => (
                                            <th
                                                key={h}
                                                className="px-3 py-3 font-medium"
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {result.data.map((x) => (
                                        <tr key={x.id}>
                                            <td className="whitespace-nowrap px-3 py-3 font-mono text-xs">
                                                {x.code}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-3 text-muted">
                                                {day(x.expense_date)}
                                            </td>
                                            <td className="px-3 py-3">
                                                {place(x.outlet)}
                                            </td>
                                            <td className="px-3 py-3 font-medium">
                                                {result.categories[
                                                    x.category
                                                ] ?? x.category}
                                            </td>
                                            <td className="px-3 py-3 text-muted">
                                                {x.description || "—"}
                                                {x.rejection_reason && (
                                                    <span className="block text-danger">
                                                        Ditolak:{" "}
                                                        {x.rejection_reason}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-3 text-muted">
                                                {x.user.name}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-3 font-medium">
                                                {rupiah(x.amount)}
                                            </td>
                                            <td className="px-3 py-3">
                                                {x.has_proof ? (
                                                    <a
                                                        className="inline-flex min-h-11 items-center gap-1 text-primary underline"
                                                        href={`/api/expenses/${x.id}/proof`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                    >
                                                        <Paperclip
                                                            size={14}
                                                            aria-hidden="true"
                                                        />{" "}
                                                        Lihat
                                                    </a>
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className="px-3 py-3">
                                                <span
                                                    className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statuses[x.status][1]}`}
                                                >
                                                    {statuses[x.status][0]}
                                                </span>
                                            </td>
                                            {isAdmin && (
                                                <td className="px-3 py-2">
                                                    {x.status === "pending" ? (
                                                        <button
                                                            className={outline}
                                                            onClick={() =>
                                                                setReviewing(x)
                                                            }
                                                        >
                                                            Periksa
                                                        </button>
                                                    ) : (
                                                        <span className="text-muted">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                    {result.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan="10"
                                                className="px-3 py-6 text-muted"
                                            >
                                                Belum ada pengeluaran pada
                                                periode ini.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2">
                            <p className="text-muted">
                                Menampilkan {result.from ?? 0}–{result.to ?? 0}{" "}
                                dari {result.total} catatan
                            </p>
                            <div className="flex gap-2">
                                <button
                                    className={outline}
                                    disabled={filter.page <= 1}
                                    onClick={() => goTo(filter.page - 1)}
                                >
                                    Sebelumnya
                                </button>
                                <button
                                    className={outline}
                                    disabled={filter.page >= result.last_page}
                                    onClick={() => goTo(filter.page + 1)}
                                >
                                    Berikutnya
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {adding && (
                <ExpenseForm
                    isAdmin={isAdmin}
                    outlets={result.outlets}
                    categories={result.categories}
                    onClose={() => setAdding(false)}
                    onSaved={() => {
                        setAdding(false);
                        reload();
                    }}
                />
            )}
            {reviewing && (
                <Review
                    expense={reviewing}
                    categories={result.categories}
                    onClose={() => setReviewing(null)}
                    onDone={() => {
                        setReviewing(null);
                        reload();
                    }}
                />
            )}
        </section>
    );
}
