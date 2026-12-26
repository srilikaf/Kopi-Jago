import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { input, outline, primary } from "./ui";

export const jobs = { kepala_outlet: "Kepala outlet", barista: "Barista" };
export const duties = {
    on_shift: "Sedang bertugas",
    off_duty: "Libur",
    on_leave: "Cuti",
};

export default function StaffForm({ staff, outlets, onClose, onSaved }) {
    const dialog = useRef(null);
    const [form, setForm] = useState({
        name: staff?.name ?? "",
        email: staff?.email ?? "",
        phone: staff?.phone ?? "",
        password: "",
        outlet_id: staff?.outlet_id ?? "",
        job_title: staff?.job_title ?? "barista",
        duty_status: staff?.duty_status ?? "off_duty",
        shift_start: staff?.shift_start?.slice(0, 5) ?? "",
        shift_end: staff?.shift_end?.slice(0, 5) ?? "",
        active: staff?.active ?? true,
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
            if (staff) await api.put(`/staff/${staff.id}`, form);
            else await api.post("/staff", form);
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

    const select = (name, label, options) => (
        <label className="block">
            {label}
            <select
                className={input}
                name={name}
                value={form[name]}
                onChange={change}
            >
                {options}
            </select>
            {error(name)}
        </label>
    );

    const toOptions = (map) =>
        Object.entries(map).map(([value, label]) => (
            <option key={value} value={value}>
                {label}
            </option>
        ));

    return (
        <dialog
            ref={dialog}
            onClose={onClose}
            aria-labelledby="staff-form-title"
            className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl bg-surface p-6 shadow-sm backdrop:bg-black/40"
        >
            <form onSubmit={submit} className="space-y-4">
                <h2 id="staff-form-title" className="text-lg font-semibold">
                    {staff ? "Ubah petugas" : "Tambah petugas"}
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
                    {field("name", "Nama", {
                        required: true,
                        maxLength: 100,
                        autoFocus: true,
                    })}
                    {field("phone", "Nomor telepon", {
                        type: "tel",
                        maxLength: 20,
                        placeholder: "+62 812-3456-7890",
                    })}
                    {field("email", "Email", {
                        type: "email",
                        required: true,
                        autoComplete: "off",
                    })}
                    {field(
                        "password",
                        staff
                            ? "Kata sandi baru (opsional)"
                            : "Kata sandi (min. 8 karakter)",
                        {
                            type: "password",
                            required: !staff,
                            minLength: 8,
                            autoComplete: "new-password",
                        },
                    )}
                    {select("job_title", "Peran", toOptions(jobs))}
                    {select("outlet_id", "Penugasan outlet", [
                        <option key="" value="">
                            Belum ditugaskan
                        </option>,
                        ...outlets
                            .filter(
                                (o) =>
                                    o.status !== "inactive" ||
                                    o.id === staff?.outlet_id,
                            )
                            .map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.code} - {o.name}
                                </option>
                            )),
                    ])}
                    {field("shift_start", "Jam mulai shift", { type: "time" })}
                    {field("shift_end", "Jam selesai shift", { type: "time" })}
                    {select(
                        "duty_status",
                        "Status hari ini",
                        toOptions(duties),
                    )}
                    <label className="flex min-h-11 items-center gap-2 self-end">
                        <input
                            type="checkbox"
                            className="h-4 w-4 accent-primary"
                            checked={form.active}
                            onChange={(e) =>
                                setForm({ ...form, active: e.target.checked })
                            }
                        />
                        Akun aktif
                    </label>
                </div>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={outline}>
                        Batal
                    </button>
                    <button disabled={saving} className={primary}>
                        {saving ? "Menyimpan..." : "Simpan petugas"}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
