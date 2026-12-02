import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'
import { errorMessage } from '../services/errores'
import { listarOperaciones } from '../services/operaciones'
import { listarMisRegistros } from '../services/registros'
import { leerSesion } from '../services/sesion'

export default function UserPanelPage() {
  const sesion = leerSesion()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [resumen, setResumen] = useState({ pedidos: 0, apartados: 0, reservaciones: 0 })

  useEffect(() => {
    Promise.all([
      listarMisRegistros(),
      listarOperaciones('apartado'),
      listarOperaciones('reservacion'),
    ])
      .then(([pedidos, apartados, reservaciones]) => {
        setResumen({
          pedidos: pedidos.length,
          apartados: apartados.length,
          reservaciones: reservaciones.length,
        })
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <PageHeader
        title="Panel del usuario"
        description="5.9 · Accesos y resumen de tus operaciones privadas."
      />

      <div className="mb-6 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-gray-500">Usuario autenticado</p>
        <p className="text-lg font-semibold text-gray-900">{sesion?.usuario.nombre ?? 'Usuario'}</p>
        <p className="text-sm text-gray-600">{sesion?.usuario.correo}</p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <StateBlock title="No se pudo cargar el resumen" description={error} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Link to="/mis-pedidos" className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:border-emerald-300">
            <p className="text-sm text-gray-500">Mis pedidos</p>
            <p className="mt-2 text-3xl font-semibold text-emerald-700">{resumen.pedidos}</p>
            <p className="mt-1 text-xs text-gray-500">Solicitudes propias por API</p>
          </Link>
          <Link to="/mis-apartados" className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:border-emerald-300">
            <p className="text-sm text-gray-500">Mis apartados</p>
            <p className="mt-2 text-3xl font-semibold text-emerald-700">{resumen.apartados}</p>
            <p className="mt-1 text-xs text-gray-500">Apartados propios por API</p>
          </Link>
          <Link to="/mis-reservaciones" className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:border-emerald-300">
            <p className="text-sm text-gray-500">Mis reservaciones</p>
            <p className="mt-2 text-3xl font-semibold text-emerald-700">{resumen.reservaciones}</p>
            <p className="mt-1 text-xs text-gray-500">Reservaciones de recogida</p>
          </Link>
        </div>
      )}
    </div>
  )
}
