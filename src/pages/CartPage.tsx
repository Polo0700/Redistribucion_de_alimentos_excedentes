import { PageHeader } from '../components/PageHeader'

const items = [
  { id: 1, name: 'Manzanas', qty: 2, unit: 'kg' },
  { id: 2, name: 'Arroz', qty: 1, unit: 'kg' },
]

export default function CartPage() {
  return (
    <div>
      <PageHeader title="Carrito" description="5.7 · Diseño UI. Carrito temporal (sesión/cookies/localStorage)." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-gray-500">{item.qty} {item.unit}</p>
              </div>
              <div className="flex items-center gap-2">
                <button className="rounded border border-stone-300 px-2 py-1 text-sm">-</button>
                <span className="text-sm">{item.qty}</span>
                <button className="rounded border border-stone-300 px-2 py-1 text-sm">+</button>
                <button className="ml-2 text-sm text-red-600 hover:underline">Quitar</button>
              </div>
            </div>
          ))}
        </div>
        <aside className="rounded-xl border border-stone-200 bg-white p-5 h-fit">
          <h2 className="font-semibold">Resumen</h2>
          <p className="mt-2 text-sm text-gray-500">2 productos seleccionados.</p>
          <button className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white">Continuar</button>
        </aside>
      </div>
    </div>
  )
}
