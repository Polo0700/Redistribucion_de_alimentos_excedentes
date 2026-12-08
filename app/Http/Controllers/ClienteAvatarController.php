<?php

namespace App\Http\Controllers;

use App\Http\Requests\AvatarUploadRequest;
use App\Http\Resources\UsuarioResource;
use App\Services\CloudinaryService;
use Illuminate\Http\JsonResponse;
use RuntimeException;

class ClienteAvatarController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | AVATAR DEL CLIENTE
    |--------------------------------------------------------------------------
    | Sube la imagen a Cloudinary y guarda la secure_url en el usuario del
    | token. Si Cloudinary falla, no se toca la base y se responde 502.
    */
    public function store(AvatarUploadRequest $request, CloudinaryService $cloudinary): JsonResponse
    {
        /** @var \App\Models\CuentaAcceso $cuenta */
        $cuenta = $request->user();

        try {
            $url = $cloudinary->subirAvatar($request->file('avatar'));
        } catch (RuntimeException) {
            return response()->json([
                'message' => 'No se pudo subir el avatar. Intenta de nuevo.',
            ], 502);
        }

        $cuenta->usuario->update(['avatar_url' => $url]);

        return response()->json([
            'usuario' => new UsuarioResource($cuenta->usuario->fresh()),
        ], 200);
    }
}
