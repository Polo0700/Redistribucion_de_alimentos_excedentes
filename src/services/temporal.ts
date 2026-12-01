// Almacenamiento temporal de la actividad 5.7 (sin autenticación).
// Dueño único de las tres claves: nadie más escribe en storage.

export type LineaCarrito = { id_alimento: number; cantidad: number }
export type Favorito = { id_alimento: number; fecha_agregado: string }
export type Apartado = {
  id_alimento: number
  cantidad: number
  creado_en: string
  fecha_limite: string
  estado: 'activo' | 'vencido'
}
export type EstadoTemporal = {
  carrito: LineaCarrito[]
  favoritos: Favorito[]
  apartados: Apartado[]
}

const CLAVES = {
  carrito: 'cliente_carrito_v1',
  favoritos: 'cliente_favoritos_v1',
  apartados: 'cliente_apartados_v1',
} as const

function leer<T>(clave: string, almacen: Storage): T[] {
  try {
    const texto = almacen.getItem(clave)
    if (!texto) return []
    const datos: unknown = JSON.parse(texto)
    return Array.isArray(datos) ? (datos as T[]) : []
  } catch {
    // Storage corrupto o inexistente: la app debe seguir funcionando.
    return []
  }
}

function guardar<T>(clave: string, almacen: Storage, datos: T[]): void {
  almacen.setItem(clave, JSON.stringify(datos))
}

export function leerEstado(): EstadoTemporal {
  return {
    carrito: leer<LineaCarrito>(CLAVES.carrito, sessionStorage),
    favoritos: leer<Favorito>(CLAVES.favoritos, localStorage),
    apartados: leer<Apartado>(CLAVES.apartados, sessionStorage),
  }
}

export function guardarCarrito(lineas: LineaCarrito[]): void {
  guardar(CLAVES.carrito, sessionStorage, lineas)
}

export function guardarFavoritos(favoritos: Favorito[]): void {
  guardar(CLAVES.favoritos, localStorage, favoritos)
}

export function guardarApartados(apartados: Apartado[]): void {
  guardar(CLAVES.apartados, sessionStorage, apartados)
}

export function normalizarCantidad(valor: number): number {
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error('Cantidad inválida')
  }
  return valor
}

export function hoy(): string {
  return new Date().toISOString().slice(0, 10)
}

export function estadoApartado(fechaLimite: string): 'activo' | 'vencido' {
  return new Date(fechaLimite).getTime() < new Date(`${hoy()}T00:00:00`).getTime()
    ? 'vencido'
    : 'activo'
}

export function fechaPorDefecto(): string {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + 2)
  return fecha.toISOString().slice(0, 10)
}
