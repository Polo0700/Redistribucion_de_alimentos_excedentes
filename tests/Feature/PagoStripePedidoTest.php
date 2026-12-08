<?php

namespace Tests\Feature;

use App\Models\Alimento;
use App\Models\CategoriaAlimento;
use App\Models\CuentaAcceso;
use App\Models\DetalleSolicitud;
use App\Models\Pago;
use App\Models\Solicitud;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\CreaCuentaCliente;
use Tests\TestCase;

/**
 * Pago de pedidos con Stripe Checkout (apoyo voluntario).
 *
 * El alimento sigue siendo gratis: lo que se cobra es un apoyo logistico
 * opcional. El pedido se marca pagado cuando Stripe confirma la sesion.
 */
class PagoStripePedidoTest extends TestCase
{
    use CreaCuentaCliente;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.stripe.secret' => 'sk_test_fake',
            'frontend.url' => 'https://front.test',
        ]);
    }

    private function crearPedido(CuentaAcceso $cuenta, string $estado = 'pendiente'): Solicitud
    {
        $categoria = CategoriaAlimento::create([
            'nombre' => 'Frutas',
            'descripcion' => 'Frutas varias',
            'estado' => 1,
        ]);

        $alimento = Alimento::create([
            'id_categoria' => $categoria->id_categoria,
            'nombre' => 'Manzana',
            'descripcion' => 'Manzana roja',
            'estado' => 1,
        ]);

        $solicitud = Solicitud::create([
            'id_usuario' => $cuenta->id_usuario,
            'fecha_solicitud' => now(),
            'estado' => $estado,
            'direccion_entrega' => 'Calle Uno 123',
        ]);

        DetalleSolicitud::create([
            'id_solicitud' => $solicitud->id_solicitud,
            'id_alimento' => $alimento->id_alimento,
            'cantidad' => 2,
            'estado' => 'pendiente',
        ]);

        return $solicitud;
    }

    private function crearPagoPendiente(CuentaAcceso $cuenta, Solicitud $solicitud, string $sessionId = 'cs_test_ok'): Pago
    {
        return Pago::create([
            'id_usuario' => $cuenta->id_usuario,
            'tipo_recurso' => 'pedido',
            'id_solicitud' => $solicitud->id_solicitud,
            'numero_serie_transaccion' => 'PEND-'.strtoupper(uniqid()),
            'metodo_pago' => 'stripe',
            'fecha_pago' => now()->toDateString(),
            'hora_pago' => now()->format('H:i:s'),
            'monto_pagado' => 50,
            'estado_pago' => 'Pendiente',
            'referencia_pasarela' => $sessionId,
        ]);
    }

    private function sesionStripe(array $extra = []): array
    {
        return array_merge([
            'id' => 'cs_test_ok',
            'payment_status' => 'paid',
            'amount_total' => 5000,
            'client_reference_id' => '1',
            'metadata' => [
                'id_usuario' => '1',
                'tipo_recurso' => 'pedido',
                'id_recurso' => '1',
            ],
        ], $extra);
    }

    public function test_checkout_de_pedido_crea_sesion_stripe_y_pago_pendiente(): void
    {
        $cuenta = $this->crearCuentaCliente('pago@test.com');
        $solicitud = $this->crearPedido($cuenta);

        Http::fake([
            'api.stripe.com/v1/checkout/sessions' => Http::response([
                'id' => 'cs_test_123',
                'url' => 'https://checkout.stripe.com/c/pay/cs_test_123',
            ], 200),
        ]);

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/pagos/checkout', [
                'tipo_recurso' => 'pedido',
                'id_solicitud' => $solicitud->id_solicitud,
                'monto' => 50,
            ])
            ->assertStatus(201)
            ->assertJsonPath('url', 'https://checkout.stripe.com/c/pay/cs_test_123');

        $this->assertDatabaseHas('pagos', [
            'id_usuario' => $cuenta->id_usuario,
            'tipo_recurso' => 'pedido',
            'id_solicitud' => $solicitud->id_solicitud,
            'metodo_pago' => 'stripe',
            'estado_pago' => 'Pendiente',
            'referencia_pasarela' => 'cs_test_123',
            'monto_pagado' => 50,
        ]);
    }

    public function test_no_puede_pagar_pedido_de_otro_usuario(): void
    {
        $duenio = $this->crearCuentaCliente('duenio@test.com');
        $intruso = $this->crearCuentaCliente('intruso@test.com');
        $solicitud = $this->crearPedido($duenio);

        Http::fake();

        $this->withToken($this->tokenDe($intruso))
            ->postJson('/api/v1/cliente/pagos/checkout', [
                'tipo_recurso' => 'pedido',
                'id_solicitud' => $solicitud->id_solicitud,
                'monto' => 50,
            ])
            ->assertStatus(403);

        Http::assertNothingSent();
        $this->assertDatabaseCount('pagos', 0);
    }

    public function test_no_puede_pagar_pedido_ya_pagado(): void
    {
        $cuenta = $this->crearCuentaCliente('pagado@test.com');
        $solicitud = $this->crearPedido($cuenta, 'pagado');

        Http::fake();

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/pagos/checkout', [
                'tipo_recurso' => 'pedido',
                'id_solicitud' => $solicitud->id_solicitud,
                'monto' => 50,
            ])
            ->assertStatus(422);

        Http::assertNothingSent();
    }

    public function test_confirmar_sesion_pagada_marca_pedido_pagado(): void
    {
        $cuenta = $this->crearCuentaCliente('confirma@test.com');
        $solicitud = $this->crearPedido($cuenta);
        $pago = $this->crearPagoPendiente($cuenta, $solicitud);

        Http::fake([
            'api.stripe.com/v1/checkout/sessions/cs_test_ok' => Http::response(
                $this->sesionStripe([
                    'client_reference_id' => (string) $cuenta->id_usuario,
                    'metadata' => [
                        'id_usuario' => (string) $cuenta->id_usuario,
                        'tipo_recurso' => 'pedido',
                        'id_recurso' => (string) $solicitud->id_solicitud,
                    ],
                ]),
                200,
            ),
        ]);

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/pagos/confirmar', ['session_id' => 'cs_test_ok'])
            ->assertStatus(200)
            ->assertJsonPath('pago.estado_pago', 'Aprobado');

        $this->assertDatabaseHas('pagos', [
            'id_pago' => $pago->id_pago,
            'estado_pago' => 'Aprobado',
            'monto_pagado' => 50,
        ]);
        $this->assertDatabaseHas('solicitudes', [
            'id_solicitud' => $solicitud->id_solicitud,
            'estado' => 'pagado',
        ]);
    }

    public function test_confirmar_sesion_no_pagada_devuelve_422(): void
    {
        $cuenta = $this->crearCuentaCliente('nopago@test.com');
        $solicitud = $this->crearPedido($cuenta);
        $this->crearPagoPendiente($cuenta, $solicitud);

        Http::fake([
            'api.stripe.com/v1/checkout/sessions/cs_test_ok' => Http::response(
                $this->sesionStripe([
                    'payment_status' => 'unpaid',
                    'client_reference_id' => (string) $cuenta->id_usuario,
                ]),
                200,
            ),
        ]);

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/pagos/confirmar', ['session_id' => 'cs_test_ok'])
            ->assertStatus(422);

        $this->assertDatabaseHas('pagos', ['estado_pago' => 'Pendiente']);
        $this->assertDatabaseHas('solicitudes', [
            'id_solicitud' => $solicitud->id_solicitud,
            'estado' => 'pendiente',
        ]);
    }

    public function test_confirmar_monto_distinto_devuelve_422(): void
    {
        $cuenta = $this->crearCuentaCliente('monto@test.com');
        $solicitud = $this->crearPedido($cuenta);
        $this->crearPagoPendiente($cuenta, $solicitud);

        Http::fake([
            'api.stripe.com/v1/checkout/sessions/cs_test_ok' => Http::response(
                $this->sesionStripe([
                    'amount_total' => 1000,
                    'client_reference_id' => (string) $cuenta->id_usuario,
                ]),
                200,
            ),
        ]);

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/pagos/confirmar', ['session_id' => 'cs_test_ok'])
            ->assertStatus(422);
    }

    public function test_confirmar_sesion_de_otro_usuario_devuelve_404(): void
    {
        $duenio = $this->crearCuentaCliente('duenio2@test.com');
        $intruso = $this->crearCuentaCliente('intruso2@test.com');
        $solicitud = $this->crearPedido($duenio);
        $this->crearPagoPendiente($duenio, $solicitud);

        Http::fake();

        $this->withToken($this->tokenDe($intruso))
            ->postJson('/api/v1/cliente/pagos/confirmar', ['session_id' => 'cs_test_ok'])
            ->assertStatus(404);

        Http::assertNothingSent();
    }

    public function test_confirmar_sesion_desconocida_devuelve_404(): void
    {
        $cuenta = $this->crearCuentaCliente('desconocida@test.com');

        Http::fake();

        $this->withToken($this->tokenDe($cuenta))
            ->postJson('/api/v1/cliente/pagos/confirmar', ['session_id' => 'cs_no_existe'])
            ->assertStatus(404);

        Http::assertNothingSent();
    }
}
