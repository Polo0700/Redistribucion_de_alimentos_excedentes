// Checkbox de reCAPTCHA v2 para el registro.
// El script se carga una sola vez y el widget reporta el token al padre.
import { useEffect, useRef } from 'react'
import { RECAPTCHA_SITE_KEY } from '../config'

type Props = { onChange: (token: string) => void }

const SCRIPT_ID = 'google-recaptcha'
const SCRIPT_SRC = 'https://www.google.com/recaptcha/api.js?render=explicit&hl=es'

export function Recaptcha({ onChange }: Props) {
  const contenedor = useRef<HTMLDivElement>(null)
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!RECAPTCHA_SITE_KEY) return

    let widgetId: number | null = null
    let cancelado = false

    function renderizar() {
      if (cancelado || !window.grecaptcha || !contenedor.current) return

      // StrictMode puede montar dos veces: se limpia el contenedor antes.
      contenedor.current.innerHTML = ''
      widgetId = window.grecaptcha.render(contenedor.current, {
        sitekey: RECAPTCHA_SITE_KEY,
        callback: (token: string) => onChangeRef.current(token),
        'expired-callback': () => onChangeRef.current(''),
      })
    }

    function alCargar() {
      window.grecaptcha?.ready(renderizar)
    }

    if (window.grecaptcha?.render) {
      window.grecaptcha.ready(renderizar)

      return () => {
        cancelado = true
        if (widgetId !== null) window.grecaptcha?.reset(widgetId)
      }
    }

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null

    if (!script) {
      script = document.createElement('script')
      script.id = SCRIPT_ID
      script.src = SCRIPT_SRC
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }

    script.addEventListener('load', alCargar)

    return () => {
      cancelado = true
      script?.removeEventListener('load', alCargar)
      if (widgetId !== null) window.grecaptcha?.reset(widgetId)
    }
  }, [])

  if (!RECAPTCHA_SITE_KEY) return null

  return <div ref={contenedor} />
}
