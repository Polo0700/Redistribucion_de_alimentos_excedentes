<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ClienteOperacionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // auth:sanctum + EnsureEsCliente + Policy
    }

    public function rules(): array
    {
        $tipo = $this->input('tipo');
        $esReservacion = $tipo === 'reservacion';

        return [
            'tipo' => ['required', Rule::in(['apartado', 'reservacion'])],
            'id_alimento' => ['nullable', 'integer', 'exists:alimentos,id_alimento'],
            'cantidad' => ['required', 'numeric', 'min:0.01', 'max:99999999'],
            'fecha_programada' => [
                $esReservacion ? 'required' : 'nullable',
                'date',
                'after_or_equal:today',
            ],
            'hora_programada' => [
                $esReservacion ? 'required' : 'nullable',
                'date_format:H:i',
            ],
            'lugar' => [
                $esReservacion ? 'required' : 'nullable',
                'string',
                'max:200',
            ],
            'observaciones' => ['nullable', 'string', 'max:250'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($this->input('tipo') !== 'reservacion') {
                return;
            }

            $cuenta = $this->user();
            $fecha = $this->input('fecha_programada');
            $hora = $this->input('hora_programada');

            if (! $cuenta || ! $fecha || ! $hora) {
                return;
            }

            $existe = \App\Models\Operacion::query()
                ->where('id_usuario', $cuenta->id_usuario)
                ->where('tipo', 'reservacion')
                ->whereDate('fecha_programada', $fecha)
                ->where('hora_programada', $hora)
                ->whereNotIn('estado', ['cancelado', 'expirado'])
                ->exists();

            if ($existe) {
                $validator->errors()->add(
                    'hora_programada',
                    'Ya tienes una reservación activa en esa fecha y hora.'
                );
            }
        });
    }

    public function messages(): array
    {
        return [
            'tipo.in' => 'El tipo debe ser apartado o reservacion.',
            'cantidad.min' => 'La cantidad debe ser mayor a 0.',
            'fecha_programada.after_or_equal' => 'La fecha no puede ser anterior a hoy.',
            'hora_programada.date_format' => 'La hora debe tener formato HH:MM.',
        ];
    }
}
