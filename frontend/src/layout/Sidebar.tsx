import { LogOut } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { MENU } from "../routes/menu";
import { useAuth } from "../context/AuthContext";

interface SidebarProps {
    // Cierra el drawer en movil al navegar.
    onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
    const { logout } = useAuth();
    const navigate = useNavigate();
    async function navigationOut() {
        await logout();
        navigate("/login", { replace: true });
        onNavigate?.();
    }

    return (
        <div className="flex h-full w-64 flex-col border-r border-gray-200 bg-white">
            <div className="flex h-16 shrink-0 items-center border-b border-gray-200 px-5">
                <span className="text-base font-semibold tracking-tight text-gray-900">
                    Redistribucion de alimentos
                </span>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4">
                <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
                    Modulo administrativo
                </p>

                <ul className="space-y-1">
                    {MENU.map(({ path, label, icon: Icon }) => (
                        <li key={path}>
                            <NavLink
                                to={path}
                                onClick={onNavigate}
                                className={({ isActive }) =>
                                    [
                                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                                        isActive
                                            ? "bg-blue-50 font-medium text-blue-700"
                                            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                                    ].join(" ")
                                }
                            >
                                <Icon
                                    size={18}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                />
                                <span className="truncate">{label}</span>
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>

            <div className="shrink-0 border-t border-gray-200 px-3 py-4">
                <button
                    type="button"
                    onClick={navigationOut}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-600 transition-colors hover:bg-red-50 hover:text-red-700"
                >
                    <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
                    <span>Cerrar sesión</span>
                </button>
            </div>
        </div>
    );
}
