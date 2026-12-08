<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

/**
 * Verificación de reCAPTCHA v2 del registro.
 *
 * Con RECAPTCHA_ENABLED=false (desarrollo y pruebas) la verificación se
 * salta; en producción se exige el token y Google decide.
 */
class RecaptchaService
{
    public function verificar(string $token, ?string $ip = null): bool
    {
        if (! config('services.recaptcha.enabled')) {
            return true;
        }

        if ($token === '') {
            return false;
        }

        $respuesta = Http::timeout(15)->asForm()->post('https://www.google.com/recaptcha/api/siteverify', array_filter([
            'secret' => config('services.recaptcha.secret'),
            'response' => $token,
            'remoteip' => $ip,
        ]));

        return $respuesta->successful() && $respuesta->json('success') === true;
    }
}
