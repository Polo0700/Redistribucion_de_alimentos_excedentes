<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * La donación es en pesos enteros: Stripe recibe centavos y el historial
 * guarda el monto tal como lo eligió el usuario (50, 100, 200...).
 */
class DonacionCheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // la autorización la aplica EnsureEsCliente
    }

    public function rules(): array
    {
        return [
            'monto' => ['required', 'integer', 'min:10', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return [
            'monto.integer' => 'El monto debe ser un número entero de pesos.',
            'monto.min' => 'La donación mínima es de 10 pesos.',
            'monto.max' => 'La donación máxima es de 5000 pesos.',
        ];
    }
}
