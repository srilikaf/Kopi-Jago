import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Banknote,
    Pencil,
    ReceiptText,
    TriangleAlert,
    Wallet,
} from "lucide-react";
import api from "../services/api";
import OutletForm, { StatusBadge } from "../components/OutletForm";
import { outline, primary } from "../components/ui";

const cards = [
    ["Pendapatan harian", Banknote],
    ["Transaksi hari ini", ReceiptText],
    ["Pengeluaran outlet (7 hari)", Wallet],
    ["Peringatan stok", TriangleAlert],
];

export default function OutletDetail() {
    const { id } = useParams();
    const [outlet, setOutlet] = useState(null);
    const [error, setError] = useState("");
    const [editing, setEditing] = useState(false);
    const [version, setVersion] = useState(0);

    useEffect(() => {
        api.get(`/outlets/${id}`)
            .then(({ data }) => setOutlet(data))
            .catch(() => setError("Outlet tidak ditemukan atau gagal dimuat."));
    }, [id, version]);

    const back = (
        <Link to="/outlet" className={outline}>
            <ArrowLeft size={16} aria-hidden="true" /> Kembali ke outlet
        </Link>
    );

    if (error)
        return (
            <div className="space-y-4">
                {back}
                <p role="alert" className="text-danger">
                    {error}
                </p>
            </div>
        );
    if (!outlet) return <p className="text-muted">Memuat...</p>;

    const shift = outlet.shift_start
        ? `${outlet.shift_start.slice(0, 5)} – ${outlet.shift_end.slice(0, 5)} WIB`
        : "-";
    const details = [
        ["Petugas", outlet.staff.map((s) => s.name).join(", ") || "-"],
        ["Jam shift", shift],
        ["ID gerobak", outlet.cart_unit_id || "-"],
        ["Sinkronisasi kasir terakhir", "-"],
    ];

    return (
        <section className="space-y-6">
            {back}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-line bg-surface-muted px-2 py-0.5 font-mono text-xs">
                            {outlet.code}
                        </span>
                        <h1 className="text-2xl font-semibold">
                            {outlet.name}
                        </h1>
                        <StatusBadge status={outlet.status} />
                    </div>
                    <p className="text-muted">
                        {[outlet.route_description, outlet.zone]
                            .filter(Boolean)
                            .join(" · ") || "-"}
                    </p>
                </div>
                <button onClick={() => setEditing(true)} className={primary}>
                    <Pencil size={16} aria-hidden="true" /> Ubah outlet
                </button>
            </div>

            <div className="grid gap-4 xl:grid-cols-5">
                <div className="rounded-xl border border-line bg-surface p-6 xl:col-span-2">
                    <h2 className="border-b border-line pb-3 text-lg font-semibold">
                        Detail unit
                    </h2>
                    <dl className="mt-4 grid grid-cols-2 gap-4">
                        {details.map(([label, value]) => (
                            <div key={label}>
                                <dt className="text-xs text-muted">{label}</dt>
                                <dd className="font-medium">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:col-span-3">
                    {cards.map(([label, Icon]) => (
                        <div
                            key={label}
                            className="rounded-xl border border-line bg-surface p-4"
                        >
                            <div className="flex justify-between text-muted">
                                <p className="text-xs">{label}</p>
                                <Icon
                                    size={16}
                                    aria-hidden="true"
                                    className="text-secondary"
                                />
                            </div>
                            <p className="mt-2 text-lg font-semibold">-</p>
                            <p className="text-xs text-muted">Belum ada data</p>
                        </div>
                    ))}
                </div>
            </div>

            {["Stok outlet", "Penjualan hari ini"].map((title) => (
                <div key={title}>
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <p className="mt-2 rounded-lg border border-line bg-surface p-4 text-muted">
                        Tersedia setelah fitur stok dan kasir dibuat (Tahap 3).
                    </p>
                </div>
            ))}

            {editing && (
                <OutletForm
                    outlet={outlet}
                    onClose={() => setEditing(false)}
                    onSaved={() => {
                        setEditing(false);
                        setVersion((v) => v + 1);
                    }}
                />
            )}
        </section>
    );
}
