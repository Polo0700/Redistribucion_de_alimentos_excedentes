export type AdminUser = {
    id: number;
    username: string;
    nivel: string;
};
const TOKEN_KEY = "admin_token";
const PERFIL_KEY = "admin_profile";

export function getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
}
export function getAdmin(): AdminUser | null {
    const perfil = sessionStorage.getItem(PERFIL_KEY);
    if (!perfil) {
        return null;
    }
    try {
        return JSON.parse(perfil);
    } catch (error) {
        console.error("Error parsing admin profile:", error);
        return null;
    }
}
export function setSession(token: string, admin: AdminUser): void {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(PERFIL_KEY, JSON.stringify(admin));
}
export function clearSession(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(PERFIL_KEY);
}
export function isAuthenticated(): boolean {
    return !!getToken();
}
