<?php

namespace App\Policies;

use App\Models\CuentaAcceso;
use App\Models\Pago;

class PagoPolicy
{
    public function view(CuentaAcceso $cuenta, Pago $pago): bool
    {
        return $pago->id_usuario === $cuenta->id_usuario;
    }
}
