<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pago extends Model
{
    protected $table = 'pagos';

    protected $primaryKey = 'id_pago';

    protected $fillable = [
        'id_usuario',
        'tipo_recurso',
        'id_solicitud',
        'id_operacion',
        'numero_serie_transaccion',
        'metodo_pago',
        'fecha_pago',
        'hora_pago',
        'monto_pagado',
        'estado_pago',
        'referencia_pasarela',
        'mensaje_respuesta',
    ];

    protected $casts = [
        'fecha_pago' => 'date:Y-m-d',
        'monto_pagado' => 'decimal:2',
    ];

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }

    public function solicitud()
    {
        return $this->belongsTo(Solicitud::class, 'id_solicitud');
    }

    public function operacion()
    {
        return $this->belongsTo(Operacion::class, 'id_operacion');
    }
}
