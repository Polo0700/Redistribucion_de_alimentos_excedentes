<?php

namespace App\Policies;

use App\Models\CuentaAcceso;
use App\Models\Operacion;

class OperacionPolicy
{
    public function view(CuentaAcceso $cuenta, Operacion $operacion): bool
    {
        return $operacion->id_usuario === $cuenta->id_usuario;
    }

    public function cancelar(CuentaAcceso $cuenta, Operacion $operacion): bool
    {
        return $operacion->id_usuario === $cuenta->id_usuario
            && in_array($operacion->estado, ['pendiente', 'confirmado', 'activo'], true);
    }
}
