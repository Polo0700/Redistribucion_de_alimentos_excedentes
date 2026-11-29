import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'

type CatalogItem = {
  id: number
  name: string
  category: string
  qty: string
  status: string
  image: string
}

const mockItems: CatalogItem[] = [
  { id: 1, name: 'Manzanas', category: 'Frutas', qty: '24 kg', status: 'Disponible', image: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=600&q=80' },
  { id: 2, name: 'Pan integral', category: 'Panadería', qty: '15 pzas', status: 'Disponible', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&q=80' },
  { id: 3, name: 'Leche', category: 'Lácteos', qty: '10 L', status: 'Limitado', image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=600&q=80' },
  { id: 4, name: 'Arroz', category: 'Granos', qty: '30 kg', status: 'Disponible', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80' },
]

function CatalogCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      <Skeleton className="h-40 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/3" />
        <div className="flex items-center justify-between pt-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
    </div>
  )
}

export default function CatalogPage() {
  // UI lista para conectar lógica: cambia estos estados cuando integres fetch.
  const [loading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [items] = useState<CatalogItem[]>(mockItems)

  return (
    <div>
      <PageHeader
        title="Catálogo público"
        description="5.3 · Alimentos disponibles para consulta pública."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <input className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm" placeholder="Buscar alimento..." />
        <select className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
          <option>Todas las categorías</option>
          <option>Frutas</option>
          <option>Panadería</option>
        </select>
        <select className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
          <option>Disponibilidad</option>
          <option>Disponible</option>
          <option>Limitado</option>
        </select>
      </div>

      {loading && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Cargando catálogo">
          {Array.from({ length: 8 }).map((_, i) => (
            <CatalogCardSkeleton key={i} />
          ))}
        </div>
      )}

      {!loading && error && (
        <StateBlock
          title="No se pudo cargar el catálogo"
          description={error}
          actionLabel="Reintentar"
          onAction={() => setError(null)}
        />
      )}

      {!loading && !error && items.length === 0 && (
        <StateBlock
          title="No hay alimentos disponibles"
          description="Cuando existan alimentos públicos, aparecerán aquí."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
              <img src={item.image} alt={item.name} className="h-40 w-full object-cover" />
              <div className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">{item.category}</p>
                <h2 className="mt-1 font-semibold text-gray-900">{item.name}</h2>
                <p className="mt-1 text-sm text-gray-500">{item.qty}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700">{item.status}</span>
                  <Link to={`/catalogo/${item.id}`} className="text-sm font-medium text-emerald-700 hover:underline">
                    Ver detalle
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
