import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'
import { errorMessage } from '../services/errores'
import {
  cancelarOperacion,
  crearOperacion,
  listarOperaciones,
  type Operacion,
  type TipoOperacion,
} from '../services/operaciones'

type Props = {
  tipo: TipoOperacion
}

const config = {
  apartado: {
    titulo: 'Mis apartados',
    descripcion: 'Consulta los alimentos que has apartado y su fecha límite.',
    fecha: 'Fecha límite',
    lugar: 'Notas de entrega',
    ok: 'Apartado registrado correctamente.',
  },
  reservacion: {
    titulo: 'Mis reservaciones',
    descripcion: 'Consulta tus reservaciones de recogida y su estado.',
    fecha: 'Fecha de recogida',
    lugar: 'Lugar de recogida',
    ok: 'Reservación registrada correctamente.',
  },
} as const

export default function MisOperacionesPage({ tipo }: Props) {
  const ui = config[tipo]
  const [items, setItems] = useState<Operacion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [form, setForm] = useState({
    id_alimento: '',
    cantidad: '1',
    fecha_programada: '',
    hora_programada: '',
    lugar: '',
    observaciones: '',
  })

  const cargar = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await listarOperaciones(tipo))
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [tipo])

  useEffect(() => {
    void cargar()
  }, [cargar])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setAviso(null)
    const cantidad = Number(form.cantidad)
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      setAviso('La cantidad debe ser mayor a 0.')
      return
    }
    if (tipo === 'reservacion' && (!form.fecha_programada || !form.hora_programada || !form.lugar.trim())) {
      setAviso('Fecha, hora y lugar son obligatorios para la reservación.')
      return
    }

    setGuardando(true)
    try {
      await crearOperacion({
        tipo,
        id_alimento: form.id_alimento ? Number(form.id_alimento) : undefined,
        cantidad,
        fecha_programada: form.fecha_programada || undefined,
        hora_programada: form.hora_programada || undefined,
        lugar: form.lugar.trim() || undefined,
        observaciones: form.observaciones.trim() || undefined,
      })
      setForm({
        id_alimento: '',
        cantidad: '1',
        fecha_programada: '',
        hora_programada: '',
        lugar: '',
        observaciones: '',
      })
      setAviso(ui.ok)
      await cargar()
    } catch (e) {
      setAviso(errorMessage(e))
    } finally {
      setGuardando(false)
    }
  }

  async function onCancelar(id: number) {
    if (!confirm('¿Cancelar esta operación?')) return
    try {
      await cancelarOperacion(id)
      await cargar()
    } catch (e) {
      setAviso(errorMessage(e))
    }
  }

  return (
    <div>
      <PageHeader title={ui.titulo} description={ui.descripcion} />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form
          onSubmit={onSubmit}
          className="h-fit rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2 className="font-semibold text-gray-900">Nueva {tipo}</h2>
          <p className="mt-1 text-xs text-gray-500">
            El usuario se toma del token; no se envía id_usuario.
          </p>

          <div className="mt-4 space-y-3 text-sm">
            <label className="block">
              <span className="text-gray-700">ID alimento (opcional)</span>
              <input
                value={form.id_alimento}
                onChange={(e) => setForm({ ...form, id_alimento: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                inputMode="numeric"
                placeholder="Ej. 12"
              />
            </label>
            <label className="block">
              <span className="text-gray-700">Cantidad (kg)</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.cantidad}
                onChange={(e) => setForm({ ...form, cantidad: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="text-gray-700">{ui.fecha}</span>
              <input
                type="date"
                value={form.fecha_programada}
                onChange={(e) => setForm({ ...form, fecha_programada: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                required={tipo === 'reservacion'}
              />
            </label>
            {tipo === 'reservacion' && (
              <label className="block">
                <span className="text-gray-700">Hora de recogida</span>
                <input
                  type="time"
                  value={form.hora_programada}
                  onChange={(e) => setForm({ ...form, hora_programada: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  required
                />
              </label>
            )}
            <label className="block">
              <span className="text-gray-700">{ui.lugar}</span>
              <input
                value={form.lugar}
                onChange={(e) => setForm({ ...form, lugar: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                required={tipo === 'reservacion'}
                placeholder={tipo === 'reservacion' ? 'Punto de recogida' : 'Opcional'}
              />
            </label>
            <label className="block">
              <span className="text-gray-700">Observaciones</span>
              <textarea
                value={form.observaciones}
                onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                rows={3}
              />
            </label>
          </div>

          {aviso && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {aviso}
            </p>
          )}

          <button
            type="submit"
            disabled={guardando}
            className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {guardando ? 'Guardando...' : `Crear ${tipo}`}
          </button>
        </form>

        <section>
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <Skeleton key={n} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          ) : error ? (
            <StateBlock title="No se pudieron cargar las operaciones" description={error} />
          ) : items.length === 0 ? (
            <StateBlock
              title={`No tienes ${tipo}s`}
              description="Crea una operación con el formulario."
            />
          ) : (
            <div className="space-y-3">
              {items.map((op) => (
                <article
                  key={op.id_operacion}
                  className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        {op.alimento?.nombre ?? `Operación #${op.id_operacion}`}
                      </p>
                      <p className="text-sm text-gray-500">
                        {op.fecha_programada || 'Sin fecha'}
                        {op.hora_programada ? ` · ${op.hora_programada}` : ''}
                        {op.lugar ? ` · ${op.lugar}` : ''}
                      </p>
                      <p className="text-xs text-gray-500">
                        Cantidad: {Number(op.cantidad).toFixed(2)} kg · Estado: {op.estado}
                      </p>
                      {op.observaciones && (
                        <p className="mt-1 text-sm text-gray-600">{op.observaciones}</p>
                      )}
                    </div>
                    {op.estado !== 'cancelado' && (
                      <button
                        type="button"
                        onClick={() => onCancelar(op.id_operacion)}
                        className="text-sm text-red-600 hover:underline"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs text-gray-500">
            También puedes ver el apartado temporal en <Link to="/apartados" className="text-emerald-700 hover:underline">/apartados</Link>.
          </p>
        </section>
      </div>
    </div>
  )
}
