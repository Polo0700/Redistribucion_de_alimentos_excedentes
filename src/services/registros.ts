// Registros propios del cliente (solicitudes/pedidos) por id_usuario autenticado.
import { privateFetch } from './http'

export type DetalleSolicitud = {
  id_detalle_solicitud?: number
  id_alimento: number
  cantidad: number | string
  precio?: number
  importe?: number
  total?: number
  estado?: string
  alimento?: { id_alimento: number; nombre: string; imagen_url?: string | null }
}

export type Solicitud = {
  id_solicitud: number
  id_usuario: number
  fecha_solicitud: string
  estado: string
  direccion_entrega: string
  observaciones?: string | null
  total?: number
  moneda?: string
  tipo_costo?: string
  detalles: DetalleSolicitud[]
}

export type DetallePedido = {
  id_alimento: number
  cantidad: number
}

export type DatosSolicitud = {
  direccion_entrega: string
  observaciones?: string
  detalles: DetallePedido[]
}

type ListaSolicitudes = {
  data: Solicitud[]
  links?: { next?: string | null }
}

export async function listarMisRegistros(): Promise<Solicitud[]> {
  const respuesta = await privateFetch('mis-registros')
  const cuerpo = (await respuesta.json()) as { solicitudes: ListaSolicitudes }
  return cuerpo.solicitudes.data ?? []
}

export async function obtenerRegistro(id: number | string): Promise<Solicitud> {
  const respuesta = await privateFetch(`mis-registros/${id}`)
  const cuerpo = (await respuesta.json()) as { solicitud: Solicitud }
  return cuerpo.solicitud
}

export async function crearRegistro(datos: DatosSolicitud): Promise<Solicitud> {
  const respuesta = await privateFetch('mis-registros', { metodo: 'POST', cuerpo: datos })
  const cuerpo = (await respuesta.json()) as { solicitud: Solicitud }
  return cuerpo.solicitud
}

export async function cancelarRegistro(id: number | string): Promise<Solicitud> {
  const respuesta = await privateFetch(`mis-registros/${id}`, { metodo: 'DELETE' })
  const cuerpo = (await respuesta.json()) as { solicitud: Solicitud }
  return cuerpo.solicitud
}
