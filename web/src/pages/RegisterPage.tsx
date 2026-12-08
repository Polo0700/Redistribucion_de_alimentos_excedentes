import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Recaptcha } from '../components/Recaptcha'
import { RECAPTCHA_SITE_KEY } from '../config'
import { registrarCliente } from '../services/auth'
import { errorMessage } from '../services/errores'

type Campo =
  | 'nombre'
  | 'apellido'
  | 'correo'
  | 'telefono'
  | 'direccion'
  | 'password'
  | 'password_confirmation'

const VACIO: Record<Campo, string> = {
  nombre: '',
  apellido: '',
  correo: '',
  telefono: '',
  direccion: '',
  password: '',
  password_confirmation: '',
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [formulario, setFormulario] = useState<Record<Campo, string>>(VACIO)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [recaptchaToken, setRecaptchaToken] = useState('')

  function cambiar(evento: ChangeEvent<HTMLInputElement>) {
    const { name, value } = evento.target
    setFormulario((actual) => ({ ...actual, [name as Campo]: value }))
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setError(null)
    if (formulario.password !== formulario.password_confirmation) {
      setError('Las contraseñas no coinciden.')
      return
    }
    if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
      setError('Completa el reCAPTCHA.')
      return
    }
    setEnviando(true)
    try {
      await registrarCliente({
        ...formulario,
        recaptcha_token: recaptchaToken || undefined,
      })
      navigate('/perfil')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setEnviando(false)
    }
  }

  const campos: { name: Campo; label: string; type: string }[] = [
    { name: 'nombre', label: 'Nombre', type: 'text' },
    { name: 'apellido', label: 'Apellido', type: 'text' },
    { name: 'correo', label: 'Correo', type: 'email' },
    { name: 'telefono', label: 'Teléfono', type: 'text' },
    { name: 'direccion', label: 'Dirección', type: 'text' },
    { name: 'password', label: 'Contraseña', type: 'password' },
    { name: 'password_confirmation', label: 'Confirmar contraseña', type: 'password' },
  ]

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Crear cuenta" description="Regístrate para continuar." />
      <form onSubmit={manejarEnvio} className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        {campos.map((campo) => (
          <div key={campo.name}>
            <label htmlFor={campo.name} className="block text-sm font-medium text-gray-700">{campo.label}</label>
            <input
              id={campo.name}
              name={campo.name}
              type={campo.type}
              required
              value={formulario[campo.name]}
              onChange={cambiar}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        ))}
        {RECAPTCHA_SITE_KEY && <Recaptcha onChange={setRecaptchaToken} />}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
        <p className="text-center text-sm text-gray-500">
          ¿Ya tienes cuenta? <Link to="/login" className="text-emerald-700 hover:underline">Inicia sesión</Link>
        </p>
      </form>
    </div>
  )
}
