import { useEffect, useState } from "react";
import {
    ChartPie,
    Download,
    FileSpreadsheet,
    Package,
    Search,
    TrendingUp,
    Wallet,
} from "lucide-react";
import api from "../services/api";
import { control, input, outline, primary } from "../components/ui";

const rupiah = (value) =>
    `${value < 0 ? "-" : ""}Rp ${Math.abs(Math.round(Number(value))).toLocaleString("id-ID")}`;
const day = (value) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const card = "rounded-xl border border-line bg-surface";
const percent = (part, whole) => (whole ? (part / whole) * 100 : 0);
const pct = (value) =>
    `${value.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

// 12 bulan terakhir; bulan berjalan dihitung sampai hari ini.
function monthOptions() {
    const now = new Date();

    return Array.from({ length: 12 }, (_, i) => {
        const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end =
            i === 0
                ? now
                : new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        const name = start.toLocaleDateString("id-ID", {
            month: "long",
            year: "numeric",
        });

        return {
            value: iso(start).slice(0, 7),
            label: i === 0 ? `${name} (berjalan)` : name,
            from: iso(start),
            to: iso(end),
        };
    });
}

// Sehat: margin 50% ke atas. Pantau: di bawah itu. Rugi: laba minus.
function health(row) {
    if (row.profit < 0) return ["Rugi", "bg-danger-soft text-danger-ink"];

    return percent(row.profit, row.revenue) >= 50
        ? ["Sehat", "bg-success-soft text-success-ink"]
        : ["Pantau", "bg-warning-soft text-warning-ink"];
}

// Saat dicetak: sembunyikan menu dan bar atas, hemat ruang, pakai kertas A4.
const printCss = `@media print {
    @page { size: A4; margin: 12mm; }
    aside, header, dialog { display: none !important; }
    main { padding: 0 !important; }
    body { background: #fff; font-size: 11px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .report-table { min-width: 0 !important; }
    .report-table th, .report-table td { padding: 4px 6px !important; font-size: 10px; }
    tr { break-inside: avoid; }
}`;

function Table({ title, heads, rows, empty }) {
    return (
        <div className="space-y-2">
            <h2 className="text-lg font-semibold print:text-sm">{title}</h2>
            <div className={`${card} overflow-x-auto print:overflow-visible`}>
                <table className="report-table w-full min-w-[640px] text-left">
                    <thead className="bg-surface-muted text-xs">
                        <tr>
                            {heads.map((h, i) => (
                                <th
                                    key={h}
                                    className={`px-4 py-2 font-medium ${i ? "text-right" : ""}`}
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {rows.map((cells, r) => (
                            <tr key={r}>
                                {cells.map((c, i) => (
                                    <td
                                        key={i}
                                        className={`px-4 py-2.5 ${i ? "whitespace-nowrap text-right tabular-nums" : "font-medium"}`}
                                    >
                                        {c}
                                    </td>
                                ))}
                            </tr>
                        ))}
                        {!rows.length && (
                            <tr>
                                <td
                                    colSpan={heads.length}
                                    className="px-4 py-6 text-center text-muted"
                                >
                                    {empty}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function Comparison({ trend }) {
    const max = Math.max(...trend.flatMap((m) => [m.revenue, m.costs]), 1);

    return (
        <ul className="flex h-52 items-stretch gap-2">
            {trend.map((m, i) => {
                const name = new Date(`${m.month}T00:00:00`).toLocaleDateString(
                    "id-ID",
                    { month: "short" },
                );

                return (
                    <li
                        key={m.month}
                        title={`${name}: penjualan ${rupiah(m.revenue)}, biaya ${rupiah(m.costs)}`}
                        className="flex flex-1 flex-col items-center"
                    >
                        <div
                            aria-hidden="true"
                            className="flex w-full flex-1 items-end justify-center gap-1.5"
                        >
                            <span
                                className="w-full max-w-5 rounded-t-md bg-primary"
                                style={{
                                    height: `${(m.revenue / max) * 100}%`,
                                }}
                            />
                            <span
                                className="w-full max-w-5 rounded-t-md bg-secondary"
                                style={{ height: `${(m.costs / max) * 100}%` }}
                            />
                        </div>
                        <span
                            className={`mt-2 text-xs ${i === trend.length - 1 ? "font-semibold" : "text-muted"}`}
                        >
                            {name}
                        </span>
                        <span className="sr-only">
                            Penjualan {rupiah(m.revenue)}, biaya{" "}
                            {rupiah(m.costs)}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

function Line({ label, value, strong, indent }) {
    return (
        <div
            className={`flex justify-between gap-3 py-2 ${strong ? "border-t border-line font-semibold" : ""}`}
        >
            <span className={indent ? "pl-4 text-muted" : ""}>{label}</span>
            <span
                className={`whitespace-nowrap tabular-nums ${value < 0 ? "text-danger-ink" : ""}`}
            >
                {rupiah(value)}
            </span>
        </div>
    );
}

export default function Reports() {
    const months = monthOptions();
    const [period, setPeriod] = useState(months[0].value);
    const [filter, setFilter] = useState({
        from: months[0].from,
        to: months[0].to,
    });
    const [report, setReport] = useState(null);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    useEffect(() => {
        if (!filter.from || !filter.to) return;
        let current = true;
        setError("");
        api.get("/reports", { params: filter })
            .then(({ data }) => current && setReport(data))
            .catch((e) => {
                if (!current) return;
                setReport(null);
                setError(
                    Object.values(e.response?.data?.errors ?? {})[0]?.[0] ??
                        "Laporan gagal dimuat.",
                );
            });

        return () => {
            current = false;
        };
    }, [filter]);

    const update = (name) => (e) =>
        setFilter({ ...filter, [name]: e.target.value });

    function choosePeriod(e) {
        setPeriod(e.target.value);
        const month = months.find((m) => m.value === e.target.value);
        if (month) setFilter({ from: month.from, to: month.to });
    }

    const s = report?.summary;
    const amounts = (r) => [
        r.transactions.toLocaleString("id-ID"),
        rupiah(r.revenue),
        rupiah(r.cogs),
        rupiah(r.expenses),
        rupiah(r.profit),
    ];
    let cards = [];
    let allocation = [];
    let rows = [];

    if (report) {
        const margin = percent(s.profit, s.revenue);
        const growth = report.previous_revenue
            ? percent(
                  s.revenue - report.previous_revenue,
                  report.previous_revenue,
              )
            : null;
        const ofRevenue = (value) =>
            s.revenue
                ? `${pct(percent(value, s.revenue))} dari penjualan`
                : "Belum ada penjualan";

        cards = [
            [
                "Penjualan bersih",
                s.revenue,
                growth === null
                    ? "Belum ada data pembanding"
                    : `${growth > 0 ? "+" : ""}${pct(growth)} dari periode sebelumnya`,
                growth === null
                    ? "text-muted"
                    : growth < 0
                      ? "text-danger-ink"
                      : "text-success-ink",
                TrendingUp,
                "bg-accent text-primary",
            ],
            [
                "HPP (modal produk)",
                s.cogs,
                ofRevenue(s.cogs),
                "text-muted",
                Package,
                "bg-surface-muted text-ink",
            ],
            [
                "Pengeluaran operasional",
                s.expenses,
                ofRevenue(s.expenses),
                "text-muted",
                Wallet,
                "bg-surface-muted text-ink",
            ],
            [
                "Laba operasional",
                s.profit,
                s.revenue ? `Margin ${pct(margin)}` : "Belum ada penjualan",
                s.profit < 0 ? "text-danger-ink" : "text-success-ink",
                ChartPie,
                "bg-success-soft text-success-ink",
            ],
        ];
        allocation = [
            ["Laba operasional", s.profit, "bg-success"],
            ["HPP (modal produk)", s.cogs, "bg-primary"],
            ["Bensin & perawatan", report.allocation.fuel, "bg-secondary"],
            ["Izin & belanja pusat", report.allocation.overhead, "bg-muted"],
            ["Pengeluaran lain", report.allocation.other, "bg-warning"],
        ];
        rows = report.outlets.filter((r) =>
            r.name.toLowerCase().includes(search.trim().toLowerCase()),
        );
    }

    return (
        <section className="space-y-6">
            <style>{printCss}</style>
            <p className="text-muted print:hidden">
                Keuangan › <span className="text-ink">Laporan keuangan</span>
            </p>

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold print:text-lg">
                        <span className="hidden print:inline">
                            {report?.brand} ·{" "}
                        </span>
                        Laporan keuangan
                    </h1>
                    <p className="max-w-md text-muted print:hidden">
                        Analisis penjualan, HPP, pengeluaran, dan laba per
                        periode dan outlet.
                    </p>
                    {report && (
                        <p className="hidden text-muted print:block">
                            {day(report.from)} – {day(report.to)}
                        </p>
                    )}
                </div>
                <div className="flex w-full flex-wrap gap-2 sm:w-auto print:hidden">
                    <select
                        aria-label="Periode"
                        className={`${control} sm:w-56`}
                        value={period}
                        onChange={choosePeriod}
                    >
                        {months.map((m) => (
                            <option key={m.value} value={m.value}>
                                {m.label}
                            </option>
                        ))}
                        <option value="custom">Rentang tanggal...</option>
                    </select>
                    {report && (
                        <>
                            <a
                                href={`/api/reports/export?${new URLSearchParams(filter)}`}
                                className={outline}
                            >
                                <FileSpreadsheet size={18} aria-hidden="true" />{" "}
                                CSV
                            </a>
                            <button
                                onClick={() => window.print()}
                                className={primary}
                            >
                                <Download size={18} aria-hidden="true" /> Ekspor
                                laba rugi
                            </button>
                        </>
                    )}
                </div>
            </div>

            {period === "custom" && (
                <div className="flex flex-wrap gap-2 print:hidden">
                    <label className="text-xs text-muted">
                        Dari
                        <input
                            type="date"
                            className={input}
                            value={filter.from}
                            onChange={update("from")}
                        />
                    </label>
                    <label className="text-xs text-muted">
                        Sampai
                        <input
                            type="date"
                            className={input}
                            value={filter.to}
                            onChange={update("to")}
                        />
                    </label>
                </div>
            )}

            {error && (
                <p role="alert" className="text-danger-ink">
                    {error}
                </p>
            )}
            {!report && !error && <p className="text-muted">Memuat...</p>}

            {report && (
                <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 print:grid-cols-4 print:gap-2">
                        {cards.map(
                            ([title, value, note, tone, Icon, style]) => (
                                <div
                                    key={title}
                                    className={`${card} p-4 print:p-2`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs text-muted">
                                            {title}
                                        </p>
                                        <span
                                            className={`rounded-lg p-2 print:hidden ${style}`}
                                        >
                                            <Icon
                                                size={16}
                                                aria-hidden="true"
                                            />
                                        </span>
                                    </div>
                                    <p className="mt-2 text-lg font-semibold tabular-nums sm:text-2xl print:mt-0 print:text-sm">
                                        {rupiah(value)}
                                    </p>
                                    <p className={tone}>{note}</p>
                                </div>
                            ),
                        )}
                    </div>

                    <div className="grid gap-6 xl:grid-cols-3 print:grid-cols-3 print:gap-2">
                        <div
                            className={`${card} min-w-0 p-4 sm:p-6 xl:col-span-2 print:col-span-2 print:p-3`}
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-4">
                                <div>
                                    <h2 className="text-lg font-semibold print:text-sm">
                                        Penjualan vs total biaya, 6 bulan
                                    </h2>
                                    <p className="text-muted">
                                        Biaya = HPP + pengeluaran operasional
                                    </p>
                                </div>
                                <p className="flex gap-4 text-xs">
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                                        Penjualan
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
                                        Biaya
                                    </span>
                                </p>
                            </div>
                            <div className="pt-4">
                                <Comparison trend={report.trend} />
                            </div>
                        </div>

                        <div className={`${card} p-4 sm:p-6 print:p-3`}>
                            <h2 className="text-lg font-semibold print:text-sm">
                                Alokasi penjualan
                            </h2>
                            <p className="text-muted">
                                Porsi tiap biaya dari penjualan bersih
                            </p>
                            {s.revenue > 0 ? (
                                <ul className="mt-6 space-y-4 print:mt-2 print:space-y-2">
                                    {allocation.map(([label, value, color]) => (
                                        <li key={label}>
                                            <div className="flex justify-between gap-2 text-xs">
                                                <span>{label}</span>
                                                <span
                                                    className={`font-mono font-semibold ${value < 0 ? "text-danger-ink" : ""}`}
                                                >
                                                    {pct(
                                                        percent(
                                                            value,
                                                            s.revenue,
                                                        ),
                                                    )}
                                                </span>
                                            </div>
                                            <div
                                                aria-hidden="true"
                                                className="mt-1 h-2 rounded-full bg-surface-muted"
                                            >
                                                <div
                                                    className={`h-2 rounded-full ${color}`}
                                                    style={{
                                                        width: `${Math.min(Math.max(percent(value, s.revenue), 0), 100)}%`,
                                                    }}
                                                />
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-6 text-muted">
                                    Belum ada penjualan pada periode ini.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex flex-wrap items-end justify-between gap-2">
                            <div>
                                <h2 className="text-lg font-semibold print:text-sm">
                                    Laba rugi per outlet
                                </h2>
                                <p className="text-muted">
                                    Profitabilitas tiap outlet keliling
                                </p>
                            </div>
                            <label className="relative w-full sm:w-80 print:hidden">
                                <span className="sr-only">Cari outlet</span>
                                <Search
                                    size={16}
                                    aria-hidden="true"
                                    className="absolute left-3 top-3.5 text-muted"
                                />
                                <input
                                    type="search"
                                    className={`${control} pl-9`}
                                    placeholder="Cari outlet..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </label>
                        </div>
                        <div
                            className={`${card} overflow-x-auto print:overflow-visible`}
                        >
                            <table className="report-table w-full min-w-[900px] text-left">
                                <thead className="bg-surface-muted text-xs">
                                    <tr>
                                        {[
                                            "Outlet",
                                            "Pesanan",
                                            "Penjualan",
                                            "HPP",
                                            "Pengeluaran",
                                            "Laba",
                                            "Margin",
                                            "Kondisi",
                                        ].map((h, i) => (
                                            <th
                                                key={h}
                                                className={`px-4 py-2 font-medium ${i && i < 7 ? "text-right" : ""}`}
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {rows.map((r) => {
                                        const [label, style] = health(r);
                                        const central = r.name === "Pusat";

                                        return (
                                            <tr key={r.name}>
                                                <td className="whitespace-nowrap px-4 py-2.5 font-medium">
                                                    {r.name}
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-mono text-xs text-muted">
                                                    {r.transactions.toLocaleString(
                                                        "id-ID",
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                                                    {rupiah(r.revenue)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-muted">
                                                    {rupiah(r.cogs)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-muted">
                                                    {rupiah(r.expenses)}
                                                </td>
                                                <td
                                                    className={`whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums ${r.profit < 0 ? "text-danger-ink" : "text-success-ink"}`}
                                                >
                                                    {rupiah(r.profit)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-mono text-xs">
                                                    {r.revenue
                                                        ? pct(
                                                              percent(
                                                                  r.profit,
                                                                  r.revenue,
                                                              ),
                                                          )
                                                        : "—"}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    {central ? (
                                                        "—"
                                                    ) : (
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${style}`}
                                                        >
                                                            <span
                                                                aria-hidden="true"
                                                                className="h-1.5 w-1.5 rounded-full bg-current"
                                                            />
                                                            {label}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {!rows.length && (
                                        <tr>
                                            <td
                                                colSpan="8"
                                                className="px-4 py-6 text-center text-muted"
                                            >
                                                Tidak ada outlet dengan data
                                                pada periode ini.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <details className={`${card} p-4 print:hidden`}>
                        <summary className="cursor-pointer font-semibold">
                            Rincian harian, per produk, dan metode pembayaran
                        </summary>
                        <div className="mt-4 space-y-6">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    Metode pembayaran
                                </h2>
                                <div className="max-w-md">
                                    {report.payments.map((p) => (
                                        <Line
                                            key={p.label}
                                            label={`${p.label} (${p.transactions})`}
                                            value={p.total}
                                        />
                                    ))}
                                </div>
                                <p className="text-xs text-muted">
                                    Dibatalkan: {s.cancelled_count} transaksi (
                                    {rupiah(s.cancelled_total)}), tidak
                                    dihitung.
                                </p>
                            </div>
                            <Table
                                title="Rincian harian"
                                heads={[
                                    "Tanggal",
                                    "Transaksi",
                                    "Penjualan",
                                    "HPP",
                                    "Pengeluaran",
                                    "Laba",
                                ]}
                                rows={report.daily.map((r) => [
                                    day(r.date),
                                    ...amounts(r),
                                ])}
                                empty="Tidak ada data pada periode ini."
                            />
                            <Table
                                title="Per produk"
                                heads={[
                                    "Produk",
                                    "Terjual",
                                    "Penjualan",
                                    "HPP",
                                    "Laba kotor",
                                ]}
                                rows={report.products.map((r) => [
                                    r.name,
                                    r.quantity.toLocaleString("id-ID"),
                                    rupiah(r.revenue),
                                    rupiah(r.cogs),
                                    rupiah(r.revenue - r.cogs),
                                ])}
                                empty="Belum ada produk terjual."
                            />
                        </div>
                    </details>
                </>
            )}
        </section>
    );
}
