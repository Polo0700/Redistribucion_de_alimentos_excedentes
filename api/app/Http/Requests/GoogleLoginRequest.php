<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * El cliente obtiene el id_token con Google Identity Services y lo envía
 * al backend; la verificación real la hace GoogleTokenService.
 */
class GoogleLoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // endpoint público: aún no hay sesión
    }

    public function rules(): array
    {
        return [
            'id_token' => ['required', 'string'],
        ];
    }
}
