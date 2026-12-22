import { useState } from "react";
import api from "../services/api";

export default function Login({ onLogin }) {
    const [form, setForm] = useState({ email: "", password: "" });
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
        } finally {
            setLoading(false);
        }
    }

    const input = "mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3";

    return (
        <main className="min-h-screen bg-krem flex items-center justify-center p-4">
            <form
                onSubmit={submit}
                className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow"
            >
                <h1 className="text-2xl font-bold text-kopi">
                    Masuk Kopi Jago
                </h1>
                {error && (
                    <p
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                    >
                        {error}
                    </p>
                )}
                <label className="block">
                    Email
                    <input
                        className={input}
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={change}
                        required
                        autoFocus
                    />
                </label>
                <label className="block">
                    Password
                    <input
                        className={input}
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={change}
                        required
                    />
                </label>
                <button
                    disabled={loading}
                    className="min-h-11 w-full rounded-lg bg-daun font-semibold text-white disabled:opacity-60"
                >
                    {loading ? "Memproses..." : "Masuk"}
                </button>
            </form>
        </main>
    );
}
