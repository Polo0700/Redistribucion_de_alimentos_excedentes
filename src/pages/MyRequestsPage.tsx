import { PageHeader } from '../components/PageHeader'

const rows = [
  { id: 'SOL-001', date: '2026-11-20', status: 'Pendiente', items: 3 },
  { id: 'SOL-002', date: '2026-11-18', status: 'Aprobada', items: 1 },
]

export default function MyRequestsPage() {
  return (
    <div>
      <PageHeader title="Mis solicitudes" description="5.4 · Diseño UI. Historial del cliente autenticado." />
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-gray-600">
            <tr><th className="px-4 py-3">Folio</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Estado</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-stone-100">
                <td className="px-4 py-3 font-medium">{r.id}</td>
                <td className="px-4 py-3">{r.date}</td>
                <td className="px-4 py-3">{r.items}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-stone-100 px-2 py-1 text-xs">{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
