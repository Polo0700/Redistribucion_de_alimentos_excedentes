<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Cliente mínimo de Stripe Checkout.
 *
 * Se usa la API HTTP directa (Basic Auth con la secret key y formulario),
 * sin SDK: PaymentIntent no aplica porque Checkout es hospedado por Stripe.
 */
class StripeCheckoutService
{
    private function cliente(): PendingRequest
    {
        $secret = config('services.stripe.secret');

        if (! $secret) {
            throw new RuntimeException('Stripe no está configurado.');
        }

        return Http::timeout(30)->withBasicAuth($secret, '');
    }

    /**
     * @return array{id: string, url: string}
     */
    public function crearSesion(
        int $montoMxn,
        int $idUsuario,
        string $successUrl,
        string $cancelUrl,
        string $nombreProducto = 'Donación voluntaria - Redistribución de Alimentos',
        array $metadata = [],
    ): array {
        $respuesta = $this->cliente()->asForm()->post('https://api.stripe.com/v1/checkout/sessions', [
            'mode' => 'payment',
            'success_url' => $successUrl,
            'cancel_url' => $cancelUrl,
            'client_reference_id' => (string) $idUsuario,
            'line_items' => [[
                'price_data' => [
                    'currency' => 'mxn',
                    'unit_amount' => $montoMxn * 100,
                    'product_data' => [
                        'name' => $nombreProducto,
                    ],
                ],
                'quantity' => 1,
            ]],
            'metadata' => array_merge(
                ['id_usuario' => (string) $idUsuario],
                array_map('strval', $metadata),
            ),
        ]);

        if (! $respuesta->successful() || ! $respuesta->json('id') || ! $respuesta->json('url')) {
            throw new RuntimeException('Stripe respondió '.$respuesta->status());
        }

        return [
            'id' => (string) $respuesta->json('id'),
            'url' => (string) $respuesta->json('url'),
        ];
    }

    public function obtenerSesion(string $sessionId): array
    {
        $respuesta = $this->cliente()->get(
            'https://api.stripe.com/v1/checkout/sessions/'.rawurlencode($sessionId)
        );

        if (! $respuesta->successful()) {
            throw new RuntimeException('Stripe respondió '.$respuesta->status());
        }

        return $respuesta->json();
    }
}
