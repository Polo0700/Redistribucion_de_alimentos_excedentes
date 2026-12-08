import { privateFetch } from './http'

export type TipoRecursoPago = 'pedido' | 'apartado' | 'reservacion' | 'donacion'
export type MetodoPago = 'tarjeta' | 'transferencia' | 'paypal' | 'stripe' | 'mercado_pago'

export type Pago = {
  id_pago: number
  id_usuario: number
  tipo_recurso: TipoRecursoPago
  id_solicitud?: number | null
  id_operacion?: number | null
  numero_serie_transaccion: string
  metodo_pago: MetodoPago
  fecha_pago: string
  hora_pago: string
  monto_pagado: number
  moneda?: string
  tipo_costo?: string
  estado_pago: string
  referencia_pasarela?: string | null
  mensaje_respuesta?: string | null
  recurso?: {
    id: number
    estado: string
    fecha?: string | null
  } | null
  created_at?: string
}

export type DatosPago = {
  tipo_recurso: TipoRecursoPago
  id_solicitud?: number
  id_operacion?: number
  metodo_pago: MetodoPago
  forzar_rechazo?: boolean
}

type ListaPagos = { data: Pago[] }

export async function listarPagos(): Promise<Pago[]> {
  const respuesta = await privateFetch('pagos')
  const cuerpo = (await respuesta.json()) as { pagos: ListaPagos }
  return cuerpo.pagos.data ?? []
}

export async function crearPago(datos: DatosPago): Promise<Pago> {
  const respuesta = await privateFetch('pagos', {
    metodo: 'POST',
    cuerpo: datos,
  })
  const cuerpo = (await respuesta.json()) as { pago: Pago }
  return cuerpo.pago
}

export type DatosCheckoutPago = {
  tipo_recurso: TipoRecursoPago
  id_solicitud?: number
  id_operacion?: number
  monto: number
}

// Apoyo voluntario con Stripe Checkout: devuelve la URL hospedada.
export async function crearCheckoutPago(datos: DatosCheckoutPago): Promise<string> {
  const respuesta = await privateFetch('pagos/checkout', {
    metodo: 'POST',
    cuerpo: datos,
  })
  const cuerpo = (await respuesta.json()) as { url: string }
  return cuerpo.url
}

export async function confirmarPagoStripe(sessionId: string): Promise<Pago> {
  const respuesta = await privateFetch('pagos/confirmar', {
    metodo: 'POST',
    cuerpo: { session_id: sessionId },
  })
  const cuerpo = (await respuesta.json()) as { pago: Pago }
  return cuerpo.pago
}
