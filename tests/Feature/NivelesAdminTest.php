<?php

namespace Tests\Feature;

use App\Models\CategoriaAlimento;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\AutenticaComoAdmin;
use Tests\TestCase;

/**
 * Actividad 3.4: autorización por nivel de administrador.
 *
 * Comprueba que las restricciones se aplican en el servidor, sin depender
 * de lo que muestren las vistas.
 */
class NivelesAdminTest extends TestCase
{
    use AutenticaComoAdmin, RefreshDatabase;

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

    public function test_visitante_no_entra_al_panel(): void
    {
        $this->get(route('categorias.index'))->assertRedirect(route('admin.login'));
    }

    public function test_nivel_1_puede_consultar_pero_no_crear(): void
    {
        $this->actingAsAdmin(1);

        $this->get(route('categorias.index'))->assertOk();
        $this->post(route('categorias.store'), $this->datos())->assertForbidden();
    }

    public function test_nivel_1_no_puede_editar_ni_eliminar(): void
    {
        $this->actingAsAdmin(1);
        $categoria = $this->categoria();

        $this->put(route('categorias.update', $categoria->id_categoria), $this->datos())
            ->assertForbidden();

        $this->delete(route('categorias.destroy', $categoria->id_categoria))
            ->assertForbidden();
    }

    public function test_nivel_1_no_gestiona_cuentas_de_acceso(): void
    {
        $this->actingAsAdmin(1);

        $this->get(route('cuentas-acceso.index'))->assertForbidden();
    }

    public function test_nivel_2_puede_crear_y_editar_pero_no_eliminar(): void
    {
        $this->actingAsAdmin(2);

        $this->post(route('categorias.store'), $this->datos())
            ->assertRedirect(route('categorias.index'));

        $categoria = CategoriaAlimento::where('nombre', 'Verduras')->firstOrFail();

        $this->put(route('categorias.update', $categoria->id_categoria), [
            'nombre' => 'Verduras frescas',
            'descripcion' => 'Categoria de prueba',
            'estado' => true,
        ])->assertRedirect(route('categorias.index'));

        $this->delete(route('categorias.destroy', $categoria->id_categoria))
            ->assertForbidden();
    }

    public function test_nivel_2_no_gestiona_cuentas_de_acceso(): void
    {
        $this->actingAsAdmin(2);

        $this->get(route('cuentas-acceso.index'))->assertForbidden();
    }

    public function test_nivel_3_puede_eliminar_y_gestionar_cuentas(): void
    {
        $this->actingAsAdmin(3);
        $categoria = $this->categoria();

        $this->delete(route('categorias.destroy', $categoria->id_categoria))
            ->assertRedirect(route('categorias.index'));

        $this->get(route('cuentas-acceso.index'))->assertOk();
    }
}
