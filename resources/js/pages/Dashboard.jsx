import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Banknote,
    ChartPie,
    Download,
    Receipt,
    Store,
    TrendingDown,
    TriangleAlert,
    Truck,
} from "lucide-react";
import api from "../services/api";
import { control, outline, primary } from "../components/ui";

const rupiah = (value) =>
    `${value < 0 ? "-" : ""}Rp ${Math.abs(Math.round(Number(value))).toLocaleString("id-ID")}`;
const compact = new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
});
const date = (value, options) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", options);
const percent = (value) =>
    value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
const methods = { cash: "Tunai", qris: "QRIS", debit: "Debit" };
const statuses = {
    active: ["Aktif", "bg-success-soft text-success-ink"],
    maintenance: ["Perawatan", "bg-warning-soft text-warning-ink"],
    inactive: ["Nonaktif", "bg-surface-muted text-muted"],
};
const link =
    "inline-flex min-h-11 items-center text-xs font-semibold text-primary hover:underline";
const card = "rounded-xl border border-line bg-surface";

function Badge({ label, style }) {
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

function Heading({ title, note, to, action }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="text-muted">{note}</p>
            </div>
            {to && (
                <Link to={to} className={link}>
                    {action}
                </Link>
            )}
        </div>
    );
}

// Perubahan dibanding periode sebelumnya. Untuk pengeluaran, naik berarti buruk.
function change(now, before, versus, upIsGood = true) {
    if (!before) return ["Belum ada data pembanding", "text-muted"];

    const value = ((now - before) / before) * 100;
    const good = value === 0 ? null : value > 0 === upIsGood;

    return [
        `${value > 0 ? "+" : ""}${percent(value)}% dari ${versus}`,
        good === null
            ? "text-muted"
            : good
              ? "text-success-ink"
              : "text-danger-ink",
    ];
}

function Trend({ data, group }) {
    const max = Math.max(...data.map((x) => x.total), 1);
    const many = data.length > 12;
    const label = (x) =>
        group === "monthly"
            ? date(x.date, { month: "short" })
            : group === "daily" && !many
              ? date(x.date, { weekday: "short" })
              : date(x.date, { day: "numeric", month: "numeric" });

    return (
        <div className="overflow-x-auto">
            <ul
                className={`flex h-64 items-stretch gap-2 ${many ? "min-w-[900px]" : ""}`}
            >
                {data.map((x, i) => (
                    <li
                        key={x.date}
                        title={`${date(x.date, { day: "numeric", month: "short", year: "numeric" })}: ${rupiah(x.total)}`}
                        className="flex min-w-0 flex-1 flex-col items-center"
                    >
                        <div className="flex w-full flex-1 flex-col items-center justify-end border-b border-line pb-2">
                            {!many && (
                                <span className="mb-1 whitespace-nowrap text-[11px] text-muted">
                                    {compact.format(x.total)}
                                </span>
                            )}
                            <span
                                aria-hidden="true"
                                className={`w-full max-w-11 rounded-t-lg ${i === data.length - 1 ? "bg-primary" : "bg-secondary/80"}`}
                                style={{ height: `${(x.total / max) * 85}%` }}
                            />
                        </div>
                        <span className="mt-2 whitespace-nowrap text-xs text-muted">
                            {label(x)}
                        </span>
                        <span className="sr-only">{rupiah(x.total)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function Dashboard() {
    const [filter, setFilter] = useState({
        days: "7",
        outlet_id: "",
        group: "daily",
    });
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let current = true;
        setError("");
        api.get("/dashboard", { params: filter })
            .then(({ data }) => current && setResult(data))
            .catch(() => current && setError("Data dasbor gagal dimuat."));

        return () => {
            current = false;
        };
    }, [filter]);

    const update = (name) => (e) =>
        setFilter({ ...filter, [name]: e.target.value });

    if (!result)
        return (
            <p
                role={error ? "alert" : undefined}
                className={error ? "text-danger-ink" : "text-muted"}
            >
                {error || "Memuat..."}
            </p>
        );

    const { totals, previous, outlets } = result;
    const open = outlets.filter((o) => o.status !== "inactive");
    const active = outlets.filter((o) => o.status === "active").length;
    const maintenance = outlets.filter(
        (o) => o.status === "maintenance",
    ).length;
    const margin = totals.revenue
        ? `Margin ${percent((totals.profit / totals.revenue) * 100)}% · setelah HPP`
        : "Belum ada penjualan";
    const low = result.low_stock_count;
    const days =
        Math.round((new Date(result.to) - new Date(result.from)) / 86400000) +
        1;
    const versus = days === 1 ? "kemarin" : `${days} hari sebelumnya`;

    const cards = [
        [
            "Total penjualan",
            rupiah(totals.revenue),
            ...change(totals.revenue, previous.revenue, versus),
            Banknote,
        ],
        [
            "Transaksi",
            totals.transactions.toLocaleString("id-ID"),
            ...change(totals.transactions, previous.transactions, versus),
            Receipt,
        ],
        [
            "Total pengeluaran",
            rupiah(totals.expenses),
            ...change(totals.expenses, previous.expenses, versus, false),
            TrendingDown,
        ],
        [
            "Laba operasional",
            rupiah(totals.profit),
            margin,
            totals.profit < 0 ? "text-danger-ink" : "text-success-ink",
            ChartPie,
        ],
        [
            "Outlet aktif",
            `${active} / ${open.length}`,
            maintenance
                ? `${maintenance} dalam perawatan`
                : "Tidak ada yang dirawat",
            "text-muted",
            Store,
        ],
        [
            "Stok menipis",
            `${low} item`,
            low ? "Perlu diisi ulang" : "Stok aman",
            low ? "text-danger-ink" : "text-success-ink",
            TriangleAlert,
        ],
    ];
    const period = `${date(result.from, { day: "numeric", month: "short" })} – ${date(result.to, { day: "numeric", month: "short", year: "numeric" })}`;

    return (
        <section className="space-y-6">
            <p className="text-muted">
                Operasional › <span className="text-ink">Dasbor admin</span>
            </p>

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">Dasbor admin</h1>
                    <p className="text-muted">
                        Penjualan, pengeluaran, dan stok outlet periode {period}
                        .
                    </p>
                </div>
                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                    <select
                        aria-label="Periode"
                        className={`${control} sm:w-44`}
                        value={filter.days}
                        onChange={update("days")}
                    >
                        <option value="1">Hari ini</option>
                        <option value="7">7 Hari terakhir</option>
                        <option value="30">30 Hari terakhir</option>
                    </select>
                    <select
                        aria-label="Outlet"
                        className={`${control} sm:w-52`}
                        value={filter.outlet_id}
                        onChange={update("outlet_id")}
                    >
                        <option value="">Semua outlet</option>
                        {outlets.map((o) => (
                            <option key={o.id} value={o.id}>
                                {o.code} {o.name}
                            </option>
                        ))}
                    </select>
                    <a
                        href={`/api/dashboard/export?${new URLSearchParams({ days: filter.days, outlet_id: filter.outlet_id })}`}
                        className={outline}
                    >
                        <Download size={18} aria-hidden="true" /> Ekspor
                        ringkasan
                    </a>
                </div>
            </div>

            {error && (
                <p role="alert" className="text-danger-ink">
                    {error}
                </p>
            )}

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {cards.map(([title, value, note, tone, Icon]) => (
                    <div key={title} className={`${card} p-4`}>
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-muted">{title}</p>
                            <Icon
                                size={16}
                                aria-hidden="true"
                                className={
                                    title === "Stok menipis" && low
                                        ? "text-danger"
                                        : "text-secondary"
                                }
                            />
                        </div>
                        <p className="mt-2 text-lg font-semibold tabular-nums sm:text-xl">
                            {value}
                        </p>
                        <p className={`mt-2 ${tone}`}>{note}</p>
                    </div>
                ))}
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                <div
                    className={`${card} min-w-0 space-y-4 p-4 sm:p-6 xl:col-span-2`}
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Heading
                            title="Tren penjualan"
                            note={
                                {
                                    daily: "Penjualan per hari",
                                    weekly: "8 minggu terakhir",
                                    monthly: "6 bulan terakhir",
                                }[filter.group]
                            }
                        />
                        <div
                            role="group"
                            aria-label="Rentang grafik"
                            className="flex rounded-lg border border-line bg-surface-muted p-1"
                        >
                            {[
                                ["daily", "Harian"],
                                ["weekly", "Mingguan"],
                                ["monthly", "Bulanan"],
                            ].map(([value, label]) => (
                                <button
                                    key={value}
                                    aria-pressed={filter.group === value}
                                    onClick={() =>
                                        setFilter({ ...filter, group: value })
                                    }
                                    className={`min-h-9 rounded-md px-3 text-xs font-medium ${filter.group === value ? "bg-surface shadow-sm" : "text-muted"}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <Trend data={result.trend} group={filter.group} />
                </div>

                <div className={`${card} flex flex-col p-4 sm:p-6`}>
                    <Heading
                        title="Peringatan stok"
                        note="Perlu segera diisi ulang"
                        to="/stok"
                        action="Lihat semua"
                    />
                    <ul className="mt-4 flex-1 divide-y divide-line border-t border-line">
                        {result.low_stock.map((x) => (
                            <li
                                key={x.id}
                                className="flex items-center justify-between gap-3 py-2.5"
                            >
                                <div>
                                    <p className="font-medium">
                                        {x.product_name}
                                    </p>
                                    <p className="text-xs text-muted">
                                        {x.code} {x.outlet_name} · sisa{" "}
                                        {x.quantity} (min {x.minimum_stock})
                                    </p>
                                </div>
                                {Number(x.quantity) === 0 ? (
                                    <Badge
                                        label="Habis"
                                        style="bg-danger-soft text-danger-ink"
                                    />
                                ) : (
                                    <Badge
                                        label="Menipis"
                                        style="bg-warning-soft text-warning-ink"
                                    />
                                )}
                            </li>
                        ))}
                        {!low && (
                            <li className="py-6 text-center text-muted">
                                Semua stok di atas batas minimum.
                            </li>
                        )}
                    </ul>
                    <Link to="/stok" className={`${primary} mt-4 w-full`}>
                        <Truck size={18} aria-hidden="true" /> Kirim restok
                    </Link>
                </div>
            </div>

            <div className="space-y-2">
                <Heading
                    title="Performa outlet"
                    note="Laba sudah dikurangi HPP dan pengeluaran tiap outlet"
                    to="/outlet"
                    action="Kelola outlet"
                />
                <div className={`${card} overflow-x-auto`}>
                    <table className="w-full min-w-[820px] text-left">
                        <thead className="bg-surface-muted text-xs">
                            <tr>
                                {[
                                    "Outlet",
                                    "Petugas",
                                    "Penjualan",
                                    "Transaksi",
                                    "Pengeluaran",
                                    "Laba",
                                    "Status",
                                ].map((h, i) => (
                                    <th
                                        key={h}
                                        className={`px-4 py-2 font-medium ${i > 1 && i < 6 ? "text-right" : ""}`}
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {result.performance.map((o) => (
                                <tr key={o.id}>
                                    <td className="whitespace-nowrap px-4 py-3">
                                        <span className="mr-2 font-mono text-xs text-muted">
                                            {o.code}
                                        </span>
                                        <span className="font-medium">
                                            {o.name}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-muted">
                                        {o.staff || "—"}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                                        {rupiah(o.revenue)}
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums">
                                        {o.transactions.toLocaleString("id-ID")}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted">
                                        {rupiah(o.expenses)}
                                    </td>
                                    <td
                                        className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums ${o.profit < 0 ? "text-danger-ink" : ""}`}
                                    >
                                        {rupiah(o.profit)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge
                                            label={statuses[o.status][0]}
                                            style={statuses[o.status][1]}
                                        />
                                    </td>
                                </tr>
                            ))}
                            {!result.performance.length && (
                                <tr>
                                    <td
                                        colSpan="7"
                                        className="px-4 py-6 text-center text-muted"
                                    >
                                        Belum ada outlet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {result.central_expenses > 0 && (
                    <p className="text-xs text-muted">
                        Pengeluaran pusat {rupiah(result.central_expenses)} ikut
                        dihitung di total, tetapi tidak dibebankan ke outlet
                        mana pun.
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <Heading
                    title="Transaksi terbaru"
                    note="5 penjualan terakhir"
                    to="/transaksi"
                    action="Semua transaksi"
                />
                <div className={`${card} overflow-x-auto`}>
                    <table className="w-full min-w-[800px] text-left">
                        <thead className="bg-surface-muted text-xs">
                            <tr>
                                {[
                                    "Nomor transaksi",
                                    "Waktu",
                                    "Outlet",
                                    "Item",
                                    "Pembayaran",
                                    "Total",
                                ].map((h) => (
                                    <th
                                        key={h}
                                        className={`px-4 py-2 font-medium ${h === "Total" ? "text-right" : ""}`}
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {result.recent.map((s) => (
                                <tr key={s.id}>
                                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold">
                                        {s.invoice_no}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">
                                        {new Date(s.sold_at).toLocaleString(
                                            "id-ID",
                                            {
                                                timeZone: "Asia/Jakarta",
                                                day: "numeric",
                                                month: "short",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            },
                                        )}{" "}
                                        WIB
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-2.5">
                                        {s.outlet.code} {s.outlet.name}
                                    </td>
                                    <td className="px-4 py-2.5 text-muted">
                                        {s.items
                                            .map(
                                                (i) =>
                                                    `${i.quantity}× ${i.product.name}`,
                                            )
                                            .join(", ")}
                                    </td>
                                    <td className="px-4 py-2.5 text-xs">
                                        {methods[s.payment_method]}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">
                                        {rupiah(s.total)}
                                    </td>
                                </tr>
                            ))}
                            {!result.recent.length && (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="px-4 py-6 text-center text-muted"
                                    >
                                        Belum ada transaksi.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
}
