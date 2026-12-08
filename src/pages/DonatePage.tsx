import { useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { crearCheckoutDonacion } from '../services/donaciones'
import { errorMessage } from '../services/errores'

const MONTOS = [50, 100, 200]

export default function DonatePage() {
  const [monto, setMonto] = useState(100)
  const [otro, setOtro] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function montoElegido(): number | null {
    if (otro.trim() !== '') {
      if (!/^\d+$/.test(otro.trim())) return null
      const valor = Number(otro)
      return valor >= 10 && valor <= 5000 ? valor : null
    }
    return monto
  }

  async function donar() {
    const valor = montoElegido()
    if (valor === null) {
      setError('El monto debe ser un número entero entre 10 y 5000 pesos.')
      return
    }
    setError(null)
    setEnviando(true)
    try {
      const url = await crearCheckoutDonacion(valor)
      window.location.assign(url)
    } catch (e) {
      setError(errorMessage(e))
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Donar"
        description="Tu apoyo mantiene el proyecto funcionando."
      />

      <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <p className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
          Los alimentos son gratuitos. Tu donación apoya transporte, empaque y
          almacenamiento.
        </p>

        <fieldset className="mt-6">
          <legend className="text-sm font-medium text-gray-700">
            Elige un monto (MXN)
          </legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {MONTOS.map((valor) => (
              <button
                key={valor}
                type="button"
                aria-pressed={otro.trim() === '' && monto === valor}
                onClick={() => {
                  setMonto(valor)
                  setOtro('')
                }}
                className={`rounded-lg border px-5 py-3 text-sm font-medium ${
                  otro.trim() === '' && monto === valor
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                    : 'border-stone-300 text-gray-700 hover:bg-stone-50'
                }`}
              >
                ${valor}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5">
          <label htmlFor="monto_libre" className="block text-sm font-medium text-gray-700">
            Otro monto
          </label>
          <input
            id="monto_libre"
            name="monto_libre"
            inputMode="numeric"
            value={otro}
            onChange={(e) => setOtro(e.target.value)}
            placeholder="Entre 10 y 5000"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}

        <button
          type="button"
          onClick={donar}
          disabled={enviando}
          className="mt-6 w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {enviando ? 'Conectando con Stripe…' : 'Donar con Stripe'}
        </button>

        <p className="mt-3 text-center text-xs text-gray-500">
          Pago seguro procesado por Stripe en modo de prueba.
        </p>
      </div>
    </div>
  )
}
