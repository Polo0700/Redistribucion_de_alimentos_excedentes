// Errores de la API: ApiError incluye status y campos de validación (422).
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
  400: 'Revisa los datos e intenta de nuevo.',
  401: 'Tu sesión expiró. Inicia sesión de nuevo.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'No encontramos la información solicitada.',
  422: 'Revisa los datos del formulario.',
  500: 'Algo salió mal. Intenta de nuevo más tarde.',
  502: 'El servicio no respondió. Intenta de nuevo.',
  503: 'El servicio no está disponible. Intenta de nuevo más tarde.',
  504: 'El servicio tardó demasiado. Intenta de nuevo.',
}

export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Error desconocido. Por favor, inténtelo más tarde.'
  }
  if (error.status === null) {
    return 'No pudimos conectar. Revisa tu conexión e intenta de nuevo.'
  }
  // Errores de validación: mostrar el primer campo con problema.
  if (error.campos) {
    const primero = Object.values(error.campos)[0]?.[0]
    if (primero) return primero
  }
  // Mensaje propio del backend (por ejemplo "Credenciales incorrectas" o
  // "Donación rechazada."). Se ignora el mensaje técnico de respaldo.
  if (
    error.message &&
    !error.message.startsWith('ERROR HTTP status:') &&
    error.message !== 'Unauthenticated.'
  ) {
    return error.message
  }
  return (
    MENSAJES_ERROR[error.status] ??
    'No pudimos completar la operación. Intenta de nuevo.'
  )
}
