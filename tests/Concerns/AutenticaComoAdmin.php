<?php

namespace Tests\Concerns;

use App\Models\Administrador;
use Illuminate\Support\Facades\Hash;

trait AutenticaComoAdmin
{
    /**
     * Crea un administrador de nivel 3 y autentica el request como él
     * en el guardia admin.
     *
     * El nivel 3 es el que tiene todas las capacidades, de modo que las
     * pruebas de CRUD existentes sigan funcionando. Las restricciones por
     * nivel se comprueban en NivelesAdminTest.
     */
    protected function actingAsAdmin(int $nivel = 3): Administrador
    {
        $admin = Administrador::create([
            'nombre_completo' => 'Admin Sistema',
            'username' => 'admin.sistema',
            'password' => Hash::make('password123'),
            'activo' => true,
            'nivel' => $nivel,
        ]);

        $this->actingAs($admin, 'admin');

        return $admin;
    }
}
