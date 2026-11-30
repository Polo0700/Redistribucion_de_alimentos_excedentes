import { useEffect, useState } from 'react'
import {
  getInformacionSecciones,
  type InformacionSecciones,
} from '../services/catalogo'
import { errorMessage } from '../services/errores'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'

export default function AboutPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<InformacionSecciones | null>(null)

  useEffect(() => {
    getInformacionSecciones()
      .then(setInfo)
      .catch((e: unknown) => setError(errorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  const stats = info
    ? [
        { label: 'Alimentos disponibles', value: String(info.totalAlimentos) },
        { label: 'Categorías activas', value: String(info.categorias.length) },
        { label: 'Avisos publicados', value: String(info.avisos.length) },
      ]
    : []

  return (
    <div>
      <PageHeader
        title="Información del programa"
        description="5.3 · Sección informativa con datos dinámicos."
      />

      {loading && (
        <div aria-label="Cargando información">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-3 h-8 w-20" />
              </div>
            ))}
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-3">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-3">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      )}

      {!loading && error && (
        <StateBlock
          title="No se pudo cargar la información"
          description={error}
          actionLabel="Reintentar"
          onAction={() => setError(null)}
        />
      )}

      {!loading && !error && info && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">{s.label}</p>
                <p className="mt-2 text-3xl font-semibold text-emerald-800">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-stone-200 bg-white p-6">
              <h2 className="text-lg font-semibold">Acerca de la plataforma</h2>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                Los contadores y categorías se calculan desde la respuesta pública de{' '}
                <code className="rounded bg-stone-100 px-1">/api/v1/cliente/catalogo</code>.
                Categorías activas: {info.categorias.join(', ') || 'ninguna'}.
              </p>
            </section>
            <section className="rounded-xl border border-stone-200 bg-white p-6">
              <h2 className="text-lg font-semibold">Avisos / Novedades</h2>
              {info.avisos.length === 0 ? (
                <p className="mt-3 text-sm text-gray-500">No hay avisos por el momento.</p>
              ) : (
                <ul className="mt-3 space-y-3 text-sm text-gray-600">
                  {info.avisos.map((item) => (
                    <li key={item} className="rounded-lg bg-stone-50 p-3">{item}</li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
