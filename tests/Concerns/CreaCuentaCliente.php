<?php

namespace Tests\Concerns;

use App\Models\CuentaAcceso;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Support\Facades\Hash;

/**
 * Crea un cliente completo (rol, usuario y cuenta de acceso) para las
 * pruebas del proyecto final. El rol se reutiliza entre llamadas.
 */
trait CreaCuentaCliente
{
    protected function crearCuentaCliente(string $correo = 'cliente@test.com'): CuentaAcceso
    {
        $rol = Rol::firstOrCreate(
            ['nombre' => 'Cliente'],
            ['descripcion' => 'Cliente registrado', 'estado' => 1]
        );

        $usuario = Usuario::create([
            'id_rol' => $rol->id,
            'nombre' => 'Ana',
            'apellido' => 'Perez',
            'correo' => $correo,
            'telefono' => '3311223344',
            'direccion' => 'Calle Uno 123',
            'fecha_registro' => now(),
            'estado' => 1,
        ]);

        return CuentaAcceso::create([
            'id_usuario' => $usuario->id,
            'proveedor' => 'Correo',
            'identificador_externo' => $correo,
            'contrasena_hash' => Hash::make('12345678'),
            'fecha_ultimo_acceso' => now(),
        ]);
    }

    protected function tokenDe(CuentaAcceso $cuenta): string
    {
        return $cuenta->createToken('test')->plainTextToken;
    }
}
