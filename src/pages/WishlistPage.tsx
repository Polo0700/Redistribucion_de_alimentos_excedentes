import { PageHeader } from '../components/PageHeader'

const items = [
  { id: 1, name: 'Leche', category: 'Lácteos' },
  { id: 2, name: 'Pan integral', category: 'Panadería' },
]

export default function WishlistPage() {
  return (
    <div>
      <PageHeader title="Favoritos" description="5.7 · Diseño UI. Lista de deseos/favoritos." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-emerald-700">{item.category}</p>
            <h2 className="mt-1 font-semibold">{item.name}</h2>
            <div className="mt-4 flex gap-2">
              <button className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white">Agregar al carrito</button>
              <button className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-gray-700">Quitar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
