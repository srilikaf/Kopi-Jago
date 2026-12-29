import {
    LayoutDashboard,
    Calculator,
    Store,
    Users,
    CupSoda,
    Package,
    ReceiptText,
    Wallet,
    ChartColumn,
    Settings,
} from "lucide-react";

export const menus = {
    admin: [
        {
            path: "/",
            label: "Dasbor",
            icon: LayoutDashboard,
            group: "Ringkasan",
        },
        {
            path: "/outlet",
            label: "Outlet",
            icon: Store,
            group: "Armada & katalog",
        },
        {
            path: "/petugas",
            label: "Petugas",
            icon: Users,
            group: "Armada & katalog",
        },
        {
            path: "/menu",
            label: "Produk",
            icon: CupSoda,
            group: "Armada & katalog",
        },
        {
            path: "/stok",
            label: "Stok",
            icon: Package,
            group: "Armada & katalog",
        },
        {
            path: "/transaksi",
            label: "Transaksi penjualan",
            icon: ReceiptText,
            group: "Keuangan",
        },
        {
            path: "/pengeluaran",
            label: "Pengeluaran",
            icon: Wallet,
            group: "Keuangan",
        },
        {
            path: "/laporan",
            label: "Laporan keuangan",
            icon: ChartColumn,
            group: "Keuangan",
        },
        {
            path: "/pengaturan",
            label: "Pengaturan",
            icon: Settings,
            group: "Sistem",
        },
    ],
    petugas: [
        {
            path: "/",
            label: "Dasbor",
            icon: LayoutDashboard,
            group: "Ringkasan",
        },
        {
            path: "/kasir",
            label: "Kasir",
            icon: Calculator,
            group: "Ringkasan",
        },
        { path: "/stok", label: "Stok", icon: Package, group: "Outlet" },
        {
            path: "/transaksi",
            label: "Riwayat penjualan",
            icon: ReceiptText,
            group: "Outlet",
        },
        {
            path: "/pengeluaran",
            label: "Pengeluaran",
            icon: Wallet,
            group: "Outlet",
        },
    ],
};
