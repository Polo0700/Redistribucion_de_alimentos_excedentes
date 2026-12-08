<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Subida firmada de avatares a Cloudinary.
 *
 * La firma SHA-1 solo cubre los parámetros enviados (folder y timestamp),
 * ordenados alfabéticamente, con el api_secret al final. El archivo no se
 * firma. La API key y el secreto viven solo en el backend.
 */
class CloudinaryService
{
    public function subirAvatar(UploadedFile $archivo): string
    {
        $cloud = config('services.cloudinary.cloud_name');
        $key = config('services.cloudinary.api_key');
        $secret = config('services.cloudinary.api_secret');

        if (! $cloud || ! $key || ! $secret) {
            throw new RuntimeException('Cloudinary no está configurado.');
        }

        $timestamp = time();
        $folder = 'avatares';
        $signature = sha1("folder={$folder}&timestamp={$timestamp}{$secret}");

        $respuesta = Http::timeout(30)->attach(
            'file',
            fopen($archivo->getRealPath(), 'r'),
            $archivo->getClientOriginalName(),
        )->post("https://api.cloudinary.com/v1_1/{$cloud}/image/upload", [
            'api_key' => $key,
            'timestamp' => $timestamp,
            'folder' => $folder,
            'signature' => $signature,
        ]);

        if (! $respuesta->successful() || ! $respuesta->json('secure_url')) {
            throw new RuntimeException('Cloudinary respondió '.$respuesta->status());
        }

        return $respuesta->json('secure_url');
    }
}
