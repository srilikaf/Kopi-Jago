import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Banknote, Calculator, CupSoda, Receipt, Wallet } from "lucide-react";
import api from "../services/api";
import { outline, primary } from "../components/ui";

const rupiah = (value) =>
    `Rp ${Math.round(Number(value)).toLocaleString("id-ID")}`;
const methods = { cash: "Tunai", qris: "QRIS", debit: "Debit" };
const card = "rounded-xl border border-line bg-surface";

export default function StaffDashboard({ name }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get("/my/dashboard")
            .then(({ data }) => setData(data))
            .catch(() => setError("Data dasbor gagal dimuat."));
    }, []);

    if (!data)
        return (
            <p
                role={error ? "alert" : undefined}
                className={error ? "text-danger-ink" : "text-muted"}
            >
                {error || "Memuat..."}
            </p>
        );

    const canSell = data.outlet?.status === "active";
    const date = new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
    const cards = [
        [
            "Penjualan saya hari ini",
            rupiah(data.revenue),
            `Kemarin ${rupiah(data.yesterday)}`,
            Banknote,
        ],
        ["Transaksi", data.transactions, `${data.cups} cup terjual`, Receipt],
        [
            "Uang tunai diterima",
            rupiah(data.cash),
            `Non-tunai ${rupiah(data.revenue - data.cash)}`,
            CupSoda,
        ],
        [
            "Pengeluaran saya hari ini",
            rupiah(data.expenses),
            data.pending_expenses
                ? `${data.pending_expenses} menunggu diperiksa`
                : "Tidak ada yang menunggu",
            Wallet,
        ],
    ];

    return (
        <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">
                        Halo, {name.split(" ")[0]}
                    </h1>
                    <p className="text-muted">
                        {data.outlet?.name ?? "Belum ada outlet"} · {date}
                        {data.shift && ` · Shift ${data.shift}`}
                    </p>
                </div>
                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                    {data.can_add_expense && data.outlet && (
                        <Link to="/pengeluaran" className={outline}>
                            <Wallet size={18} aria-hidden="true" /> Pengeluaran
                        </Link>
                    )}
                    {canSell && (
                        <Link to="/kasir" className={primary}>
                            <Calculator size={18} aria-hidden="true" /> Buka
                            kasir
                        </Link>
                    )}
                </div>
            </div>

            {!canSell && (
                <p
                    role="alert"
                    className="rounded-lg bg-warning-soft p-3 text-warning-ink"
                >
                    {data.outlet
                        ? "Outlet Anda sedang tidak aktif, transaksi belum bisa dibuat."
                        : "Anda belum ditugaskan ke outlet. Hubungi admin."}
                </p>
            )}

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {cards.map(([title, value, note, Icon]) => (
                    <div key={title} className={`${card} p-4`}>
                        <div className="flex items-start justify-between gap-2">
                            <p className="text-xs text-muted">{title}</p>
                            <Icon
                                size={16}
                                aria-hidden="true"
                                className="shrink-0 text-secondary"
                            />
                        </div>
                        <p className="mt-2 text-lg font-semibold tabular-nums sm:text-2xl">
                            {value}
                        </p>
                        <p className="text-muted">{note}</p>
                    </div>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
                <div className={`${card} min-w-0 p-4 sm:p-6 lg:col-span-2`}>
                    <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
                        <h2 className="text-lg font-semibold">
                            Transaksi terakhir hari ini
                        </h2>
                        <Link
                            to="/transaksi"
                            className="inline-flex min-h-11 items-center text-xs font-semibold text-primary"
                        >
                            Lihat riwayat
                        </Link>
                    </div>
                    <ul className="divide-y divide-line">
                        {data.recent.map((s) => (
                            <li
                                key={s.id}
                                className="flex items-start justify-between gap-3 py-3"
                            >
                                <div className="min-w-0">
                                    <p className="font-mono text-xs font-semibold">
                                        {s.invoice_no}
                                    </p>
                                    <p className="text-muted">
                                        {s.items
                                            .map(
                                                (i) =>
                                                    `${i.quantity}× ${i.product.name}`,
                                            )
                                            .join(", ")}
                                    </p>
                                    <p className="text-xs text-muted">
                                        {new Date(s.sold_at).toLocaleTimeString(
                                            "id-ID",
                                            {
                                                timeZone: "Asia/Jakarta",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            },
                                        )}{" "}
                                        WIB · {methods[s.payment_method]}
                                    </p>
                                </div>
                                <p className="whitespace-nowrap font-semibold tabular-nums">
                                    {rupiah(s.total)}
                                </p>
                            </li>
                        ))}
                        {!data.recent.length && (
                            <li className="py-6 text-center text-muted">
                                Belum ada transaksi hari ini.
                            </li>
                        )}
                    </ul>
                </div>

                <div className={`${card} p-4 sm:p-6`}>
                    <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
                        <h2 className="text-lg font-semibold">Stok menipis</h2>
                        <Link
                            to="/stok"
                            className="inline-flex min-h-11 items-center text-xs font-semibold text-primary"
                        >
                            Lihat stok
                        </Link>
                    </div>
                    <ul className="divide-y divide-line">
                        {data.low_stock.map((x) => (
                            <li
                                key={x.id}
                                className="flex items-center justify-between gap-3 py-3"
                            >
                                <span className="font-medium">{x.name}</span>
                                <span
                                    className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${Number(x.quantity) === 0 ? "bg-danger-soft text-danger-ink" : "bg-warning-soft text-warning-ink"}`}
                                >
                                    {Number(x.quantity) === 0
                                        ? "Habis"
                                        : `Sisa ${x.quantity} cup`}
                                </span>
                            </li>
                        ))}
                        {!data.low_stock_count && (
                            <li className="py-6 text-center text-muted">
                                Semua stok aman.
                            </li>
                        )}
                    </ul>
                    {data.low_stock_count > 0 && (
                        <p className="mt-2 text-xs text-muted">
                            {data.low_stock_count} produk perlu diisi ulang.
                            Beri tahu admin.
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}
