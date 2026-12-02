<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OperacionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_operacion' => $this->id_operacion,
            'id_usuario' => $this->id_usuario,
            'tipo' => $this->tipo,
            'id_alimento' => $this->id_alimento,
            'cantidad' => $this->cantidad,
            'fecha_programada' => optional($this->fecha_programada)->format('Y-m-d'),
            'hora_programada' => $this->hora_programada,
            'lugar' => $this->lugar,
            'estado' => $this->estado,
            'observaciones' => $this->observaciones,
            'alimento' => $this->whenLoaded('alimento', function () {
                return [
                    'id_alimento' => $this->alimento->id_alimento,
                    'nombre' => $this->alimento->nombre,
                    'imagen_url' => $this->alimento->imagen_url,
                    'categoria' => $this->alimento->categoria?->nombre,
                ];
            }),
            'created_at' => optional($this->created_at)->toISOString(),
        ];
    }
}
