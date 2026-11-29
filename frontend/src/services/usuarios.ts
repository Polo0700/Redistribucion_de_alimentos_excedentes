import { apiUrl } from "../config";
import type { Usuario } from "../types/usuario";
import { ApiError } from "./errores";
import { apiFetch, sendrequest } from "./http";
function getRecursos(): Promise<Usuario[]> {
    return sendrequest<Usuario>(apiUrl("usuarios"));
}
function getRecursosById(id: number): Promise<Usuario | null> {
    return apiFetch(apiUrl(`usuarios/${id}`))
        .then((response) => response.json())
        .then((cuerpo) => cuerpo.data as Usuario | null)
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
