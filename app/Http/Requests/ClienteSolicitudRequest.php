<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validación de creación de registros propios (solicitudes) del cliente.
 * El id_usuario NUNCA se valida aquí: se asigna en el backend con
 * la identidad del token (auth()->id()), impidiendo su manipulación.
 */
class ClienteSolicitudRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // la autorización la aplica EnsureEsCliente + Policy
    }

    public function rules(): array
    {
        $rules = [
            'direccion_entrega' => ['required', 'string', 'max:200'],
            'observaciones' => ['nullable', 'string', 'max:250'],
        ];

        // Compatibilidad: formato anterior enviaba un solo alimento; ahora se aceptan detalles[].
        if ($this->has('detalles')) {
            $rules['detalles'] = ['required', 'array', 'min:1'];
            $rules['detalles.*.id_alimento'] = ['required', 'integer', 'exists:alimentos,id_alimento'];
            $rules['detalles.*.cantidad'] = ['required', 'numeric', 'min:0.01', 'max:99999999'];
        } else {
            $rules['id_alimento'] = ['required', 'integer', 'exists:alimentos,id_alimento'];
            $rules['cantidad'] = ['required', 'numeric', 'min:0.01', 'max:99999999'];
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'cantidad.min' => 'La cantidad debe ser un monto positivo.',
            'detalles.required' => 'Debes incluir al menos un producto en el pedido.',
            'detalles.min' => 'Debes incluir al menos un producto en el pedido.',
            'detalles.*.cantidad.min' => 'La cantidad debe ser un monto positivo.',
        ];
    }
}
