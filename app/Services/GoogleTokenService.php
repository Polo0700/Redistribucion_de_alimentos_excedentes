<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

/**
 * Verificación de id_tokens de Google Identity Services.
 *
 * El token lo emite Google en el navegador; aquí solo se valida contra
 * `tokeninfo` y se exige que la audiencia sea la de esta aplicación.
 */
class GoogleTokenService
{
    public function verificar(string $idToken): ?array
    {
        $clientId = config('services.google.client_id');
        if (! $clientId) {
            return null;
        }

        $respuesta = Http::timeout(15)->get('https://oauth2.googleapis.com/tokeninfo', [
            'id_token' => $idToken,
        ]);

        if (! $respuesta->successful()) {
            return null;
        }

        $payload = $respuesta->json();
        if (($payload['aud'] ?? null) !== $clientId) {
            return null;
        }

        return $payload;
    }
}
