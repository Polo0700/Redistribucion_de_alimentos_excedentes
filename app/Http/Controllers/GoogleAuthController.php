<?php

namespace App\Http\Controllers;

use App\Http\Requests\GoogleLoginRequest;
use App\Models\CuentaAcceso;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\GoogleTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | LOGIN CON GOOGLE
    |--------------------------------------------------------------------------
    | Público. Verifica el id_token contra Google, enlaza o crea el usuario
    | y devuelve un token de Sanctum igual que el login por correo.
    */
    public function __invoke(GoogleLoginRequest $request, GoogleTokenService $google): JsonResponse
    {
        $payload = $google->verificar($request->validated()['id_token']);

        if (
            ! $payload
            || ! filter_var($payload['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN)
            || empty($payload['sub'])
            || empty($payload['email'])
        ) {
            return response()->json(['message' => 'Token de Google inválido.'], 401);
        }

        $sub = (string) $payload['sub'];
        $correo = (string) $payload['email'];

        $cuenta = CuentaAcceso::where('proveedor', 'Google')
            ->where('identificador_externo', $sub)
            ->first();

        if (! $cuenta) {
            // Datos viejos: la cuenta de Google se guardaba con el correo.
            $cuenta = CuentaAcceso::where('proveedor', 'Google')
                ->where('identificador_externo', $correo)
                ->first();
        }

        if ($cuenta) {
            $cuenta->update([
                'identificador_externo' => $sub,
                'fecha_ultimo_acceso' => now(),
            ]);

            $usuario = $cuenta->usuario;
        } else {
            $usuario = Usuario::where('correo', $correo)->first();

            if (! $usuario) {
                $rol = Rol::firstOrCreate(
                    ['nombre' => 'Cliente'],
                    ['descripcion' => 'Cliente registrado', 'estado' => 1]
                );

                $usuario = Usuario::create([
                    'id_rol' => $rol->id,
                    'nombre' => $payload['given_name'] ?? $payload['name'] ?? 'Cliente',
                    'apellido' => $payload['family_name'] ?? '',
                    'correo' => $correo,
                    'telefono' => '',
                    'direccion' => '',
                    'fecha_registro' => now(),
                    'estado' => 1,
                ]);
            }

            $cuenta = CuentaAcceso::create([
                'id_usuario' => $usuario->id,
                'proveedor' => 'Google',
                'identificador_externo' => $sub,
                'contrasena_hash' => Hash::make(Str::random(40)),
                'fecha_ultimo_acceso' => now(),
            ]);
        }

        if (! $usuario->estado) {
            return response()->json(['message' => 'Cuenta deshabilitada'], 403);
        }

        $token = $cuenta->createToken('client-token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'usuario' => [
                'id' => $usuario->id,
                'nombre' => $usuario->nombre,
                'apellido' => $usuario->apellido,
                'correo' => $usuario->correo,
                'avatar_url' => $usuario->avatar_url,
            ],
        ], 200);
    }
}
