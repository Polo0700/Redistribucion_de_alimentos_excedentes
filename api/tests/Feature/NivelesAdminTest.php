<?php

namespace Tests\Feature;

use App\Models\Administrador;
use App\Models\CategoriaAlimento;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Actividad 3.4 aplicada a la API: los Gates de nivel se reutilizan en
 * las rutas administrativas protegidas con Sanctum.
 */
class NivelesAdminTest extends TestCase
{
    use RefreshDatabase;

    private function adminConNivel(int $nivel): Administrador
    {
        return Administrador::create([
            'nombre_completo' => "Admin Nivel {$nivel}",
            'username' => "nivel{$nivel}",
            'password' => Hash::make('password123'),
            'activo' => true,
            'nivel' => $nivel,
        ]);
    }

    private function token(Administrador $admin): string
    {
        return $admin->createToken('test')->plainTextToken;
    }

    private function categoria(): CategoriaAlimento
    {
        return CategoriaAlimento::create([
            'nombre' => 'Frutas',
            'descripcion' => 'Categoria de prueba',
            'estado' => true,
        ]);
    }

    private function datos(): array
    {
        return [
            'nombre' => 'Verduras',
            'descripcion' => 'Categoria de prueba',
            'estado' => true,
        ];
    }

    public function test_nivel_1_puede_consultar_pero_no_crear(): void
    {
        $admin = $this->adminConNivel(1);
        $token = $this->token($admin);

        $this->withToken($token)->getJson('/api/v1/admin/categorias')->assertOk();

        $this->withToken($token)
            ->postJson('/api/v1/admin/categorias', $this->datos())
            ->assertStatus(403);
    }

    public function test_nivel_1_no_puede_editar_ni_eliminar(): void
    {
        $token = $this->token($this->adminConNivel(1));
        $categoria = $this->categoria();

        $this->withToken($token)
            ->putJson("/api/v1/admin/categorias/{$categoria->id_categoria}", $this->datos())
            ->assertStatus(403);

        $this->withToken($token)
            ->deleteJson("/api/v1/admin/categorias/{$categoria->id_categoria}")
            ->assertStatus(403);
    }

    public function test_nivel_1_no_gestiona_administradores(): void
    {
        $token = $this->token($this->adminConNivel(1));

        $this->withToken($token)
            ->getJson('/api/v1/admin/administradores')
            ->assertStatus(403);
    }

    public function test_nivel_2_puede_crear_y_editar_pero_no_eliminar(): void
    {
        $token = $this->token($this->adminConNivel(2));

        $creada = $this->withToken($token)
            ->postJson('/api/v1/admin/categorias', $this->datos())
            ->assertCreated()
            ->json('data');

        $this->withToken($token)
            ->putJson("/api/v1/admin/categorias/{$creada['id_categoria']}", [
                'nombre' => 'Verduras frescas',
                'descripcion' => 'Categoria de prueba',
                'estado' => true,
            ])
            ->assertOk();

        $this->withToken($token)
            ->deleteJson("/api/v1/admin/categorias/{$creada['id_categoria']}")
            ->assertStatus(403);
    }

    public function test_nivel_2_no_gestiona_administradores(): void
    {
        $token = $this->token($this->adminConNivel(2));

        $this->withToken($token)
            ->getJson('/api/v1/admin/administradores')
            ->assertStatus(403);
    }

    public function test_nivel_3_puede_eliminar_y_gestionar_administradores(): void
    {
        $token = $this->token($this->adminConNivel(3));
        $categoria = $this->categoria();

        $this->withToken($token)
            ->deleteJson("/api/v1/admin/categorias/{$categoria->id_categoria}")
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/v1/admin/administradores')
            ->assertOk();
    }
}
