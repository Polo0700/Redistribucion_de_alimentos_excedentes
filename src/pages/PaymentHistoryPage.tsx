import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'
import { errorMessage } from '../services/errores'
import { listarPagos, type Pago } from '../services/pagos'

function etiquetaRecurso(p: Pago): string {
  if (p.tipo_recurso === 'donacion') return 'Donación'
  if (p.tipo_recurso === 'pedido') return `Pedido #${p.id_solicitud}`
  if (p.tipo_recurso === 'apartado') return `Apartado #${p.id_operacion}`
  return `Reservación #${p.id_operacion}`
}

export default function PaymentHistoryPage() {
  const [pagos, setPagos] = useState<Pago[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listarPagos()
      .then(setPagos)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <PageHeader
        title="Historial de pagos"
        description="Consulta tus pagos y confirmaciones."
        action={
          <Link to="/pago" className="text-sm text-emerald-700 hover:underline">
            Pagar pedido
          </Link>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <StateBlock title="No se pudo cargar el historial" description={error} />
      ) : pagos.length === 0 ? (
        <StateBlock
          title="No hay pagos registrados"
          description="Tus confirmaciones aparecerán aquí."
          actionLabel="Ir a confirmar"
          onAction={() => {
            window.location.href = '/pago'
          }}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">Recurso</th>
                <th className="px-4 py-3">Fecha/Hora</th>
                <th className="px-4 py-3">Método de pago</th>
                <th className="px-4 py-3">Transacción</th>
                <th className="px-4 py-3">Monto</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {pagos.map((p) => (
                <tr key={p.id_pago} className="border-t border-stone-100 align-top">
                  <td className="px-4 py-3 font-medium">{etiquetaRecurso(p)}</td>
                  <td className="px-4 py-3">{p.fecha_pago} {p.hora_pago}</td>
                  <td className="px-4 py-3">{p.metodo_pago}</td>
                  <td className="px-4 py-3">
                    <div>{p.numero_serie_transaccion}</div>
                    <div className="text-xs text-gray-500">{p.referencia_pasarela}</div>
                  </td>
                  <td className="px-4 py-3">
                    ${Number(p.monto_pagado ?? 0).toFixed(2)} MXN
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-xs ${
                      p.estado_pago === 'Aprobado'
                        ? 'bg-emerald-100 text-emerald-800'
                        : p.estado_pago === 'Rechazado'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-stone-100 text-gray-700'
                    }`}>
                      {p.estado_pago}
                    </span>
                    {p.mensaje_respuesta && (
                      <p className="mt-1 max-w-xs text-xs text-gray-500">{p.mensaje_respuesta}</p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
