import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'
import { errorMessage } from '../services/errores'
import { cancelarRegistro, listarMisRegistros, type Solicitud } from '../services/registros'

export default function MyOrdersPage() {
  const [pedidos, setPedidos] = useState<Solicitud[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  async function cargar() {
    setLoading(true)
    setError(null)
    try {
      setPedidos(await listarMisRegistros())
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void cargar()
  }, [])

  async function onCancelar(id: number) {
    if (!confirm('¿Cancelar este pedido?')) return
    setAviso(null)
    try {
      await cancelarRegistro(id)
      setAviso('Pedido cancelado.')
      await cargar()
    } catch (e) {
      setAviso(errorMessage(e))
    }
  }

  return (
    <div>
      <PageHeader
        title="Mis pedidos"
        description="Consulta y administra tus pedidos."
      />

      {aviso && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{aviso}</p>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <Skeleton key={n} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <StateBlock title="No se pudieron cargar tus pedidos" description={error} />
      ) : pedidos.length === 0 ? (
        <StateBlock
          title="Aún no tienes pedidos"
          description="Tus pedidos confirmados aparecerán aquí."
          actionLabel="Ir al carrito"
          onAction={() => {
            window.location.href = '/carrito'
          }}
        />
      ) : (
        <div className="space-y-4">
          {pedidos.map((p) => (
            <article
              key={p.id_solicitud}
              className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-900">Pedido #{p.id_solicitud}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(p.fecha_solicitud).toLocaleString()} · Estado: {p.estado}
                  </p>
                  <p className="text-sm text-gray-500">
                    {p.direccion_entrega}
                    {p.observaciones ? ` · ${p.observaciones}` : ''}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-medium text-emerald-700">Sin costo · Donación</p>
                  <p className="text-gray-500">Total: $0.00 MXN</p>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-gray-500">
                    <tr>
                      <th className="py-2 pr-3">Producto</th>
                      <th className="py-2 pr-3">Cantidad</th>
                      <th className="py-2 pr-3">Precio</th>
                      <th className="py-2">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.detalles.map((d, idx) => (
                      <tr key={d.id_detalle_solicitud ?? idx} className="border-t border-stone-100">
                        <td className="py-2 pr-3">{d.alimento?.nombre ?? `Alimento ${d.id_alimento}`}</td>
                        <td className="py-2 pr-3">{Number(d.cantidad).toFixed(2)} kg</td>
                        <td className="py-2 pr-3">$0.00</td>
                        <td className="py-2">$0.00</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap gap-3 text-sm">
                <Link
                  to={`/mis-solicitudes/${p.id_solicitud}`}
                  className="text-emerald-700 hover:underline"
                >
                  Ver detalle
                </Link>
                {p.estado.toLowerCase() === 'pendiente' && (
                  <Link to="/pago" className="text-emerald-700 hover:underline">
                    Pagar pedido
                  </Link>
                )}
                {!['cancelado', 'cancelada'].includes(p.estado) && (
                  <button
                    type="button"
                    onClick={() => onCancelar(p.id_solicitud)}
                    className="text-red-600 hover:underline"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
