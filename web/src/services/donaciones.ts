// Donaciones voluntarias con Stripe Checkout.
// El backend crea la sesión y confirma el pago al volver del checkout.
import { privateFetch } from './http'
import type { Pago } from './pagos'

export async function crearCheckoutDonacion(monto: number): Promise<string> {
  const respuesta = await privateFetch('donaciones/checkout', {
    metodo: 'POST',
    cuerpo: { monto },
  })
  const cuerpo = (await respuesta.json()) as { url: string }
  return cuerpo.url
}

export async function confirmarDonacion(sessionId: string): Promise<Pago> {
  const respuesta = await privateFetch('donaciones/confirmar', {
    metodo: 'POST',
    cuerpo: { session_id: sessionId },
  })
  const cuerpo = (await respuesta.json()) as { pago: Pago }
  return cuerpo.pago
}
