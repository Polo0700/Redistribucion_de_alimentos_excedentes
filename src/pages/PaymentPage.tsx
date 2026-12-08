import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'
import { errorMessage } from '../services/errores'
import { listarOperaciones, type Operacion } from '../services/operaciones'
import {
  crearCheckoutPago,
  crearPago,
  type Pago,
  type TipoRecursoPago,
} from '../services/pagos'
import { listarMisRegistros, type Solicitud } from '../services/registros'

type Recurso = {
  tipo: TipoRecursoPago
  id: number
  etiqueta: string
  estado: string
  detalle: string
}

const MONTOS = [50, 100, 200]

function esPendientePago(estado: string): boolean {
  return ![
    'pagado',
    'pagada',
    'cancelado',
    'cancelada',
    'expirado',
    'expirada',
    'rechazado',
    'rechazada',
  ].includes(estado.toLowerCase())
}

export default function PaymentPage() {
  const [pedidos, setPedidos] = useState<Solicitud[]>([])
  const [apartados, setApartados] = useState<Operacion[]>([])
  const [reservaciones, setReservaciones] = useState<Operacion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tipo, setTipo] = useState<TipoRecursoPago>('pedido')
  const [idRecurso, setIdRecurso] = useState<number | ''>('')
  const [monto, setMonto] = useState(50)
  const [otro, setOtro] = useState('')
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
        detalle: `${p.detalles.length} producto(s) - ${p.direccion_entrega}`,
      })
    }
    for (const a of apartados) {
      lista.push({
        tipo: 'apartado',
        id: a.id_operacion,
        etiqueta: `Apartado #${a.id_operacion}`,
        estado: a.estado,
        detalle: `${a.alimento?.nombre ?? 'Alimento'} - ${Number(a.cantidad).toFixed(2)} kg`,
      })
    }
    for (const r of reservaciones) {
      lista.push({
        tipo: 'reservacion',
        id: r.id_operacion,
        etiqueta: `Reservación #${r.id_operacion}`,
        estado: r.estado,
        detalle: `${r.fecha_programada ?? ''} ${r.hora_programada ?? ''} - ${r.lugar ?? ''}`.trim(),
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

  function montoElegido(): number | null {
    if (otro.trim() !== '') {
      if (!/^\d+$/.test(otro.trim())) return null
      const valor = Number(otro)
      return valor >= 10 && valor <= 5000 ? valor : null
    }
    return monto
  }

  async function apoyar() {
    if (!seleccionado) {
      setAviso('Selecciona una operación pendiente de confirmación.')
      return
    }
    if (!esPendientePago(seleccionado.estado)) {
      setAviso('La operación seleccionada no está pendiente de confirmación.')
      return
    }
    const valor = montoElegido()
    if (!valor) {
      setAviso('El apoyo debe ser un número entero entre 10 y 5000 pesos.')
      return
    }

    setEnviando(true)
    setAviso(null)
    setPago(null)
    try {
      const url = await crearCheckoutPago({
        tipo_recurso: tipo,
        id_solicitud: tipo === 'pedido' ? seleccionado.id : undefined,
        id_operacion: tipo !== 'pedido' ? seleccionado.id : undefined,
        monto: valor,
      })
      // Stripe hospeda el formulario de tarjeta; volvemos a /pago/resultado.
      window.location.href = url
    } catch (e) {
      setAviso(errorMessage(e))
      setEnviando(false)
    }
  }

  async function confirmarSinApoyo() {
    if (!seleccionado) {
      setAviso('Selecciona una operación pendiente de confirmación.')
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
        metodo_pago: 'tarjeta',
      })
      setPago(resultado)
      setAviso('Pedido confirmado sin apoyo.')
      await cargar()
    } catch (e) {
      setAviso(errorMessage(e))
      await cargar().catch(() => {})
    } finally {
      setEnviando(false)
    }
  }

  const valorApoyo = montoElegido()

  return (
    <div>
      <PageHeader
        title="Apóyanos y confirma tu pedido"
        description="El alimento es gratis. Tu apoyo cubre la logística."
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
            <h2 className="font-semibold">1. Elige tu pedido</h2>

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
                      {r.etiqueta} - {r.estado}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {recursosTipo.length === 0 && (
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                No tienes operaciones pendientes de confirmación.
              </p>
            )}

            {seleccionado && (
              <div className="mt-4 rounded-lg bg-stone-50 p-3 text-sm text-gray-700">
                <p className="font-medium">{seleccionado.etiqueta}</p>
                <p>{seleccionado.detalle}</p>
                <p>Estado actual: {seleccionado.estado}</p>
              </div>
            )}

            <h2 className="mt-6 font-semibold">2. Elige tu apoyo</h2>
            <p className="mt-1 text-xs text-gray-500">
              El alimento no tiene costo. El apoyo es voluntario y se cobra con
              Stripe en modo de prueba.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {MONTOS.map((valor) => (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={otro.trim() === '' && monto === valor}
                  onClick={() => {
                    setMonto(valor)
                    setOtro('')
                  }}
                  className={
                    otro.trim() === '' && monto === valor
                      ? 'rounded-lg border border-emerald-700 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800'
                      : 'rounded-lg border border-stone-300 px-4 py-2 text-sm'
                  }
                >
                  ${valor}
                </button>
              ))}
            </div>

            <label className="mt-3 block text-sm">
              <span className="text-gray-700">Otro monto (MXN)</span>
              <input
                id="monto_libre"
                type="number"
                min={10}
                max={5000}
                step={1}
                value={otro}
                onChange={(e) => setOtro(e.target.value)}
                placeholder="Ej. 150"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
              />
            </label>

            {aviso && (
              <p
                className={`mt-4 rounded-lg px-3 py-2 text-sm ${
                  pago?.estado_pago === 'Aprobado'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {aviso}
              </p>
            )}

            <button
              type="button"
              onClick={apoyar}
              disabled={
                enviando ||
                !seleccionado ||
                !esPendientePago(seleccionado?.estado ?? '') ||
                !valorApoyo
              }
              className="mt-5 w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {enviando ? 'Abriendo Stripe...' : 'Apóyanos y confirma'}
            </button>

            <div className="mt-3 text-center text-xs text-gray-500">
              o{' '}
              <button
                type="button"
                onClick={confirmarSinApoyo}
                disabled={enviando || !seleccionado || !esPendientePago(seleccionado?.estado ?? '')}
                className="text-emerald-700 underline disabled:opacity-60"
              >
                confirmar sin apoyo (gratis)
              </button>
            </div>
          </section>

          <aside className="h-fit rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Resumen</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Alimento</dt>
                <dd className="font-medium text-emerald-700">Gratis</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Apoyo logístico</dt>
                <dd className="font-medium">
                  {valorApoyo ? `$${valorApoyo}.00 MXN` : 'Monto inválido'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-stone-200 pt-2">
                <dt className="font-medium">Total del apoyo</dt>
                <dd className="font-semibold text-emerald-700">
                  {valorApoyo ? `$${valorApoyo}.00 MXN` : '-'}
                </dd>
              </div>
            </dl>

            {pago && (
              <div className="mt-5 border-t border-stone-200 pt-4">
                <h3 className="text-sm font-semibold">Confirmación sin apoyo</h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-500">Transacción</dt>
                    <dd className="font-medium">{pago.numero_serie_transaccion}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-500">Estado</dt>
                    <dd
                      className={
                        pago.estado_pago === 'Aprobado'
                          ? 'font-medium text-emerald-700'
                          : 'font-medium text-red-700'
                      }
                    >
                      {pago.estado_pago}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
