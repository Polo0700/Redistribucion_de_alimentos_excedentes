import { PageHeader } from '../components/PageHeader'

export default function PaymentPage() {
  return (
    <div>
      <PageHeader
        title="Pago"
        description="5.10 · Preparado para pago. En 5.9 no se cobra; las donaciones son sin costo."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Método de pago</h2>
          <div className="mt-4 space-y-3 text-sm">
            <label className="flex items-center gap-3 rounded-lg border border-stone-200 p-3">
              <input type="radio" name="method" defaultChecked /> Tarjeta (Stripe/PayPal - placeholder)
            </label>
            <label className="flex items-center gap-3 rounded-lg border border-stone-200 p-3">
              <input type="radio" name="method" /> Transferencia / referencia
            </label>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <input className="rounded-lg border border-stone-300 px-3 py-2 text-sm sm:col-span-2" placeholder="Nombre en tarjeta" />
            <input className="rounded-lg border border-stone-300 px-3 py-2 text-sm sm:col-span-2" placeholder="Número de tarjeta" />
            <input className="rounded-lg border border-stone-300 px-3 py-2 text-sm" placeholder="MM/AA" />
            <input className="rounded-lg border border-stone-300 px-3 py-2 text-sm" placeholder="CVV" />
          </div>

          <button className="mt-6 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
            Confirmar pago
          </button>
        </section>

        <aside className="rounded-xl border border-stone-200 bg-white p-5 h-fit">
          <h2 className="font-semibold">Resumen de transacción</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Pedido</dt><dd>PED-1001</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Estado</dt><dd>Pendiente</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Total</dt><dd className="font-medium">$0.00</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  )
}
