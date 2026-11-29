import { apiUrl } from "../config";
import type { Rol } from "../types/rol";
import { ApiError } from "./errores";
import { apiFetch, sendrequest } from "./http";
function getRecursos(): Promise<Rol[]> {
    return sendrequest<Rol>(apiUrl("roles"));
}
function getRecursosById(id: number): Promise<Rol | null> {
    return apiFetch(apiUrl(`roles/${id}`))
        .then((response) => response.json())
        .then((cuerpo) => cuerpo.data as Rol | null)
        .catch((error) => {
            if (error instanceof ApiError) {
                throw error;
            }
            throw new ApiError(
                null,
                `Error desconocido al conectarse con la API: ${error}`,
            );
        });
}
export { getRecursos, getRecursosById };
