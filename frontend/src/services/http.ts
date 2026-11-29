import { clearSession, getToken } from "./auth";
import { ApiError } from "./errores";

type peticion<T> = {
    data: T[];
    links: { next: string | null };
};

/**
 * Wrapper central de fetch para la API.
 *
 * - Inyecta headers comunes: Accept JSON y, si existe sesión, Authorization: Bearer <token>.
 * - Distingue fallo de red: si fetch rechaza (API caída/sin conexión), lanza ApiError con status null.
 * - Maneja 401/403: limpia la sesión, guarda un mensaje en sessionStorage ("auth_error")
 *   para que Login lo muestre, redirige a /login y lanza ApiError.
 * - Para otros errores HTTP (!ok), lanza ApiError con el status correspondiente.
 * - Si todo va bien, devuelve el Response para que el caller lea el body (json, etc.).
 */
export async function apiFetch(
    url: string,
    init: RequestInit = {},
): Promise<Response> {
    const token = getToken();

    // Headers normaliza init.headers (objeto, array o Headers) a una API común.
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    let respuesta: Response;
    try {
        respuesta = await fetch(url, { ...init, headers });
    } catch {
        // fetch solo rechaza por fallo de red/CORS/abort; no por 404/500.
        throw new ApiError(null, "Error de red al conectarse con la API");
    }

    // 401: token ausente/inválido/expirado. 403: autenticado pero sin permisos.
    if (respuesta.status === 401 || respuesta.status === 403) {
        clearSession();
        sessionStorage.setItem(
            "auth_error",
            "Tu sesión expiró o no tienes permisos. Inicia sesión nuevamente.",
        );
        // Redirección dura: funciona fuera de componentes React.
        window.location.href = "/login";
        throw new ApiError(respuesta.status, "No autorizado");
    }

    if (!respuesta.ok) {
        throw new ApiError(
            respuesta.status,
            `ERROR HTTP status: ${respuesta.status}`,
        );
    }

    return respuesta;
}

/**
 * Obtiene todos los elementos de un endpoint paginado.
 * Sigue links.next mientras exista, acumulando res.data.
 * Usa apiFetch, así que hereda token automático y manejo 401/403/red.
 */
export async function sendrequest<T>(url: string): Promise<T[]> {
    const conjunto: T[] = [];
    let urls: string | null = url;
    while (urls) {
        try {
            const respuesta = await apiFetch(urls);
            const res: peticion<T> = await respuesta.json();
            conjunto.push(...res.data);
            urls = res.links?.next ?? null;
        } catch (error) {
            if (error instanceof ApiError) {
                throw error;
            }
            throw new ApiError(
                null,
                `Error desconocido al conectarse con la API: ${error}`,
            );
        }
    }
    return conjunto;
}
