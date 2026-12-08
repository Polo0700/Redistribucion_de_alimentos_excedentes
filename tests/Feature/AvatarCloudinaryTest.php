<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\CreaCuentaCliente;
use Tests\TestCase;

class AvatarCloudinaryTest extends TestCase
{
    use CreaCuentaCliente;
    use RefreshDatabase;

    private const URL_CLOUDINARY = 'https://res.cloudinary.com/demo/image/upload/avatares/ana.jpg';

    protected function setUp(): void
    {
        parent::setUp();

        // Credenciales falsas: ninguna prueba debe tocar la cuenta real.
        config([
            'services.cloudinary.cloud_name' => 'demo',
            'services.cloudinary.api_key' => 'key-de-prueba',
            'services.cloudinary.api_secret' => 'secret-de-prueba',
        ]);
    }

    public function test_subir_avatar_guarda_la_url_de_cloudinary(): void
    {
        Http::fake([
            'api.cloudinary.com/*' => Http::response([
                'secure_url' => self::URL_CLOUDINARY,
            ], 200),
        ]);

        $cuenta = $this->crearCuentaCliente();
        $archivo = UploadedFile::fake()->image('ana.jpg', 200, 200)->size(300);

        $this->withToken($this->tokenDe($cuenta))
            ->post('/api/v1/cliente/perfil/avatar', ['avatar' => $archivo], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('usuario.avatar_url', self::URL_CLOUDINARY);

        $this->assertDatabaseHas('usuarios', [
            'id' => $cuenta->id_usuario,
            'avatar_url' => self::URL_CLOUDINARY,
        ]);
    }

    public function test_archivo_que_no_es_imagen_devuelve_422_y_no_llama_a_cloudinary(): void
    {
        Http::fake();

        $cuenta = $this->crearCuentaCliente();
        $archivo = UploadedFile::fake()->create('nota.txt', 10, 'text/plain');

        $this->withToken($this->tokenDe($cuenta))
            ->post('/api/v1/cliente/perfil/avatar', ['avatar' => $archivo], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('avatar');

        Http::assertNothingSent();

        $this->assertDatabaseHas('usuarios', [
            'id' => $cuenta->id_usuario,
            'avatar_url' => null,
        ]);
    }

    public function test_avatar_mayor_a_2_mb_devuelve_422(): void
    {
        Http::fake();

        $cuenta = $this->crearCuentaCliente();
        $archivo = UploadedFile::fake()->image('grande.jpg', 200, 200)->size(3000);

        $this->withToken($this->tokenDe($cuenta))
            ->post('/api/v1/cliente/perfil/avatar', ['avatar' => $archivo], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('avatar');

        Http::assertNothingSent();
    }

    public function test_si_cloudinary_falla_devuelve_502_y_no_guarda_url(): void
    {
        Http::fake([
            'api.cloudinary.com/*' => Http::response(['error' => ['message' => 'boom']], 500),
        ]);

        $cuenta = $this->crearCuentaCliente();
        $archivo = UploadedFile::fake()->image('ana.jpg', 200, 200)->size(300);

        $this->withToken($this->tokenDe($cuenta))
            ->post('/api/v1/cliente/perfil/avatar', ['avatar' => $archivo], ['Accept' => 'application/json'])
            ->assertStatus(502)
            ->assertJsonStructure(['message']);

        $this->assertDatabaseHas('usuarios', [
            'id' => $cuenta->id_usuario,
            'avatar_url' => null,
        ]);
    }

    public function test_avatar_sin_token_devuelve_401(): void
    {
        Http::fake();

        $archivo = UploadedFile::fake()->image('ana.jpg', 200, 200)->size(300);

        $this->post('/api/v1/cliente/perfil/avatar', ['avatar' => $archivo], ['Accept' => 'application/json'])
            ->assertStatus(401);

        Http::assertNothingSent();
    }
}
