import { useEffect, useRef, useState } from "react";
import { Pencil, Plus, Search, Tags, Trash2 } from "lucide-react";
import api from "../services/api";
import { control, input, outline, primary } from "../components/ui";

const rupiah = (value) => `Rp ${Number(value).toLocaleString("id-ID")}`;

const code = (id) => `PRD-${String(id).padStart(2, "0")}`;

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

function ProductForm({ product, categories, onClose, onSaved }) {
    const [form, setForm] = useState({
        name: product?.name ?? "",
        category_id: product?.category_id ?? "",
        price: product ? Number(product.price) : "",
        unit_cost: product ? Number(product.unit_cost) : "",
        active: product?.active ?? true,
    });
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const margin =
        form.price !== "" && form.unit_cost !== ""
            ? form.price - form.unit_cost
            : null;

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setMessage("");
        try {
            if (product) await api.put(`/products/${product.id}`, form);
            else await api.post("/products", form);
            onSaved();
        } catch (err) {
            setMessage(failure(err));
            setSaving(false);
        }
    }

    const money = (name, label) => (
        <label className="block">
            {label}
            <input
                className={input}
                type="number"
                name={name}
                min="0"
                step="1"
                required
                value={form[name]}
                onChange={change}
            />
        </label>
    );

    return (
        <Modal
            title={product ? "Ubah produk" : "Tambah produk"}
            onClose={onClose}
        >
            <form onSubmit={submit} className="space-y-4">
                {message && (
                    <p
                        role="alert"
                        className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                    >
                        {message}
                    </p>
                )}
                <label className="block">
                    Nama produk
                    <input
                        className={input}
                        name="name"
                        required
                        maxLength="100"
                        autoFocus
                        value={form.name}
                        onChange={change}
                    />
                </label>
                <label className="block">
                    Kategori
                    <select
                        className={input}
                        name="category_id"
                        required
                        value={form.category_id}
                        onChange={change}
                    >
                        <option value="">Pilih kategori</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </label>
                <div className="grid grid-cols-2 gap-4">
                    {money("price", "Harga jual (Rp)")}
                    {money("unit_cost", "Biaya pokok (Rp)")}
                </div>
                {margin !== null && (
                    <p className={margin < 0 ? "text-danger" : "text-muted"}>
                        Margin per unit: {rupiah(margin)}
                        {margin < 0 && " (harga jual di bawah biaya pokok)"}
                    </p>
                )}
                <label className="flex min-h-11 items-center gap-2">
                    <input
                        type="checkbox"
                        className="h-4 w-4 accent-primary"
                        checked={form.active}
                        onChange={(e) =>
                            setForm({ ...form, active: e.target.checked })
                        }
                    />
                    Produk aktif (bisa dijual)
                </label>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={outline}>
                        Batal
                    </button>
                    <button disabled={saving} className={primary}>
                        {saving ? "Menyimpan..." : "Simpan produk"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

function Categories({ categories, onClose, onChanged }) {
    const [name, setName] = useState("");
    const [editing, setEditing] = useState(null);
    const [message, setMessage] = useState("");

    async function run(action) {
        setMessage("");
        try {
            await action();
            setName("");
            setEditing(null);
            onChanged();
        } catch (err) {
            setMessage(failure(err));
        }
    }

    function submit(e) {
        e.preventDefault();
        run(() =>
            editing
                ? api.put(`/categories/${editing}`, { name })
                : api.post("/categories", { name }),
        );
    }

    return (
        <Modal title="Kelola kategori" onClose={onClose}>
            {message && (
                <p
                    role="alert"
                    className="mb-3 rounded-lg bg-danger-soft p-3 text-danger-ink"
                >
                    {message}
                </p>
            )}
            <form onSubmit={submit} className="flex gap-2">
                <input
                    aria-label="Nama kategori"
                    className={control}
                    placeholder="Nama kategori"
                    required
                    maxLength="50"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
                <button className={primary}>
                    {editing ? "Simpan" : "Tambah"}
                </button>
            </form>
            <ul className="my-4 divide-y divide-line">
                {categories.map((c) => (
                    <li key={c.id} className="flex items-center gap-2 py-1">
                        <span className="flex-1">
                            {c.name}{" "}
                            <span className="text-muted">
                                ({c.products_count} produk)
                            </span>
                        </span>
                        <button
                            aria-label={`Ubah ${c.name}`}
                            className={outline}
                            onClick={() => {
                                setEditing(c.id);
                                setName(c.name);
                            }}
                        >
                            <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                            aria-label={`Hapus ${c.name}`}
                            className={outline}
                            disabled={c.products_count > 0}
                            onClick={() =>
                                window.confirm(`Hapus kategori ${c.name}?`) &&
                                run(() => api.delete(`/categories/${c.id}`))
                            }
                        >
                            <Trash2 size={16} aria-hidden="true" />
                        </button>
                    </li>
                ))}
                {categories.length === 0 && (
                    <li className="py-2 text-muted">Belum ada kategori.</li>
                )}
            </ul>
            <div className="flex justify-end">
                <button type="button" onClick={onClose} className={outline}>
                    Tutup
                </button>
            </div>
        </Modal>
    );
}

export default function Products() {
    const [result, setResult] = useState(null);
    const [filter, setFilter] = useState({
        search: "",
        category: "",
        status: "",
        page: 1,
    });
    const [version, setVersion] = useState(0);
    const [error, setError] = useState("");
    const [editing, setEditing] = useState(undefined);
    const [managing, setManaging] = useState(false);

    const update = (name) => (e) =>
        setFilter({ ...filter, [name]: e.target.value, page: 1 });
    const goTo = (page) => setFilter({ ...filter, page });
    const reload = () => setVersion((v) => v + 1);

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const { data } = await api.get("/products", { params: filter });
                if (!cancelled) {
                    setResult(data);
                    setError("");
                }
            } catch {
                if (!cancelled) setError("Gagal memuat data produk.");
            }
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [filter, version]);

    // Setiap produk punya satu kategori, jadi jumlahnya sama dengan isi katalog.
    const catalog = result?.categories.reduce(
        (sum, c) => sum + c.products_count,
        0,
    );

    return (
        <section className="space-y-6">
            <p className="text-muted">
                Operasional › <span className="text-ink">Kelola produk</span>
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">Kelola produk</h1>
                    <p className="text-muted">
                        Kelola harga menu, biaya pokok, dan ketersediaan di
                        semua outlet.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setManaging(true)}
                        disabled={!result}
                        className={outline}
                    >
                        <Tags size={18} aria-hidden="true" /> Kategori
                    </button>
                    <button
                        onClick={() => setEditing(null)}
                        disabled={!result?.categories.length}
                        className={primary}
                    >
                        <Plus size={18} aria-hidden="true" /> Tambah produk
                    </button>
                </div>
            </div>

            {result && !result.categories.length && (
                <p className="rounded-lg bg-warning-soft p-3 text-warning-ink">
                    Buat kategori dulu lewat tombol Kategori.
                </p>
            )}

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
                <select
                    aria-label="Kategori"
                    className={`${control} lg:w-44`}
                    value={filter.category}
                    onChange={update("category")}
                >
                    <option value="">Semua kategori</option>
                    {result?.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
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
                    <option value="1">Aktif</option>
                    <option value="0">Nonaktif</option>
                </select>
                {result && (
                    <p className="self-center text-muted lg:ml-auto">
                        Isi katalog:{" "}
                        <span className="font-medium text-ink">
                            {catalog} produk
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
                        <table className="w-full min-w-[800px] text-left tabular-nums">
                            <thead className="bg-surface-muted text-xs">
                                <tr>
                                    <th className="px-4 py-3 font-medium">
                                        Nama produk
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Kategori
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Harga jual
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Biaya pokok
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Stok tersedia
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {result.data.map((p) => (
                                    <tr key={p.id}>
                                        <td className="px-4 py-2">
                                            <span className="mr-2 whitespace-nowrap font-mono text-xs text-muted">
                                                {code(p.id)}
                                            </span>
                                            <span className="font-medium">
                                                {p.name}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2 text-muted">
                                            {p.category.name}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-2 text-right font-medium">
                                            {rupiah(p.price)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-2 text-right text-muted">
                                            {rupiah(p.unit_cost)}
                                        </td>
                                        <td className="px-4 py-2">
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${p.active ? "bg-success-soft text-success-ink" : "bg-surface-muted text-muted"}`}
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="h-1.5 w-1.5 rounded-full bg-current"
                                                />
                                                {p.active
                                                    ? "Aktif"
                                                    : "Nonaktif"}
                                            </span>
                                        </td>
                                        <td
                                            className={`whitespace-nowrap px-4 py-2 text-right ${Number(p.stock) ? "" : "text-danger"}`}
                                        >
                                            {Number(p.stock ?? 0)} cup
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            <button
                                                onClick={() => setEditing(p)}
                                                aria-label={`Ubah ${p.name}`}
                                                className={outline}
                                            >
                                                <Pencil
                                                    size={16}
                                                    aria-hidden="true"
                                                />{" "}
                                                Ubah
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {result.data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            className="px-4 py-6 text-muted"
                                        >
                                            Belum ada produk yang cocok.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2">
                        <p className="text-muted">
                            Menampilkan {result.from ?? 0}–{result.to ?? 0} dari{" "}
                            {result.total} produk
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
            )}

            {editing !== undefined && (
                <ProductForm
                    product={editing}
                    categories={result.categories}
                    onClose={() => setEditing(undefined)}
                    onSaved={() => {
                        setEditing(undefined);
                        reload();
                    }}
                />
            )}
            {managing && (
                <Categories
                    categories={result.categories}
                    onClose={() => setManaging(false)}
                    onChanged={reload}
                />
            )}
        </section>
    );
}
