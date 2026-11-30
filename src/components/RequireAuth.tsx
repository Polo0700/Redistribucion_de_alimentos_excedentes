// Actividad 5.4: Route Guard. Sin sesión activa, bloquea la vista privada.
import { Navigate, Outlet } from 'react-router-dom'
import { leerSesion } from '../services/sesion'

export function RequireAuth() {
  if (!leerSesion()) return <Navigate to="/login" replace />
  return <Outlet />
}
