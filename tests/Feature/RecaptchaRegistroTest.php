<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class RecaptchaRegistroTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $extra = []): array
    {
        return array_merge([
            'nombre' => 'Ana',
            'apellido' => 'Perez',
            'correo' => 'ana@test.com',
            'telefono' => '3311223344',
            'direccion' => 'Calle Uno 123',
            'password' => '12345678',
            'password_confirmation' => '12345678',
        ], $extra);
    }

    private function activarRecaptcha(): void
    {
        config([
            'services.recaptcha.enabled' => true,
            'services.recaptcha.secret' => 'test-secret',
        ]);
    }

    public function test_registro_con_recaptcha_valido_devuelve_201(): void
    {
        $this->activarRecaptcha();
        Http::fake([
            'www.google.com/recaptcha/api/siteverify' => Http::response(['success' => true], 200),
        ]);

        $this->postJson('/api/v1/cliente/register', $this->payload(['recaptcha_token' => 'token-valido']))
            ->assertStatus(201)
            ->assertJsonStructure(['token', 'usuario']);

        $this->assertDatabaseCount('usuarios', 1);
    }

    public function test_recaptcha_invalido_devuelve_422_y_no_crea_usuario(): void
    {
        $this->activarRecaptcha();
        Http::fake([
            'www.google.com/recaptcha/api/siteverify' => Http::response(['success' => false], 200),
        ]);

        $this->postJson('/api/v1/cliente/register', $this->payload(['recaptcha_token' => 'token-malo']))
            ->assertStatus(422)
            ->assertJsonPath('message', 'No se pudo verificar reCAPTCHA. Intente de nuevo.');

        $this->assertDatabaseCount('usuarios', 0);
    }

    public function test_recaptcha_activo_sin_token_devuelve_422(): void
    {
        $this->activarRecaptcha();
        Http::fake();

        $this->postJson('/api/v1/cliente/register', $this->payload())
            ->assertStatus(422);

        Http::assertNothingSent();
        $this->assertDatabaseCount('usuarios', 0);
    }

    public function test_un_token_largo_de_recaptcha_es_aceptado(): void
    {
        $this->activarRecaptcha();
        Http::fake([
            'www.google.com/recaptcha/api/siteverify' => Http::response(['success' => true], 200),
        ]);

        $tokenLargo = str_repeat('a', 5000);

        $this->postJson('/api/v1/cliente/register', $this->payload(['recaptcha_token' => $tokenLargo]))
            ->assertStatus(201);

        $this->assertDatabaseCount('usuarios', 1);
    }

    public function test_con_recaptcha_desactivado_el_registro_sigue_funcionando(): void
    {
        config(['services.recaptcha.enabled' => false]);
        Http::fake();

        $this->postJson('/api/v1/cliente/register', $this->payload())
            ->assertStatus(201);

        Http::assertNothingSent();
        $this->assertDatabaseCount('usuarios', 1);
    }
}
