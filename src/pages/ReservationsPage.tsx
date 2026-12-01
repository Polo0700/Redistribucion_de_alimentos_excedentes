import { useEffect, useMemo, useState } from "react";
import {
  getCatalogoPublico,
  normalizarImagen,
  type CatalogoItem,
} from "../services/catalogo";
import { errorMessage } from "../services/errores";
import { IMAGEN_PLACEHOLDER } from "../config";
import { useTemporal } from "../context/TemporalContext";
import { estadoApartado, fechaPorDefecto, hoy } from "../services/temporal";
import { PageHeader } from "../components/PageHeader";
import { Skeleton, StateBlock } from "../components/Skeleton";
/** Esta funcion pinta la pagina de apartados y reservaciones.
 * Carga el catalogo desde la API, permite crear un apartado y muestra
 * los apartados guardados con su estado activo o vencido.
 * @returns la pagina de apartados con su formulario y su lista
 */
export default function ReservationsPage() {
  const { apartados, crearApartado, cancelarApartado, limpiarVencidos } =
    useTemporal();
  const [items, setItems] = useState<CatalogoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [seleccionado, setSeleccionado] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [fechaLimite, setFechaLimite] = useState(fechaPorDefecto);

  // useEffect se ejecuta después del primer render; con [] carga el catálogo
  // una sola vez y preselecciona el primer alimento disponible.
  useEffect(() => {
    getCatalogoPublico()
      .then((datos) => {
        setItems(datos);
        const primero = datos.find((item) => item.estado);
        if (primero) setSeleccionado(String(primero.id_alimento));
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  // useMemo memoriza el Map de id -> alimento y solo lo recalcula cuando
  // cambia items (el catálogo que llegó de la API).
  const porId = useMemo(
    () => new Map(items.map((item) => [item.id_alimento, item])),
    [items],
  );
  // Solo se pueden apartar alimentos con estado disponible.
  const disponibles = items.filter((item) => item.estado);
  // Si al menos un apartado ya pasó su fecha límite, se muestra el botón
  // "Limpiar vencidos".
  const hayVencidos = apartados.some(
    (a) => estadoApartado(a.fecha_limite) === "vencido",
  );

  // Mientras carga, muestra esqueletos.
  if (loading) {
    return (
      <div>
        <PageHeader
          title="Apartados / Reservaciones"
          description="5.7 · Gestión temporal."
        />
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <Skeleton key={n} className="h-20 rounded-xl" />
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
          title="Apartados / Reservaciones"
          description="5.7 · Gestión temporal."
        />
        <StateBlock title="No se pudo cargar apartados" description={error} />
      </div>
    );
  }

  // Con datos listos, pinta el formulario y la lista de apartados.
  return (
    <div>
      <PageHeader
        title="Apartados / Reservaciones"
        description="5.7 · Apartados temporales sin autenticación (sessionStorage)."
        action={
          hayVencidos ? (
            <button
              type="button"
              onClick={() => {
                limpiarVencidos();
                setAviso("Apartados vencidos eliminados.");
              }}
              className="text-sm text-red-600 hover:underline"
            >
              Limpiar vencidos
            </button>
          ) : undefined
        }
      />

      {aviso && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {aviso}
        </p>
      )}

      <form
        className="mb-6 rounded-xl border border-stone-200 bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          // crearApartado valida la cantidad y la fecha; si algo falla,
          // el catch muestra el mensaje de error en aviso.
          try {
            crearApartado(Number(seleccionado), Number(cantidad), fechaLimite);
            setAviso(
              `Apartado creado por ${cantidad} kg hasta ${fechaLimite}.`,
            );
          } catch (e) {
            setAviso(
              e instanceof Error ? e.message : "No se pudo crear el apartado",
            );
          }
        }}
      >
        <h2 className="font-semibold">Nuevo apartado</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="text-xs text-gray-600">
            Alimento disponible
            <select
              value={seleccionado}
              onChange={(event) => setSeleccionado(event.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2 py-2 text-sm"
            >
              {disponibles.length === 0 && (
                <option value="">Sin alimentos disponibles</option>
              )}
              {disponibles.map((item) => (
                <option key={item.id_alimento} value={item.id_alimento}>
                  {item.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-gray-600">
            Cantidad (kg)
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={cantidad}
              onChange={(event) => setCantidad(event.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2 py-2 text-sm"
            />
          </label>
          <label className="text-xs text-gray-600">
            Fecha límite
            <input
              type="date"
              min={hoy()}
              value={fechaLimite}
              onChange={(event) => setFechaLimite(event.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2 py-2 text-sm"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={disponibles.length === 0}
          className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-stone-300"
        >
          Apartar
        </button>
      </form>

      {/* Si no hay apartados, muestra un estado vacío con instrucciones. */}
      {apartados.length === 0 ? (
        <StateBlock
          title="No hay apartados"
          description="Selecciona un alimento disponible y define una cantidad y fecha límite."
        />
      ) : (
        <div className="space-y-3">
          {apartados.map((apartado) => {
            const item = porId.get(apartado.id_alimento);
            // El estado no se guarda: se calcula comparando la fecha límite
            // con la fecha de hoy.
            const estado = estadoApartado(apartado.fecha_limite);
            return (
              <div
                key={`${apartado.id_alimento}-${apartado.creado_en}`}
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
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {item?.nombre ?? "Ya no está en el catálogo"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {apartado.cantidad} kg · Creado {apartado.creado_en} ·
                      Límite {apartado.fecha_limite}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs ${
                      estado === "activo"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {estado === "activo" ? "Activo" : "Vencido"}
                  </span>
                  <button
                    type="button"
                    onClick={() => cancelarApartado(apartado.id_alimento)}
                    className="text-sm text-red-600 hover:underline"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
