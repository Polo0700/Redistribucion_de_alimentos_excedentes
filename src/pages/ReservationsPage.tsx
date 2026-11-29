import { PageHeader } from '../components/PageHeader'

const reservations = [
  { id: 'APT-001', item: 'Despensa básica', date: '2026-12-01', status: 'Apartado' },
]

export default function ReservationsPage() {
  return (
    <div>
      <PageHeader title="Apartados / Reservaciones" description="5.7 · Diseño UI. Gestión temporal de apartados." />
      <div className="space-y-3">
        {reservations.map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4">
            <div>
              <p className="font-medium">{r.item}</p>
              <p className="text-sm text-gray-500">{r.id} · {r.date}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-amber-50 px-2 py-1 text-xs text-amber-700">{r.status}</span>
              <button className="text-sm text-red-600 hover:underline">Cancelar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
