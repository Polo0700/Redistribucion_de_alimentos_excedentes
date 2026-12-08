<?php

namespace Tests\Feature;

use Database\Seeders\ProduccionSeeder;
use App\Models\Alimento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProduccionSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_seeder_es_idempotente(): void
    {
        $this->seed(ProduccionSeeder::class);
        $this->seed(ProduccionSeeder::class);

        $this->assertSame(1, Usuario::where('correo', 'demo@redistribucion.test')->count());
        $this->assertDatabaseHas('administradores', ['username' => 'admin']);
        $this->assertSame(10, Alimento::count());
    }
}
