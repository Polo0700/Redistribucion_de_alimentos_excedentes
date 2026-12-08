import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { confirmarDonacion } from '../services/donaciones'
import { errorMessage } from '../services/errores'
import type { Pago } from '../services/pagos'

export default function DonationResultPage() {
  const [params] = useSearchParams()
  const sessionId = params.get('session_id')
  const [pago, setPago] = useState<Pago | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(sessionId))

  useEffect(() => {
    if (!sessionId) return

    let activo = true
    confirmarDonacion(sessionId)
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
      <PageHeader title="Resultado de la donación" description="Confirmación del pago." />

      <div className="rounded-xl border border-stone-200 bg-white p-6 text-center shadow-sm">
        {!sessionId ? (
          <>
            <h2 className="text-lg font-semibold text-gray-900">
              No encontramos la sesión de pago.
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Vuelve a iniciar una donación desde la página Donar.
            </p>
          </>
        ) : loading ? (
          <p className="text-sm text-gray-500">Confirmando tu donación…</p>
        ) : error ? (
          <>
            <h2 className="text-lg font-semibold text-gray-900">No se pudo confirmar</h2>
            <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
          </>
        ) : pago ? (
          <>
            <h2 className="text-lg font-semibold text-gray-900">
              {pago.estado_pago === 'Aprobado' ? 'Donación aprobada' : 'Donación registrada'}
            </h2>
            <dl className="mx-auto mt-4 max-w-sm space-y-2 text-left text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Transacción</dt>
                <dd className="font-medium">{pago.numero_serie_transaccion}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Monto</dt>
                <dd className="font-medium">
                  ${Number(pago.monto_pagado ?? 0).toFixed(2)} MXN
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Estado</dt>
                <dd className="font-medium">{pago.estado_pago}</dd>
              </div>
            </dl>
          </>
        ) : null}

        <Link
          to="/historial-pagos"
          className="mt-6 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
        >
          Ver historial
        </Link>
      </div>
    </div>
  )
}
