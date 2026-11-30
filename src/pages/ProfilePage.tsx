import { useEffect, useState, type FormEvent } from 'react'
import { PageHeader } from '../components/PageHeader'
import { actualizarPerfil, obtenerPerfil } from '../services/auth'
import { errorMessage } from '../services/errores'
import type { UsuarioSesion } from '../services/sesion'

export default function ProfilePage() {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [editando, setEditando] = useState(false)
  const [formulario, setFormulario] = useState({ nombre: '', apellido: '', telefono: '', direccion: '' })

  useEffect(() => {
    let activo = true
    obtenerPerfil()
      .then((datos) => {
        if (!activo) return
        setUsuario(datos)
        setFormulario({
          nombre: datos.nombre ?? '',
          apellido: datos.apellido ?? '',
          telefono: (datos as UsuarioSesion & { telefono?: string }).telefono ?? '',
          direccion: (datos as UsuarioSesion & { direccion?: string }).direccion ?? '',
        })
      })
      .catch((e: unknown) => { if (activo) setError(errorMessage(e)) })
      .finally(() => { if (activo) setLoading(false) })
    return () => { activo = false }
  }, [])

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setError(null)
    try {
      const actualizado = await actualizarPerfil(formulario)
      setUsuario(actualizado)
      setEditando(false)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <div>
      <PageHeader title="Mi perfil" description="5.4 · Datos personales del cliente autenticado." />
      {loading && <p className="text-sm text-gray-500">Cargando perfil…</p>}
      {error && <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {usuario && !editando && (
        <div className="max-w-2xl rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-gray-500">Nombre</dt><dd className="font-medium">{usuario.nombre}</dd></div>
            <div><dt className="text-gray-500">Apellido</dt><dd className="font-medium">{usuario.apellido ?? '—'}</dd></div>
            <div><dt className="text-gray-500">Correo</dt><dd className="font-medium">{usuario.correo}</dd></div>
            <div><dt className="text-gray-500">Teléfono</dt><dd className="font-medium">{(usuario as UsuarioSesion & { telefono?: string }).telefono ?? '—'}</dd></div>
            <div><dt className="text-gray-500">Dirección</dt><dd className="font-medium">{(usuario as UsuarioSesion & { direccion?: string }).direccion ?? '—'}</dd></div>
            <div><dt className="text-gray-500">Estado</dt><dd className="font-medium text-emerald-700">Activo</dd></div>
          </dl>
          <button
            type="button"
            onClick={() => setEditando(true)}
            className="mt-6 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white"
          >
            Editar perfil
          </button>
        </div>
      )}
      {usuario && editando && (
        <form onSubmit={guardar} className="max-w-2xl space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          {(['nombre', 'apellido', 'telefono', 'direccion'] as const).map((campo) => (
            <div key={campo}>
              <label htmlFor={campo} className="block text-sm font-medium capitalize text-gray-700">{campo}</label>
              <input
                id={campo}
                name={campo}
                required
                value={formulario[campo]}
                onChange={(e) => setFormulario((actual) => ({ ...actual, [campo]: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
          <div className="flex gap-3">
            <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white">Guardar</button>
            <button type="button" onClick={() => setEditando(false)} className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-gray-700">Cancelar</button>
          </div>
        </form>
      )}
    </div>
  )
}
