import { useEffect, useRef, useState } from "react";
import { Download, Search, SlidersHorizontal } from "lucide-react";
import api from "../services/api";
import { control, input, outline, primary } from "../components/ui";

const types = {
    initial: "Stok awal",
    in: "Stok masuk",
    out: "Stok keluar",
    adjustment: "Penyesuaian",
    sale: "Penjualan",
    cancel: "Pembatalan",
};

function Status({ row }) {
    const [label, style] =
        Number(row.quantity) === 0
            ? ["Habis", "bg-danger-soft text-danger-ink"]
            : Number(row.quantity) <= Number(row.minimum_stock)
              ? ["Menipis", "bg-warning-soft text-warning-ink"]
              : ["Tersedia", "bg-success-soft text-success-ink"];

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

function StockForm({ initial, outlets, products, onClose, onSaved }) {
    const dialog = useRef(null);
    const [form, setForm] = useState({
        outlet_id: "",
        product_id: "",
        quantity: "",
        note: "",
        ...initial,
    });
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!dialog.current.open) dialog.current.showModal();
    }, []);

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const isMinimum = form.type === "minimum";
    const noteRequired = form.type === "out" || form.type === "adjustment";

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setMessage("");
        const target = {
            outlet_id: form.outlet_id,
            product_id: form.product_id,
        };
        try {
            if (isMinimum)
                await api.put("/stocks/minimum", {
                    ...target,
                    minimum_stock: form.quantity,
                });
            else
                await api.post("/stocks/movements", {
                    ...target,
                    type: form.type,
                    quantity: form.quantity,
                    note: form.note,
                });
            onSaved();
        } catch (err) {
            setMessage(
                err.response?.status === 422
                    ? Object.values(err.response.data.errors)[0][0]
                    : "Gagal menyimpan. Muat ulang halaman lalu coba lagi.",
            );
            setSaving(false);
        }
    }

    const select = (name, label, children) => (
        <label className="block">
            {label}
            <select
                className={input}
                name={name}
                required
                value={form[name]}
                onChange={change}
            >
                {children}
            </select>
        </label>
    );

    const quantityLabel = isMinimum
        ? "Batas minimum (cup)"
        : form.type === "adjustment"
          ? "Jumlah hasil hitung fisik (cup)"
          : "Jumlah (cup)";

    return (
        <dialog
            ref={dialog}
            onClose={onClose}
            aria-label="Catat stok"
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-surface p-6 shadow-sm backdrop:bg-black/40"
        >
            <form onSubmit={submit} className="space-y-4">
                <h2 className="text-lg font-semibold">Catat stok</h2>
                {message && (
                    <p
                        role="alert"
                        className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                    >
                        {message}
                    </p>
                )}
                {select("outlet_id", "Outlet", [
                    <option key="" value="">
                        Pilih outlet
                    </option>,
                    ...outlets.map((o) => (
                        <option key={o.id} value={o.id}>
                            {o.code} - {o.name}
                        </option>
                    )),
                ])}
                {select("product_id", "Produk", [
                    <option key="" value="">
                        Pilih produk
                    </option>,
                    ...products.map((p) => (
                        <option key={p.id} value={p.id}>
                            {p.name}
                        </option>
                    )),
                ])}
                {select(
                    "type",
                    "Jenis",
                    ["initial", "in", "out", "adjustment", "minimum"].map(
                        (t) => (
                            <option key={t} value={t}>
                                {t === "minimum"
                                    ? "Atur stok minimum"
                                    : types[t]}
                            </option>
                        ),
                    ),
                )}
                <label className="block">
                    {quantityLabel}
                    <input
                        className={input}
                        type="number"
                        name="quantity"
                        required
                        max="100000"
                        step="1"
                        min={form.type === "in" || form.type === "out" ? 1 : 0}
                        value={form.quantity}
                        onChange={change}
                    />
                </label>
                {!isMinimum && (
                    <label className="block">
                        Keterangan{noteRequired ? "" : " (opsional)"}
                        <input
                            className={input}
                            name="note"
                            maxLength="255"
                            required={noteRequired}
                            value={form.note}
                            onChange={change}
                        />
                    </label>
                )}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={outline}>
                        Batal
                    </button>
                    <button disabled={saving} className={primary}>
                        {saving ? "Menyimpan..." : "Simpan"}
                    </button>
                </div>
            </form>
        </dialog>
    );
}

function Pager({ result, onPage }) {
    if (result.last_page <= 1) return null;

    return (
        <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-2">
            <button
                className={outline}
                disabled={result.current_page <= 1}
                onClick={() => onPage(result.current_page - 1)}
            >
                Sebelumnya
            </button>
            <span>
                {result.current_page} / {result.last_page}
            </span>
            <button
                className={outline}
                disabled={result.current_page >= result.last_page}
                onClick={() => onPage(result.current_page + 1)}
            >
                Berikutnya
            </button>
        </div>
    );
}

function Table({ title, note, headers, pager, children }) {
    return (
        <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mb-2 text-muted">{note}</p>
            <div className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px] text-left tabular-nums">
                        <thead className="bg-surface-muted text-xs">
                            <tr>
                                {headers.map((h) => (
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
                            {children}
                        </tbody>
                    </table>
                </div>
                {pager}
            </div>
        </div>
    );
}

export default function Stock({ isAdmin }) {
    const [filter, setFilter] = useState({
        outlet_id: "",
        status: "",
        search: "",
        page: 1,
    });
    const [historyPage, setHistoryPage] = useState(1);
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState(null);
    const [version, setVersion] = useState(0);
    const [error, setError] = useState("");
    const [editing, setEditing] = useState(null);

    const update = (name) => (e) => {
        setFilter({ ...filter, [name]: e.target.value, page: 1 });
        if (name === "outlet_id") setHistoryPage(1);
    };

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const [stocks, movements] = await Promise.all([
                    api.get("/stocks", { params: filter }),
                    api.get("/stocks/movements", {
                        params: {
                            outlet_id: filter.outlet_id,
                            page: historyPage,
                        },
                    }),
                ]);
                if (!cancelled) {
                    setResult(stocks.data);
                    setHistory(movements.data);
                    setError("");
                }
            } catch (err) {
                if (!cancelled)
                    setError(
                        err.response?.data?.message ||
                            "Gagal memuat data stok.",
                    );
            }
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [filter, historyPage, version]);

    const open = (type, row) =>
        setEditing({
            type,
            outlet_id: row?.outlet_id ?? filter.outlet_id,
            product_id: row?.product_id ?? "",
        });

    return (
        <section className="space-y-6">
            <p className="text-muted">
                Operasional ›{" "}
                <span className="text-ink">
                    {isAdmin ? "Kelola stok" : "Stok outlet"}
                </span>
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">
                        {isAdmin ? "Kelola stok" : "Stok outlet"}
                    </h1>
                    <p className="text-muted">
                        Pantau jumlah stok, batas minimum, barang masuk, dan
                        riwayat perubahan per outlet.
                    </p>
                </div>
                {isAdmin && (
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => open("in")}
                            disabled={!result}
                            className={outline}
                        >
                            <Download size={18} aria-hidden="true" /> Stok masuk
                        </button>
                        <button
                            onClick={() => open("adjustment")}
                            disabled={!result}
                            className={primary}
                        >
                            <SlidersHorizontal size={18} aria-hidden="true" />{" "}
                            Sesuaikan stok
                        </button>
                    </div>
                )}
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:flex">
                <label className="relative sm:col-span-2 lg:w-80">
                    <span className="sr-only">Cari produk</span>
                    <Search
                        size={16}
                        aria-hidden="true"
                        className="absolute left-3 top-3.5 text-muted"
                    />
                    <input
                        type="search"
                        className={`${control} pl-9`}
                        placeholder="Cari nama produk..."
                        value={filter.search}
                        onChange={update("search")}
                    />
                </label>
                {isAdmin && (
                    <select
                        aria-label="Outlet"
                        className={`${control} lg:w-52`}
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
                    aria-label="Status stok"
                    className={`${control} lg:w-48`}
                    value={filter.status}
                    onChange={update("status")}
                >
                    <option value="">Semua status stok</option>
                    <option value="available">Tersedia</option>
                    <option value="low">Menipis</option>
                    <option value="empty">Habis</option>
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
                <>
                    <Table
                        title="Stok per outlet"
                        note="Jumlah saat ini, beserta total masuk dan keluar selama 7 hari."
                        headers={[
                            "Produk",
                            "Outlet",
                            "Stok saat ini",
                            "Stok minimum",
                            "Masuk",
                            "Keluar",
                            "Status",
                            ...(isAdmin ? ["Aksi"] : []),
                        ]}
                        pager={
                            <Pager
                                result={result}
                                onPage={(page) =>
                                    setFilter({ ...filter, page })
                                }
                            />
                        }
                    >
                        {result.data.map((row) => (
                            <tr key={`${row.outlet_id}-${row.product_id}`}>
                                <td className="px-4 py-2 font-medium">
                                    {row.product_name}
                                </td>
                                <td className="px-4 py-2 text-muted">
                                    {row.code} {row.outlet_name}
                                </td>
                                <td
                                    className={`whitespace-nowrap px-4 py-2 font-medium ${Number(row.quantity) === 0 ? "text-danger" : ""}`}
                                >
                                    {row.quantity} cup
                                </td>
                                <td className="whitespace-nowrap px-4 py-2 text-muted">
                                    {row.minimum_stock} cup
                                </td>
                                <td className="px-4 py-2 text-success">
                                    +{row.incoming}
                                </td>
                                <td className="px-4 py-2 text-muted">
                                    -{row.outgoing}
                                </td>
                                <td className="px-4 py-2">
                                    <Status row={row} />
                                </td>
                                {isAdmin && (
                                    <td className="px-4 py-2">
                                        <button
                                            className={outline}
                                            onClick={() =>
                                                open("adjustment", row)
                                            }
                                            aria-label={`Sesuaikan ${row.product_name} di ${row.outlet_name}`}
                                        >
                                            Sesuaikan
                                        </button>
                                    </td>
                                )}
                            </tr>
                        ))}
                        {result.data.length === 0 && (
                            <tr>
                                <td
                                    colSpan="8"
                                    className="px-4 py-6 text-muted"
                                >
                                    Belum ada stok yang cocok.
                                </td>
                            </tr>
                        )}
                    </Table>

                    <Table
                        title="Riwayat perubahan stok"
                        note="Catatan stok masuk, keluar, penjualan, dan penyesuaian."
                        headers={[
                            "Waktu",
                            "Outlet",
                            "Produk",
                            "Jenis",
                            "Perubahan",
                            "Keterangan",
                            "Dicatat oleh",
                        ]}
                        pager={
                            <Pager result={history} onPage={setHistoryPage} />
                        }
                    >
                        {history.data.map((m) => (
                            <tr key={m.id}>
                                <td className="whitespace-nowrap px-4 py-3 text-muted">
                                    {new Date(m.created_at).toLocaleString(
                                        "id-ID",
                                        {
                                            dateStyle: "medium",
                                            timeStyle: "short",
                                        },
                                    )}
                                </td>
                                <td className="px-4 py-3">
                                    {m.outlet.code} {m.outlet.name}
                                </td>
                                <td className="px-4 py-3 font-medium">
                                    {m.product.name}
                                </td>
                                <td className="px-4 py-3">{types[m.type]}</td>
                                <td
                                    className={`whitespace-nowrap px-4 py-3 font-medium ${m.quantity < 0 ? "text-danger" : "text-success"}`}
                                >
                                    {m.quantity > 0 ? "+" : ""}
                                    {m.quantity} cup
                                </td>
                                <td className="px-4 py-3 text-muted">
                                    {m.reference || "—"}
                                </td>
                                <td className="px-4 py-3 text-muted">
                                    {m.user.name}
                                </td>
                            </tr>
                        ))}
                        {history.data.length === 0 && (
                            <tr>
                                <td
                                    colSpan="7"
                                    className="px-4 py-6 text-muted"
                                >
                                    Belum ada riwayat.
                                </td>
                            </tr>
                        )}
                    </Table>
                </>
            )}

            {editing && (
                <StockForm
                    initial={editing}
                    outlets={result.outlets}
                    products={result.products}
                    onClose={() => setEditing(null)}
                    onSaved={() => {
                        setEditing(null);
                        setVersion((v) => v + 1);
                    }}
                />
            )}
        </section>
    );
}
