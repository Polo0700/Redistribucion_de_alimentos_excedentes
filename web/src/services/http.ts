// Capa HTTP para Fetch.
// Las peticiones privadas inyectan Authorization: Bearer <token>.
// Las públicas (login/register/catalogo) no envían token.
import { apiUrl } from '../config'
import { ApiError } from './errores'
import { limpiarSesion, leerSesion } from './sesion'

type Opciones = {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  cuerpo?: unknown
  formData?: FormData
  privada?: boolean
}

async function request(recurso: string, opciones: Opciones = {}): Promise<Response> {
  const { metodo = 'GET', cuerpo, formData, privada = true } = opciones
  const headers = new Headers()
  headers.set('Accept', 'application/json')

  if (formData) {
    // Sin Content-Type: el navegador agrega el boundary de multipart.
  } else if (cuerpo !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  if (privada) {
    const sesion = leerSesion()
    if (!sesion?.token) throw new ApiError(401, 'Inicie sesión para continuar.')
    headers.set('Authorization', `Bearer ${sesion.token}`)
  }

  let respuesta: Response
  try {
    respuesta = await fetch(apiUrl(recurso), {
      method: metodo,
      headers,
      body: formData ?? (cuerpo === undefined ? undefined : JSON.stringify(cuerpo)),
    })
  } catch {
    throw new ApiError(null, 'Error de red al conectarse con la API')
  }

  // 401: token inválido/caducado, limpiar sesión y volver al login.
  if (privada && respuesta.status === 401) {
    limpiarSesion()
    if (!window.location.pathname.startsWith('/login')) {
      window.location.assign('/login')
    }
  }

  if (!respuesta.ok) {
    let campos: Record<string, string[]> | undefined
    let mensaje: string | undefined
    try {
      const cuerpoError = (await respuesta.json()) as {
        message?: string
        errors?: Record<string, string[]>
      }
      mensaje = cuerpoError.message
      campos = cuerpoError.errors
    } catch {
      // La API no siempre devuelve JSON (por ejemplo un 500 de Laravel).
    }
    throw new ApiError(
      respuesta.status,
      mensaje || `ERROR HTTP status: ${respuesta.status}`,
      campos,
    )
  }

  return respuesta
}

export function privateFetch(recurso: string, opciones: Opciones = {}): Promise<Response> {
  return request(recurso, { ...opciones, privada: true })
}

export function publicRequest(recurso: string, opciones: Opciones = {}): Promise<Response> {
  return request(recurso, { ...opciones, privada: false })
}
