import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Search } from "lucide-react";
import api from "../services/api";
import OutletForm, { StatusBadge, statuses } from "../components/OutletForm";
import { control, outline, primary } from "../components/ui";

export default function Outlets() {
    const [result, setResult] = useState(null);
    const [filter, setFilter] = useState({
        search: "",
        status: "",
        zone: "",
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
                const { data } = await api.get("/outlets", { params: filter });
                if (!cancelled) {
                    setResult(data);
                    setError("");
                }
            } catch {
                if (!cancelled) setError("Gagal memuat data outlet.");
            }
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [filter, version]);

    return (
        <section className="space-y-6">
            <p className="text-muted">
                Operasional › <span className="text-ink">Kelola outlet</span>
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">Kelola outlet</h1>
                    <p className="text-muted">
                        Kelola gerobak kopi, petugas, rute, dan status
                        operasional.
                    </p>
                </div>
                <button onClick={() => setEditing(null)} className={primary}>
                    <Plus size={18} aria-hidden="true" /> Tambah outlet
                </button>
            </div>

            <div className="flex flex-col gap-2 md:flex-row md:items-center">
                <label className="relative md:w-80">
                    <span className="sr-only">Cari outlet</span>
                    <Search
                        size={16}
                        aria-hidden="true"
                        className="absolute left-3 top-3.5 text-muted"
                    />
                    <input
                        type="search"
                        className={`${control} pl-9`}
                        placeholder="Cari kode, nama, atau petugas..."
                        value={filter.search}
                        onChange={update("search")}
                    />
                </label>
                <select
                    aria-label="Status"
                    className={`${control} md:w-44`}
                    value={filter.status}
                    onChange={update("status")}
                >
                    <option value="">Semua status</option>
                    {Object.entries(statuses).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                <select
                    aria-label="Zona"
                    className={`${control} md:w-44`}
                    value={filter.zone}
                    onChange={update("zone")}
                >
                    <option value="">Semua zona</option>
                    {result?.zones.map((zone) => (
                        <option key={zone}>{zone}</option>
                    ))}
                </select>
                {result && (
                    <p className="text-muted md:ml-auto">
                        Total armada:{" "}
                        <span className="font-medium text-ink">
                            {result.fleet} unit
                        </span>
                    </p>
                )}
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
                <div className="overflow-hidden rounded-xl border border-line bg-surface">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left tabular-nums">
                            <thead className="bg-surface-muted text-xs">
                                <tr>
                                    {[
                                        "Kode outlet",
                                        "Nama outlet",
                                        "Petugas",
                                        "Rute operasional / lokasi",
                                        "Pendapatan harian",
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
                                {result.data.map((outlet) => (
                                    <tr key={outlet.id}>
                                        <td className="whitespace-nowrap px-4 py-2 font-mono text-xs">
                                            {outlet.code}
                                        </td>
                                        <td className="px-4 py-2 font-medium">
                                            {outlet.name}
                                        </td>
                                        <td className="px-4 py-2 text-muted">
                                            {outlet.staff
                                                .map((s) => s.name)
                                                .join(", ") || "-"}
                                        </td>
                                        <td className="px-4 py-2 text-muted">
                                            {outlet.route_description || "-"}
                                        </td>
                                        <td className="px-4 py-2 text-muted">
                                            -
                                        </td>
                                        <td className="px-4 py-2">
                                            <StatusBadge
                                                status={outlet.status}
                                            />
                                        </td>
                                        <td className="px-4 py-2">
                                            <div className="flex gap-2">
                                                <Link
                                                    to={`/outlet/${outlet.id}`}
                                                    className={outline}
                                                >
                                                    Detail
                                                </Link>
                                                <button
                                                    onClick={() =>
                                                        setEditing(outlet)
                                                    }
                                                    aria-label={`Ubah ${outlet.name}`}
                                                    className={outline}
                                                >
                                                    <Pencil
                                                        size={16}
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {result.data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            className="px-4 py-6 text-muted"
                                        >
                                            Belum ada outlet yang cocok.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2">
                        <p className="text-muted">
                            Menampilkan {result.from ?? 0}–{result.to ?? 0} dari{" "}
                            {result.total} outlet
                        </p>
                        <div className="flex gap-2">
                            <button
                                className={outline}
                                disabled={filter.page <= 1}
                                onClick={() => goTo(filter.page - 1)}
                            >
                                Sebelumnya
                            </button>
                            <span className="self-center">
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
                    </div>
                </div>
            )}

            {editing !== undefined && (
                <OutletForm
                    outlet={editing}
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
