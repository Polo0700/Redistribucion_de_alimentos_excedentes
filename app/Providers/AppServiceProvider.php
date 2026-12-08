<?php

namespace App\Providers;

use App\Models\Administrador;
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
        /*
        |--------------------------------------------------------------------------
        | Autorización por nivel de administrador (Actividad 3.4)
        |--------------------------------------------------------------------------
        | Reglas centralizadas. El nivel se lee siempre del administrador
        | autenticado en el guardia admin, nunca de la petición.
        |
        | Nivel 1: consultar.
        | Nivel 2: consultar, crear y editar.
        | Nivel 3: todo, incluida la administración de cuentas.
        */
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
