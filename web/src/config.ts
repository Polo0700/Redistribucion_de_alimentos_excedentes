// Configuración de conexión con la API del cliente.
export const API_BASE =
  import.meta.env.VITE_API_BASE ?? 'http://127.0.0.1:8000/api/v1/cliente'

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

export const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY ?? ''

// Nombres completos, en orden alfabético por primer apellido.
export const EQUIPO = ['Rito Águila', 'Cristóbal Morales', 'Jorge Moreno']

export const apiUrl = (recurso: string): string => `${API_BASE}/${recurso}`

export const IMAGEN_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">' +
      '<rect width="400" height="300" fill="#e5e7eb"/>' +
      '<text x="200" y="150" font-family="sans-serif" font-size="16" ' +
      'fill="#9ca3af" text-anchor="middle">Sin imagen</text>' +
      '</svg>',
  )
