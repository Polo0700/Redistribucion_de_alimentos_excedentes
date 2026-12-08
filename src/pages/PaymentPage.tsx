import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'
import { errorMessage } from '../services/errores'
import { listarOperaciones, type Operacion } from '../services/operaciones'
import { crearPago, type MetodoPago, type Pago, type TipoRecursoPago } from '../services/pagos'
import { listarMisRegistros, type Solicitud } from '../services/registros'

type Recurso = {
  tipo: TipoRecursoPago
  id: number
  etiqueta: string
  estado: string
  detalle: string
}

const METODOS: { value: MetodoPago; label: string }[] = [
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'transferencia', label: 'Transferencia / referencia' },
  { value: 'paypal', label: 'PayPal' },
  { value: 'stripe', label: 'Stripe' },
  { value: 'mercado_pago', label: 'Mercado Pago' },
]

function esPendientePago(estado: string): boolean {
  return !['pagado', 'pagada', 'cancelado', 'cancelada', 'expirado', 'expirada', 'rechazado', 'rechazada'].includes(estado.toLowerCase())
}

export default function PaymentPage() {
  const [pedidos, setPedidos] = useState<Solicitud[]>([])
  const [apartados, setApartados] = useState<Operacion[]>([])
  const [reservaciones, setReservaciones] = useState<Operacion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tipo, setTipo] = useState<TipoRecursoPago>('pedido')
  const [idRecurso, setIdRecurso] = useState<number | ''>('')
  const [metodo, setMetodo] = useState<MetodoPago>('tarjeta')
  const [forzarRechazo, setForzarRechazo] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [pago, setPago] = useState<Pago | null>(null)

  async function cargar() {
    setLoading(true)
    setError(null)
    try {
      const [p, a, r] = await Promise.all([
        listarMisRegistros(),
        listarOperaciones('apartado'),
        listarOperaciones('reservacion'),
      ])
      setPedidos(p)
      setApartados(a)
      setReservaciones(r)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void cargar()
  }, [])

  const recursos = useMemo<Recurso[]>(() => {
    const lista: Recurso[] = []
    for (const p of pedidos) {
      lista.push({
        tipo: 'pedido',
        id: p.id_solicitud,
        etiqueta: `Pedido #${p.id_solicitud}`,
        estado: p.estado,
        detalle: `${p.detalles.length} producto(s) · ${p.direccion_entrega}`,
      })
    }
    for (const a of apartados) {
      lista.push({
        tipo: 'apartado',
        id: a.id_operacion,
        etiqueta: `Apartado #${a.id_operacion}`,
        estado: a.estado,
        detalle: `${a.alimento?.nombre ?? 'Alimento'} · ${Number(a.cantidad).toFixed(2)} kg`,
      })
    }
    for (const r of reservaciones) {
      lista.push({
        tipo: 'reservacion',
        id: r.id_operacion,
        etiqueta: `Reservación #${r.id_operacion}`,
        estado: r.estado,
        detalle: `${r.fecha_programada ?? ''} ${r.hora_programada ?? ''} · ${r.lugar ?? ''}`.trim(),
      })
    }
    return lista
  }, [pedidos, apartados, reservaciones])

  const recursosTipo = recursos.filter((r) => r.tipo === tipo && esPendientePago(r.estado))
  const seleccionado = recursos.find((r) => r.tipo === tipo && r.id === idRecurso)

  useEffect(() => {
    const primero = recursos.find((r) => r.tipo === tipo && esPendientePago(r.estado))
    setIdRecurso(primero?.id ?? '')
  }, [tipo, recursos])

  async function pagar() {
    if (!seleccionado) {
      setAviso('Selecciona una operación pendiente de confirmación.')
      return
    }
    if (!esPendientePago(seleccionado.estado)) {
      setAviso('La operación seleccionada no está pendiente de confirmación.')
      return
    }

    setEnviando(true)
    setAviso(null)
    setPago(null)
    try {
      const resultado = await crearPago({
        tipo_recurso: tipo,
        id_solicitud: tipo === 'pedido' ? seleccionado.id : undefined,
        id_operacion: tipo !== 'pedido' ? seleccionado.id : undefined,
        metodo_pago: metodo,
        forzar_rechazo: forzarRechazo || undefined,
      })
      setPago(resultado)
      setAviso('Donación confirmada correctamente.')
      await cargar()
    } catch (e) {
      const msg = errorMessage(e)
      setAviso(msg)
      // recargar para reflejar posibles cambios/rechazos
      await cargar().catch(() => {})
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Confirmar donación"
        description="Confirma la donación de tu operación."
        action={
          <div className="flex items-center gap-4">
            <Link to="/donar" className="text-sm text-emerald-700 hover:underline">
              Donar
            </Link>
            <Link to="/historial-pagos" className="text-sm text-emerald-700 hover:underline">
              Ver historial
            </Link>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : error ? (
        <StateBlock title="No se pudieron cargar operaciones" description={error} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold">Confirmar donación</h2>
            <p className="mt-1 text-xs text-gray-500">
              No se cobra dinero real. El monto se registra como $0.00 MXN por donación.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="text-gray-700">Tipo de operación</span>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as TipoRecursoPago)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                >
                  <option value="pedido">Pedido</option>
                  <option value="apartado">Apartado</option>
                  <option value="reservacion">Reservación</option>
                </select>
              </label>

              <label className="block text-sm">
                <span className="text-gray-700">Operación</span>
                <select
                  value={idRecurso}
                  onChange={(e) => setIdRecurso(e.target.value ? Number(e.target.value) : '')}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                >
                  <option value="">Selecciona...</option>
                  {recursosTipo.map((r) => (
                    <option key={`${r.tipo}-${r.id}`} value={r.id}>
                      {r.etiqueta} — {r.estado}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {seleccionado && (
              <div className="mt-4 rounded-lg bg-stone-50 p-3 text-sm text-gray-700">
                <p className="font-medium">{seleccionado.etiqueta}</p>
                <p>{seleccionado.detalle}</p>
                <p>Estado actual: {seleccionado.estado}</p>
              </div>
            )}

            <fieldset className="mt-5">
              <legend className="text-sm font-medium text-gray-700">Método de donación</legend>
              <div className="mt-2 space-y-2">
                {METODOS.map((m) => (
                  <label key={m.value} className="flex items-center gap-3 rounded-lg border border-stone-200 p-3 text-sm">
                    <input
                      type="radio"
                      name="metodo"
                      checked={metodo === m.value}
                      onChange={() => setMetodo(m.value)}
                    />
                    {m.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="mt-4 flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={forzarRechazo}
                onChange={(e) => setForzarRechazo(e.target.checked)}
              />
              Simular rechazo de pasarela (prueba)
            </label>

            {aviso && (
              <p className={`mt-4 rounded-lg px-3 py-2 text-sm ${
                pago?.estado_pago === 'Aprobado' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
              }`}>
                {aviso}
              </p>
            )}

            <button
              type="button"
              onClick={pagar}
              disabled={enviando || !seleccionado || !esPendientePago(seleccionado?.estado ?? '')}
              className="mt-5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {enviando ? 'Procesando...' : 'Confirmar donación'}
            </button>
          </section>

          <aside className="h-fit rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Resultado de transacción</h2>
            {pago ? (
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-gray-500">Transacción</dt><dd className="font-medium">{pago.numero_serie_transaccion}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-gray-500">Referencia</dt><dd>{pago.referencia_pasarela}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-gray-500">Fecha</dt><dd>{pago.fecha_pago}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-gray-500">Hora</dt><dd>{pago.hora_pago}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-gray-500">Método</dt><dd>{pago.metodo_pago}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-gray-500">Monto</dt><dd>$0.00 MXN</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-gray-500">Estado</dt><dd className={pago.estado_pago === 'Aprobado' ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>{pago.estado_pago}</dd></div>
                <div className="pt-2 text-xs text-gray-500">{pago.mensaje_respuesta}</div>
              </dl>
            ) : (
              <p className="mt-3 text-sm text-gray-500">
                Aquí verás el resultado de la confirmación.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
