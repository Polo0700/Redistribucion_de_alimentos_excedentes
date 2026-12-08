import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { GoogleLoginButton } from '../components/GoogleLoginButton'
import { GOOGLE_CLIENT_ID } from '../config'
import { iniciarSesion } from '../services/auth'
import { errorMessage } from '../services/errores'

export default function LoginPage() {
  const navigate = useNavigate()
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setEnviando(true)
    setError(null)
    try {
      await iniciarSesion(correo, password)
      navigate('/perfil')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Iniciar sesión" description="Accede a tu cuenta." />
      <form onSubmit={manejarEnvio} className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="correo" className="block text-sm font-medium text-gray-700">Correo</label>
          <input
            id="correo"
            name="correo"
            type="email"
            required
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="correo@ejemplo.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">Contraseña</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="••••••••"
          />
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
        {GOOGLE_CLIENT_ID && (
          <>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <span className="h-px flex-1 bg-stone-200" />
              o continúa con
              <span className="h-px flex-1 bg-stone-200" />
            </div>
            <GoogleLoginButton onError={setError} />
          </>
        )}
        <p className="text-center text-sm text-gray-500">
          ¿No tienes cuenta? <Link to="/registro" className="text-emerald-700 hover:underline">Regístrate</Link>
        </p>
      </form>
    </div>
  )
}
