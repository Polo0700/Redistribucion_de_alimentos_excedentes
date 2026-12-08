<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

/**
 * Autorización por nivel de administrador (Actividad 3.4).
 *
 * Traduce el método HTTP a la capacidad definida en los Gates:
 *   - GET           -> admin.consultar        (niveles 1, 2 y 3)
 *   - POST          -> admin.crear            (niveles 2 y 3)
 *   - PUT/PATCH     -> admin.editar           (niveles 2 y 3)
 *   - DELETE        -> admin.eliminar         (nivel 3)
 *
 * La administración de cuentas de administrador queda reservada al nivel 3
 * sin importar el método.
 *
 * El nivel siempre se lee de la base de datos a través del usuario autenticado;
 * nunca se toma de la petición.
 */
class AutorizaNivelAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $usuario = $request->user();

        // Cerrar sesión no depende del nivel: solo de estar autenticado.
        if ($request->routeIs('admin.logout')) {
            return $next($request);
        }

        if ($request->is('api/v1/admin/administradores', 'api/v1/admin/administradores/*')) {
            $capacidad = 'admin.gestionar-cuentas';
        } else {
            $capacidad = match (true) {
                $request->isMethod('GET') => 'admin.consultar',
                $request->isMethod('POST') => 'admin.crear',
                $request->isMethod('PUT'), $request->isMethod('PATCH') => 'admin.editar',
                $request->isMethod('DELETE') => 'admin.eliminar',
                default => 'admin.consultar',
            };
        }

        if (! Gate::forUser($usuario)->allows($capacidad)) {
            return response()->json([
                'success' => false,
                'message' => 'Tu nivel de administrador no permite esta operación.',
                'data' => null,
                'errors' => null,
            ], 403);
        }

        return $next($request);
    }
}
