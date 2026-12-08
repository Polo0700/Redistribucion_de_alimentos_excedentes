import { useEffect, useMemo, useState } from "react";
import {
  getCatalogoPublico,
  normalizarImagen,
  type CatalogoItem,
} from "../services/catalogo";
import { errorMessage } from "../services/errores";
import { IMAGEN_PLACEHOLDER } from "../config";
import { Link } from "react-router-dom";
import { useTemporal } from "../context/TemporalContext";
import { PageHeader } from "../components/PageHeader";
import { Skeleton, StateBlock } from "../components/Skeleton";
/** Esta funcion pinta un esqueleto de tarjeta de catalogo
 * @returns el esqueleto de tarjeta de catalogo
 */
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
  );
}
/** esta funcion pinta la pagina de catalogo y usa las funciones basicas de la pagina
 * @returns la pagina de catalogo con sus elementos y funciones basicas
 */
export default function CatalogPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<CatalogoItem[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [disponibilidad, setDisponibilidad] = useState("todas");
  const { agregarCarrito, agregarFavorito, favoritos } = useTemporal();

  useEffect(() => {
    getCatalogoPublico()
      .then(setItems)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  // Categorías reales que vienen de la API, sin listas escritas a mano.
  const categorias = useMemo(() => {
    const nombres = new Set<string>();
    items.forEach((item) => {
      if (item.categoria?.nombre) nombres.add(item.categoria.nombre);
    });
    return Array.from(nombres).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return items.filter((item) => {
      if (categoria !== "todas" && (item.categoria?.nombre ?? "") !== categoria) {
        return false;
      }
      if (disponibilidad === "disponible" && !item.estado) return false;
      if (disponibilidad === "no-disponible" && item.estado) return false;
      if (
        texto &&
        !`${item.nombre} ${item.descripcion ?? ""}`.toLowerCase().includes(texto)
      ) {
        return false;
      }
      return true;
    });
  }, [items, categoria, disponibilidad, busqueda]);

  return (
    <div>
      <PageHeader
        title="Catálogo público"
        description="5.3 · Alimentos disponibles para consulta pública."
      />

      {aviso && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {aviso}
        </p>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <input
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          placeholder="Buscar alimento..."
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
        <select
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          value={categoria}
          onChange={(event) => setCategoria(event.target.value)}
        >
          <option value="todas">Todas las categorías</option>
          {categorias.map((nombre) => (
            <option key={nombre} value={nombre}>
              {nombre}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          value={disponibilidad}
          onChange={(event) => setDisponibilidad(event.target.value)}
        >
          <option value="todas">Toda la disponibilidad</option>
          <option value="disponible">Disponible</option>
          <option value="no-disponible">No disponible</option>
        </select>
      </div>

      {loading && (
        <div
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Cargando catálogo"
        >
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

      {!loading && !error && items.length > 0 && visibles.length === 0 && (
        <StateBlock
          title="Sin resultados"
          description="Ningún alimento coincide con los filtros elegidos."
          actionLabel="Limpiar filtros"
          onAction={() => {
            setBusqueda("");
            setCategoria("todas");
            setDisponibilidad("todas");
          }}
        />
      )}

      {!loading && !error && visibles.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibles.map((item) => (
            <article
              key={item.id_alimento}
              className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm"
            >
              <img
                src={normalizarImagen(item.imagen_url)}
                alt={item.nombre}
                onError={(e) => {
                  e.currentTarget.src = IMAGEN_PLACEHOLDER;
                }}
                className="h-40 w-full object-cover"
              />
              <div className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                  {item.categoria?.nombre ?? "Sin categoría"}
                </p>
                <h2 className="mt-1 font-semibold text-gray-900">
                  {item.nombre}
                </h2>
                <p className="mt-1 text-sm text-gray-500">{item.descripcion}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
                    {item.estado ? "Disponible" : "No disponible"}
                  </span>
                  <Link
                    to={`/catalogo/${item.id_alimento}`}
                    className="text-sm font-medium text-emerald-700 hover:underline"
                  >
                    Ver detalle
                  </Link>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={!item.estado}
                    onClick={() => {
                      agregarCarrito(item.id_alimento, 1);
                      setAviso(`"${item.nombre}" agregado al carrito (1 kg).`);
                    }}
                    className="flex-1 rounded-lg bg-emerald-700 px-2 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300"
                  >
                    Agregar al carrito
                  </button>
                  <button
                    type="button"
                    disabled={!item.estado}
                    onClick={() => {
                      const yaEsta = favoritos.some(
                        (f) => f.id_alimento === item.id_alimento,
                      );
                      if (yaEsta) {
                        setAviso("Ya está en favoritos.");
                        return;
                      }
                      agregarFavorito(item.id_alimento);
                      setAviso(`"${item.nombre}" guardado en favoritos.`);
                    }}
                    className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs text-gray-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
                  >
                    ♥
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
