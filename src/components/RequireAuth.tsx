// Route Guard: si no hay sesión activa, redirige al login.
import { Navigate, Outlet } from 'react-router-dom'
import { leerSesion } from '../services/sesion'

export function RequireAuth() {
  if (!leerSesion()) return <Navigate to="/login" replace />
  return <Outlet />
}
