<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Inicio del apoyo voluntario con Stripe para un pedido, apartado o
 * reservacion. El alimento sigue siendo gratis; el monto es un apoyo.
 */
class ClientePagoCheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'tipo_recurso' => ['required', Rule::in(['pedido', 'apartado', 'reservacion'])],
            'monto' => ['required', 'integer', 'min:10', 'max:5000'],
        ];

        if ($this->input('tipo_recurso') === 'pedido') {
            $rules['id_solicitud'] = ['required', 'integer', 'exists:solicitudes,id_solicitud'];
        } else {
            $rules['id_operacion'] = ['required', 'integer', 'exists:operaciones,id_operacion'];
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'tipo_recurso.in' => 'El tipo de recurso debe ser pedido, apartado o reservacion.',
            'monto.integer' => 'El apoyo debe ser un numero entero de pesos.',
            'monto.min' => 'El apoyo minimo es de 10 pesos.',
            'monto.max' => 'El apoyo maximo es de 5000 pesos.',
        ];
    }
}
