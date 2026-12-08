<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pagos', function (Blueprint $table) {
            $table->id('id_pago');
            $table->foreignId('id_usuario')->constrained('usuarios');
            $table->string('tipo_recurso', 20); // pedido | apartado | reservacion
            $table->foreignId('id_solicitud')
                ->nullable()
                ->constrained('solicitudes', 'id_solicitud');
            $table->foreignId('id_operacion')
                ->nullable()
                ->constrained('operaciones', 'id_operacion');
            $table->string('numero_serie_transaccion', 64)->unique();
            $table->string('metodo_pago', 40);
            $table->date('fecha_pago');
            $table->time('hora_pago');
            $table->decimal('monto_pagado', 10, 2)->default(0);
            $table->string('estado_pago', 30); // Pendiente|Procesando|Aprobado|Rechazado|Cancelado|Reembolsado
            $table->string('referencia_pasarela', 80)->nullable();
            $table->string('mensaje_respuesta', 250)->nullable();
            $table->timestamps();

            $table->index(['id_usuario', 'tipo_recurso']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pagos');
    }
};
