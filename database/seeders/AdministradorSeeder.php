<?php

namespace Database\Seeders;

use App\Models\Administrador;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdministradorSeeder extends Seeder
{
    /**
     * Cuentas de prueba para los tres niveles de administrador (Actividad 3.4).
     *
     * Nivel 1: solo consulta.
     * Nivel 2: consulta, crea y edita.
     * Nivel 3: todo, incluida la administración de cuentas.
     */
    public function run(): void
    {
        Administrador::create([
            'nombre_completo' => 'Administrador Principal',
            'username' => 'admin',
            'password' => Hash::make('admin123'),
            'activo' => true,
            'nivel' => 3,
        ]);

        Administrador::create([
            'nombre_completo' => 'Administrador de Nivel 2',
            'username' => 'supervisor',
            'password' => Hash::make('admin123'),
            'activo' => true,
            'nivel' => 2,
        ]);

        Administrador::create([
            'nombre_completo' => 'Administrador de Nivel 1',
            'username' => 'consulta',
            'password' => Hash::make('admin123'),
            'activo' => true,
            'nivel' => 1,
        ]);

        Administrador::create([
            'nombre_completo' => 'Cuenta Deshabilitada',
            'username' => 'inactivo',
            'password' => Hash::make('admin123'),
            'activo' => false,
            'nivel' => 1,
        ]);
    }
}
