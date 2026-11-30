// Actividad 5.4: sesión del cliente final guardada en sessionStorage.
// Se borra al cerrar la pestaña, permitiendo probar Cliente A y Cliente B
// en ventanas independientes.

export type UsuarioSesion = {
  id: number
  nombre: string
  apellido?: string
  correo: string
  rol?: string
}

export type SesionCliente = {
  token: string
  usuario: UsuarioSesion
}

const CLAVE_SESION = 'cliente_sesion'

export function leerSesion(): SesionCliente | null {
  try {
    const raw = sessionStorage.getItem(CLAVE_SESION)
    if (!raw) return null
    const sesion = JSON.parse(raw) as SesionCliente
    return sesion?.token ? sesion : null
  } catch {
    return null
  }
}

export function guardarSesion(sesion: SesionCliente): void {
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
}

export function limpiarSesion(): void {
  sessionStorage.removeItem(CLAVE_SESION)
}
