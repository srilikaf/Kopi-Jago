import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { input, outline, primary } from "../components/ui";

const empty = { code: "", name: "", route_description: "", active: true };

function OutletForm({ outlet, onClose, onSaved }) {
    const dialog = useRef(null);
    const [form, setForm] = useState({
        ...outlet,
        route_description: outlet.route_description ?? "",
    });
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!dialog.current.open) dialog.current.showModal();
    }, []);

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        setMessage("");
        try {
            if (outlet.id) await api.put(`/outlets/${outlet.id}`, form);
            else await api.post("/outlets", form);
            onSaved();
        } catch (err) {
            if (err.response?.status === 422)
                setErrors(err.response.data.errors);
            else
                setMessage(
                    "Gagal menyimpan. Muat ulang halaman lalu coba lagi.",
                );
            setSaving(false);
        }
    }

    const field = (name, label, props) => (
        <label className="block">
            {label}
            <input
                className={input}
                name={name}
                value={form[name]}
                onChange={change}
                {...props}
            />
            {errors[name] && (
                <span role="alert" className="mt-1 block text-danger">
                    {errors[name][0]}
                </span>
            )}
        </label>
    );

    return (
        <dialog
            ref={dialog}
            onClose={onClose}
            aria-labelledby="outlet-form-title"
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-surface p-6 shadow-sm backdrop:bg-black/40"
        >
            <form onSubmit={submit} className="space-y-4">
                <h2 id="outlet-form-title" className="text-lg font-semibold">
                    {outlet.id ? "Edit outlet" : "Add outlet"}
                </h2>
                {message && (
                    <p
                        role="alert"
                        className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                    >
                        {message}
                    </p>
                )}
                {field("code", "Kode", {
                    required: true,
                    maxLength: 20,
                    placeholder: "OTL-002",
                    autoFocus: true,
                })}
                {field("name", "Nama outlet", {
                    required: true,
                    maxLength: 100,
                })}
                {field("route_description", "Lokasi / rute", {
                    maxLength: 255,
                })}
                <label className="flex min-h-11 items-center gap-2">
                    <input
                        type="checkbox"
                        checked={form.active}
                        onChange={(e) =>
                            setForm({ ...form, active: e.target.checked })
                        }
                    />
                    Outlet aktif
                </label>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={outline}>
                        Cancel
                    </button>
                    <button disabled={saving} className={primary}>
                        {saving ? "Menyimpan..." : "Save outlet"}
                    </button>
                </div>
            </form>
        </dialog>
    );
}

export default function Outlets() {
    const [result, setResult] = useState(null);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [error, setError] = useState("");
    const [editing, setEditing] = useState(null);

    const reload = () => setVersion((v) => v + 1);

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const { data } = await api.get("/outlets", {
                    params: { search, page },
                });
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
    }, [search, page, version]);

    async function toggle(outlet) {
        if (outlet.active && !window.confirm(`Nonaktifkan ${outlet.name}?`))
            return;
        try {
            await api.put(`/outlets/${outlet.id}`, {
                ...outlet,
                active: !outlet.active,
            });
            reload();
        } catch {
            setError("Gagal mengubah status outlet.");
        }
    }

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold">Outlets</h1>
                <button onClick={() => setEditing(empty)} className={primary}>
                    Add outlet
                </button>
            </div>

            <label className="block max-w-sm">
                <span className="sr-only">Cari outlet</span>
                <input
                    type="search"
                    className={input}
                    placeholder="Cari kode atau nama"
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                    }}
                />
            </label>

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
            ) : result.data.length === 0 ? (
                <p className="rounded-xl border border-line bg-surface p-6 text-muted">
                    Belum ada outlet yang cocok.
                </p>
            ) : (
                <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                    <table className="w-full min-w-[640px] text-left">
                        <thead className="bg-accent text-xs text-muted">
                            <tr>
                                {[
                                    "Kode",
                                    "Nama",
                                    "Lokasi / rute",
                                    "Petugas",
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
                                    <td className="px-4 py-2 font-mono text-xs">
                                        {outlet.code}
                                    </td>
                                    <td className="px-4 py-2 font-medium">
                                        {outlet.name}
                                    </td>
                                    <td className="px-4 py-2 text-muted">
                                        {outlet.route_description || "-"}
                                    </td>
                                    <td className="px-4 py-2">
                                        {outlet.users
                                            .map((u) => u.name)
                                            .join(", ") || "-"}
                                    </td>
                                    <td className="px-4 py-2">
                                        <span
                                            className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${outlet.active ? "bg-success-soft text-success-ink" : "bg-surface-muted text-muted"}`}
                                        >
                                            {outlet.active
                                                ? "Aktif"
                                                : "Nonaktif"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2">
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() =>
                                                    setEditing(outlet)
                                                }
                                                className={outline}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => toggle(outlet)}
                                                className={outline}
                                            >
                                                {outlet.active
                                                    ? "Nonaktifkan"
                                                    : "Aktifkan"}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {result && result.last_page > 1 && (
                <div className="flex items-center justify-end gap-3">
                    <button
                        className={outline}
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                    >
                        Previous
                    </button>
                    <span>
                        {result.current_page} / {result.last_page}
                    </span>
                    <button
                        className={outline}
                        disabled={page >= result.last_page}
                        onClick={() => setPage(page + 1)}
                    >
                        Next
                    </button>
                </div>
            )}

            {editing && (
                <OutletForm
                    outlet={editing}
                    onClose={() => setEditing(null)}
                    onSaved={() => {
                        setEditing(null);
                        reload();
                    }}
                />
            )}
        </section>
    );
}
