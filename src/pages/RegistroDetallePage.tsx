import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { errorMessage } from '../services/errores'
import { cancelarRegistro, obtenerRegistro, type Solicitud } from '../services/registros'

export default function RegistroDetallePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [solicitud, setSolicitud] = useState<Solicitud | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [cancelando, setCancelando] = useState(false)

  useEffect(() => {
    if (!id) return
    let activo = true
    obtenerRegistro(id)
      .then((datos) => { if (activo) setSolicitud(datos) })
      .catch((e: unknown) => { if (activo) setError(errorMessage(e)) })
      .finally(() => { if (activo) setLoading(false) })
    return () => { activo = false }
  }, [id])

  async function cancelar() {
    if (!id || !window.confirm('¿Cancelar esta solicitud?')) return
    setCancelando(true)
    try {
      await cancelarRegistro(id)
      navigate('/mis-solicitudes')
    } catch (e) {
      setError(errorMessage(e))
      setCancelando(false)
    }
  }

  return (
    <div>
      <PageHeader title="Detalle de mi solicitud" description="5.4 · Datos propios del cliente autenticado." />
      {loading && <p className="text-sm text-gray-500">Cargando solicitud…</p>}
      {error && <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {solicitud && (
        <div className="max-w-2xl space-y-5 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-gray-500">Folio</dt><dd className="font-medium">#{solicitud.id_solicitud}</dd></div>
            <div><dt className="text-gray-500">Estado</dt><dd className="font-medium">{solicitud.estado}</dd></div>
            <div><dt className="text-gray-500">Fecha</dt><dd className="font-medium">{solicitud.fecha_solicitud}</dd></div>
            <div><dt className="text-gray-500">Entrega</dt><dd className="font-medium">{solicitud.direccion_entrega}</dd></div>
          </dl>
          <div>
            <p className="text-sm font-medium text-gray-700">Alimentos solicitados</p>
            <ul className="mt-2 space-y-1 text-sm text-gray-600">
              {solicitud.detalles.map((detalle, i) => (
                <li key={detalle.id_detalle_solicitud ?? i}>
                  {detalle.alimento?.nombre ?? `Alimento ${detalle.id_alimento}`} · {detalle.cantidad} kg
                </li>
              ))}
            </ul>
          </div>
          <div className="flex gap-3">
            <Link to="/mis-solicitudes" className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-gray-700">Volver</Link>
            <button
              type="button"
              onClick={cancelar}
              disabled={cancelando || solicitud.estado === 'cancelada'}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {cancelando ? 'Cancelando…' : 'Cancelar solicitud'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
