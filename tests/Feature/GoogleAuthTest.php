<?php

namespace Tests\Feature;

use App\Models\CuentaAcceso;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\CreaCuentaCliente;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use CreaCuentaCliente;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.google.client_id' => 'cliente-de-prueba.apps.googleusercontent.com']);
    }

    private function fakeToken(array $extra = []): void
    {
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response(array_merge([
                'sub' => 'google-123',
                'email' => 'nuevo@test.com',
                'email_verified' => true,
                'given_name' => 'Nuevo',
                'family_name' => 'Cliente',
                'aud' => 'cliente-de-prueba.apps.googleusercontent.com',
            ], $extra), 200),
        ]);
    }

    private function login(string $idToken = 'id-token-de-prueba')
    {
        return $this->postJson('/api/v1/cliente/auth/google', ['id_token' => $idToken]);
    }

    public function test_token_valido_crea_usuario_y_cuenta_google(): void
    {
        $this->fakeToken();

        $this->login()
            ->assertOk()
            ->assertJsonStructure(['token', 'usuario' => ['id', 'nombre', 'apellido', 'correo', 'avatar_url']])
            ->assertJsonPath('usuario.correo', 'nuevo@test.com');

        $this->assertDatabaseCount('usuarios', 1);
        $this->assertDatabaseHas('cuentas_acceso', [
            'proveedor' => 'Google',
            'identificador_externo' => 'google-123',
        ]);
    }

    public function test_correo_existente_se_enlaza_al_mismo_usuario(): void
    {
        $this->fakeToken(['email' => 'cliente@test.com']);
        $cuenta = $this->crearCuentaCliente('cliente@test.com');

        $this->login()->assertOk();

        $this->assertDatabaseCount('usuarios', 1);
        $this->assertDatabaseHas('cuentas_acceso', [
            'proveedor' => 'Google',
            'identificador_externo' => 'google-123',
            'id_usuario' => $cuenta->id_usuario,
        ]);
    }

    public function test_cuenta_google_existente_con_correo_se_migra_al_sub(): void
    {
        $this->fakeToken(['email' => 'cliente@test.com']);
        $cuenta = $this->crearCuentaCliente('cliente@test.com');

        $legacy = CuentaAcceso::create([
            'id_usuario' => $cuenta->id_usuario,
            'proveedor' => 'Google',
            'identificador_externo' => 'cliente@test.com',
            'contrasena_hash' => Hash::make('temporal'),
            'fecha_ultimo_acceso' => now(),
        ]);

        $this->login()->assertOk();

        $this->assertDatabaseHas('cuentas_acceso', [
            'id_cuenta' => $legacy->id_cuenta,
            'identificador_externo' => 'google-123',
        ]);
        $this->assertDatabaseCount('cuentas_acceso', 2);
    }

    public function test_token_invalido_devuelve_401(): void
    {
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response(['error' => 'invalid_token'], 400),
        ]);

        $this->login()->assertStatus(401);
        $this->assertDatabaseCount('usuarios', 0);
    }

    public function test_audiencia_distinta_devuelve_401_y_no_crea_usuario(): void
    {
        $this->fakeToken(['aud' => 'otra-app']);

        $this->login()->assertStatus(401);

        $this->assertDatabaseCount('usuarios', 0);
        $this->assertDatabaseCount('cuentas_acceso', 0);
    }

    public function test_correo_no_verificado_devuelve_401(): void
    {
        $this->fakeToken(['email_verified' => false]);

        $this->login()->assertStatus(401);

        $this->assertDatabaseCount('usuarios', 0);
    }

    public function test_sin_id_token_devuelve_422(): void
    {
        $this->postJson('/api/v1/cliente/auth/google', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('id_token');
    }

    public function test_usuario_deshabilitado_devuelve_403(): void
    {
        $this->fakeToken(['email' => 'cliente@test.com']);
        $cuenta = $this->crearCuentaCliente('cliente@test.com');
        $cuenta->usuario->update(['estado' => 0]);

        $this->login()->assertStatus(403);
    }
}
