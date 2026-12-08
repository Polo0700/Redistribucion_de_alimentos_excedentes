// Subida del avatar del cliente autenticado.
// El archivo va como multipart/form-data; la API lo envía a Cloudinary.
import { privateFetch } from './http'
import type { UsuarioSesion } from './sesion'

export async function subirAvatar(archivo: File): Promise<UsuarioSesion> {
  const formData = new FormData()
  formData.append('avatar', archivo)
  const respuesta = await privateFetch('perfil/avatar', { metodo: 'POST', formData })
  const cuerpo = (await respuesta.json()) as { usuario: UsuarioSesion }
  return cuerpo.usuario
}
