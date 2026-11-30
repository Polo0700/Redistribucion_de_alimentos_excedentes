// Configuración de conexión con la API pública del cliente (Actividad 5.3).
// Copiado de la rama node/react y adaptado: apunta a /cliente y no usa token.
export const API_BASE = 'http://127.0.0.1:8000/api/v1/cliente'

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
