import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Iniciar sesión" description="5.4 · Diseño UI. Acceso de cliente." />
      <form className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-gray-700">Correo</label>
          <input type="email" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" placeholder="correo@ejemplo.com" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Contraseña</label>
          <input type="password" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" placeholder="••••••••" />
        </div>
        <button type="button" className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
          Entrar
        </button>
        <p className="text-center text-sm text-gray-500">
          ¿No tienes cuenta? <Link to="/registro" className="text-emerald-700 hover:underline">Regístrate</Link>
        </p>
      </form>
    </div>
  )
}
