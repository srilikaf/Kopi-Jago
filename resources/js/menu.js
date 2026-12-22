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
} from "lucide-react";

export const menus = {
    admin: [
        {
            path: "/",
            label: "Dashboard",
            icon: LayoutDashboard,
            group: "Overview",
        },
        {
            path: "/outlet",
            label: "Outlets",
            icon: Store,
            group: "Fleet & catalog",
        },
        {
            path: "/petugas",
            label: "Staff",
            icon: Users,
            group: "Fleet & catalog",
        },
        {
            path: "/menu",
            label: "Products",
            icon: CupSoda,
            group: "Fleet & catalog",
        },
        {
            path: "/stok",
            label: "Inventory",
            icon: Package,
            group: "Fleet & catalog",
        },
        {
            path: "/transaksi",
            label: "Sales transactions",
            icon: ReceiptText,
            group: "Finance",
        },
        {
            path: "/pengeluaran",
            label: "Expenses",
            icon: Wallet,
            group: "Finance",
        },
        {
            path: "/laporan",
            label: "Financial reports",
            icon: ChartColumn,
            group: "Finance",
        },
    ],
    petugas: [
        {
            path: "/",
            label: "Dashboard",
            icon: LayoutDashboard,
            group: "Overview",
        },
        {
            path: "/kasir",
            label: "Point of sale",
            icon: Calculator,
            group: "Overview",
        },
        { path: "/stok", label: "Inventory", icon: Package, group: "Outlet" },
        {
            path: "/transaksi",
            label: "Sales",
            icon: ReceiptText,
            group: "Outlet",
        },
        {
            path: "/pengeluaran",
            label: "Expenses",
            icon: Wallet,
            group: "Outlet",
        },
    ],
};
