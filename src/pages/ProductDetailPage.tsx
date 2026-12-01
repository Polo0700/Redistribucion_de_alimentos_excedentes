import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getDetalleRecurso,
  normalizarImagen,
  type Alimento,
} from "../services/catalogo";
import { ApiError, errorMessage } from "../services/errores";
import { useTemporal } from "../context/TemporalContext";
import { fechaPorDefecto, hoy } from "../services/temporal";
import { IMAGEN_PLACEHOLDER } from "../config";
import { PageHeader } from "../components/PageHeader";
import { Skeleton, StateBlock } from "../components/Skeleton";
/**
 * Esta funcion pinta la pagina de detalle de producto
 * @returns la pagina de detalle de producto con sus elementos
 */
export default function ProductDetailPage() {
  const { id } = useParams();
  return <ProductDetail key={id ?? "sin-id"} id={id} />;
}
/** Esta funcion le das una ID y te pinta el detalle del producto con esa ID
 * @param id: es el id del producto que se quiere mostrar
 * @returns la pagina de detalle del producto con sus elementos y funciones basicas
 */
function ProductDetail({ id }: { id?: string }) {
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(!id);
  const [alimento, setAlimento] = useState<Alimento | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState("1");
  const [fechaLimite, setFechaLimite] = useState(fechaPorDefecto);
  const { agregarCarrito, agregarFavorito, crearApartado, favoritos } =
    useTemporal();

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

            {aviso && (
              <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {aviso}
              </p>
            )}

            <div className="mt-8 flex gap-3">
              <button
                type="button"
                disabled={!alimento.estado}
                onClick={() => {
                  agregarCarrito(alimento.id_alimento, 1);
                  setAviso("Agregado al carrito (1 kg). Sin costo · Donación.");
                }}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                Agregar al carrito
              </button>
              <button
                type="button"
                disabled={!alimento.estado}
                onClick={() => {
                  if (
                    favoritos.some(
                      (f) => f.id_alimento === alimento.id_alimento,
                    )
                  ) {
                    setAviso("Ya está en favoritos.");
                    return;
                  }
                  agregarFavorito(alimento.id_alimento);
                  setAviso("Guardado en favoritos.");
                }}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
              >
                Guardar en favoritos
              </button>
            </div>

            <form
              className="mt-6 space-y-3 rounded-lg border border-stone-200 p-4"
              onSubmit={(event) => {
                event.preventDefault();
                try {
                  crearApartado(
                    alimento.id_alimento,
                    Number(cantidad),
                    fechaLimite,
                  );
                  setAviso(
                    `Apartado creado por ${cantidad} kg hasta ${fechaLimite}.`,
                  );
                } catch (error) {
                  setAviso(
                    error instanceof Error
                      ? error.message
                      : "No se pudo apartar",
                  );
                }
              }}
            >
              <p className="text-sm font-medium text-gray-900">
                Apartar temporalmente
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-gray-600">
                  Cantidad (kg)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={cantidad}
                    onChange={(event) => setCantidad(event.target.value)}
                    className="mt-1 w-full rounded border border-stone-300 px-2 py-1 text-sm"
                  />
                </label>
                <label className="text-xs text-gray-600">
                  Fecha límite
                  <input
                    type="date"
                    min={hoy()}
                    value={fechaLimite}
                    onChange={(event) => setFechaLimite(event.target.value)}
                    className="mt-1 w-full rounded border border-stone-300 px-2 py-1 text-sm"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={!alimento.estado}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                Apartar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
