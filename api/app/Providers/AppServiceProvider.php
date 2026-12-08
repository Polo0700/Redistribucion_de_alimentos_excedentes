<?php

namespace App\Providers;

use App\Models\Administrador;
use App\Models\Donacion;
use App\Models\Operacion;
use App\Models\Pago;
use App\Models\Solicitud;
use App\Policies\DonacionPolicy;
use App\Policies\OperacionPolicy;
use App\Policies\PagoPolicy;
use App\Policies\SolicitudPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Policies de propiedad de datos comparan el
        // id del dueño del registro contra el usuario autenticado.
        Gate::policy(Solicitud::class, SolicitudPolicy::class);
        Gate::policy(Donacion::class, DonacionPolicy::class);
        Gate::policy(Operacion::class, OperacionPolicy::class);
        Gate::policy(Pago::class, PagoPolicy::class);

        // Gate de apoyo: define la regla global de gestionar registros
        // propios (usada como alternativa a las Policy por método).
        Gate::define('gestionar-registro-propio', function ($cuenta, $recurso) {
            return $cuenta->id_usuario === $recurso->id_usuario;
        });

        // Gates de nivel administrativo (Actividad 3.4).
        // El nivel se consulta siempre desde el Administrador autenticado.
        Gate::define('admin.consultar', function ($usuario) {
            return $usuario instanceof Administrador && $usuario->nivel >= 1;
        });

        Gate::define('admin.crear', function ($usuario) {
            return $usuario instanceof Administrador && $usuario->nivel >= 2;
        });

        Gate::define('admin.editar', function ($usuario) {
            return $usuario instanceof Administrador && $usuario->nivel >= 2;
        });

        Gate::define('admin.eliminar', function ($usuario) {
            return $usuario instanceof Administrador && $usuario->nivel >= 3;
        });

        Gate::define('admin.gestionar-cuentas', function ($usuario) {
            return $usuario instanceof Administrador && $usuario->nivel >= 3;
        });
    }
}
