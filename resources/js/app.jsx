import "./bootstrap";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import api from "./services/api";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import StaffDashboard from "./pages/StaffDashboard";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Placeholder from "./pages/Placeholder";
import Outlets from "./pages/Outlets";
import OutletDetail from "./pages/OutletDetail";
import Staff from "./pages/Staff";
import Products from "./pages/Products";
import Stock from "./pages/Stock";
import Pos from "./pages/Pos";
import Sales from "./pages/Sales";
import Expenses from "./pages/Expenses";
import AppLayout from "./layouts/AppLayout";
import { menus } from "./menu";

const pages = {
    "/outlet": <Outlets />,
    "/petugas": <Staff />,
    "/menu": <Products />,
    "/kasir": <Pos />,
    "/laporan": <Reports />,
    "/pengaturan": <Settings />,
};

function App() {
    const [user, setUser] = useState(undefined);

    useEffect(() => {
        api.get("/me")
            .then(({ data }) => setUser(data))
            .catch(() => setUser(null));
    }, []);

    async function logout() {
        await api.post("/logout");
        setUser(null);
    }

    if (user === undefined) return <p className="p-6">Memuat...</p>;

    const menu = user ? menus[user.role] : [];

    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/login"
                    element={
                        user ? (
                            <Navigate to="/" replace />
                        ) : (
                            <Login onLogin={setUser} />
                        )
                    }
                />
                <Route
                    element={
                        user ? (
                            <AppLayout
                                user={user}
                                menu={menu}
                                onLogout={logout}
                            />
                        ) : (
                            <Navigate to="/login" replace />
                        )
                    }
                >
                    {menu.map((item) => (
                        <Route
                            key={item.path}
                            path={item.path}
                            element={
                                item.path === "/" ? (
                                    user.role === "admin" ? (
                                        <Dashboard />
                                    ) : (
                                        <StaffDashboard name={user.name} />
                                    )
                                ) : item.path === "/stok" ? (
                                    <Stock isAdmin={user.role === "admin"} />
                                ) : item.path === "/transaksi" ? (
                                    <Sales isAdmin={user.role === "admin"} />
                                ) : item.path === "/pengeluaran" ? (
                                    <Expenses isAdmin={user.role === "admin"} />
                                ) : (
                                    (pages[item.path] ?? (
                                        <Placeholder title={item.label} />
                                    ))
                                )
                            }
                        />
                    ))}
                    {user?.role === "admin" && (
                        <Route path="/outlet/:id" element={<OutletDetail />} />
                    )}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

createRoot(document.getElementById("app")).render(<App />);
