import { privateFetch } from './http'
import type { Alimento } from './catalogo'

export type TipoOperacion = 'apartado' | 'reservacion'

export type Operacion = {
  id_operacion: number
  id_usuario: number
  tipo: TipoOperacion
  id_alimento?: number | null
  cantidad: number | string
  fecha_programada?: string | null
  hora_programada?: string | null
  lugar?: string | null
  estado: string
  observaciones?: string | null
  alimento?: Pick<Alimento, 'id_alimento' | 'nombre' | 'imagen_url'> & {
    categoria?: string
  }
  created_at?: string
}

export type DatosOperacion = {
  tipo: TipoOperacion
  id_alimento?: number
  cantidad: number
  fecha_programada?: string
  hora_programada?: string
  lugar?: string
  observaciones?: string
}

type ListaOperaciones = {
  data: Operacion[]
}

export async function listarOperaciones(tipo: TipoOperacion): Promise<Operacion[]> {
  const respuesta = await privateFetch(`operaciones?tipo=${tipo}`)
  const cuerpo = (await respuesta.json()) as { operaciones: ListaOperaciones }
  return cuerpo.operaciones.data ?? []
}

export async function crearOperacion(datos: DatosOperacion): Promise<Operacion> {
  const respuesta = await privateFetch('operaciones', {
    metodo: 'POST',
    cuerpo: datos,
  })
  const cuerpo = (await respuesta.json()) as { operacion: Operacion }
  return cuerpo.operacion
}

export async function cancelarOperacion(id: number): Promise<void> {
  await privateFetch(`operaciones/${id}`, { metodo: 'DELETE' })
}
