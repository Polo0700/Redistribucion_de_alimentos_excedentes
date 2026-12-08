<?php

namespace Tests\Feature;

use App\Models\CuentaAcceso;
use App\Models\Pago;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\CreaCuentaCliente;
use Tests\TestCase;

class DonacionStripeTest extends TestCase
{
    use CreaCuentaCliente;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.stripe.secret' => 'sk_test_de_prueba',
            'frontend.url' => 'http://localhost:5173',
        ]);
    }

    private function crearPagoPendiente(
        CuentaAcceso $cuenta,
        int $monto = 100,
        string $session = 'cs_test_123',
    ): Pago {
        return Pago::create([
            'id_usuario' => $cuenta->id_usuario,
            'tipo_recurso' => 'donacion',
            'numero_serie_transaccion' => 'PEND-ABCDEF123456',
            'metodo_pago' => 'stripe',
            'fecha_pago' => now()->toDateString(),
            'hora_pago' => now()->format('H:i:s'),
            'monto_pagado' => $monto,
            'estado_pago' => 'Pendiente',
            'referencia_pasarela' => $session,
            'mensaje_respuesta' => 'Checkout iniciado',
        ]);
    }

    private function fakeCheckout(): void
    {
        Http::fake([
            'api.stripe.com/v1/checkout/sessions' => Http::response([
                'id' => 'cs_test_123',
                'url' => 'https://checkout.stripe.com/c/pay/cs_test_123',
            ], 200),
        ]);
    }

    private function fakeSesion(array $extra = []): void
    {
        Http::fake([
            'api.stripe.com/v1/checkout/sessions/cs_test_123' => Http::response(array_merge([
                'id' => 'cs_test_123',
                'payment_status' => 'paid',
                'amount_total' => 10000,
            ], $extra), 200),
        ]);
    }

    public function test_checkout_valido_crea_pago_pendiente_y_devuelve_url(): void
    {
        $this->fakeCheckout();
        $cuenta = $this->crearCuentaCliente();

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/donaciones/checkout', ['monto' => 100])
            ->assertStatus(201)
            ->assertJsonPath('url', 'https://checkout.stripe.com/c/pay/cs_test_123');

        $this->assertDatabaseHas('pagos', [
            'id_usuario' => $cuenta->id_usuario,
            'tipo_recurso' => 'donacion',
            'estado_pago' => 'Pendiente',
            'referencia_pasarela' => 'cs_test_123',
        ]);
    }

    public function test_monto_menor_a_10_devuelve_422(): void
    {
        Http::fake();
        $cuenta = $this->crearCuentaCliente();

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/donaciones/checkout', ['monto' => 5])
            ->assertStatus(422)
            ->assertJsonValidationErrors('monto');

        Http::assertNothingSent();
    }

    public function test_monto_mayor_a_5000_devuelve_422(): void
    {
        Http::fake();
        $cuenta = $this->crearCuentaCliente();

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/donaciones/checkout', ['monto' => 5001])
            ->assertStatus(422)
            ->assertJsonValidationErrors('monto');

        Http::assertNothingSent();
    }

    public function test_monto_decimal_devuelve_422(): void
    {
        Http::fake();
        $cuenta = $this->crearCuentaCliente();

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/donaciones/checkout', ['monto' => 100.5])
            ->assertStatus(422)
            ->assertJsonValidationErrors('monto');

        Http::assertNothingSent();
    }

    public function test_confirmar_pago_aprobado_actualiza_el_pago(): void
    {
        $cuenta = $this->crearCuentaCliente();
        $pago = $this->crearPagoPendiente($cuenta);
        $this->fakeSesion(['client_reference_id' => (string) $cuenta->id_usuario]);

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/donaciones/confirmar', ['session_id' => 'cs_test_123'])
            ->assertOk()
            ->assertJsonPath('pago.estado_pago', 'Aprobado')
            ->assertJsonPath('pago.tipo_costo', 'donacion');

        $pago->refresh();

        $this->assertSame('Aprobado', $pago->estado_pago);
        $this->assertStringStartsWith('TXN-', $pago->numero_serie_transaccion);
        $this->assertEquals(100, (float) $pago->monto_pagado);
    }

    public function test_confirmar_pago_no_pagado_devuelve_422(): void
    {
        $cuenta = $this->crearCuentaCliente();
        $pago = $this->crearPagoPendiente($cuenta);
        $this->fakeSesion([
            'client_reference_id' => (string) $cuenta->id_usuario,
            'payment_status' => 'unpaid',
        ]);

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/donaciones/confirmar', ['session_id' => 'cs_test_123'])
            ->assertStatus(422);

        $this->assertSame('Pendiente', $pago->fresh()->estado_pago);
    }

    public function test_confirmar_sesion_de_otro_usuario_devuelve_404(): void
    {
        $otro = $this->crearCuentaCliente('otro@test.com');
        $this->crearPagoPendiente($otro);

        $cuenta = $this->crearCuentaCliente('cliente@test.com');
        Http::fake();

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/donaciones/confirmar', ['session_id' => 'cs_test_123'])
            ->assertStatus(404)
            ->assertJsonPath('message', 'No se encontró un pago con esa sesión.');

        Http::assertNothingSent();
    }

    public function test_confirmar_dos_veces_es_idempotente(): void
    {
        $cuenta = $this->crearCuentaCliente();
        $pago = $this->crearPagoPendiente($cuenta);
        $this->fakeSesion(['client_reference_id' => (string) $cuenta->id_usuario]);
        $token = $this->tokenDe($cuenta);

        $this->withToken($token)
            ->postJson('/api/v1/cliente/donaciones/confirmar', ['session_id' => 'cs_test_123'])
            ->assertOk();

        $serie = $pago->fresh()->numero_serie_transaccion;

        $this->withToken($token)
            ->postJson('/api/v1/cliente/donaciones/confirmar', ['session_id' => 'cs_test_123'])
            ->assertOk();

        $this->assertSame($serie, $pago->fresh()->numero_serie_transaccion);
        $this->assertSame(1, Pago::where('estado_pago', 'Aprobado')->count());
        Http::assertSentCount(1);
    }

    public function test_donacion_sin_token_devuelve_401(): void
    {
        Http::fake();

        $this->postJson('/api/v1/cliente/donaciones/checkout', ['monto' => 100])
            ->assertStatus(401);

        Http::assertNothingSent();
    }
}
