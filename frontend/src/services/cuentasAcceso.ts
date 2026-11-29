import { apiUrl } from "../config";
import type { CuentaAcceso } from "../types/cuentaAcceso";
import { ApiError } from "./errores";
import { apiFetch, sendrequest } from "./http";
function getRecursos(): Promise<CuentaAcceso[]> {
    return sendrequest<CuentaAcceso>(
        apiUrl("cuentas-acceso"),
    );
}
function getRecursosById(id: number): Promise<CuentaAcceso | null> {
    return apiFetch(apiUrl(`cuentas-acceso/${id}`))
        .then((response) => response.json())
        .then((cuerpo) => cuerpo.data as CuentaAcceso | null)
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
