<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ClientePagoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'tipo_recurso' => ['required', Rule::in(['pedido', 'apartado', 'reservacion'])],
            'metodo_pago' => ['required', Rule::in(['tarjeta', 'transferencia', 'paypal', 'stripe', 'mercado_pago'])],
            'forzar_rechazo' => ['nullable', 'boolean'],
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
            'metodo_pago.in' => 'Método de pago no válido.',
        ];
    }
}
