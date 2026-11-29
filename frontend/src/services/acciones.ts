import { apiUrl } from "../config";
import type { AccionImportante } from "../types/accion";
import { ApiError } from "./errores";
import { apiFetch, sendrequest } from "./http";
function getRecursos(): Promise<AccionImportante[]> {
    return sendrequest<AccionImportante>(apiUrl("acciones-importantes"));
}
function getRecursosById(id: number): Promise<AccionImportante | null> {
    return apiFetch(apiUrl(`acciones-importantes/${id}`))
        .then((response) => response.json())
        .then((cuerpo) => cuerpo.data as AccionImportante | null)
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
