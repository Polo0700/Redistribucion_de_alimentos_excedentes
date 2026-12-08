<?php

namespace Database\Seeders;

use App\Models\Administrador;
use App\Models\Alimento;
use App\Models\CategoriaAlimento;
use App\Models\CuentaAcceso;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Datos mínimos para la demo en producción. Es idempotente: se puede
 * ejecutar varias veces sin duplicar filas.
 */
class ProduccionSeeder extends Seeder
{
    public function run(): void
    {
        $rol = Rol::firstOrCreate(
            ['nombre' => 'Cliente'],
            ['descripcion' => 'Cliente registrado', 'estado' => 1],
        );

        $categorias = [
            'Frutas' => 'Frutas frescas.',
            'Verduras' => 'Verduras frescas.',
            'Granos' => 'Granos y cereales.',
            'Lácteos' => 'Productos lácteos.',
        ];

        $alimentos = [
            'Manzana' => ['Frutas', 'Manzana roja.'],
            'Zanahoria' => ['Verduras', 'Zanahoria fresca.'],
            'Arroz' => ['Granos', 'Arroz blanco.'],
            'Leche' => ['Lácteos', 'Leche entera.'],
        ];

        foreach ($alimentos as $nombre => [$categoria, $descripcion]) {
            $cat = CategoriaAlimento::firstOrCreate(
                ['nombre' => $categoria],
                ['descripcion' => $categorias[$categoria], 'estado' => 1],
            );

            Alimento::firstOrCreate(
                ['nombre' => $nombre],
                [
                    'id_categoria' => $cat->id_categoria,
                    'descripcion' => $descripcion,
                    'estado' => 1,
                    'imagen' => null,
                ],
            );
        }

        Administrador::firstOrCreate(
            ['username' => 'admin'],
            [
                'nombre_completo' => 'Administrador Principal',
                'password' => Hash::make(env('ADMIN_PASSWORD', 'admin123')),
                'activo' => true,
                'nivel' => 3,
            ],
        );

        $correo = env('DEMO_CLIENTE_CORREO', 'demo@redistribucion.test');

        $usuario = Usuario::firstOrCreate(
            ['correo' => $correo],
            [
                'id_rol' => $rol->id,
                'nombre' => 'Cliente',
                'apellido' => 'Demo',
                'telefono' => '3300000000',
                'direccion' => 'Calle Demo 123',
                'fecha_registro' => now(),
                'estado' => 1,
            ],
        );

        CuentaAcceso::firstOrCreate(
            ['id_usuario' => $usuario->id, 'proveedor' => 'Correo'],
            [
                'identificador_externo' => $correo,
                'contrasena_hash' => Hash::make(env('DEMO_CLIENTE_PASSWORD', '12345678')),
                'fecha_ultimo_acceso' => now(),
            ],
        );
    }
}
