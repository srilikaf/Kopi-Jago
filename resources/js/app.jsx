import "./bootstrap";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import api from "./services/api";
import Login from "./pages/Login";
import Placeholder from "./pages/Placeholder";
import AppLayout from "./layouts/AppLayout";
import { menus } from "./menu";
import Outlets from "./pages/Outlets";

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
                                item.path === "/outlet" ? (
                                    <Outlets />
                                ) : (
                                    <Placeholder title={item.label} />
                                )
                            }
                        />
                    ))}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

createRoot(document.getElementById("app")).render(<App />);
