<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('operaciones', function (Blueprint $table) {
            $table->id('id_operacion');
            $table->foreignId('id_usuario')->constrained('usuarios', 'id_usuario');
            $table->string('tipo', 20); // apartado | reservacion
            $table->foreignId('id_alimento')
                ->nullable()
                ->constrained('alimentos', 'id_alimento');
            $table->decimal('cantidad', 10, 2)->default(1);
            $table->date('fecha_programada')->nullable();
            $table->time('hora_programada')->nullable();
            $table->string('lugar', 200)->nullable();
            $table->string('estado', 30)->default('pendiente');
            $table->string('observaciones', 250)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('operaciones');
    }
};
