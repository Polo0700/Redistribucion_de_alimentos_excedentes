<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

/**
 * Autorización por nivel de administrador (Actividad 3.4).
 *
 * Traduce la operación solicitada a la capacidad definida en los Gates:
 *   - Consultar           -> admin.consultar        (niveles 1, 2 y 3)
 *   - Crear               -> admin.crear            (niveles 2 y 3)
 *   - Editar / restaurar  -> admin.editar           (niveles 2 y 3)
 *   - Eliminar            -> admin.eliminar         (nivel 3)
 *   - Cuentas de acceso   -> admin.gestionar-cuentas (nivel 3)
 *
 * El nivel se lee siempre del administrador autenticado en el guardia admin,
 * nunca de datos enviados por el navegador.
 */
class AutorizaNivelAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $admin = auth('admin')->user();

        if ($request->routeIs('cuentas-acceso.*')) {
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

        if (! Gate::forUser($admin)->allows($capacidad)) {
            abort(403, 'Tu nivel de administrador no permite esta operación.');
        }

        return $next($request);
    }
}
