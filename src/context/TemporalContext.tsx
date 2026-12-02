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
  limpiarTemporalesSesion,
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
  limpiarTemporales(): void;
  contadores: { carrito: number; favoritos: number; apartados: number };
};

/** Esto crea un placeholder para el createContext con los parametros
 * de ValorTemporal o null y inicializa el contexto con null
 */
const TemporalContext = createContext<ValorTemporal | null>(null);
/** Esta funcion crea un provider que es como un contenedor
 * que da los datos de ValorTemporal a todos los componentes hijos que esten dentro de el
 * asi mismo mantiene el estado actualizado y sincronizado con el localStorage y sessionStorage
 * @param children: son los componentes hijos que estaran dentro del provider son del tipo ReactNode que es un tipo de react
 * @returns: el provider con los datos importantes de ValorTemporal y los componentes hijos dentro de el
 */
export function TemporalProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoTemporal>(() => leerEstado());

  // Reflejar cambios hechos en otra pestaña.
  useEffect(() => {
    const sincronizar = () => setEstado(leerEstado());
    window.addEventListener("storage", sincronizar);
    return () => window.removeEventListener("storage", sincronizar);
  }, []);
  /**
   * useMemo arma el objeto ValorTemporal con el estado, los contadores
   * y las acciones. Cada acción guarda en el storage correspondiente:
   * sessionStorage se pierde al cerrar la pestaña; localStorage no.
   */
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
      /** Esta funcion agrega un elemento al carrito y si ya esta el elemento en el carrito, solo aumenta la cantidad
       *  si la cantidad es negativa o cero, lanza un error
       * @param id: id del alimento que se quiere agregar
       * @param cantidad: cantidad en kg a agregar
       */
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
      /** Esta funcion cambia una cantidad de un elemento del carrito,
       *  si la cantidad es negativa o cero, lanza un error
       * @param id: es el id del elemento que se quiere cambiar la cantidad
       * @param cantidad: es la cantidad que se quiere cambiar, si es negativa o cero lanza un error
       * @returns void: no retorna nada
       */
      cambiarCantidad(id, cantidad) {
        const cant = normalizarCantidad(cantidad);
        const carrito = estado.carrito.map((linea) =>
          linea.id_alimento === id ? { ...linea, cantidad: cant } : linea,
        );
        guardarCarrito(carrito);
        aplicar({ carrito });
      },
      /** Esta funcion quita un elemento del carrito
       * @param id: es el id del elemento que se quiere quitar
       * @returns void: no retorna nada
       */
      quitarCarrito(id) {
        const carrito = estado.carrito.filter(
          (linea) => linea.id_alimento !== id,
        );
        guardarCarrito(carrito);
        aplicar({ carrito });
      },
      /** Esta funcion solo vacia el carrito solo eso
       * @returns void: no retorna nada
       */
      vaciarCarrito() {
        guardarCarrito([]);
        aplicar({ carrito: [] });
      },
      /** Esta funcion agrega un elemento a favoritos en caso de que este no lo duplica
       * @param id: numero del elemento que se quiere agregar a favoritos
       * @returns : void: no retorna nada
       */
      agregarFavorito(id) {
        if (estado.favoritos.some((f) => f.id_alimento === id)) return;
        const favoritos = [
          ...estado.favoritos,
          { id_alimento: id, fecha_agregado: hoy() },
        ];
        guardarFavoritos(favoritos);
        aplicar({ favoritos });
      },
      /** Esta funcion quita un elemento de favoritos
       * @param id: numero del elemento que se quiere quitar de favoritos
       * @returns : void: no retorna nada
       */
      quitarFavorito(id) {
        const favoritos = estado.favoritos.filter((f) => f.id_alimento !== id);
        guardarFavoritos(favoritos);
        aplicar({ favoritos });
      },
      /** crea una zona para un nuevo elemento con su respectiva cantidad y fecha limite
       *  si la fecha limite es menor a la fecha de hoy, lanza un error
       *  si el elemento ya tiene un apartado activo, lanza un error
       *  si la cantidad es negativa o cero, lanza un error
       * @param id: numero del elemento que se quiere apartar
       * @param cantidad: numero de la cantidad que se quiere apartar
       * @param fechaLimite: string de la fecha limite en formato YYYY-MM-DD
       * @returns void: no retorna nada
       */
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
      /** Esta funcion cancela un apartado de un elemento
       * @param id: El numero del elemento que se quiere cancelar el apartado
       * @returns void: no retorna nada
       */
      cancelarApartado(id) {
        const apartados = estado.apartados.filter((a) => a.id_alimento !== id);
        guardarApartados(apartados);
        aplicar({ apartados });
      },
      /** Esta funcion limpia los apartados vencidos, es decir,
       *  los que tienen fecha limite menor a la fecha de hoy
       * @returns void: no retorna nada
       */
      limpiarVencidos() {
        const apartados = estado.apartados.filter(
          (a) => estadoApartado(a.fecha_limite) === "activo",
        );
        guardarApartados(apartados);
        aplicar({ apartados });
      },
      /** Limpia carrito y apartados al cerrar sesión. */
      limpiarTemporales() {
        limpiarTemporalesSesion();
        aplicar({ carrito: [], apartados: [] });
      },
    };
  }, [estado]);
  /** Devuelve el Provider con el valor calculado y los componentes hijos dentro.
   *  @param children: son los componentes hijos que estaran dentro del provider
   *  @returns: el provider con los datos importantes de ValorTemporal y los componentes hijos dentro de el
   */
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
