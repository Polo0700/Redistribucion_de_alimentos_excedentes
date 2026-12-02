<?php

namespace App\Http\Controllers;

use App\Http\Requests\ClientePagoRequest;
use App\Http\Resources\PagoResource;
use App\Models\CuentaAcceso;
use App\Models\Operacion;
use App\Models\Pago;
use App\Models\Solicitud;
use App\Services\PasarelaPagoSimulada;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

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
