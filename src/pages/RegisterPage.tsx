import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Crear cuenta" description="5.4 · Diseño UI. Registro de cliente." />
      <form className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-gray-700">Nombre</label>
          <input className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Correo</label>
          <input type="email" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Contraseña</label>
          <input type="password" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <button type="button" className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
          Crear cuenta
        </button>
        <p className="text-center text-sm text-gray-500">
          ¿Ya tienes cuenta? <Link to="/login" className="text-emerald-700 hover:underline">Inicia sesión</Link>
        </p>
      </form>
    </div>
  )
}
