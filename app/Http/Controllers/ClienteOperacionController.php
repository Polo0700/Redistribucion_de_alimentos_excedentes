<?php

namespace App\Http\Controllers;

use App\Http\Requests\ClienteOperacionRequest;
use App\Http\Resources\OperacionResource;
use App\Models\CuentaAcceso;
use App\Models\Operacion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ClienteOperacionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var CuentaAcceso $cuenta */
        $cuenta = $request->user();

        $tipo = $request->query('tipo');
        if ($tipo !== null) {
            $request->validate([
                'tipo' => [Rule::in(['apartado', 'reservacion'])],
            ]);
        }

        $operaciones = Operacion::query()
            ->where('id_usuario', $cuenta->id_usuario)
            ->when($tipo, fn ($q) => $q->where('tipo', $tipo))
            ->with('alimento.categoria')
            ->latest('id_operacion')
            ->paginate(20);

        return response()->json([
            'operaciones' => OperacionResource::collection($operaciones)->response()->getData(true),
        ]);
    }

    public function store(ClienteOperacionRequest $request): JsonResponse
    {
        /** @var CuentaAcceso $cuenta */
        $cuenta = $request->user();
        $datos = $request->validated();

        $operacion = Operacion::create([
            'id_usuario' => $cuenta->id_usuario,
            'tipo' => $datos['tipo'],
            'id_alimento' => $datos['id_alimento'] ?? null,
            'cantidad' => $datos['cantidad'],
            'fecha_programada' => $datos['fecha_programada'] ?? null,
            'hora_programada' => $datos['hora_programada'] ?? null,
            'lugar' => $datos['lugar'] ?? null,
            'estado' => 'pendiente',
            'observaciones' => $datos['observaciones'] ?? null,
        ]);

        $operacion->load('alimento.categoria');

        return response()->json([
            'message' => 'Operación registrada correctamente.',
            'operacion' => new OperacionResource($operacion),
        ], 201);
    }

    public function show(Request $request, Operacion $operacion): JsonResponse
    {
        $this->authorize('view', $operacion);

        $operacion->load('alimento.categoria');

        return response()->json([
            'operacion' => new OperacionResource($operacion),
        ]);
    }

    public function destroy(Request $request, Operacion $operacion): JsonResponse
    {
        $this->authorize('cancelar', $operacion);

        $operacion->update(['estado' => 'cancelado']);

        return response()->json([
            'message' => 'Operación cancelada correctamente.',
            'operacion' => new OperacionResource($operacion->fresh('alimento.categoria')),
        ]);
    }
}
