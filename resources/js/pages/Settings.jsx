import { useEffect, useState } from "react";
import {
    BellRing,
    Building2,
    Check,
    CreditCard,
    ReceiptText,
} from "lucide-react";
import api from "../services/api";
import { input, outline, primary } from "../components/ui";

const card = "rounded-xl border border-line bg-surface p-4 sm:p-6";

function Card({ title, note, icon: Icon, children }) {
    return (
        <div className={card}>
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
                <div>
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <p className="text-muted">{note}</p>
                </div>
                <span className="rounded-lg bg-accent p-2 text-primary">
                    <Icon size={16} aria-hidden="true" />
                </span>
            </div>
            <div className="mt-4">{children}</div>
        </div>
    );
}

function Toggle({ title, note, checked, onChange, disabled }) {
    return (
        <label
            className={`flex min-h-14 items-center justify-between gap-3 border-b border-line py-2 last:border-0 ${disabled ? "opacity-50" : "cursor-pointer"}`}
        >
            <span>
                <span className="block font-medium">{title}</span>
                <span className="block text-xs text-muted">{note}</span>
            </span>
            <input
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-primary"
                checked={checked}
                onChange={onChange}
                disabled={disabled}
            />
        </label>
    );
}

export default function Settings() {
    const [saved, setSaved] = useState(null);
    const [form, setForm] = useState(null);
    const [message, setMessage] = useState(null); // { ok, text }
    const [busy, setBusy] = useState(false);

    function apply(data) {
        // Kolom kosong dikirim server sebagai null.
        const clean = Object.fromEntries(
            Object.entries(data).map(([k, v]) => [k, v ?? ""]),
        );
        setSaved(clean);
        setForm(clean);
    }

    useEffect(() => {
        api.get("/settings")
            .then(({ data }) => apply(data))
            .catch(() =>
                setMessage({ ok: false, text: "Pengaturan gagal dimuat." }),
            );
    }, []);

    if (!form)
        return (
            <p className={message ? "text-danger-ink" : "text-muted"}>
                {message?.text ?? "Memuat..."}
            </p>
        );

    const dirty = JSON.stringify(form) !== JSON.stringify(saved);
    const fail = (err, fallback) =>
        setMessage({
            ok: false,
            text:
                Object.values(err.response?.data?.errors ?? {})[0]?.[0] ??
                err.response?.data?.message ??
                fallback,
        });

    function set(name, value) {
        setMessage(null);
        setForm({ ...form, [name]: value });
    }

    const text = (name, label, props = {}) => (
        <label
            className={`text-xs font-medium ${props.wide ? "sm:col-span-2" : ""}`}
        >
            {label}
            <input
                className={input}
                value={form[name]}
                maxLength={props.max}
                required={props.required}
                onChange={(e) => set(name, e.target.value)}
            />
        </label>
    );
    const toggle = (name, title, note) => (
        <Toggle
            title={title}
            note={note}
            checked={form[name]}
            onChange={(e) => set(name, e.target.checked)}
        />
    );
    const unavailable = (label, value) => (
        <label className="text-xs font-medium">
            {label}
            <input
                className={`${input} opacity-50`}
                value={value}
                disabled
                readOnly
            />
        </label>
    );

    async function save(e) {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
            const { data } = await api.put("/settings", form);
            apply(data);
            setMessage({ ok: true, text: "Pengaturan tersimpan." });
        } catch (err) {
            fail(err, "Gagal menyimpan pengaturan.");
        } finally {
            setBusy(false);
        }
    }

    async function signOut() {
        if (
            !window.confirm(
                "Keluarkan semua petugas outlet dari semua perangkat? Keranjang yang belum disimpan akan hilang.",
            )
        )
            return;
        setBusy(true);
        try {
            const { data } = await api.post("/settings/sign-out-staff");
            setMessage({
                ok: true,
                text: `${data.count} akun petugas sudah dikeluarkan.`,
            });
        } catch (err) {
            fail(err, "Gagal mengeluarkan petugas.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <form onSubmit={save} className="space-y-6">
            <p className="text-muted">
                Operasional › <span className="text-ink">Pengaturan</span>
            </p>

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">Pengaturan</h1>
                    <p className="text-muted">
                        Atur profil usaha, struk, metode pembayaran, dan
                        peringatan.
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        type="button"
                        className={outline}
                        disabled={!dirty || busy}
                        onClick={() => {
                            setForm(saved);
                            setMessage(null);
                        }}
                    >
                        Batalkan
                    </button>
                    <button className={primary} disabled={!dirty || busy}>
                        <Check size={18} aria-hidden="true" /> Simpan perubahan
                    </button>
                </div>
            </div>

            {message && (
                <p
                    role={message.ok ? "status" : "alert"}
                    className={`rounded-lg p-3 ${message.ok ? "bg-success-soft text-success-ink" : "bg-danger-soft text-danger-ink"}`}
                >
                    {message.text}
                </p>
            )}

            <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
                <div className="space-y-6">
                    <Card
                        title="Profil usaha"
                        note="Dipakai pada struk dan laporan"
                        icon={Building2}
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            {text("brand_name", "Nama usaha", {
                                required: true,
                                max: 100,
                            })}
                            {text("legal_name", "Badan usaha", { max: 100 })}
                            {text("hotline", "Nomor layanan", { max: 30 })}
                            {unavailable(
                                "Zona waktu",
                                "Asia/Jakarta (WIB, UTC+7)",
                            )}
                        </div>
                    </Card>

                    <Card
                        title="Kasir, pajak & struk"
                        note="Perilaku struk dan pencatatan petugas"
                        icon={ReceiptText}
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            {unavailable("Pajak PB1 (%)", "0")}
                            {unavailable("Biaya layanan (%)", "0")}
                            <p className="text-xs text-muted sm:col-span-2">
                                Pajak dan biaya layanan belum diterapkan pada
                                transaksi.
                            </p>
                            {text("receipt_footer", "Pesan di bawah struk", {
                                wide: true,
                                max: 150,
                            })}
                        </div>
                        <div className="mt-4">
                            {toggle(
                                "auto_print",
                                "Cetak struk otomatis",
                                "Buka jendela cetak setelah transaksi tersimpan",
                            )}
                            {toggle(
                                "staff_expense",
                                "Petugas boleh mencatat pengeluaran",
                                "Pengeluaran petugas tetap perlu diperiksa admin",
                            )}
                        </div>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card
                        title="Metode pembayaran"
                        note="Pilihan yang tampil di kasir"
                        icon={CreditCard}
                    >
                        {toggle(
                            "pay_qris",
                            "QRIS",
                            "Pembayaran dicek manual oleh petugas",
                        )}
                        {toggle(
                            "pay_cash",
                            "Tunai",
                            "Kasir menghitung uang kembalian",
                        )}
                        {toggle(
                            "pay_debit",
                            "Debit / kartu EDC",
                            "Pembayaran dicek manual di mesin EDC",
                        )}
                        <div className="mt-4">
                            {text("qris_nmid", "NMID QRIS (opsional)", {
                                max: 40,
                            })}
                        </div>
                    </Card>

                    <Card
                        title="Peringatan operasional"
                        note="Untuk akun admin / pemilik"
                        icon={BellRing}
                    >
                        {toggle(
                            "low_stock_alert",
                            "Peringatan stok menipis",
                            "Angka di menu Stok dan tombol notifikasi",
                        )}
                        <Toggle
                            title="Selisih kas di atas Rp 50.000"
                            note="Belum tersedia: perlu fitur tutup shift"
                            checked={false}
                            disabled
                        />
                        <Toggle
                            title="Outlet offline lebih dari 30 menit"
                            note="Belum tersedia: perlu sinkronisasi offline"
                            checked={false}
                            disabled
                        />
                    </Card>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-surface p-4 sm:p-6">
                        <div>
                            <h2 className="font-semibold text-danger">
                                Zona berbahaya
                            </h2>
                            <p className="max-w-xs text-muted">
                                Keluarkan semua petugas outlet dari semua
                                perangkat.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={signOut}
                            disabled={busy}
                            className="min-h-11 rounded-lg bg-danger-soft px-4 text-sm font-medium text-danger-ink disabled:opacity-40"
                        >
                            Keluarkan petugas
                        </button>
                    </div>
                </div>
            </div>
        </form>
    );
}
