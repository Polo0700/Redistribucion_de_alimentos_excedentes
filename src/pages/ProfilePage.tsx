import { PageHeader } from '../components/PageHeader'

export default function ProfilePage() {
  return (
    <div>
      <PageHeader title="Mi perfil" description="5.4 · Diseño UI. Datos del cliente autenticado." />
      <div className="max-w-2xl rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <dl className="grid gap-4 sm:grid-cols-2 text-sm">
          <div><dt className="text-gray-500">Nombre</dt><dd className="font-medium">Cliente Demo</dd></div>
          <div><dt className="text-gray-500">Correo</dt><dd className="font-medium">cliente@demo.com</dd></div>
          <div><dt className="text-gray-500">Teléfono</dt><dd className="font-medium">33 0000 0000</dd></div>
          <div><dt className="text-gray-500">Estado</dt><dd className="font-medium text-emerald-700">Activo</dd></div>
        </dl>
        <div className="mt-6 flex gap-3">
          <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white">Editar perfil</button>
          <button className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-gray-700">Cerrar sesión</button>
        </div>
      </div>
    </div>
  )
}
