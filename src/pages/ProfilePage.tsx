import { useEffect, useRef, useState, type FormEvent } from 'react'
import { PageHeader } from '../components/PageHeader'
import { actualizarPerfil, obtenerPerfil } from '../services/auth'
import { subirAvatar } from '../services/avatar'
import { errorMessage } from '../services/errores'
import { actualizarUsuarioSesion, type UsuarioSesion } from '../services/sesion'

export default function ProfilePage() {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [editando, setEditando] = useState(false)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const inputArchivo = useRef<HTMLInputElement>(null)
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

  async function subir(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!archivo) {
      setError('Selecciona una imagen antes de subir el avatar.')
      return
    }
    setError(null)
    setAviso(null)
    setSubiendo(true)
    try {
      const actualizado = await subirAvatar(archivo)
      setUsuario(actualizado)
      actualizarUsuarioSesion(actualizado)
      setArchivo(null)
      if (inputArchivo.current) inputArchivo.current.value = ''
      setAviso('Avatar actualizado.')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSubiendo(false)
    }
  }

  return (
    <div>
      <PageHeader title="Mi perfil" description="Tus datos de cuenta." />
      {loading && <p className="text-sm text-gray-500">Cargando perfil…</p>}
      {error && <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {usuario && !editando && (
        <div className="max-w-2xl rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          {aviso && (
            <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{aviso}</p>
          )}
          <div className="mb-6 flex flex-wrap items-center gap-4">
            {usuario.avatar_url ? (
              <img
                src={usuario.avatar_url}
                alt="Avatar"
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              <div
                className="flex h-20 w-20 items-center justify-center rounded-full bg-stone-200 text-xl font-semibold text-gray-500"
                aria-label="Sin avatar"
              >
                {usuario.nombre.charAt(0)}
                {usuario.apellido?.charAt(0) ?? ''}
              </div>
            )}
            <form onSubmit={subir} className="flex flex-col gap-2">
              <input
                ref={inputArchivo}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
                className="text-sm text-gray-600"
                aria-label="Imagen de avatar"
              />
              <button
                type="submit"
                disabled={subiendo || !archivo}
                className="w-fit rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {subiendo ? 'Subiendo…' : 'Subir avatar'}
              </button>
            </form>
          </div>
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
