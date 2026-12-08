<?php

namespace Tests\Unit;

use App\Models\Alimento;
use App\Http\Resources\AlimentoResource;
use Tests\TestCase;

class AlimentoImagenTest extends TestCase
{
    public function test_una_ruta_local_se_convierte_en_url_de_storage(): void
    {
        $alimento = new Alimento(['imagen' => 'alimentos/manzana.jpg']);

        $this->assertSame(
            asset('storage/alimentos/manzana.jpg'),
            $alimento->imagen_url,
        );
    }

    public function test_una_url_absoluta_se_devuelve_sin_modificar(): void
    {
        $url = 'https://res.cloudinary.com/demo/image/upload/alimentos/manzana.jpg';
        $alimento = new Alimento(['imagen' => $url]);

        $this->assertSame($url, $alimento->imagen_url);
    }

    public function test_sin_imagen_devuelve_null(): void
    {
        $alimento = new Alimento(['imagen' => null]);

        $this->assertNull($alimento->imagen_url);
    }

    public function test_el_resource_del_catalogo_respeta_urls_absolutas(): void
    {
        $url = 'https://res.cloudinary.com/demo/image/upload/alimentos/manzana.jpg';
        $alimento = new Alimento(['imagen' => $url]);

        $datos = (new AlimentoResource($alimento))->resolve();

        $this->assertSame($url, $datos['imagen_url']);
    }
}
