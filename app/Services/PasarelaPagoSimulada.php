<?php

namespace App\Services;

use Illuminate\Support\Str;

class PasarelaPagoSimulada
{
    /**
     * Simula la comunicación con una pasarela externa.
     * No cobra realmente: donación sin costo.
     *
     * @return array{aprobado:bool,estado:string,referencia:string,mensaje:string}
     */
    public function procesar(string $metodoPago, float $monto, bool $recursosDisponibles, bool $forzarRechazo = false): array
    {
        $referencia = 'SIM-'.strtoupper(Str::random(12));

        if (! $recursosDisponibles) {
            return [
                'aprobado' => false,
                'estado' => 'Rechazado',
                'referencia' => $referencia,
                'mensaje' => 'Recursos insuficientes: disponibilidad insuficiente del alimento. (Equivalente a fondos insuficientes en un pago real).',
            ];
        }

        if ($forzarRechazo) {
            return [
                'aprobado' => false,
                'estado' => 'Rechazado',
                'referencia' => $referencia,
                'mensaje' => 'Donación rechazada por la pasarela simulada.',
            ];
        }

        return [
            'aprobado' => true,
            'estado' => 'Aprobado',
            'referencia' => $referencia,
            'mensaje' => 'Donación simulada aprobada. Donación sin costo real (monto $'.number_format($monto, 2).').',
        ];
    }
}
