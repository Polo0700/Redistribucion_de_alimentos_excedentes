// Almacenamiento temporal (carrito/favoritos/apartados).
// Dueño único de las tres claves: nadie más escribe en storage.

export type LineaCarrito = { id_alimento: number; cantidad: number };
export type Favorito = { id_alimento: number; fecha_agregado: string };
export type Apartado = {
  id_alimento: number;
  cantidad: number;
  creado_en: string;
  fecha_limite: string;
  estado: "activo" | "vencido";
};
/** Estado temporal tiene tres propiedades carrito, favoritos
 * y apartados, cada uno con su respectivo tipo definido
 * aqui mismo: LineaCarrito, Favorito y Apartado. EstadoTemporal solo los agrupa.
 */
export type EstadoTemporal = {
  carrito: LineaCarrito[];
  favoritos: Favorito[];
  apartados: Apartado[];
};
/** Aqui se definen las claves para cada tipo de almacenamiento, carrito, favoritos y apartados
 * A mencionar que esto se hacen para que no se repitan las claves y sea mas practico
 */
const CLAVES = {
  carrito: "cliente_carrito_v1",
  favoritos: "cliente_favoritos_v1",
  apartados: "cliente_apartados_v1",
} as const;

/** Esta funcion leer es para leer los datos del storage y devolver un array de tipo T que el T es un tipo generico
 * Es como si T fuera un placeholder para el valor que se le pases a la funcion
 * @param clave es la clave del storage que se quiere leer
 * @param almacen es el tipo de almacenamiento que se quiere leer, puede ser sessionStorage o localStorage; Storage es tipo nativo del DOM, no de React
 * @returns un array de tipo T (puede ser LineaCarrito, Favorito o Apartado)
 */

function leer<T>(clave: string, almacen: Storage): T[] {
  try {
    const texto = almacen.getItem(clave);
    if (!texto) return [];
    const datos: unknown = JSON.parse(texto);
    return Array.isArray(datos) ? (datos as T[]) : [];
  } catch {
    // Storage corrupto o inexistente: la app debe seguir funcionando.
    return [];
  }
}
/**
 * @param clave: esta es la clave que se guardara dentro del storage
 * @param almacen: sessionStorage o localStorage; Storage es tipo nativo del DOM, no de React
 * @param datos: este es un array de tipo generico(T) que se guardara dentro del storage
 * @returns void: no retorna nada
 * Esta funcion guardar solo hace lo que dice guarda en este caso el storage
 */
function guardar<T>(clave: string, almacen: Storage, datos: T[]): void {
  almacen.setItem(clave, JSON.stringify(datos));
}
/**
 * El objetivo de esta funcion es Simplemente leer el estado de los tres apartados, carrito, favoritos y apartados
 * entonces asi devolver un objeto de tipo EstadoTemporal
 * @returns Un tipo estado temporal con las tres propiedades carrito, favoritos y apartados
 */
export function leerEstado(): EstadoTemporal {
  return {
    carrito: leer<LineaCarrito>(CLAVES.carrito, sessionStorage),
    favoritos: leer<Favorito>(CLAVES.favoritos, localStorage),
    apartados: leer<Apartado>(CLAVES.apartados, sessionStorage),
  };
}
/**
 * Guarda el carrito en el almacenamiento
 * @param lineas Array de líneas de carrito a guardar
 * @returns void: no retorna nada
 */
export function guardarCarrito(lineas: LineaCarrito[]): void {
  guardar(CLAVES.carrito, sessionStorage, lineas);
}
/** Aqui se guarda la zona de favoritos en el localStorage para conservar la preferencia aunque se cierre la pestaña o el navegador
 * @param favoritos: Es un array de tipo Favorito que se guardara en el localStorage
 * @returns void: no retorna nada
 */
export function guardarFavoritos(favoritos: Favorito[]): void {
  guardar(CLAVES.favoritos, localStorage, favoritos);
}
/** Objetivo de esta funcion es hacer un guardado de los apartados
 * esto se hace en sessionStorage: se guarda solo durante la visita y se pierde al cerrar la pestaña
 * @param apartados: esto es el array para el apartado que se guardara en el sessionStorage
 * @returns void: no retorna nada
 */
export function guardarApartados(apartados: Apartado[]): void {
  guardar(CLAVES.apartados, sessionStorage, apartados);
}

/** La funcion verifica que la cantidad sea un numero valido
 *  y mayor a cero; los decimales si son permitidos (kg).
 * @param valor: es el valor que se ocupa verificar
 * @returns El mismo valor si es finito y positivo; si no, lanza un error
 */
export function normalizarCantidad(valor: number): number {
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error("Cantidad inválida");
  }
  return valor;
}

/**Esta funcion solo retorna la fecha de hoy (no hay que ser genio para saberlo xd)
 * @returns la fecha de hoy en formato YYYY-MM-DD
 */
export function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

/** esta funcion establece si el tiempo del apartado tiene fecha limite vencida
 * o por lo contrario sigue activo, esto se hace comparando la fecha limite con la fecha de hoy
 * @param fechaLimite
 * @returns un string que puede ser "activo" o "vencido" dependiendo de la fecha limite
 */
export function estadoApartado(fechaLimite: string): "activo" | "vencido" {
  return new Date(fechaLimite).getTime() <
    new Date(`${hoy()}T00:00:00`).getTime()
    ? "vencido"
    : "activo";
}
/** Esta funcion solo sirve para establecer una fecha por defecto
 *  por si no se configura una fecha limite para el apartado,
 *  esta fecha por defecto es de dos dias despues de la fecha de hoy
 * @returns la fecha por preestablacida
 */
export function fechaPorDefecto(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 2);
  return fecha.toISOString().slice(0, 10);
}

/** Limpia carrito y apartados de la sesión actual (no toca favoritos). */
export function limpiarTemporalesSesion(): void {
  guardarCarrito([]);
  guardarApartados([]);
}
