import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    Banknote,
    Calculator,
    Download,
    QrCode,
    ReceiptText,
    RotateCcw,
    Search,
} from "lucide-react";
import api from "../services/api";
import { control, input, outline, primary } from "../components/ui";

const rupiah = (value) => `Rp ${Number(value).toLocaleString("id-ID")}`;
const time = (value) =>
    new Date(value).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    });
const methods = { cash: "Tunai", qris: "QRIS", debit: "Debit" };

const today = () => new Date().toLocaleDateString("en-CA"); // format YYYY-MM-DD

function Status({ status }) {
    const done = status === "completed";

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${done ? "bg-success-soft text-success-ink" : "bg-danger-soft text-danger-ink"}`}
        >
            <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-current"
            />
            {done ? "Selesai" : "Dibatalkan"}
        </span>
    );
}

function Detail({ id, isAdmin, onClose, onCancelled }) {
    const dialog = useRef(null);
    const [sale, setSale] = useState(null);
    const [reason, setReason] = useState("");
    const [restock, setRestock] = useState(true);
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!dialog.current.open) dialog.current.showModal();
        api.get(`/sales/${id}`)
            .then(({ data }) => setSale(data))
            .catch(() => setMessage("Gagal memuat transaksi."));
    }, [id]);

    async function cancel(e) {
        e.preventDefault();
        if (
            !window.confirm(
                `Batalkan ${sale.invoice_no}? Tindakan ini tidak bisa diulang.`,
            )
        )
            return;
        setSaving(true);
        setMessage("");
        try {
            await api.post(`/sales/${id}/cancel`, { reason, restock });
            onCancelled();
        } catch (err) {
            setMessage(
                err.response?.status === 422
                    ? Object.values(err.response.data.errors)[0][0]
                    : "Gagal membatalkan. Coba lagi.",
            );
            setSaving(false);
        }
    }

    return (
        <dialog
            ref={dialog}
            onClose={onClose}
            aria-label="Detail transaksi"
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-surface p-6 shadow-sm backdrop:bg-black/40"
        >
            <div className="space-y-4">
                <h2 className="text-lg font-semibold">Detail transaksi</h2>
                {message && (
                    <p
                        role="alert"
                        className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                    >
                        {message}
                    </p>
                )}
                {!sale ? (
                    !message && <p className="text-muted">Memuat...</p>
                ) : (
                    <>
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="font-mono text-xs">
                                    {sale.invoice_no}
                                </p>
                                <p className="text-muted">
                                    {time(sale.sold_at)} · {sale.outlet.code}{" "}
                                    {sale.outlet.name} · {sale.user.name}
                                </p>
                            </div>
                            <Status status={sale.status} />
                        </div>
                        <ul className="space-y-1 border-y border-line py-3">
                            {sale.items.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex justify-between gap-3"
                                >
                                    <span>
                                        {item.quantity} × {item.product.name}
                                    </span>
                                    <span className="whitespace-nowrap">
                                        {rupiah(item.subtotal)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <p className="flex justify-between font-semibold">
                            <span>Total ({methods[sale.payment_method]})</span>
                            <span>{rupiah(sale.total)}</span>
                        </p>
                        {sale.status === "cancelled" && (
                            <p className="rounded-lg bg-surface-muted p-3">
                                Dibatalkan oleh {sale.canceller.name},{" "}
                                {time(sale.cancelled_at)}.<br />
                                Alasan: {sale.cancel_reason}
                            </p>
                        )}
                        {isAdmin && sale.status === "completed" && (
                            <form
                                onSubmit={cancel}
                                className="space-y-3 border-t border-line pt-3"
                            >
                                <label className="block">
                                    Alasan pembatalan
                                    <input
                                        className={input}
                                        required
                                        minLength="5"
                                        maxLength="255"
                                        value={reason}
                                        onChange={(e) =>
                                            setReason(e.target.value)
                                        }
                                    />
                                </label>
                                <label className="flex min-h-11 items-center gap-2">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 accent-primary"
                                        checked={restock}
                                        onChange={(e) =>
                                            setRestock(e.target.checked)
                                        }
                                    />
                                    Kembalikan stok (matikan jika minuman sudah
                                    dibuat)
                                </label>
                                <button
                                    disabled={saving}
                                    className={`${primary} w-full`}
                                >
                                    {saving
                                        ? "Membatalkan..."
                                        : "Batalkan transaksi"}
                                </button>
                            </form>
                        )}
                    </>
                )}
                <div className="flex justify-end">
                    <button type="button" onClick={onClose} className={outline}>
                        Tutup
                    </button>
                </div>
            </div>
        </dialog>
    );
}

function comparison({ total, previous }, sameDay) {
    if (!previous) return ["Belum ada pembanding", "text-muted"];
    const percent = ((total - previous) / previous) * 100;
    const label = `${percent >= 0 ? "+" : ""}${percent.toLocaleString("id-ID", { maximumFractionDigits: 1 })}% dari ${sameDay ? "hari" : "periode"} sebelumnya`;

    return [label, percent >= 0 ? "text-success" : "text-danger"];
}

export default function Sales({ isAdmin }) {
    const [filter, setFilter] = useState(() => ({
        search: "",
        outlet_id: "",
        payment: "",
        status: "",
        from: today(),
        to: today(),
        sort: "oldest",
        page: 1,
    }));
    const [result, setResult] = useState(null);
    const [version, setVersion] = useState(0);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);

    const update = (name) => (e) =>
        setFilter({ ...filter, [name]: e.target.value, page: 1 });
    const goTo = (page) => setFilter({ ...filter, page });
    const sameDay = filter.from !== "" && filter.from === filter.to;

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const { data } = await api.get("/sales", { params: filter });
                if (!cancelled) {
                    setResult(data);
                    setError("");
                }
            } catch {
                if (!cancelled) setError("Gagal memuat transaksi.");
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
        const [note, noteStyle] = comparison(s, sameDay);
        const share = s.total
            ? Math.round((s.cashless_total / s.total) * 100)
            : 0;

        cards = [
            [
                "Penjualan kotor",
                rupiah(s.total),
                note,
                noteStyle,
                Banknote,
                "bg-accent text-primary",
            ],
            [
                "Pesanan selesai",
                s.count,
                `Rata-rata ${rupiah(s.count ? Math.round(s.total / s.count) : 0)} / pesanan`,
                "text-muted",
                ReceiptText,
                "bg-success-soft text-success-ink",
            ],
            [
                "QRIS & non-tunai",
                `${share}%`,
                `${rupiah(s.cashless_total)} · ${s.cashless_count} pesanan`,
                "text-muted",
                QrCode,
                "bg-surface-muted text-ink",
            ],
            [
                "Dibatalkan",
                s.cancelled_count,
                `Nilai ${rupiah(s.cancelled_total)}`,
                "text-muted",
                RotateCcw,
                "bg-danger-soft text-danger-ink",
            ],
        ];
    }

    return (
        <section className="space-y-6">
            <p className="text-muted">
                Operasional ›{" "}
                <span className="text-ink">
                    {isAdmin ? "Transaksi penjualan" : "Riwayat penjualan"}
                </span>
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">
                        {isAdmin ? "Transaksi penjualan" : "Riwayat penjualan"}
                    </h1>
                    <p className="text-muted">
                        {isAdmin
                            ? "Pantau struk, metode pembayaran, omzet, dan pembatalan di semua outlet."
                            : "Transaksi yang Anda catat."}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <a
                        href={`/api/sales/export?${new URLSearchParams(filter)}`}
                        className={outline}
                    >
                        <Download size={18} aria-hidden="true" /> Ekspor CSV
                    </a>
                    {!isAdmin && (
                        <Link to="/kasir" className={primary}>
                            <Calculator size={18} aria-hidden="true" /> Buka
                            kasir
                        </Link>
                    )}
                </div>
            </div>

            {result && (
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    {cards.map(
                        ([label, value, note, noteStyle, Icon, style]) => (
                            <div
                                key={label}
                                className="rounded-xl border border-line bg-surface p-4"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-muted">
                                        {label}
                                    </p>
                                    <span className={`rounded-lg p-2 ${style}`}>
                                        <Icon size={16} aria-hidden="true" />
                                    </span>
                                </div>
                                <p className="mt-2 text-xl font-semibold tabular-nums sm:text-2xl">
                                    {value}
                                </p>
                                <p className={noteStyle}>{note}</p>
                            </div>
                        ),
                    )}
                </div>
            )}

            <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:items-end">
                <label className="relative col-span-2 lg:w-80">
                    <span className="sr-only">Cari transaksi</span>
                    <Search
                        size={16}
                        aria-hidden="true"
                        className="absolute left-3 top-3.5 text-muted"
                    />
                    <input
                        type="search"
                        className={`${control} pl-9`}
                        placeholder="Cari nomor struk atau kasir..."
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
                        {result?.outlets.map((o) => (
                            <option key={o.id} value={o.id}>
                                {o.code} - {o.name}
                            </option>
                        ))}
                    </select>
                )}
                <select
                    aria-label="Pembayaran"
                    className={`${control} lg:w-52`}
                    value={filter.payment}
                    onChange={update("payment")}
                >
                    <option value="">Semua pembayaran</option>
                    {Object.entries(methods).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                <select
                    aria-label="Status"
                    className={`${control} lg:w-40`}
                    value={filter.status}
                    onChange={update("status")}
                >
                    <option value="">Semua status</option>
                    <option value="completed">Selesai</option>
                    <option value="cancelled">Dibatalkan</option>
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
                                Daftar transaksi
                            </h2>
                            <p className="text-muted">
                                Pesanan yang tercatat dari kasir outlet.
                            </p>
                        </div>
                        <p className="text-xs text-muted">
                            Menampilkan {result.data.length} dari {result.total}{" "}
                            pesanan
                        </p>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                        <table className="w-full min-w-[1000px] text-left tabular-nums">
                            <thead className="bg-surface-muted text-xs">
                                <tr>
                                    {[
                                        "Nomor struk",
                                        "Waktu",
                                        "Outlet",
                                        "Kasir",
                                        "Item",
                                        "Pembayaran",
                                        "Total",
                                        "Status",
                                        "Aksi",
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
                                {result.data.map((sale) => (
                                    <tr key={sale.id}>
                                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                                            {sale.invoice_no}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-muted">
                                            {sameDay
                                                ? new Date(
                                                      sale.sold_at,
                                                  ).toLocaleTimeString(
                                                      "id-ID",
                                                      {
                                                          hour: "2-digit",
                                                          minute: "2-digit",
                                                      },
                                                  )
                                                : time(sale.sold_at)}
                                        </td>
                                        <td className="px-3 py-2">
                                            {sale.outlet.code}{" "}
                                            {sale.outlet.name}
                                        </td>
                                        <td className="px-3 py-2 text-muted">
                                            {sale.user.name}
                                        </td>
                                        <td className="px-3 py-2">
                                            {sale.items
                                                .map(
                                                    (i) =>
                                                        `${i.quantity}× ${i.product.name}`,
                                                )
                                                .join(", ")}
                                        </td>
                                        <td className="px-3 py-2">
                                            {methods[sale.payment_method]}
                                        </td>
                                        <td
                                            className={`whitespace-nowrap px-3 py-2 font-medium ${sale.status === "cancelled" ? "text-muted line-through" : ""}`}
                                        >
                                            {rupiah(sale.total)}
                                        </td>
                                        <td className="px-3 py-2">
                                            <Status status={sale.status} />
                                        </td>
                                        <td className="px-3 py-2">
                                            <button
                                                className={outline}
                                                onClick={() =>
                                                    setSelected(sale.id)
                                                }
                                                aria-label={`Detail ${sale.invoice_no}`}
                                            >
                                                Detail
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {result.data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="9"
                                            className="px-3 py-6 text-muted"
                                        >
                                            Belum ada transaksi yang cocok.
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

            {selected && (
                <Detail
                    id={selected}
                    isAdmin={isAdmin}
                    onClose={() => setSelected(null)}
                    onCancelled={() => {
                        setSelected(null);
                        setVersion((v) => v + 1);
                    }}
                />
            )}
        </section>
    );
}
