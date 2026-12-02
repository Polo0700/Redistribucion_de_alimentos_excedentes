<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Operacion extends Model
{
    protected $table = 'operaciones';

    protected $primaryKey = 'id_operacion';

    protected $fillable = [
        'id_usuario',
        'tipo',
        'id_alimento',
        'cantidad',
        'fecha_programada',
        'hora_programada',
        'lugar',
        'estado',
        'observaciones',
    ];

    protected $casts = [
        'fecha_programada' => 'date:Y-m-d',
        'cantidad' => 'decimal:2',
    ];

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }

    public function alimento()
    {
        return $this->belongsTo(Alimento::class, 'id_alimento');
    }
}
