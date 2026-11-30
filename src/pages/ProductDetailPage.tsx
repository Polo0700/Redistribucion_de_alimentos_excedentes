import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getDetalleRecurso,
  normalizarImagen,
  type Alimento,
} from "../services/catalogo";
import { ApiError, errorMessage } from "../services/errores";
import { IMAGEN_PLACEHOLDER } from "../config";
import { PageHeader } from "../components/PageHeader";
import { Skeleton, StateBlock } from "../components/Skeleton";

export default function ProductDetailPage() {
  const { id } = useParams();
  return <ProductDetail key={id ?? "sin-id"} id={id} />;
}

function ProductDetail({ id }: { id?: string }) {
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(!id);
  const [alimento, setAlimento] = useState<Alimento | null>(null);

  useEffect(() => {
    if (!id) return;

    getDetalleRecurso(id)
      .then(setAlimento)
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 404) setNotFound(true);
        else setError(errorMessage(e));
      })
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div>
      <PageHeader
        title="Detalle de producto"
        description={`5.3 · Detalle público del alimento${id ? ` #${id}` : ""}.`}
        action={
          <Link
            to="/catalogo"
            className="text-sm text-emerald-700 hover:underline"
          >
            Volver al catálogo
          </Link>
        }
      />

      {loading && (
        <div
          className="grid gap-6 lg:grid-cols-2"
          aria-label="Cargando detalle"
        >
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <Skeleton className="h-80 w-full rounded-none" />
            <div className="grid grid-cols-3 gap-2 p-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="grid grid-cols-2 gap-4 pt-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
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
          onAction={() => {
            window.location.href = "/catalogo";
          }}
        />
      )}

      {!loading && !error && !notFound && alimento && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <img
              src={normalizarImagen(alimento.imagen_url)}
              alt={alimento.nombre}
              onError={(e) => {
                e.currentTarget.src = IMAGEN_PLACEHOLDER;
              }}
              className="h-80 w-full object-cover"
            />
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
              {alimento.categoria?.nombre ?? "Sin categoría"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold">{alimento.nombre}</h2>
            <p className="mt-3 text-sm text-gray-600">{alimento.descripcion}</p>

            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Disponibilidad</dt>
                <dd className="font-medium">
                  {alimento.estado ? "Disponible" : "No disponible"}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">ID del alimento</dt>
                <dd className="font-medium">#{alimento.id_alimento}</dd>
              </div>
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
  );
}
