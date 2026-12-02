<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PagoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $recurso = null;
        if ($this->tipo_recurso === 'pedido' && $this->relationLoaded('solicitud') && $this->solicitud) {
            $recurso = [
                'id' => $this->solicitud->id_solicitud,
                'estado' => $this->solicitud->estado,
                'fecha' => $this->solicitud->fecha_solicitud,
            ];
        }
        if (in_array($this->tipo_recurso, ['apartado', 'reservacion'], true)
            && $this->relationLoaded('operacion') && $this->operacion) {
            $recurso = [
                'id' => $this->operacion->id_operacion,
                'estado' => $this->operacion->estado,
                'fecha' => optional($this->operacion->fecha_programada)->format('Y-m-d'),
            ];
        }

        return [
            'id_pago' => $this->id_pago,
            'id_usuario' => $this->id_usuario,
            'tipo_recurso' => $this->tipo_recurso,
            'id_solicitud' => $this->id_solicitud,
            'id_operacion' => $this->id_operacion,
            'numero_serie_transaccion' => $this->numero_serie_transaccion,
            'metodo_pago' => $this->metodo_pago,
            'fecha_pago' => optional($this->fecha_pago)->format('Y-m-d'),
            'hora_pago' => $this->hora_pago,
            'monto_pagado' => (float) $this->monto_pagado,
            'moneda' => 'MXN',
            'tipo_costo' => 'donacion',
            'estado_pago' => $this->estado_pago,
            'referencia_pasarela' => $this->referencia_pasarela,
            'mensaje_respuesta' => $this->mensaje_respuesta,
            'recurso' => $recurso,
            'created_at' => optional($this->created_at)->toISOString(),
        ];
    }
}
