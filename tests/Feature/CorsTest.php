<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CorsTest extends TestCase
{
    use RefreshDatabase;

    public function test_cors_esta_configurado_para_la_api_y_no_abre_todo(): void
    {
        $this->assertSame(['api/*', 'sanctum/csrf-cookie'], config('cors.paths'));
        $this->assertNotEmpty(config('cors.allowed_origins'));
        $this->assertNotContains('*', config('cors.allowed_origins'));
    }

    public function test_cors_permite_el_origen_configurado(): void
    {
        config(['cors.allowed_origins' => ['https://equipo.vercel.app']]);

        $this->withHeader('Origin', 'https://equipo.vercel.app')
            ->getJson('/api/v1/cliente/catalogo')
            ->assertOk()
            ->assertHeader('Access-Control-Allow-Origin', 'https://equipo.vercel.app');
    }

    public function test_cors_no_refleja_un_origen_ajeno(): void
    {
        // Con una sola URL permitida, la librería de CORS escribe esa URL en la
        // cabecera (respuesta cacheable); el navegador del sitio ajeno la ignora
        // porque no coincide con su propio origen. Lo que nunca debe pasar es
        // que se refleje el origen ajeno ni que se permita con '*'.
        config(['cors.allowed_origins' => ['https://equipo.vercel.app', 'https://admin.vercel.app']]);

        $respuesta = $this->withHeader('Origin', 'https://sitio-ajeno.test')
            ->getJson('/api/v1/cliente/catalogo');

        $respuesta->assertOk();
        $this->assertNull(
            $respuesta->headers->get('Access-Control-Allow-Origin'),
            'Un origen ajeno no debe recibir Access-Control-Allow-Origin.'
        );
    }
}
