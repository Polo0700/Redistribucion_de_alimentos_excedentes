// Tipos de los scripts externos que se cargan bajo demanda.
// Se declaran a mano para no depender de paquetes de Google.
export {}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (opciones: {
            client_id: string
            callback: (respuesta: { credential: string }) => void
          }) => void
          renderButton: (
            elemento: HTMLElement,
            opciones: Record<string, unknown>,
          ) => void
        }
      }
    }
    grecaptcha?: {
      ready: (callback: () => void) => void
      render: (elemento: HTMLElement, opciones: Record<string, unknown>) => number
      reset: (widgetId?: number) => void
      getResponse: (widgetId?: number) => string
    }
  }
}
