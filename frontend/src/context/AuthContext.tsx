import { createContext, useContext, useState, type ReactNode } from "react";
import { apiUrl } from "../config";
import {
    clearSession,
    getAdmin,
    getToken,
    setSession,
    type AdminUser,
} from "../services/auth";

type AuthContextType = {
    admin: AdminUser | null;
    isAuthenticated: boolean;
    login: (username: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [admin, setAdmin] = useState<AdminUser | null>(() => getAdmin());

    async function login(username: string, password: string) {
        const res = await fetch(apiUrl("login"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({ username, password }),
        });

        if (!res.ok) {
            throw new Error("Credenciales incorrectas");
        }

        const data = await res.json(); // { token, admin }
        setSession(data.token, data.admin);
        setAdmin(data.admin);
    }

    async function logout() {
        const token = getToken();
        try {
            if (token) {
                await fetch(apiUrl("logout"), {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                });
            }
        } finally {
            clearSession();
            setAdmin(null);
        }
    }

    return (
        <AuthContext.Provider
            value={{ admin, isAuthenticated: !!admin, login, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth debe usarse dentro de AuthProvider");
    }
    return ctx;
}
