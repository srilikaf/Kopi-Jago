import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Bell, Coffee, LogOut, PanelLeft, X } from "lucide-react";
import api from "../services/api";

function Brand() {
    return (
        <div className="flex items-center gap-3">
            <span className="rounded-lg bg-primary p-2 text-white">
                <Coffee size={18} aria-hidden="true" />
            </span>
            <div className="leading-tight">
                <p className="font-bold text-primary">Kopi Jago</p>
                <p className="text-xs text-muted">Operasional Keliling</p>
            </div>
        </div>
    );
}

function Nav({ menu, onSelect, lowStock }) {
    const groups = [...new Set(menu.map((item) => item.group))];

    return (
        <nav aria-label="Menu utama" className="p-3">
            {groups.map((group) => (
                <div key={group} className="mb-4">
                    <p className="px-3 py-1 text-xs font-medium text-muted">
                        {group}
                    </p>
                    {menu
                        .filter((item) => item.group === group)
                        .map(({ path, label, icon: Icon }) => (
                            <NavLink
                                key={path}
                                to={path}
                                end={path === "/"}
                                onClick={onSelect}
                                className={({ isActive }) =>
                                    `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-[120ms] ease-out ${
                                        isActive
                                            ? "bg-accent font-semibold text-primary"
                                            : "text-muted hover:bg-accent hover:text-primary"
                                    }`
                                }
                            >
                                <Icon size={18} aria-hidden="true" />
                                {label}
                                {path === "/stok" && lowStock > 0 && (
                                    <span className="ml-auto min-w-5 rounded-full bg-danger px-1.5 text-center text-xs font-semibold leading-5 text-white">
                                        {lowStock}
                                        <span className="sr-only">
                                            {" "}
                                            stok menipis
                                        </span>
                                    </span>
                                )}
                            </NavLink>
                        ))}
                </div>
            ))}
        </nav>
    );
}

export default function AppLayout({ user, menu, onLogout }) {
    const [sidebar, setSidebar] = useState(true);
    const drawer = useRef(null);
    const initials = user.name
        .split(" ")
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
    const closeDrawer = () => drawer.current?.close();
    const [status, setStatus] = useState(null);
    const { pathname } = useLocation();

    // Dimuat ulang setiap pindah halaman supaya angkanya tetap baru.
    useEffect(() => {
        if (user.role !== "admin") return;
        api.get("/dashboard/status")
            .then(({ data }) => setStatus(data))
            .catch(() => setStatus(null));
    }, [user.role, pathname]);

    useEffect(() => {
        const desktop = window.matchMedia("(min-width: 1024px)");
        const onChange = (e) => e.matches && closeDrawer();
        desktop.addEventListener("change", onChange);
        return () => desktop.removeEventListener("change", onChange);
    }, []);

    function toggleMenu() {
        if (window.matchMedia("(min-width: 1024px)").matches)
            setSidebar(!sidebar);
        else drawer.current.showModal();
    }

    return (
        <div className="flex min-h-screen">
            {sidebar && (
                <aside className="sticky top-0 hidden h-screen w-64 shrink-0 overflow-y-auto border-r border-line bg-surface lg:block">
                    <div className="flex h-16 items-center border-b border-line px-4">
                        <Brand />
                    </div>
                    <Nav menu={menu} lowStock={status?.low_stock} />
                </aside>
            )}

            <dialog
                ref={drawer}
                aria-label="Menu navigasi"
                onClick={(e) => e.target === drawer.current && closeDrawer()}
                className="m-0 h-dvh max-h-none w-64 max-w-[85vw] bg-surface p-0 shadow-sm backdrop:bg-black/40"
            >
                <div className="min-h-full">
                    <div className="flex h-16 items-center justify-between border-b border-line px-4">
                        <Brand />
                        <button
                            onClick={closeDrawer}
                            aria-label="Tutup menu"
                            className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-accent"
                        >
                            <X size={18} aria-hidden="true" />
                        </button>
                    </div>
                    <Nav
                        menu={menu}
                        onSelect={closeDrawer}
                        lowStock={status?.low_stock}
                    />
                </div>
            </dialog>

            <div className="min-w-0 flex-1">
                <header className="flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 lg:px-6">
                    <div className="flex min-w-0 items-center gap-2">
                        <button
                            onClick={toggleMenu}
                            aria-label="Buka atau tutup menu"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-accent"
                        >
                            <PanelLeft size={18} aria-hidden="true" />
                        </button>
                        {status ? (
                            <p className="flex min-w-0 items-center gap-2 text-sm text-muted">
                                <span
                                    aria-hidden="true"
                                    className="h-2 w-2 shrink-0 rounded-full bg-success"
                                />
                                <span className="truncate">
                                    {status.active} dari {status.open} outlet
                                    beroperasi
                                </span>
                            </p>
                        ) : (
                            <p className="truncate text-sm text-muted">
                                {user.outlet?.name ?? "Semua outlet"}
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        {status && (
                            <Link
                                to="/stok"
                                aria-label={`Notifikasi: ${status.low_stock} stok menipis`}
                                className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-line hover:bg-accent"
                            >
                                <Bell size={18} aria-hidden="true" />
                                {status.low_stock > 0 && (
                                    <span
                                        aria-hidden="true"
                                        className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger"
                                    />
                                )}
                            </Link>
                        )}
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                            {initials}
                        </span>
                        <div className="hidden leading-tight sm:block">
                            <p className="text-sm font-semibold">{user.name}</p>
                            <p className="text-xs text-muted">
                                {user.role === "admin"
                                    ? "Admin / Pemilik"
                                    : "Petugas outlet"}
                            </p>
                        </div>
                        <button
                            onClick={onLogout}
                            aria-label="Keluar"
                            className="flex h-11 w-11 items-center justify-center rounded-lg border border-line hover:bg-accent"
                        >
                            <LogOut size={18} aria-hidden="true" />
                        </button>
                    </div>
                </header>

                <main className="p-4 md:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
