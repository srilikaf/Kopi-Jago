export default function Placeholder({ title }) {
    return (
        <section>
            <h1 className="text-2xl font-bold text-kopi">{title}</h1>
            <div className="mt-4 rounded-2xl bg-white p-6 text-gray-600 shadow">
                Halaman ini belum diisi.
            </div>
        </section>
    );
}
