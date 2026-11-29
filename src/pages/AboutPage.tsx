import { PageHeader } from '../components/PageHeader'

const stats = [
  { label: 'Alimentos disponibles', value: '128' },
  { label: 'Categorías activas', value: '12' },
  { label: 'Donaciones recientes', value: '34' },
  { label: 'Beneficiarios atendidos', value: '560' },
]

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        title="Información del programa"
        description="5.3 · Diseño UI. Sección informativa con datos dinámicos (mock)."
      />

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
            contadores, avisos y novedades. El diseño es un placeholder para integrar la lógica después.
          </p>
        </section>
        <section className="rounded-xl border border-stone-200 bg-white p-6">
          <h2 className="text-lg font-semibold">Avisos / Novedades</h2>
          <ul className="mt-3 space-y-3 text-sm text-gray-600">
            <li className="rounded-lg bg-stone-50 p-3">Nueva campaña de recolección disponible esta semana.</li>
            <li className="rounded-lg bg-stone-50 p-3">Se agregaron categorías de productos frescos.</li>
            <li className="rounded-lg bg-stone-50 p-3">Horarios de entrega actualizados.</li>
          </ul>
        </section>
      </div>
    </div>
  )
}
