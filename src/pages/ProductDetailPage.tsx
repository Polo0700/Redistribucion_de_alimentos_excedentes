import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Skeleton, StateBlock } from '../components/Skeleton'

export default function ProductDetailPage() {
  const { id } = useParams()
  // UI lista para conectar lógica: cambia estos estados cuando integres fetch por id.
  const [loading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notFound] = useState(false)

  return (
    <div>
      <PageHeader
        title="Detalle de producto"
        description={`5.3 · Detalle público del alimento${id ? ` #${id}` : ''}.`}
        action={<Link to="/catalogo" className="text-sm text-emerald-700 hover:underline">Volver al catálogo</Link>}
      />

      {loading && (
        <div className="grid gap-6 lg:grid-cols-2" aria-label="Cargando detalle">
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <Skeleton className="h-80 w-full rounded-none" />
            <div className="grid grid-cols-3 gap-2 p-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="grid grid-cols-2 gap-4 pt-4">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12" />)}
            </div>
          </div>
        </div>
      )}

      {!loading && error && (
        <StateBlock
          title="No se pudo cargar el detalle"
          description={error}
          actionLabel="Reintentar"
          onAction={() => setError(null)}
        />
      )}

      {!loading && !error && notFound && (
        <StateBlock
          title="Alimento no encontrado"
          description="El alimento solicitado no existe o ya no está disponible."
          actionLabel="Volver al catálogo"
          onAction={() => { window.location.href = '/catalogo' }}
        />
      )}

      {!loading && !error && !notFound && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <img
              src="https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=1200&q=80"
              alt="Producto"
              className="h-80 w-full object-cover"
            />
            <div className="grid grid-cols-3 gap-2 p-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-lg bg-stone-100" aria-label={`Miniatura ${i}`} />
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">Frutas</p>
            <h2 className="mt-2 text-2xl font-semibold">Manzanas</h2>
            <p className="mt-3 text-sm text-gray-600">
              Descripción completa del alimento. Aquí irá la información pública traída desde la API: origen,
              estado, cantidad disponible, fecha de caducidad y observaciones.
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-gray-500">Disponibilidad</dt><dd className="font-medium">Disponible</dd></div>
              <div><dt className="text-gray-500">Cantidad</dt><dd className="font-medium">24 kg</dd></div>
              <div><dt className="text-gray-500">Caducidad</dt><dd className="font-medium">2026-12-10</dd></div>
              <div><dt className="text-gray-500">Ubicación</dt><dd className="font-medium">Bodega central</dd></div>
            </dl>

            <div className="mt-8 flex gap-3">
              <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
                Agregar al carrito
              </button>
              <button className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-stone-50">
                Guardar en favoritos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
