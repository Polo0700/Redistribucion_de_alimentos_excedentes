@extends('layouts.app')

@section('title', 'Carritos eliminados')

@section('content')

@if(session('success'))
    <div class="p-4 mb-4 text-sm text-green-800 bg-green-100 border border-green-200 rounded-lg">
        {{ session('success') }}
    </div>
@endif

@if(session('error'))
    <div class="p-4 mb-4 text-sm text-red-800 bg-red-100 border border-red-200 rounded-lg">
        {{ session('error') }}
    </div>
@endif

<div class="mb-6">

    <div class="flex items-center justify-between">

        <div>

            <h1 class="text-3xl font-bold text-gray-900">
                Carritos eliminados
            </h1>

            <p class="mt-1 text-gray-500">
                Registros con borrado lógico que pueden restaurarse o eliminarse definitivamente
            </p>

        </div>

        <a href="{{ route('carritos.index') }}"
           class="px-5 py-2.5 text-sm font-medium text-white bg-gray-800 rounded-lg hover:bg-gray-900">

            Volver al listado

        </a>

    </div>

</div>


<!-- TABLA -->

<div class="relative overflow-x-auto bg-white border border-gray-200 rounded-lg shadow-sm">

    <table class="w-full text-sm text-left text-gray-500">

        <thead class="text-xs text-gray-700 uppercase bg-gray-100">

            <tr>

                <th class="px-6 py-3">ID</th>

                <th class="px-6 py-3">Usuario</th>

                <th class="px-6 py-3">Estado</th>

                <th class="px-6 py-3">Eliminado el</th>

                <th class="px-6 py-3">Acciones</th>

            </tr>

        </thead>

        <tbody>

            @forelse($carritos as $carrito)

                <tr class="bg-white border-b hover:bg-gray-50">

                    <td class="px-6 py-4">
                        {{ $carrito->id_carrito }}
                    </td>

                    <td class="px-6 py-4 font-medium text-gray-900">
                        {{ $carrito->usuario->nombre ?? 'Sin usuario' }} {{ $carrito->usuario->apellido ?? '' }}
                    </td>

                    <td class="px-6 py-4">
                        {{ $carrito->estado }}
                    </td>

                    <td class="px-6 py-4">
                        {{ $carrito->deleted_at }}
                    </td>

                    <td class="px-6 py-4">

                        <div class="flex gap-2">

                            @can('admin.editar')
<form action="{{ route('carritos.restore', $carrito->id_carrito) }}" method="POST"
                                  onsubmit="return confirm('¿Restaurar este carrito? Volverá a mostrarse en el listado principal.')">
                                @csrf
                                @method('PATCH')
                                <button type="submit"
                                        class="px-3 py-1.5 text-xs font-medium text-green-700 bg-green-100 rounded-lg hover:bg-green-200">
                                    Restaurar
                                </button>
                            </form>
@endcan

                            @can('admin.eliminar')
<form action="{{ route('carritos.forceDestroy', $carrito->id_carrito) }}" method="POST"
                                  onsubmit="return confirm('¿Eliminar DEFINITIVAMENTE? Esta acción no se puede deshacer.')">
                                @csrf
                                @method('DELETE')
                                <button type="submit"
                                        class="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-100 rounded-lg hover:bg-red-200">
                                    Eliminar definitivamente
                                </button>
                            </form>
@endcan

                        </div>

                    </td>

                </tr>

            @empty

                <tr>
                    <td colspan="5" class="px-6 py-10 text-center text-gray-400">
                        No hay carritos eliminados.
                    </td>
                </tr>

            @endforelse

        </tbody>

    </table>

</div>


<!-- PAGINACIÓN -->

<div class="mt-6">

    {{ $carritos->links() }}

</div>

@endsection