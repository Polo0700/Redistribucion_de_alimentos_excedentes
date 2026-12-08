// registro, login, logout y perfil del cliente autenticado.
import { ApiError } from './errores'
import { privateFetch, publicRequest } from './http'
import {
  guardarSesion,
  limpiarSesion,
  type SesionCliente,
  type UsuarioSesion,
} from './sesion'

export type DatosRegistro = {
  nombre: string
  apellido: string
  correo: string
  telefono: string
  direccion: string
  password: string
  password_confirmation: string
  recaptcha_token?: string
}

export type DatosPerfil = {
  nombre: string
  apellido: string
  telefono: string
  direccion: string
}

type RespuestaAuth = { token: string; usuario: UsuarioSesion; message?: string }

async function leerJson<T>(respuesta: Response): Promise<T> {
  return (await respuesta.json()) as T
}

export async function registrarCliente(datos: DatosRegistro): Promise<SesionCliente> {
  const respuesta = await publicRequest('register', { metodo: 'POST', cuerpo: datos })
  const cuerpo = await leerJson<RespuestaAuth>(respuesta)
  const sesion: SesionCliente = { token: cuerpo.token, usuario: cuerpo.usuario }
  guardarSesion(sesion)
  return sesion
}

export async function iniciarSesion(correo: string, password: string): Promise<SesionCliente> {
  const respuesta = await publicRequest('login', {
    metodo: 'POST',
    cuerpo: { correo, password },
  })
  const cuerpo = await leerJson<RespuestaAuth>(respuesta)
  const sesion: SesionCliente = { token: cuerpo.token, usuario: cuerpo.usuario }
  guardarSesion(sesion)
  return sesion
}

export async function iniciarSesionGoogle(idToken: string): Promise<SesionCliente> {
  const respuesta = await publicRequest('auth/google', {
    metodo: 'POST',
    cuerpo: { id_token: idToken },
  })
  const cuerpo = await leerJson<RespuestaAuth>(respuesta)
  const sesion: SesionCliente = { token: cuerpo.token, usuario: cuerpo.usuario }
  guardarSesion(sesion)
  return sesion
}

export async function cerrarSesion(): Promise<void> {
  try {
    await privateFetch('logout', { metodo: 'POST' })
  } finally {
    // Se limpia aunque la API falle: nunca queda un token huérfano.
    limpiarSesion()
  }
}

export async function obtenerPerfil(): Promise<UsuarioSesion> {
  const respuesta = await privateFetch('perfil')
  const cuerpo = await leerJson<{ usuario: UsuarioSesion }>(respuesta)
  return cuerpo.usuario
}

export async function actualizarPerfil(datos: DatosPerfil): Promise<UsuarioSesion> {
  const respuesta = await privateFetch('perfil', { metodo: 'PATCH', cuerpo: datos })
  const cuerpo = await leerJson<{ usuario: UsuarioSesion }>(respuesta)
  return cuerpo.usuario
}

export function esErrorDeValidacion(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 422
}
