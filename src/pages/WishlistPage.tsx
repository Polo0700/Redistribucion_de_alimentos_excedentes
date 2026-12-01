import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  getCatalogoPublico,
  normalizarImagen,
  type CatalogoItem,
} from "../services/catalogo";
import { errorMessage } from "../services/errores";
import { IMAGEN_PLACEHOLDER } from "../config";
import { useTemporal } from "../context/TemporalContext";
import { PageHeader } from "../components/PageHeader";
import { Skeleton, StateBlock } from "../components/Skeleton";
/** Esta funcion pinta la lista de deseos
 * @returns la pagina de lista de deseos con sus elementos y funciones basicas
 */
export default function WishlistPage() {
  const { favoritos, agregarCarrito, quitarFavorito } = useTemporal();
  const [items, setItems] = useState<CatalogoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // UseEffect se ejecuta después del primer render.
  useEffect(() => {
    getCatalogoPublico()
      .then(setItems)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);
  // useMemo memoriza el Map de id -> alimento y solo lo recalcula cuando
  // cambia items (el catálogo que llegó de la API).
  const porId = useMemo(
    () => new Map(items.map((item) => [item.id_alimento, item])),
    [items],
  );
  // Mientras carga, muestra esqueletos.
  if (loading) {
    return (
      <div>
        <PageHeader
          title="Favoritos"
          description="5.7 · Lista de deseos del visitante."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-52 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }
  // Si la API falla, muestra el error.
  if (error) {
    return (
      <div>
        <PageHeader
          title="Favoritos"
          description="5.7 · Lista de deseos del visitante."
        />
        <StateBlock title="No se pudo cargar favoritos" description={error} />
      </div>
    );
  }
  // Con datos listos, pinta la lista de deseos y el resumen.
  return (
    <div>
      <PageHeader
        title="Favoritos"
        description="5.7 · Preferencias conservadas en localStorage."
        action={
          favoritos.length > 0 ? (
            <span className="text-sm text-gray-500">
              {favoritos.length} guardados
            </span>
          ) : undefined
        }
      />

      {aviso && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {aviso}
        </p>
      )}

      {favoritos.length === 0 ? (
        <StateBlock
          title="Aún no tienes favoritos"
          description="Guarda alimentos del catálogo para verlos aquí después de cerrar el navegador."
          actionLabel="Ir al catálogo"
          onAction={() => {
            window.location.href = "/catalogo";
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favoritos.map((favorito) => {
            const item = porId.get(favorito.id_alimento);
            return (
              <article
                key={favorito.id_alimento}
                className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm"
              >
                <img
                  src={
                    item
                      ? normalizarImagen(item.imagen_url)
                      : IMAGEN_PLACEHOLDER
                  }
                  alt={item?.nombre ?? "Alimento"}
                  onError={(e) => {
                    e.currentTarget.src = IMAGEN_PLACEHOLDER;
                  }}
                  className="h-36 w-full object-cover"
                />
                <div className="p-4">
                  <p className="text-xs uppercase tracking-wide text-emerald-700">
                    {item?.categoria?.nombre ?? "Sin categoría"}
                  </p>
                  <h2 className="mt-1 font-semibold">
                    {item?.nombre ?? "Ya no está en el catálogo"}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Agregado el {favorito.fecha_agregado}
                  </p>
                  {item && !item.estado && (
                    <p className="mt-1 text-xs text-amber-700">
                      No disponible actualmente
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      to={`/catalogo/${favorito.id_alimento}`}
                      className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-stone-50"
                    >
                      Ver detalle
                    </Link>
                    <button
                      type="button"
                      disabled={!item?.estado}
                      onClick={() => {
                        agregarCarrito(favorito.id_alimento, 1);
                        setAviso("Agregado al carrito (1 kg).");
                      }}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300"
                    >
                      Agregar al carrito
                    </button>
                    <button
                      type="button"
                      onClick={() => quitarFavorito(favorito.id_alimento)}
                      className="rounded-lg px-2 py-1.5 text-sm text-red-600 hover:underline"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
