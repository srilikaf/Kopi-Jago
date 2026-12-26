import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { input, outline, primary } from "./ui";

export const statuses = {
    active: "Aktif",
    maintenance: "Perawatan",
    inactive: "Nonaktif",
};

export function StatusBadge({ status }) {
    const style = {
        active: "bg-success-soft text-success-ink",
        maintenance: "bg-warning-soft text-warning-ink",
        inactive: "bg-surface-muted text-muted",
    }[status];

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${style}`}
        >
            <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-current"
            />
            {statuses[status]}
        </span>
    );
}

const fields = [
    "code",
    "name",
    "route_description",
    "zone",
    "cart_unit_id",
    "shift_start",
    "shift_end",
];

export default function OutletForm({ outlet, onClose, onSaved }) {
    const dialog = useRef(null);
    const [form, setForm] = useState(() => ({
        ...Object.fromEntries(
            fields.map((name) => [name, outlet?.[name] ?? ""]),
        ),
        shift_start: outlet?.shift_start?.slice(0, 5) ?? "",
        shift_end: outlet?.shift_end?.slice(0, 5) ?? "",
        status: outlet?.status ?? "active",
    }));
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
            if (outlet) await api.put(`/outlets/${outlet.id}`, form);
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

    const error = (name) =>
        errors[name] && (
            <span role="alert" className="mt-1 block text-danger">
                {errors[name][0]}
            </span>
        );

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
            {error(name)}
        </label>
    );

    return (
        <dialog
            ref={dialog}
            onClose={onClose}
            aria-labelledby="outlet-form-title"
            className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl bg-surface p-6 shadow-sm backdrop:bg-black/40"
        >
            <form onSubmit={submit} className="space-y-4">
                <h2 id="outlet-form-title" className="text-lg font-semibold">
                    {outlet ? "Ubah outlet" : "Tambah outlet"}
                </h2>
                {message && (
                    <p
                        role="alert"
                        className="rounded-lg bg-danger-soft p-3 text-danger-ink"
                    >
                        {message}
                    </p>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                    {field("code", "Kode outlet", {
                        required: true,
                        maxLength: 20,
                        placeholder: "KJK-01",
                        autoFocus: true,
                    })}
                    {field("name", "Nama outlet", {
                        required: true,
                        maxLength: 100,
                    })}
                    <div className="sm:col-span-2">
                        {field(
                            "route_description",
                            "Rute operasional / lokasi",
                            { maxLength: 255 },
                        )}
                    </div>
                    {field("zone", "Zona", {
                        maxLength: 50,
                        placeholder: "Jakarta Pusat",
                    })}
                    {field("cart_unit_id", "ID gerobak", { maxLength: 30 })}
                    {field("shift_start", "Jam mulai shift", { type: "time" })}
                    {field("shift_end", "Jam selesai shift", { type: "time" })}
                    <label className="block">
                        Status
                        <select
                            className={input}
                            name="status"
                            value={form.status}
                            onChange={change}
                        >
                            {Object.entries(statuses).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        {error("status")}
                    </label>
                </div>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={outline}>
                        Batal
                    </button>
                    <button disabled={saving} className={primary}>
                        {saving ? "Menyimpan..." : "Simpan outlet"}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
