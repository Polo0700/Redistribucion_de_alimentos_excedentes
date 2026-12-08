// Sesión del cliente guardada en sessionStorage.
// Se borra al cerrar la pestaña, útil para probar cuentas distintas.

export type UsuarioSesion = {
  id: number
  nombre: string
  apellido?: string
  correo: string
  rol?: string
  avatar_url?: string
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

export function actualizarUsuarioSesion(usuario: UsuarioSesion): void {
  const actual = leerSesion()
  if (actual) guardarSesion({ ...actual, usuario })
}
