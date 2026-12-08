<?php

namespace App\Http\Controllers;

use App\Http\Requests\DonacionCheckoutRequest;
use App\Http\Requests\DonacionConfirmarRequest;
use App\Http\Resources\PagoResource;
use App\Models\Pago;
use App\Services\StripeCheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;
use RuntimeException;

class ClienteDonacionMonetariaController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | DONACIÓN VOLUNTARIA CON STRIPE CHECKOUT
    |--------------------------------------------------------------------------
    | No hay webhook: el pago se aprobado cuando el cliente vuelve al
    | success_url y el backend consulta la sesión de Stripe.
    */

    public function checkout(DonacionCheckoutRequest $request, StripeCheckoutService $stripe): JsonResponse
    {
        /** @var \App\Models\CuentaAcceso $cuenta */
        $cuenta = $request->user();
        $monto = (int) $request->validated()['monto'];
        $base = config('frontend.url');

        try {
            $sesion = $stripe->crearSesion(
                $monto,
                $cuenta->id_usuario,
                $base.'/donar/resultado?session_id={CHECKOUT_SESSION_ID}',
                $base.'/donar',
            );
        } catch (RuntimeException) {
            return response()->json([
                'message' => 'No se pudo iniciar el pago con Stripe. Intenta de nuevo.',
            ], 502);
        }

        Pago::create([
            'id_usuario' => $cuenta->id_usuario,
            'tipo_recurso' => 'donacion',
            'numero_serie_transaccion' => 'PEND-'.Str::upper(Str::random(12)),
            'metodo_pago' => 'stripe',
            'fecha_pago' => now()->toDateString(),
            'hora_pago' => now()->format('H:i:s'),
            'monto_pagado' => $monto,
            'estado_pago' => 'Pendiente',
            'referencia_pasarela' => $sesion['id'],
            'mensaje_respuesta' => 'Checkout iniciado',
        ]);

        return response()->json(['url' => $sesion['url']], 201);
    }

    public function confirmar(DonacionConfirmarRequest $request, StripeCheckoutService $stripe): JsonResponse
    {
        /** @var \App\Models\CuentaAcceso $cuenta */
        $cuenta = $request->user();
        $sessionId = $request->validated()['session_id'];

        $pago = Pago::where('referencia_pasarela', $sessionId)
            ->where('id_usuario', $cuenta->id_usuario)
            ->where('tipo_recurso', 'donacion')
            ->first();

        if (! $pago) {
            return response()->json([
                'message' => 'No se encontró un pago con esa sesión.',
            ], 404);
        }

        if ($pago->estado_pago === 'Aprobado') {
            return response()->json(['pago' => new PagoResource($pago)], 200);
        }

        try {
            $sesion = $stripe->obtenerSesion($sessionId);
        } catch (RuntimeException) {
            return response()->json([
                'message' => 'No se pudo consultar el pago en Stripe. Intenta de nuevo.',
            ], 502);
        }

        if ((string) ($sesion['client_reference_id'] ?? '') !== (string) $cuenta->id_usuario) {
            return response()->json([
                'message' => 'La sesión de pago no pertenece a este usuario.',
            ], 403);
        }

        if (($sesion['payment_status'] ?? null) !== 'paid') {
            return response()->json([
                'message' => 'El pago todavía no se ha completado.',
            ], 422);
        }

        $centavosEsperados = (int) round(((float) $pago->monto_pagado) * 100);
        if ((int) ($sesion['amount_total'] ?? -1) !== $centavosEsperados) {
            return response()->json([
                'message' => 'El monto pagado no coincide con la donación solicitada.',
            ], 422);
        }

        $pago->update([
            'numero_serie_transaccion' => 'TXN-'.now()->format('YmdHis').'-'.Str::upper(Str::random(6)),
            'fecha_pago' => now()->toDateString(),
            'hora_pago' => now()->format('H:i:s'),
            'monto_pagado' => ((int) $sesion['amount_total']) / 100,
            'estado_pago' => 'Aprobado',
            'mensaje_respuesta' => 'Pago confirmado por Stripe.',
        ]);

        return response()->json(['pago' => new PagoResource($pago->fresh())], 200);
    }
}
