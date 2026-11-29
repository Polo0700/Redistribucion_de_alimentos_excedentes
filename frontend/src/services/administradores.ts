import { apiUrl } from "../config";
import type { Administrador } from "../types/administrador";
import { ApiError } from "./errores";
import { apiFetch, sendrequest } from "./http";
function getRecursos(): Promise<Administrador[]> {
    return sendrequest<Administrador>(
        apiUrl("administradores"),
    );
}
function getRecursosById(id: number): Promise<Administrador | null> {
    return apiFetch(apiUrl(`administradores/${id}`))
        .then((response) => response.json())
        .then((cuerpo) => cuerpo.data as Administrador | null)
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
