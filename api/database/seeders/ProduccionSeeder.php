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
            'Legumbres' => 'Legumbres secas.',
            'Lácteos' => 'Productos lácteos.',
            'Panadería' => 'Productos de panadería.',
            'Cereales' => 'Cereales y avena.',
            'Enlatados' => 'Productos enlatados.',
            'Bebidas' => 'Bebidas embotelladas.',
            'Otros' => 'Otros alimentos.',
        ];

        // Imágenes alojadas en Cloudinary (carpeta alimentos).
        $imagenes = [
            'Manzana' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756057/alimentos/manzana.jpg',
            'Zanahoria' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756066/alimentos/zanahoria.jpg',
            'Arroz' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756068/alimentos/arroz.jpg',
            'Frijol' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756069/alimentos/frijol.jpg',
            'Leche' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756070/alimentos/leche.jpg',
            'Pan' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756071/alimentos/pan.jpg',
            'Avena' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756073/alimentos/avena.jpg',
            'Atún' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756074/alimentos/atun.jpg',
            'Agua' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756075/alimentos/agua.jpg',
            'Pasta' => 'https://res.cloudinary.com/vcghottq/image/upload/v1796756076/alimentos/pasta.jpg',
        ];

        $alimentos = [
            'Manzana' => ['Frutas', 'Manzana fresca.'],
            'Zanahoria' => ['Verduras', 'Zanahoria fresca.'],
            'Arroz' => ['Granos', 'Arroz blanco.'],
            'Frijol' => ['Legumbres', 'Frijol negro.'],
            'Leche' => ['Lácteos', 'Leche pasteurizada.'],
            'Pan' => ['Panadería', 'Pan de caja.'],
            'Avena' => ['Cereales', 'Avena en hojuelas.'],
            'Atún' => ['Enlatados', 'Atún enlatado.'],
            'Agua' => ['Bebidas', 'Agua embotellada.'],
            'Pasta' => ['Otros', 'Pasta alimenticia.'],
        ];

        foreach ($alimentos as $nombre => [$categoria, $descripcion]) {
            $cat = CategoriaAlimento::firstOrCreate(
                ['nombre' => $categoria],
                ['descripcion' => $categorias[$categoria], 'estado' => 1],
            );

            // updateOrCreate: si el alimento ya existía sin imagen, el reseed
            // le aplica la URL de Cloudinary sin duplicar la fila.
            Alimento::updateOrCreate(
                ['nombre' => $nombre],
                [
                    'id_categoria' => $cat->id_categoria,
                    'descripcion' => $descripcion,
                    'estado' => 1,
                    'imagen' => $imagenes[$nombre] ?? null,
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
