import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { getCatalogoPublico } from '../services/catalogo'
import { errorMessage } from '../services/errores'
import {
  cancelarRegistro,
  crearRegistro,
  listarMisRegistros,
  type Solicitud,
} from '../services/registros'

export default function MyRequestsPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([])
  const [alimentos, setAlimentos] = useState<{ id_alimento: number; nombre: string }[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [nuevo, setNuevo] = useState({ direccion_entrega: '', observaciones: '', id_alimento: 0, cantidad: 1 })

  async function cargar() {
    setLoading(true)
    try {
      setSolicitudes(await listarMisRegistros())
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let activo = true
    listarMisRegistros()
      .then((datos) => { if (activo) setSolicitudes(datos) })
      .catch((e: unknown) => { if (activo) setError(errorMessage(e)) })
      .finally(() => { if (activo) setLoading(false) })
    getCatalogoPublico()
      .then((datos) => {
        if (activo) setAlimentos(datos.map((a) => ({ id_alimento: a.id_alimento, nombre: a.nombre })))
      })
      .catch(() => {
        if (activo) setAlimentos([])
      })
    return () => { activo = false }
  }, [])

  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setError(null)
    if (!nuevo.id_alimento) {
      setError('Seleccione un alimento.')
      return
    }
    try {
      await crearRegistro({
        direccion_entrega: nuevo.direccion_entrega,
        observaciones: nuevo.observaciones || undefined,
        detalles: [
          {
            id_alimento: Number(nuevo.id_alimento),
            cantidad: Number(nuevo.cantidad),
          },
        ],
      })
      setNuevo({ direccion_entrega: '', observaciones: '', id_alimento: 0, cantidad: 1 })
      await cargar()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function cancelar(id: number) {
    if (!window.confirm('¿Cancelar esta solicitud?')) return
    try {
      await cancelarRegistro(id)
      await cargar()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <div>
      <PageHeader title="Mis solicitudes" description="5.4 · Registros asociados al id del cliente autenticado." />
      {error && <p className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-gray-600">
            <tr>
              <th className="px-4 py-3">Folio</th>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">Cargando solicitudes…</td></tr>
            )}
            {!loading && solicitudes.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">Aún no tienes solicitudes registradas.</td></tr>
            )}
            {!loading && solicitudes.map((s) => (
              <tr key={s.id_solicitud} className="border-t border-stone-100">
                <td className="px-4 py-3 font-medium">
                  <Link to={`/mis-solicitudes/${s.id_solicitud}`} className="text-emerald-700 hover:underline">
                    #{s.id_solicitud}
                  </Link>
                </td>
                <td className="px-4 py-3">{s.fecha_solicitud}</td>
                <td className="px-4 py-3">{s.detalles?.length ?? 0}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-stone-100 px-2 py-1 text-xs">{s.estado}</span></td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void cancelar(s.id_solicitud)}
                    disabled={s.estado === 'cancelada'}
                    className="text-xs text-red-700 hover:underline disabled:opacity-40"
                  >
                    Cancelar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={crear} className="mt-6 max-w-2xl space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800">Nueva solicitud</h3>
        <div>
          <label htmlFor="direccion_entrega" className="block text-sm font-medium text-gray-700">Dirección de entrega</label>
          <input
            id="direccion_entrega" name="direccion_entrega" required
            value={nuevo.direccion_entrega}
            onChange={(e) => setNuevo((a) => ({ ...a, direccion_entrega: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="id_alimento" className="block text-sm font-medium text-gray-700">Alimento</label>
            <select
              id="id_alimento" name="id_alimento" required
              value={nuevo.id_alimento ? String(nuevo.id_alimento) : ''}
              onChange={(e) => setNuevo((a) => ({ ...a, id_alimento: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="" disabled>Seleccione…</option>
              {alimentos.map((a) => <option key={a.id_alimento} value={a.id_alimento}>{a.nombre}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="cantidad" className="block text-sm font-medium text-gray-700">Cantidad (kg)</label>
            <input
              id="cantidad" name="cantidad" type="number" min="0.01" step="0.01" required
              value={nuevo.cantidad}
              onChange={(e) => setNuevo((a) => ({ ...a, cantidad: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">La cantidad se expresa en kilogramos.</p>
          </div>
        </div>
        <div>
          <label htmlFor="observaciones" className="block text-sm font-medium text-gray-700">Observaciones</label>
          <input
            id="observaciones" name="observaciones"
            value={nuevo.observaciones}
            onChange={(e) => setNuevo((a) => ({ ...a, observaciones: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white">
          Crear solicitud
        </button>
      </form>
    </div>
  )
}
