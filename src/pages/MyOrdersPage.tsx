import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'

const orders = [
  { id: 'PED-1001', date: '2026-11-25', total: '$0.00', status: 'Pendiente de pago' },
  { id: 'PED-1000', date: '2026-11-20', total: '$0.00', status: 'Pagado' },
]

export default function MyOrdersPage() {
  return (
    <div>
      <PageHeader title="Mis pedidos" description="5.9 · Diseño UI. Pedidos/apartados del usuario autenticado." />
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-gray-600">
            <tr><th className="px-4 py-3">Pedido</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Acción</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-stone-100">
                <td className="px-4 py-3 font-medium">{o.id}</td>
                <td className="px-4 py-3">{o.date}</td>
                <td className="px-4 py-3">{o.total}</td>
                <td className="px-4 py-3">{o.status}</td>
                <td className="px-4 py-3">
                  {o.status === 'Pendiente de pago' ? (
                    <Link to="/pago" className="text-emerald-700 hover:underline">Pagar</Link>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
