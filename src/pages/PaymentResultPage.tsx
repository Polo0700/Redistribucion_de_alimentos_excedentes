import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { confirmarPagoStripe, type Pago } from '../services/pagos'
import { errorMessage } from '../services/errores'

export default function PaymentResultPage() {
  const [params] = useSearchParams()
  const sessionId = params.get('session_id')
  const [pago, setPago] = useState<Pago | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(sessionId))

  useEffect(() => {
    if (!sessionId) return

    let activo = true
    confirmarPagoStripe(sessionId)
      .then((resultado) => {
        if (activo) setPago(resultado)
      })
      .catch((e: unknown) => {
        if (activo) setError(errorMessage(e))
      })
      .finally(() => {
        if (activo) setLoading(false)
      })

    return () => {
      activo = false
    }
  }, [sessionId])

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title="Resultado del apoyo"
        description="Confirmación del pago con Stripe."
      />

      <div className="rounded-xl border border-stone-200 bg-white p-6 text-center shadow-sm">
        {!sessionId ? (
          <>
            <h2 className="text-lg font-semibold text-gray-900">
              No encontramos la sesión de pago.
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Vuelve a iniciar el apoyo desde Pagar pedido.
            </p>
            <Link
              to="/pago"
              className="mt-4 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white"
            >
              Ir a Pagar pedido
            </Link>
          </>
        ) : loading ? (
          <p className="text-sm text-gray-500">Confirmando tu apoyo con Stripe.</p>
        ) : error ? (
          <>
            <h2 className="text-lg font-semibold text-gray-900">
              No se pudo confirmar
            </h2>
            <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
            <Link
              to="/pago"
              className="mt-4 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white"
            >
              Intentar de nuevo
            </Link>
          </>
        ) : pago ? (
          <>
            <h2 className="text-lg font-semibold text-gray-900">
              {pago.estado_pago === 'Aprobado' ? 'Apoyo aprobado' : 'Apoyo registrado'}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              {pago.estado_pago === 'Aprobado'
                ? 'Tu pedido quedó confirmado. ¡Gracias por apoyar!'
                : 'Stripe aún no confirma el pago.'}
            </p>

            <dl className="mt-5 space-y-2 text-left text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Transacción</dt>
                <dd className="font-medium">{pago.numero_serie_transaccion}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Monto</dt>
                <dd className="font-medium">${pago.monto_pagado.toFixed(2)} MXN</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Fecha y hora</dt>
                <dd>
                  {pago.fecha_pago} {pago.hora_pago}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Estado</dt>
                <dd
                  className={
                    pago.estado_pago === 'Aprobado'
                      ? 'font-medium text-emerald-700'
                      : 'font-medium text-amber-700'
                  }
                >
                  {pago.estado_pago}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/mis-pedidos"
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm"
              >
                Ver mis pedidos
              </Link>
              <Link
                to="/historial-pagos"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white"
              >
                Ver historial
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
