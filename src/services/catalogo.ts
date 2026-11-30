import { apiUrl, IMAGEN_PLACEHOLDER } from '../config'
import { ApiError } from './errores'

export type Categoria = {
  id_categoria: number
  nombre: string
  descripcion?: string
  estado?: boolean
}

export type CatalogoItem = {
  id_alimento: number
  id_categoria: number
  nombre: string
  descripcion: string
  estado: boolean
  imagen_url: string | null
  categoria: Categoria | null
}

export type Alimento = CatalogoItem

export type InformacionSecciones = {
  totalAlimentos: number
  categorias: string[]
  avisos: string[]
}

// Equivalente público de apiFetch: sin token y sin redirect a /login.
async function publicFetch(url: string): Promise<Response> {
  const headers = new Headers()
  headers.set('Accept', 'application/json')

  let respuesta: Response
  try {
    respuesta = await fetch(url, { headers })
  } catch {
    throw new ApiError(null, 'Error de red al conectarse con la API')
  }

  if (!respuesta.ok) {
    throw new ApiError(respuesta.status, `ERROR HTTP status: ${respuesta.status}`)
  }

  return respuesta
}

// GET /catalogo. Sigue links.next como el sendrequest de node/react.
export async function getCatalogoPublico(): Promise<CatalogoItem[]> {
  const items: CatalogoItem[] = []
  let url: string | null = apiUrl('catalogo')

  while (url) {
    const respuesta = await publicFetch(url)
    const cuerpo = await respuesta.json()
    const catalogo = cuerpo.catalogo as {
      data: CatalogoItem[]
      links?: { next?: string | null }
    }

    items.push(...(catalogo.data ?? []))
    url = catalogo.links?.next ?? null
  }

  return items
}

// GET /catalogo/{id}. Un 404 se convierte en ApiError(404).
export async function getDetalleRecurso(id: number | string): Promise<Alimento> {
  const respuesta = await publicFetch(apiUrl(`catalogo/${id}`))
  const cuerpo = await respuesta.json()
  return cuerpo.alimento as Alimento
}

// No existe endpoint /secciones: se deriva del propio catálogo (decisión 2).
export async function getInformacionSecciones(): Promise<InformacionSecciones> {
  const items = await getCatalogoPublico()
  const categorias = [
    ...new Set(
      items
        .map((item) => item.categoria?.nombre)
        .filter((nombre): nombre is string => Boolean(nombre)),
    ),
  ]
  const totalAlimentos = items.length

  return {
    totalAlimentos,
    categorias,
    avisos: [
      `Hay ${totalAlimentos} alimentos disponibles en ${categorias.length} categorías.`,
      ...(totalAlimentos > 0
        ? ['Consulta el detalle de cada alimento para ver su disponibilidad.']
        : []),
    ],
  }
}

export function normalizarImagen(url: string | null): string {
  if (!url) return IMAGEN_PLACEHOLDER
  if (url.startsWith('http')) return url
  return `http://127.0.0.1:8000${url.startsWith('/') ? '' : '/'}${url}`
}
