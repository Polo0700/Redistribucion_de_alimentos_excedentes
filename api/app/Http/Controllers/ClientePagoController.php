<?php

namespace App\Http\Controllers;

use App\Http\Requests\ClientePagoCheckoutRequest;
use App\Http\Requests\ClientePagoConfirmarRequest;
use App\Http\Requests\ClientePagoRequest;
use App\Http\Resources\PagoResource;
use App\Models\CuentaAcceso;
use App\Models\Operacion;
use App\Models\Pago;
use App\Models\Solicitud;
use App\Services\PasarelaPagoSimulada;
use App\Services\StripeCheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;

class ClientePagoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var CuentaAcceso $cuenta */
        $cuenta = $request->user();

        $pagos = Pago::query()
            ->where('id_usuario', $cuenta->id_usuario)
            ->with(['solicitud', 'operacion'])
            ->latest('id_pago')
            ->paginate(20);

        return response()->json([
            'pagos' => PagoResource::collection($pagos)->response()->getData(true),
        ]);
    }

    public function store(ClientePagoRequest $request, PasarelaPagoSimulada $pasarela): JsonResponse
    {
        /** @var CuentaAcceso $cuenta */
        $cuenta = $request->user();
        $datos = $request->validated();

        [$recurso, $error] = $this->resolverRecurso($cuenta, $datos);
        if ($error) {
            return $error;
        }

        $pagoAprobadoPrevio = Pago::query()
            ->where('id_usuario', $cuenta->id_usuario)
            ->where('tipo_recurso', $datos['tipo_recurso'])
            ->when($datos['tipo_recurso'] === 'pedido', fn ($q) => $q->where('id_solicitud', $datos['id_solicitud']))
            ->when($datos['tipo_recurso'] !== 'pedido', fn ($q) => $q->where('id_operacion', $datos['id_operacion']))
            ->where('estado_pago', 'Aprobado')
            ->exists();

        if ($pagoAprobadoPrevio) {
            return response()->json([
                'message' => 'Esta operación ya fue confirmada.',
            ], 422);
        }

        $monto = 0.00; // Donación: sin cobro real.
        $recursosDisponibles = $this->recursosDisponibles($recurso, $datos['tipo_recurso']);
        $respuesta = $pasarela->procesar(
            $datos['metodo_pago'],
            $monto,
            $recursosDisponibles,
            (bool) ($datos['forzar_rechazo'] ?? false),
        );

        $pago = Pago::create([
            'id_usuario' => $cuenta->id_usuario,
            'tipo_recurso' => $datos['tipo_recurso'],
            'id_solicitud' => $datos['tipo_recurso'] === 'pedido' ? $datos['id_solicitud'] : null,
            'id_operacion' => $datos['tipo_recurso'] !== 'pedido' ? $datos['id_operacion'] : null,
            'numero_serie_transaccion' => 'TXN-'.now()->format('YmdHis').'-'.strtoupper(Str::random(6)),
            'metodo_pago' => $datos['metodo_pago'],
            'fecha_pago' => now()->toDateString(),
            'hora_pago' => now()->format('H:i:s'),
            'monto_pagado' => $monto,
            'estado_pago' => $respuesta['estado'],
            'referencia_pasarela' => $respuesta['referencia'],
            'mensaje_respuesta' => $respuesta['mensaje'],
        ]);

        if ($respuesta['aprobado']) {
            $this->marcarPagado($recurso, $datos['tipo_recurso']);
        }

        $pago->load(['solicitud', 'operacion']);

        return response()->json([
            'message' => $respuesta['aprobado'] ? 'Donación confirmada correctamente.' : 'Donación rechazada.',
            'pago' => new PagoResource($pago),
        ], $respuesta['aprobado'] ? 201 : 422);
    }

    /**
     * Inicia el apoyo voluntario con Stripe Checkout para un pedido,
     * apartado o reservacion. El alimento es gratis; el monto es un
     * apoyo logistico y se cobra en modo test.
     */
    public function checkout(ClientePagoCheckoutRequest $request, StripeCheckoutService $stripe): JsonResponse
    {
        /** @var CuentaAcceso $cuenta */
        $cuenta = $request->user();
        $datos = $request->validated();

        [$recurso, $error] = $this->resolverRecurso($cuenta, $datos);
        if ($error) {
            return $error;
        }

        $monto = (int) $datos['monto'];
        $idRecurso = $datos['tipo_recurso'] === 'pedido'
            ? (int) $datos['id_solicitud']
            : (int) $datos['id_operacion'];
        $base = rtrim((string) config('frontend.url'), '/');

        try {
            $sesion = $stripe->crearSesion(
                $monto,
                $cuenta->id_usuario,
                $base.'/pago/resultado?session_id={CHECKOUT_SESSION_ID}',
                $base.'/pago',
                'Apoyo logistico - Redistribucion de Alimentos',
                [
                    'tipo_recurso' => $datos['tipo_recurso'],
                    'id_recurso' => (string) $idRecurso,
                ],
            );
        } catch (RuntimeException) {
            return response()->json([
                'message' => 'No se pudo iniciar el apoyo con Stripe. Intenta de nuevo.',
            ], 502);
        }

        $pago = Pago::create([
            'id_usuario' => $cuenta->id_usuario,
            'tipo_recurso' => $datos['tipo_recurso'],
            'id_solicitud' => $datos['tipo_recurso'] === 'pedido' ? $idRecurso : null,
            'id_operacion' => $datos['tipo_recurso'] !== 'pedido' ? $idRecurso : null,
            'numero_serie_transaccion' => 'PEND-'.strtoupper(Str::random(12)),
            'metodo_pago' => 'stripe',
            'fecha_pago' => now()->toDateString(),
            'hora_pago' => now()->format('H:i:s'),
            'monto_pagado' => $monto,
            'estado_pago' => 'Pendiente',
            'referencia_pasarela' => $sesion['id'],
            'mensaje_respuesta' => 'Checkout de apoyo iniciado',
        ]);

        $pago->load(['solicitud', 'operacion']);

        return response()->json([
            'message' => 'Checkout de apoyo iniciado.',
            'url' => $sesion['url'],
            'pago' => new PagoResource($pago),
        ], 201);
    }

    /**
     * Confirma el apoyo al volver de Stripe. Sin webhook: se consulta la
     * sesion y, si esta pagada, se marca el recurso como pagado.
     */
    public function confirmarStripe(ClientePagoConfirmarRequest $request, StripeCheckoutService $stripe): JsonResponse
    {
        /** @var CuentaAcceso $cuenta */
        $cuenta = $request->user();
        $sessionId = $request->validated()['session_id'];

        $pago = Pago::with(['solicitud', 'operacion'])
            ->where('referencia_pasarela', $sessionId)
            ->where('id_usuario', $cuenta->id_usuario)
            ->whereIn('tipo_recurso', ['pedido', 'apartado', 'reservacion'])
            ->first();

        if (! $pago) {
            return response()->json([
                'message' => 'No se encontro un pago con esa sesion.',
            ], 404);
        }

        if ($pago->estado_pago === 'Aprobado') {
            return response()->json(['pago' => new PagoResource($pago)], 200);
        }

        try {
            $sesion = $stripe->obtenerSesion($sessionId);
        } catch (RuntimeException) {
            return response()->json([
                'message' => 'No se pudo consultar el pago en Stripe. Intenta de nuevo.',
            ], 502);
        }

        if ((string) ($sesion['client_reference_id'] ?? '') !== (string) $cuenta->id_usuario) {
            return response()->json([
                'message' => 'La sesion de pago no pertenece a este usuario.',
            ], 403);
        }

        if (($sesion['payment_status'] ?? null) !== 'paid') {
            return response()->json([
                'message' => 'El apoyo todavia no se ha completado.',
            ], 422);
        }

        $centavosEsperados = (int) round(((float) $pago->monto_pagado) * 100);
        if ((int) ($sesion['amount_total'] ?? -1) !== $centavosEsperados) {
            return response()->json([
                'message' => 'El monto pagado no coincide con el apoyo solicitado.',
            ], 422);
        }

        $idRecurso = $pago->tipo_recurso === 'pedido' ? $pago->id_solicitud : $pago->id_operacion;
        $metadata = $sesion['metadata'] ?? [];
        if (($metadata['tipo_recurso'] ?? null) !== $pago->tipo_recurso
            || (string) ($metadata['id_recurso'] ?? '') !== (string) $idRecurso) {
            return response()->json([
                'message' => 'La sesion de Stripe no corresponde a esta operacion.',
            ], 422);
        }

        $pago->update([
            'numero_serie_transaccion' => 'TXN-'.now()->format('YmdHis').'-'.strtoupper(Str::random(6)),
            'fecha_pago' => now()->toDateString(),
            'hora_pago' => now()->format('H:i:s'),
            'monto_pagado' => ((int) $sesion['amount_total']) / 100,
            'estado_pago' => 'Aprobado',
            'mensaje_respuesta' => 'Apoyo confirmado por Stripe.',
        ]);

        $recurso = $pago->tipo_recurso === 'pedido' ? $pago->solicitud : $pago->operacion;
        if ($recurso) {
            $this->marcarPagado($recurso, $pago->tipo_recurso);
        }

        return response()->json([
            'pago' => new PagoResource($pago->fresh(['solicitud', 'operacion'])),
        ], 200);
    }

    public function show(Request $request, Pago $pago): JsonResponse
    {
        $this->authorize('view', $pago);

        $pago->load(['solicitud', 'operacion']);

        return response()->json([
            'pago' => new PagoResource($pago),
        ]);
    }

    /**
     * @return array{0:Solicitud|Operacion|null,1:JsonResponse|null}
     */
    private function resolverRecurso(CuentaAcceso $cuenta, array $datos): array
    {
        if ($datos['tipo_recurso'] === 'pedido') {
            $solicitud = Solicitud::with('detalles.alimento')->find($datos['id_solicitud']);
            if (! $solicitud) {
                return [null, response()->json(['message' => 'Pedido no encontrado.'], 404)];
            }
            if ($solicitud->id_usuario !== $cuenta->id_usuario) {
                return [null, response()->json(['message' => 'No autorizado para confirmar este pedido.'], 403)];
            }
            if (in_array($solicitud->estado, ['cancelado', 'pagado'], true)) {
                return [null, response()->json(['message' => 'El pedido no está pendiente de confirmación.'], 422)];
            }
            if ($solicitud->detalles->isEmpty()) {
                return [null, response()->json(['message' => 'El pedido no tiene detalles.'], 422)];
            }

            return [$solicitud, null];
        }

        $operacion = Operacion::with('alimento')->find($datos['id_operacion']);
        if (! $operacion) {
            return [null, response()->json(['message' => 'Operación no encontrada.'], 404)];
        }
        if ($operacion->id_usuario !== $cuenta->id_usuario) {
            return [null, response()->json(['message' => 'No autorizado para confirmar esta operación.'], 403)];
        }
        if ($operacion->tipo !== $datos['tipo_recurso']) {
            return [null, response()->json(['message' => 'El tipo de recurso no coincide con la operación.'], 422)];
        }
        if (in_array($operacion->estado, ['cancelado', 'pagado', 'expirado'], true)) {
            return [null, response()->json(['message' => 'La operación no está pendiente de confirmación.'], 422)];
        }

        return [$operacion, null];
    }

    private function recursosDisponibles(Solicitud|Operacion $recurso, string $tipo): bool
    {
        if ($tipo === 'pedido' && $recurso instanceof Solicitud) {
            foreach ($recurso->detalles as $detalle) {
                $alimento = $detalle->alimento;
                if (! $alimento || ! $alimento->estado) {
                    return false;
                }
            }
            return true;
        }

        if ($recurso instanceof Operacion) {
            if (! $recurso->id_alimento) {
                return true;
            }
            $alimento = $recurso->alimento;
            return $alimento && (bool) $alimento->estado;
        }

        return false;
    }

    private function marcarPagado(Solicitud|Operacion $recurso, string $tipo): void
    {
        if ($tipo === 'pedido' && $recurso instanceof Solicitud) {
            $recurso->update(['estado' => 'pagado']);
            return;
        }

        if ($recurso instanceof Operacion) {
            $recurso->update(['estado' => 'pagado']);
        }
    }
}
