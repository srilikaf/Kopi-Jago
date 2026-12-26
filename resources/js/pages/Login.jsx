import { useState } from "react";
import { ArrowRight, Coffee, Eye, EyeOff, Lock, Mail } from "lucide-react";
import api from "../services/api";
import { control, primary } from "../components/ui";

const roles = [
    ["admin", "Admin / Pemilik"],
    ["petugas", "Petugas outlet"],
];

export default function Login({ onLogin }) {
    const [form, setForm] = useState({
        role: "admin",
        email: "",
        password: "",
        remember: false,
    });
    const [show, setShow] = useState(false);
    const [help, setHelp] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    async function submit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const { data } = await api.post("/login", form);
            onLogin(data);
        } catch (err) {
            const status = err.response?.status;
            if (status === 422) setError(err.response.data.message);
            else if (status === 429)
                setError("Terlalu banyak percobaan. Coba lagi 1 menit.");
            else if (status === 419)
                setError("Sesi kedaluwarsa. Muat ulang halaman.");
            else setError("Terjadi kesalahan. Coba lagi.");
            setLoading(false);
        }
    }

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
            <form
                onSubmit={submit}
                className="w-full max-w-md space-y-4 rounded-xl border border-line bg-surface p-6 sm:p-8"
            >
                <div className="text-center">
                    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-white">
                        <Coffee size={20} aria-hidden="true" />
                    </span>
                    <h1 className="mt-3 text-2xl font-semibold">
                        Kopi Jago Keliling
                    </h1>
                    <p className="text-muted">
                        Masuk untuk mengelola operasional outlet
                    </p>
                </div>

                <div
                    role="group"
                    aria-label="Jenis akun"
                    className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-surface-muted p-1"
                >
                    {roles.map(([value, label]) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={form.role === value}
                            onClick={() => {
                                setForm({ ...form, role: value });
                                setError("");
                            }}
                            className={`min-h-11 rounded-md border text-xs font-medium ${
                                form.role === value
                                    ? "border-line bg-surface"
                                    : "border-transparent"
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {error && (
                    <p
                        role="alert"
                        className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                    >
                        {error}
                    </p>
                )}

                <div>
                    <label htmlFor="email" className="text-xs font-medium">
                        Email kerja
                    </label>
                    <div className="relative mt-1">
                        <Mail
                            size={16}
                            aria-hidden="true"
                            className="absolute left-3 top-3.5 text-muted"
                        />
                        <input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="username"
                            required
                            autoFocus
                            className={`${control} pl-10`}
                            placeholder="nama@kopijago.test"
                            value={form.email}
                            onChange={change}
                        />
                    </div>
                </div>

                <div>
                    <div className="flex items-center justify-between">
                        <label
                            htmlFor="password"
                            className="text-xs font-medium"
                        >
                            Kata sandi
                        </label>
                        <button
                            type="button"
                            onClick={() => setHelp(!help)}
                            aria-expanded={help}
                            className="min-h-11 text-xs font-medium text-primary"
                        >
                            Lupa kata sandi?
                        </button>
                    </div>
                    <div className="relative">
                        <Lock
                            size={16}
                            aria-hidden="true"
                            className="absolute left-3 top-3.5 text-muted"
                        />
                        <input
                            id="password"
                            name="password"
                            type={show ? "text" : "password"}
                            autoComplete="current-password"
                            required
                            className={`${control} px-10 pr-12`}
                            value={form.password}
                            onChange={change}
                        />
                        <button
                            type="button"
                            onClick={() => setShow(!show)}
                            aria-label={
                                show
                                    ? "Sembunyikan kata sandi"
                                    : "Tampilkan kata sandi"
                            }
                            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted"
                        >
                            {show ? (
                                <EyeOff size={16} aria-hidden="true" />
                            ) : (
                                <Eye size={16} aria-hidden="true" />
                            )}
                        </button>
                    </div>
                    {help && (
                        <p className="mt-1 text-muted">
                            Hubungi admin untuk mengatur ulang kata sandi Anda.
                        </p>
                    )}
                </div>

                <label className="flex min-h-11 items-center gap-2 text-muted">
                    <input
                        type="checkbox"
                        className="h-4 w-4 accent-primary"
                        checked={form.remember}
                        onChange={(e) =>
                            setForm({ ...form, remember: e.target.checked })
                        }
                    />
                    Tetap masuk di perangkat ini selama 8 jam
                </label>

                <button disabled={loading} className={`${primary} w-full`}>
                    {loading ? "Memproses..." : "Masuk"}
                    {!loading && <ArrowRight size={16} aria-hidden="true" />}
                </button>
            </form>
            <p className="text-center text-xs text-muted">
                Portal operasional internal · Kopi Jago Keliling
            </p>
        </main>
    );
}
