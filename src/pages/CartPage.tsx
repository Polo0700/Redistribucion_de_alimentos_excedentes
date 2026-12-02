import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getCatalogoPublico,
  normalizarImagen,
  type CatalogoItem,
} from "../services/catalogo";
import { errorMessage } from "../services/errores";
import { IMAGEN_PLACEHOLDER } from "../config";
import { crearRegistro } from "../services/registros";
import { leerSesion } from "../services/sesion";
import { useTemporal } from "../context/TemporalContext";
import { PageHeader } from "../components/PageHeader";
import { Skeleton, StateBlock } from "../components/Skeleton";
/**
 * Esta funcion es la parte del carrito de compras
 * la utilidad es para pintar el carrito de compras y sus elementos
 * @returns la pagina de carrito de compras con sus elementos y funciones basicas
 */
export default function CartPage() {
  const navigate = useNavigate();
  const { carrito, cambiarCantidad, quitarCarrito, vaciarCarrito } =
    useTemporal();
  const [items, setItems] = useState<CatalogoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [direccion, setDireccion] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [enviando, setEnviando] = useState(false);
  // useEffect se ejecuta después del primer render; con [] corre una sola vez
  // y carga el catálogo desde la API.
  useEffect(() => {
    getCatalogoPublico()
      .then(setItems)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  // El storage solo guarda IDs; nombre, imagen y categoría se completan con la API.
  const porId = useMemo(
    () => new Map(items.map((item) => [item.id_alimento, item])),
    [items],
  );
  const totalKg = carrito.reduce((suma, linea) => suma + linea.cantidad, 0);
  /** Esta funcion ajusta la cantidad podriamos decir que
   * es como un establecedor de cantidades
   * @param id: Numero del producto que se quiere ajustar la cantidad
   * @param cantidad: Numero de la cantidad que se quiere ajustar
   * @returns: nada, solo ajusta la cantidad del producto
   */
  function ajustar(id: number, cantidad: number) {
    try {
      cambiarCantidad(id, cantidad);
      setAviso(null);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Cantidad inválida");
    }
  }

  async function confirmarPedido() {
    if (!leerSesion()) {
      navigate("/login", { replace: true });
      return;
    }
    if (carrito.length === 0) {
      setAviso("Tu carrito está vacío.");
      return;
    }
    if (!direccion.trim()) {
      setAviso("La dirección de entrega es obligatoria.");
      return;
    }

    setEnviando(true);
    setAviso(null);
    try {
      await crearRegistro({
        direccion_entrega: direccion.trim(),
        observaciones: observaciones.trim() || undefined,
        detalles: carrito.map((linea) => ({
          id_alimento: linea.id_alimento,
          cantidad: linea.cantidad,
        })),
      });
      vaciarCarrito();
      navigate("/mis-pedidos");
    } catch (e) {
      setAviso(errorMessage(e));
    } finally {
      setEnviando(false);
    }
  }
  // Mientras carga, muestra esqueletos.
  if (loading) {
    return (
      <div>
        <PageHeader
          title="Carrito"
          description="5.7 · Carrito temporal del visitante."
        />
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <Skeleton key={n} className="h-24 w-full rounded-xl" />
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
          title="Carrito"
          description="5.7 · Carrito temporal del visitante."
        />
        <StateBlock title="No se pudo cargar el carrito" description={error} />
      </div>
    );
  }
  // Con datos listos, pinta el carrito y el resumen.
  return (
    <div>
      <PageHeader
        title="Carrito"
        description="5.7 · Datos temporales de la visita actual (sessionStorage)."
        action={
          carrito.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                vaciarCarrito();
                setAviso("Carrito vaciado.");
              }}
              className="text-sm text-red-600 hover:underline"
            >
              Vaciar carrito
            </button>
          ) : undefined
        }
      />
      {aviso && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {aviso}
        </p>
      )}
      {carrito.length === 0 ? (
        <StateBlock
          title="Tu carrito está vacío"
          description="Agrega alimentos desde el catálogo para preparar tu distribución."
          actionLabel="Ir al catálogo"
          onAction={() => {
            window.location.href = "/catalogo";
          }}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {carrito.map((linea) => {
              const item = porId.get(linea.id_alimento);
              return (
                <div
                  key={linea.id_alimento}
                  className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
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
                      className="h-16 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {item?.nombre ?? "Ya no está en el catálogo"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item?.categoria?.nombre ?? "Sin categoría"}
                      </p>
                      {item && !item.estado && (
                        <p className="text-xs text-amber-700">
                          No disponible actualmente
                        </p>
                      )}
                      <p className="text-xs text-emerald-700">
                        Sin costo · Donación
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        ajustar(
                          linea.id_alimento,
                          Number((linea.cantidad - 0.01).toFixed(2)),
                        )
                      }
                      className="rounded border border-stone-300 px-2 py-1 text-sm"
                      aria-label="Disminuir"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={linea.cantidad}
                      onChange={(event) =>
                        ajustar(linea.id_alimento, Number(event.target.value))
                      }
                      className="w-20 rounded border border-stone-300 px-2 py-1 text-center text-sm"
                      aria-label="Cantidad en kilogramos"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        ajustar(
                          linea.id_alimento,
                          Number((linea.cantidad + 0.01).toFixed(2)),
                        )
                      }
                      className="rounded border border-stone-300 px-2 py-1 text-sm"
                      aria-label="Aumentar"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => quitarCarrito(linea.id_alimento)}
                      className="ml-2 text-sm text-red-600 hover:underline"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="h-fit rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold">Resumen</h2>
            <p className="mt-2 text-sm text-gray-500">Sin costo · Donación</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Subtotal</dt>
                <dd className="font-medium">{totalKg.toFixed(2)} kg</dd>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2">
                <dt className="font-medium">Total a distribuir</dt>
                <dd className="font-semibold text-emerald-700">
                  {totalKg.toFixed(2)} kg
                </dd>
              </div>
            </dl>
            <div className="mt-4 space-y-3 text-sm">
              <label className="block">
                <span className="text-gray-700">Dirección de entrega</span>
                <input
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  placeholder="Calle, número, colonia..."
                />
              </label>
              <label className="block">
                <span className="text-gray-700">Observaciones (opcional)</span>
                <textarea
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                  rows={2}
                />
              </label>
            </div>

            <button
              type="button"
              onClick={confirmarPedido}
              disabled={enviando}
              className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {enviando ? "Enviando pedido..." : "Confirmar pedido (5.9)"}
            </button>
            <p className="mt-2 text-xs text-gray-500">
              Se crea un pedido por API REST con tu usuario autenticado.
            </p>
            <Link
              to="/catalogo"
              className="mt-3 block text-sm text-emerald-700 hover:underline"
            >
              Seguir explorando
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
