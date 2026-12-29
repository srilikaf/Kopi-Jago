import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Printer, Search, ShoppingCart } from "lucide-react";
import api from "../services/api";
import { control, input, outline, primary } from "../components/ui";

const rupiah = (value) => `Rp ${Number(value).toLocaleString("id-ID")}`;
const methods = { cash: "Tunai", qris: "QRIS", debit: "Debit" };

// Kunci unik per transaksi. getRandomValues juga jalan di HTTP biasa (misalnya diakses dari ponsel).
const newKey = () =>
    "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (
            c ^
            (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))
        ).toString(16),
    );

function Receipt({ sale, settings, onClose }) {
    useEffect(() => {
        if (settings.auto_print) window.print();
    }, []);

    return (
        <section className="mx-auto max-w-sm space-y-3">
            <style>{`@media print {
                body * { visibility: hidden; }
                #receipt, #receipt * { visibility: visible; }
                #receipt { position: absolute; left: 0; top: 0; width: 100%; border: 0; }
            }`}</style>
            <p
                role="status"
                className="rounded-lg bg-success-soft p-3 text-success-ink"
            >
                Transaksi tersimpan.
            </p>
            <div
                id="receipt"
                className="rounded-xl border border-line bg-surface p-5"
            >
                <div className="text-center">
                    <p className="font-semibold">{settings.brand_name}</p>
                    {settings.legal_name && (
                        <p className="text-xs text-muted">
                            {settings.legal_name}
                        </p>
                    )}
                    <p className="text-muted">{sale.outlet}</p>
                    {settings.hotline && (
                        <p className="text-xs text-muted">{settings.hotline}</p>
                    )}
                    <p className="font-mono text-xs">{sale.invoice_no}</p>
                    <p className="text-xs text-muted">
                        {new Date(sale.sold_at).toLocaleString("id-ID", {
                            dateStyle: "medium",
                            timeStyle: "short",
                        })}{" "}
                        · {sale.cashier}
                    </p>
                </div>
                <ul className="my-3 space-y-2 border-y border-dashed border-line py-3">
                    {sale.items.map((item) => (
                        <li
                            key={item.name}
                            className="flex justify-between gap-3"
                        >
                            <span>
                                {item.name}
                                <br />
                                <span className="text-muted">
                                    {item.quantity} × {rupiah(item.unit_price)}
                                </span>
                            </span>
                            <span className="whitespace-nowrap">
                                {rupiah(item.subtotal)}
                            </span>
                        </li>
                    ))}
                </ul>
                <dl className="space-y-1 tabular-nums">
                    <div className="flex justify-between font-semibold">
                        <dt>Total</dt>
                        <dd>{rupiah(sale.total)}</dd>
                    </div>
                    <div className="flex justify-between">
                        <dt>{methods[sale.payment_method]}</dt>
                        <dd>{rupiah(sale.amount_paid)}</dd>
                    </div>
                    <div className="flex justify-between">
                        <dt>Kembalian</dt>
                        <dd>{rupiah(sale.change)}</dd>
                    </div>
                </dl>
                <p className="mt-3 text-center text-muted">
                    {settings.receipt_footer}
                </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <button onClick={() => window.print()} className={outline}>
                    <Printer size={16} aria-hidden="true" /> Cetak struk
                </button>
                <button onClick={onClose} className={primary}>
                    Transaksi baru
                </button>
            </div>
        </section>
    );
}

export default function Pos() {
    const [products, setProducts] = useState(null);
    const [settings, setSettings] = useState(null);
    const [cart, setCart] = useState({}); // { idProduk: jumlah }
    const [method, setMethod] = useState("cash");
    const [paid, setPaid] = useState("");
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const [sale, setSale] = useState(null);
    const key = useRef(null);
    const cartRef = useRef(null);

    async function load() {
        try {
            const [menu, config] = await Promise.all([
                api.get("/pos/products"),
                api.get("/pos/settings"),
            ]);
            setProducts(menu.data);
            setSettings(config.data);
            setMethod((current) =>
                config.data.methods.includes(current)
                    ? current
                    : config.data.methods[0],
            );
        } catch (err) {
            setError(err.response?.data?.message || "Gagal memuat menu.");
        }
    }

    useEffect(() => {
        load();
    }, []);

    // Isi transaksi berubah berarti transaksi baru, jadi kuncinya diganti.
    useEffect(() => {
        key.current = null;
    }, [cart, method, paid]);

    if (sale) {
        return (
            <Receipt
                sale={sale}
                settings={settings}
                onClose={() => {
                    setSale(null);
                    setProducts(null);
                    load();
                }}
            />
        );
    }

    const lines = (products ?? [])
        .filter((p) => cart[p.id])
        .map((p) => ({ ...p, quantity: cart[p.id] }));
    const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const count = lines.reduce((sum, l) => sum + l.quantity, 0);
    const change = Number(paid) - total;
    const categories = [...new Set((products ?? []).map((p) => p.category))];
    const shown = (products ?? []).filter(
        (p) =>
            (!category || p.category === category) &&
            p.name.toLowerCase().includes(search.toLowerCase()),
    );
    const canPay =
        settings !== null &&
        lines.length > 0 &&
        (method !== "cash" || (paid !== "" && change >= 0));

    function setQuantity(product, quantity) {
        setError("");
        setCart((current) => {
            const next = { ...current };
            const value = Math.min(quantity, product.stock, 1000);
            if (value > 0) next[product.id] = value;
            else delete next[product.id];
            return next;
        });
    }

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setError("");
        key.current ??= newKey();
        try {
            const { data } = await api.post("/sales", {
                client_key: key.current,
                payment_method: method,
                amount_paid: method === "cash" ? paid : null,
                total,
                items: lines.map((l) => ({
                    product_id: l.id,
                    quantity: l.quantity,
                })),
            });
            setCart({});
            setPaid("");
            setMethod(settings.methods[0]);
            setSale(data);
        } catch (err) {
            if (err.response?.status === 422) {
                setError(Object.values(err.response.data.errors)[0][0]);
                load();
            } else {
                setError(
                    err.response?.data?.message ||
                        "Koneksi bermasalah. Tekan Simpan lagi tanpa mengubah keranjang, transaksi tidak akan tercatat dua kali.",
                );
            }
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="space-y-4 pb-20 lg:pb-0">
            <h1 className="text-2xl font-semibold">Kasir</h1>
            {error && (
                <p
                    role="alert"
                    className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                >
                    {error}
                </p>
            )}

            <div className="grid gap-4 lg:grid-cols-[1fr_22rem] lg:items-start">
                <div className="space-y-3">
                    <label className="relative block">
                        <span className="sr-only">Cari menu</span>
                        <Search
                            size={16}
                            aria-hidden="true"
                            className="absolute left-3 top-3.5 text-muted"
                        />
                        <input
                            type="search"
                            className={`${control} pl-9`}
                            placeholder="Cari menu..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </label>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {["", ...categories].map((c) => (
                            <button
                                key={c}
                                type="button"
                                aria-pressed={category === c}
                                onClick={() => setCategory(c)}
                                className={`whitespace-nowrap ${category === c ? primary : outline}`}
                            >
                                {c || "Semua"}
                            </button>
                        ))}
                    </div>
                    {!products ? (
                        !error && <p className="text-muted">Memuat menu...</p>
                    ) : shown.length === 0 ? (
                        <p className="text-muted">Tidak ada menu yang cocok.</p>
                    ) : (
                        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
                            {shown.map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    disabled={(cart[p.id] ?? 0) >= p.stock}
                                    onClick={() =>
                                        setQuantity(p, (cart[p.id] ?? 0) + 1)
                                    }
                                    className="min-h-24 rounded-xl border border-line bg-surface p-3 text-left hover:bg-accent disabled:opacity-50"
                                >
                                    <span className="block font-medium">
                                        {p.name}
                                    </span>
                                    <span className="block font-semibold text-primary">
                                        {rupiah(p.price)}
                                    </span>
                                    <span
                                        className={`block text-xs ${p.stock ? "text-muted" : "text-danger"}`}
                                    >
                                        {p.stock
                                            ? `Stok ${p.stock} cup`
                                            : "Habis"}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <form
                    ref={cartRef}
                    onSubmit={submit}
                    className="scroll-mt-4 space-y-3 rounded-xl border border-line bg-surface p-4"
                >
                    <h2 className="text-lg font-semibold">Keranjang</h2>
                    {lines.length === 0 && (
                        <p className="text-muted">Pilih menu untuk mulai.</p>
                    )}
                    <ul className="divide-y divide-line">
                        {lines.map((l) => (
                            <li key={l.id} className="py-2">
                                <div className="flex justify-between gap-2">
                                    <span className="font-medium">
                                        {l.name}
                                    </span>
                                    <span className="whitespace-nowrap">
                                        {rupiah(l.price * l.quantity)}
                                    </span>
                                </div>
                                <div className="mt-1 flex items-center gap-2">
                                    <button
                                        type="button"
                                        aria-label={`Kurangi ${l.name}`}
                                        className={outline}
                                        onClick={() =>
                                            setQuantity(l, l.quantity - 1)
                                        }
                                    >
                                        <Minus size={16} aria-hidden="true" />
                                    </button>
                                    <span className="w-8 text-center tabular-nums">
                                        {l.quantity}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label={`Tambah ${l.name}`}
                                        className={outline}
                                        disabled={l.quantity >= l.stock}
                                        onClick={() =>
                                            setQuantity(l, l.quantity + 1)
                                        }
                                    >
                                        <Plus size={16} aria-hidden="true" />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold">
                        <span>Total</span>
                        <span className="tabular-nums">{rupiah(total)}</span>
                    </div>

                    <div
                        role="group"
                        aria-label="Metode pembayaran"
                        className="grid grid-cols-3 gap-2"
                    >
                        {Object.entries(methods)
                            .filter(([value]) =>
                                settings?.methods.includes(value),
                            )
                            .map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={method === value}
                                    onClick={() => setMethod(value)}
                                    className={
                                        method === value ? primary : outline
                                    }
                                >
                                    {label}
                                </button>
                            ))}
                    </div>

                    {method === "cash" ? (
                        <>
                            <label className="block">
                                Uang dibayar (Rp)
                                <input
                                    className={input}
                                    type="number"
                                    inputMode="numeric"
                                    min="0"
                                    step="1"
                                    value={paid}
                                    onChange={(e) => setPaid(e.target.value)}
                                />
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    className={outline}
                                    onClick={() => setPaid(String(total))}
                                >
                                    Uang pas
                                </button>
                                {[20000, 50000, 100000].map((v) => (
                                    <button
                                        key={v}
                                        type="button"
                                        className={outline}
                                        onClick={() => setPaid(String(v))}
                                    >
                                        {rupiah(v)}
                                    </button>
                                ))}
                            </div>
                            {paid !== "" && lines.length > 0 && (
                                <p
                                    className={
                                        change < 0
                                            ? "text-danger"
                                            : "font-semibold"
                                    }
                                >
                                    {change < 0
                                        ? `Kurang ${rupiah(-change)}`
                                        : `Kembalian ${rupiah(change)}`}
                                </p>
                            )}
                        </>
                    ) : (
                        <p className="text-muted">
                            Pastikan pembayaran {methods[method]} sudah diterima
                            sebelum menyimpan.
                            {method === "qris" && settings?.qris_nmid && (
                                <span className="block font-mono text-xs">
                                    NMID {settings.qris_nmid}
                                </span>
                            )}
                        </p>
                    )}

                    <button
                        disabled={!canPay || saving}
                        className={`${primary} w-full`}
                    >
                        {saving ? "Menyimpan..." : "Simpan transaksi"}
                    </button>
                </form>
            </div>

            {lines.length > 0 && (
                <div className="fixed inset-x-0 bottom-0 border-t border-line bg-surface p-3 lg:hidden">
                    <button
                        type="button"
                        className={`${primary} w-full`}
                        onClick={() =>
                            cartRef.current.scrollIntoView({
                                behavior: "smooth",
                            })
                        }
                    >
                        <ShoppingCart size={16} aria-hidden="true" /> {count}{" "}
                        item · {rupiah(total)}
                    </button>
                </div>
            )}
        </section>
    );
}
