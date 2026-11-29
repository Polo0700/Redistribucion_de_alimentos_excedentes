import { apiUrl } from "../config";
import type { Alimento } from "../types/alimento";
import { ApiError } from "./errores";
import { apiFetch, sendrequest } from "./http";
function getRecursos(): Promise<Alimento[]> {
    return sendrequest<Alimento>(apiUrl("alimentos"));
}
function getRecursosById(id: number): Promise<Alimento | null> {
    return apiFetch(apiUrl(`alimentos/${id}`))
        .then((response) => response.json())
        .then((cuerpo) => cuerpo.data as Alimento | null)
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
