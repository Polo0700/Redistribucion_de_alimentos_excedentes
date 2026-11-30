// Copiado de node/react. En 5.4 se agrega `campos` para los 422 de validación.
export class ApiError extends Error {
  status: number | null
  campos?: Record<string, string[]>

  constructor(status: number | null, message: string, campos?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.campos = campos
    this.name = 'ApiError'
  }
}

const MENSAJES_ERROR: Record<number, string> = {
  400: 'Solicitud incorrecta. Por favor, revise los datos enviados.',
  401: 'Su sesión caducó o no es válida. Inicie sesión nuevamente.',
  403: 'No tiene permisos para acceder a este recurso.',
  422: 'Revise los datos del formulario. Hay campos inválidos.',
  404: 'Recurso no encontrado. Por favor, verifique la URL.',
  500: 'Error interno del servidor. Por favor, inténtelo más tarde.',
  502: 'Puerta de enlace incorrecta. Por favor, inténtelo más tarde.',
  503: 'Servicio no disponible. Por favor, inténtelo más tarde.',
  504: 'Tiempo de espera de la puerta de enlace agotado. Por favor, inténtelo más tarde.',
}

export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Error desconocido. Por favor, inténtelo más tarde.'
  }
  if (error.status === null) {
    return 'No se pudo conectar con la API. Verifique que el servidor esté encendido.'
  }
  return (
    MENSAJES_ERROR[error.status] ??
    `Parece que algo no funcionó. Código de error: ${error.status}.`
  )
}
