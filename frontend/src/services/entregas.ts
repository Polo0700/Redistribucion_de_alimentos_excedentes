import { apiUrl } from "../config";
import type { Entrega } from "../types/entrega";
import { ApiError } from "./errores";
import { apiFetch, sendrequest } from "./http";
function getRecursos(): Promise<Entrega[]> {
    return sendrequest<Entrega>(apiUrl("entregas"));
}
function getRecursosById(id: number): Promise<Entrega | null> {
    return apiFetch(apiUrl(`entregas/${id}`))
        .then((response) => response.json())
        .then((cuerpo) => cuerpo.data as Entrega | null)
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
