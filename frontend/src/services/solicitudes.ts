import { apiUrl } from "../config";
import type { Solicitud } from "../types/solicitud";
import { ApiError } from "./errores";
import { apiFetch, sendrequest } from "./http";
function getRecursos(): Promise<Solicitud[]> {
    return sendrequest<Solicitud>(
        apiUrl("solicitudes"),
    );
}
function getRecursosById(id: number): Promise<Solicitud | null> {
    return apiFetch(apiUrl(`solicitudes/${id}`))
        .then((response) => response.json())
        .then((cuerpo) => cuerpo.data as Solicitud | null)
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
