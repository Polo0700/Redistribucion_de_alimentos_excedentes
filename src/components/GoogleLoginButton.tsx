// Botón oficial de Google Identity Services.
// El script se carga una sola vez y se renderiza el botón en un contenedor.
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { GOOGLE_CLIENT_ID } from '../config'
import { iniciarSesionGoogle } from '../services/auth'
import { errorMessage } from '../services/errores'

type Props = { onError: (mensaje: string) => void }

const SCRIPT_ID = 'google-gsi'

export function GoogleLoginButton({ onError }: Props) {
  const navigate = useNavigate()
  const contenedor = useRef<HTMLDivElement>(null)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onErrorRef.current = onError
  }, [onError])

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return

    function inicializar() {
      const google = window.google
      if (!google || !contenedor.current) return

      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          try {
            await iniciarSesionGoogle(credential)
            navigate('/perfil')
          } catch (e) {
            onErrorRef.current(errorMessage(e))
          }
        },
      })

      google.accounts.id.renderButton(contenedor.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        locale: 'es',
        width: 320,
      })
    }

    if (window.google?.accounts?.id) {
      inicializar()
      return
    }

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null

    if (!script) {
      script = document.createElement('script')
      script.id = SCRIPT_ID
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }

    script.addEventListener('load', inicializar)

    return () => script?.removeEventListener('load', inicializar)
  }, [navigate])

  if (!GOOGLE_CLIENT_ID) return null

  return <div ref={contenedor} />
}
