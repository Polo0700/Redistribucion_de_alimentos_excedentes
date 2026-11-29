import { Link, NavLink, Outlet } from 'react-router-dom'
import { ShoppingCart, Heart, User } from 'lucide-react'

const navClass = ({ isActive }: { isActive: boolean }) =>
  [
    'text-sm transition-colors',
    isActive ? 'text-emerald-700 font-medium' : 'text-gray-600 hover:text-gray-900',
  ].join(' ')

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-stone-50 text-gray-900">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link to="/catalogo" className="text-lg font-semibold tracking-tight text-emerald-800">
            Redistribución de Alimentos
          </Link>
          <nav className="hidden items-center gap-6 md:flex">
            <NavLink to="/catalogo" className={navClass}>Catálogo</NavLink>
            <NavLink to="/informacion" className={navClass}>Información</NavLink>
            <NavLink to="/mis-pedidos" className={navClass}>Mis pedidos</NavLink>
          </nav>
          <div className="flex items-center gap-3 text-gray-600">
            <NavLink to="/favoritos" className="rounded-md p-2 hover:bg-stone-100" aria-label="Favoritos">
              <Heart size={18} />
            </NavLink>
            <NavLink to="/carrito" className="rounded-md p-2 hover:bg-stone-100" aria-label="Carrito">
              <ShoppingCart size={18} />
            </NavLink>
            <NavLink to="/login" className="rounded-md p-2 hover:bg-stone-100" aria-label="Cuenta">
              <User size={18} />
            </NavLink>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-gray-500">
          Proyecto cliente público · Diseño UI (5.3-5.10)
        </div>
      </footer>
    </div>
  )
}
