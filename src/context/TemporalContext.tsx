import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  estadoApartado,
  guardarApartados,
  guardarCarrito,
  guardarFavoritos,
  hoy,
  leerEstado,
  normalizarCantidad,
  type Apartado,
  type EstadoTemporal,
} from "../services/temporal";

type ValorTemporal = EstadoTemporal & {
  agregarCarrito(id: number, cantidad?: number): void;
  cambiarCantidad(id: number, cantidad: number): void;
  quitarCarrito(id: number): void;
  vaciarCarrito(): void;
  agregarFavorito(id: number): void;
  quitarFavorito(id: number): void;
  crearApartado(id: number, cantidad: number, fechaLimite: string): void;
  cancelarApartado(id: number): void;
  limpiarVencidos(): void;
  contadores: { carrito: number; favoritos: number; apartados: number };
};

const TemporalContext = createContext<ValorTemporal | null>(null);

export function TemporalProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoTemporal>(() => leerEstado());

  // Reflejar cambios hechos en otra pestaña.
  useEffect(() => {
    const sincronizar = () => setEstado(leerEstado());
    window.addEventListener("storage", sincronizar);
    return () => window.removeEventListener("storage", sincronizar);
  }, []);

  const valor = useMemo<ValorTemporal>(() => {
    const aplicar = (parcial: Partial<EstadoTemporal>) => {
      const nuevo = { ...estado, ...parcial };
      setEstado(nuevo);
    };

    return {
      ...estado,
      contadores: {
        carrito: estado.carrito.length,
        favoritos: estado.favoritos.length,
        apartados: estado.apartados.filter(
          (a) => estadoApartado(a.fecha_limite) === "activo",
        ).length,
      },

      agregarCarrito(id, cantidad = 1) {
        const cant = normalizarCantidad(cantidad);
        const existe = estado.carrito.some((linea) => linea.id_alimento === id);
        const carrito = existe
          ? estado.carrito.map((linea) =>
              linea.id_alimento === id
                ? {
                    ...linea,
                    cantidad: normalizarCantidad(linea.cantidad + cant),
                  }
                : linea,
            )
          : [...estado.carrito, { id_alimento: id, cantidad: cant }];
        guardarCarrito(carrito);
        aplicar({ carrito });
      },

      cambiarCantidad(id, cantidad) {
        const cant = normalizarCantidad(cantidad);
        const carrito = estado.carrito.map((linea) =>
          linea.id_alimento === id ? { ...linea, cantidad: cant } : linea,
        );
        guardarCarrito(carrito);
        aplicar({ carrito });
      },

      quitarCarrito(id) {
        const carrito = estado.carrito.filter(
          (linea) => linea.id_alimento !== id,
        );
        guardarCarrito(carrito);
        aplicar({ carrito });
      },

      vaciarCarrito() {
        guardarCarrito([]);
        aplicar({ carrito: [] });
      },

      agregarFavorito(id) {
        if (estado.favoritos.some((f) => f.id_alimento === id)) return;
        const favoritos = [
          ...estado.favoritos,
          { id_alimento: id, fecha_agregado: hoy() },
        ];
        guardarFavoritos(favoritos);
        aplicar({ favoritos });
      },

      quitarFavorito(id) {
        const favoritos = estado.favoritos.filter((f) => f.id_alimento !== id);
        guardarFavoritos(favoritos);
        aplicar({ favoritos });
      },

      crearApartado(id, cantidad, fechaLimite) {
        const cant = normalizarCantidad(cantidad);
        if (
          new Date(fechaLimite).getTime() <
          new Date(`${hoy()}T00:00:00`).getTime()
        ) {
          throw new Error("La fecha límite no puede ser pasada");
        }
        const activo = estado.apartados.some(
          (a) =>
            a.id_alimento === id && estadoApartado(a.fecha_limite) === "activo",
        );
        if (activo) throw new Error("El apartado ya existe");
        const apartado: Apartado = {
          id_alimento: id,
          cantidad: cant,
          creado_en: hoy(),
          fecha_limite: fechaLimite,
          estado: "activo",
        };
        const apartados = [...estado.apartados, apartado];
        guardarApartados(apartados);
        aplicar({ apartados });
      },

      cancelarApartado(id) {
        const apartados = estado.apartados.filter((a) => a.id_alimento !== id);
        guardarApartados(apartados);
        aplicar({ apartados });
      },

      limpiarVencidos() {
        const apartados = estado.apartados.filter(
          (a) => estadoApartado(a.fecha_limite) === "activo",
        );
        guardarApartados(apartados);
        aplicar({ apartados });
      },
    };
  }, [estado]);

  return (
    <TemporalContext.Provider value={valor}>
      {children}
    </TemporalContext.Provider>
  );
}

export function useTemporal(): ValorTemporal {
  const contexto = useContext(TemporalContext);
  if (!contexto) {
    throw new Error("useTemporal debe usarse dentro de TemporalProvider");
  }
  return contexto;
}
