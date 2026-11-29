import { useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'

const mockStats = [
  { label: 'Alimentos disponibles', value: '128' },
  { label: 'Categorías activas', value: '12' },
  { label: 'Donaciones recientes', value: '34' },
  { label: 'Beneficiarios atendidos', value: '560' },
]

const mockNews = [
  'Nueva campaña de recolección disponible esta semana.',
  'Se agregaron categorías de productos frescos.',
  'Horarios de entrega actualizados.',
]

export default function AboutPage() {
  // UI lista para conectar lógica: cambia estos estados cuando integres fetch.
  const [loading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stats] = useState(mockStats)
  const [news] = useState(mockNews)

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

      {!loading && !error && (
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
                Esta interfaz pública mostrará información dinámica proveniente de la API: categorías activas,
                contadores, avisos y novedades.
              </p>
            </section>
            <section className="rounded-xl border border-stone-200 bg-white p-6">
              <h2 className="text-lg font-semibold">Avisos / Novedades</h2>
              {news.length === 0 ? (
                <p className="mt-3 text-sm text-gray-500">No hay avisos por el momento.</p>
              ) : (
                <ul className="mt-3 space-y-3 text-sm text-gray-600">
                  {news.map((item) => (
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
