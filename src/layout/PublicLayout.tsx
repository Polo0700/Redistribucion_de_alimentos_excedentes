import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useState } from "react";
import { ShoppingCart, Heart, User, Calendar, Menu, X } from "lucide-react";
import { useTemporal } from "../context/TemporalContext";
import { cerrarSesion } from "../services/auth";
import { leerSesion } from "../services/sesion";
import { EQUIPO } from "../config";

type Enlace = { to: string; texto: string; privado: boolean };

const enlaces: Enlace[] = [
  { to: "/catalogo", texto: "Catálogo", privado: false },
  { to: "/informacion", texto: "Información", privado: false },
  { to: "/apartados", texto: "Apartados", privado: false },
  { to: "/panel", texto: "Panel", privado: true },
  { to: "/mis-pedidos", texto: "Mis pedidos", privado: true },
  { to: "/mis-apartados", texto: "Mis apartados", privado: true },
  { to: "/mis-reservaciones", texto: "Mis reservaciones", privado: true },
  { to: "/donar", texto: "Donar", privado: true },
  { to: "/historial-pagos", texto: "Historial", privado: true },
  { to: "/perfil", texto: "Mi perfil", privado: true },
];
/** Funcion que pinta el si esta activo
 * @param isActive: boolean que indica si la ruta esta activa
 * @returns string: retorna una cadena de texto con las clases de tailwind para el estilo del enlace
 */
const navClass = ({ isActive }: { isActive: boolean }) =>
  [
    "text-sm transition-colors",
    isActive
      ? "text-emerald-700 font-medium"
      : "text-gray-600 hover:text-gray-900",
  ].join(" ");
/** Esta funcion pinta el layout y usa las funciones basicas es como la parte principal del encabezado y pie de pagina
 * @returns: El encabezado y pie de la pagina
 */
export function PublicLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const sesion = leerSesion();
  const { contadores, limpiarTemporales } = useTemporal();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const enlacesVisibles = enlaces.filter((e) => !e.privado || sesion);
  /**
   * Esta funcion solo cierra sesion y te redirige a la pagina de catalogo
   * no hace nada mas
   * @returns: una promesa Void que es basicamente nada asi que es como void
   */
  async function salir() {
    try {
      await cerrarSesion();
    } finally {
      limpiarTemporales();
      navigate("/catalogo", { replace: true });
    }
  }
  /** Esto es lo que pinta el encabezado y pie de la pagina
   * @returns: El encabezado y pie de la pagina
   */
  return (
    <div className="min-h-screen bg-stone-50 text-gray-900">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link
            to="/catalogo"
            className="text-lg font-semibold tracking-tight text-emerald-800"
          >
            Redistribución de Alimentos
          </Link>
          <nav className="hidden items-center gap-6 md:flex">
            {enlacesVisibles.map((enlace) => (
              <NavLink key={enlace.to} to={enlace.to} className={navClass}>
                {enlace.texto}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-gray-600">
            <button
              type="button"
              className="rounded-md p-2 hover:bg-stone-100 md:hidden"
              aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuAbierto}
              aria-controls="menu-movil"
              onClick={() => setMenuAbierto((abierto) => !abierto)}
            >
              {menuAbierto ? <X size={20} /> : <Menu size={20} />}
            </button>
            <NavLink
              to="/favoritos"
              className="relative rounded-md p-2 hover:bg-stone-100"
              aria-label="Favoritos"
            >
              <Heart size={18} />
              {contadores.favoritos > 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-emerald-700 px-1.5 text-[10px] font-bold text-white">
                  {contadores.favoritos}
                </span>
              )}
            </NavLink>
            <NavLink
              to="/apartados"
              className="relative rounded-md p-2 hover:bg-stone-100"
              aria-label="Apartados"
            >
              <Calendar size={18} />
              {contadores.apartados > 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-amber-600 px-1.5 text-[10px] font-bold text-white">
                  {contadores.apartados}
                </span>
              )}
            </NavLink>
            <NavLink
              to="/carrito"
              className="relative rounded-md p-2 hover:bg-stone-100"
              aria-label="Carrito"
            >
              <ShoppingCart size={18} />
              {contadores.carrito > 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-emerald-700 px-1.5 text-[10px] font-bold text-white">
                  {contadores.carrito}
                </span>
              )}
            </NavLink>
            {sesion ? (
              <>
                <span
                  className="hidden items-center lg:flex"
                  data-location={location.pathname}
                >
                  {sesion.usuario.avatar_url ? (
                    <img
                      src={sesion.usuario.avatar_url}
                      alt="Avatar"
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-gray-500">
                      {sesion.usuario.nombre}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={salir}
                  className="rounded-md px-3 py-2 text-sm text-gray-600 hover:bg-stone-100"
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className="rounded-md p-2 hover:bg-stone-100"
                aria-label="Iniciar sesión"
              >
                <User size={18} />
              </NavLink>
            )}
          </div>
        </div>
        <div
          id="menu-movil"
          className={menuAbierto ? "border-t border-stone-200 md:hidden" : "hidden"}
        >
          <nav className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
            {enlacesVisibles.map((enlace) => (
              <NavLink
                key={enlace.to}
                to={enlace.to}
                className={({ isActive }) =>
                  [
                    "rounded-md px-2 py-2 text-sm",
                    isActive
                      ? "bg-emerald-50 font-medium text-emerald-700"
                      : "text-gray-700 hover:bg-stone-100",
                  ].join(" ")
                }
                onClick={() => setMenuAbierto(false)}
              >
                {enlace.texto}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-gray-500">
          <p>Proyecto cliente público · Diseño UI</p>
          <p className="mt-1">Equipo: {EQUIPO.join(" · ")}</p>
        </div>
      </footer>
    </div>
  );
}
