<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class Administrador extends Authenticatable
{
    use HasFactory, Notifiable, SoftDeletes;

    public const NIVELES_PERMITIDOS = [1, 2, 3];

    // modelo administrador
    // leer en /log/10-17-2026/funcion_modelo_admin.md
    // propiedades de la tabla administradores

    protected $table = 'administradores';

    protected $primaryKey = 'id';

    public $timestamps = true;

    protected $fillable = [
        'nombre_completo',
        'foto',
        'username',
        'password',
        'activo',
        'nivel',
    ];

    protected $casts = [
        'activo' => 'boolean',
        'nivel' => 'integer',
    ];

    /**
     * Nivel por defecto cuando no se especifica: consulta (1).
     * Evita que un administrador recién creado quede sin capacidades.
     */
    protected $attributes = [
        'nivel' => 1,
    ];

    protected $hidden = [
        'password',
    ];
}
