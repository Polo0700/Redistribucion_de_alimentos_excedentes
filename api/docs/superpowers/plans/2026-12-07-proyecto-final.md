# Proyecto Final Implementation Plan

> **Cómo usar este plan:** ejecuta las tareas en orden. Cada tarea termina con pruebas en
> verde y un commit en su rama; no avances con la suite roja. Marca las casillas (`- [ ]`).
> El asistente revisa cada tarea antes de pasar a la siguiente.

**Goal:** Publicar el cliente en la nube con las cuatro APIs de terceros funcionando: Cloudinary (avatar), Google (login), reCAPTCHA (registro) y Stripe Checkout (donación monetaria).

**Architecture:** El backend Laravel 12 en Railway es el único que habla con Google, Cloudinary y Stripe; el frontend React/Vite en Vercel solo usa llaves publicables. Los alimentos siguen siendo gratuitos: Stripe cobra únicamente donaciones voluntarias para logística. Los endpoints nuevos viven bajo `/api/v1/cliente` y usan tokens Bearer de Sanctum.

**Tech Stack:** Laravel 12.67 / PHP 8.2, MySQL, Sanctum 4, React 19, Vite 8, TypeScript 7, Tailwind 4, PHPUnit 11, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-proyecto-final-design.md`

## Global Constraints

- Solo se modifica `final/api` y `final/web`. Las ramas `backend/*`, `frontend/*` y `main` no se tocan.
- Los alimentos se solicitan y entregan sin costo. La pasarela se usa solo para donaciones voluntarias de logística.
- Todos los endpoints nuevos van bajo `/api/v1/cliente` y respetan el JSON del proyecto: errores con `message` y `errors`.
- Montos de donación: entero en MXN, mínimo 10, máximo 5000. En la interfaz: $50, $100 y $200 más monto libre.
- Ninguna llave secreta llega al navegador. El frontend solo recibe `VITE_API_BASE`, `VITE_GOOGLE_CLIENT_ID` y `VITE_RECAPTCHA_SITE_KEY`.
- Las llamadas a Google, Cloudinary, reCAPTCHA y Stripe se hacen con `Illuminate\Support\Facades\Http`; no se agregan paquetes de Composer.
- Variables nuevas del backend: `FRONTEND_URL`, `GOOGLE_CLIENT_ID`, `RECAPTCHA_ENABLED`, `RECAPTCHA_SECRET_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `STRIPE_SECRET`, `DEMO_CLIENTE_CORREO`, `DEMO_CLIENTE_PASSWORD`, `ADMIN_PASSWORD`.
- En producción: `APP_ENV=production`, `APP_DEBUG=false`, `LOG_CHANNEL=stderr`, `SESSION_DRIVER=file`, `CACHE_STORE=file`.
- Cada tarea termina con pruebas en verde y un commit en su rama. No se avanza con la suite roja.
- Los nombres del equipo van completos, ordenados alfabéticamente por primer apellido, en el pie y en la consola.

## Review Focus

1. **Token de Google de otra aplicación.** Un `id_token` válido pero con `aud` distinto al cliente debe rechazarse con 401 y no crear usuarios. Lo cubre Task 2.
2. **Sesión de Stripe ajena o sin pagar.** Confirmar una sesión de otro usuario o con `payment_status` distinto de `paid` no debe aprobar el pago. Lo cubre Task 4.
3. **Doble confirmación.** Recargar `/donar/resultado` no debe duplicar pagos ni devolver 500; la segunda llamada devuelve 200 con el mismo pago. Lo cubre Task 4.
4. **reCAPTCHA activo sin token.** Con `RECAPTCHA_ENABLED=true`, un registro sin token o con token inválido devuelve 422 y no crea usuario. Lo cubre Task 3.
5. **Avatar inválido.** Un archivo que no es imagen o supera 2 MB devuelve 422, no llama a Cloudinary y no cambia `avatar_url`. Lo cubre Task 1.

---

## Task 0: Workspaces y línea base

**Files:**
- Ninguno (comandos de preparación).

**Interfaces:**
- API worktree: `../final-api` (rama `final/api`).
- Web worktree: `../final-web` (rama nueva `final/web` desde `frontend/5.10-pasarela-pago-revision`).

- [ ] **Step 1: Crear los dos worktrees**

```powershell
cd D:\programacion_web_verificacion\Redistribucion_de_alimentos_excedentes
git worktree list
```

Si `final/api` ya está tomada por un worktree temporal (por ejemplo uno dentro de
`%TEMP%\opencode\audit`), libérala antes de crearla de nuevo:

```powershell
git worktree remove <ruta-del-worktree-temporal>
git worktree add ..\final-api final/api
git worktree add -b final/web ..\final-web frontend/5.10-pasarela-pago-revision
```

No ejecutes `git worktree remove` si ese worktree tiene cambios sin commitear.

- [ ] **Step 2: Preparar el backend**

```powershell
cd ..\final-api
copy ..\Redistribucion_de_alimentos_excedentes\.env .env   # si existe; si no, copia .env.example
composer install
php artisan key:generate
php artisan migrate
php artisan test
```

Esperado: toda la suite existente en verde.

- [ ] **Step 3: Preparar el frontend**

```powershell
cd ..\final-web
npm install
npm run build
```

Esperado: build de Vite sin errores.

- [ ] **Step 4: Confirmar ramas limpias**

```powershell
git -C ..\final-api status --short
git -C ..\final-web status --short
```

Esperado: sin cambios sin commitear (salvo `.env`, que está ignorado).

---

## Task 1: Avatar en Cloudinary (API)

**Files:**
- Create: `database/migrations/2026_12_07_000001_add_avatar_url_to_usuarios_table.php`
- Create: `app/Http/Requests/AvatarUploadRequest.php`
- Create: `app/Services/CloudinaryService.php`
- Create: `app/Http/Controllers/ClienteAvatarController.php`
- Create: `tests/Concerns/CreaCuentaCliente.php`
- Create: `tests/Feature/AvatarCloudinaryTest.php`
- Modify: `app/Models/Usuario.php`
- Modify: `app/Http/Resources/UsuarioResource.php`
- Modify: `app/Http/Controllers/AuthClienteController.php`
- Modify: `routes/api.php`
- Modify: `config/services.php`
- Modify: `.env.example`
- Modify: `docs/superpowers/specs/2026-12-07-proyecto-final-design.md` (cambiar `CLOUDINARY_URL` por las tres variables)

**Interfaces:**
- Consumes: `CuentaAcceso` autenticada por Sanctum.
- Produces: `CloudinaryService::subirAvatar(UploadedFile $archivo): string` devuelve `secure_url`.
- Produces: `POST /api/v1/cliente/perfil/avatar` (multipart, campo `avatar`) → `200 {"usuario": {...}}`.
- Produces: `UsuarioResource` incluye `avatar_url`.

- [ ] **Step 1: Escribir la prueba que falla**

En `tests/Concerns/CreaCuentaCliente.php`:

```php
trait CreaCuentaCliente
{
    protected function crearCuentaCliente(string $correo = 'cliente@test.com'): CuentaAcceso
    {
        // rol Cliente + Usuario + CuentaAcceso (proveedor Correo), igual que ClienteAuthTest
    }

    protected function tokenDe(CuentaAcceso $cuenta): string
    {
        return $cuenta->createToken('test')->plainTextToken;
    }
}
```

En `tests/Feature/AvatarCloudinaryTest.php`, con `RefreshDatabase`:

```php
public function test_subir_avatar_guarda_la_url_de_cloudinary(): void
public function test_archivo_que_no_es_imagen_devuelve_422_y_no_llama_a_cloudinary(): void
public function test_avatar_mayor_a_2_mb_devuelve_422(): void
public function test_si_cloudinary_falla_devuelve_502_y_no_guarda_url(): void
public function test_avatar_sin_token_devuelve_401(): void
```

La prueba feliz debe fijar:

```php
Http::fake([
    'api.cloudinary.com/*' => Http::response([
        'secure_url' => 'https://res.cloudinary.com/demo/image/upload/avatares/ana.jpg',
    ], 200),
]);

$archivo = UploadedFile::fake()->image('ana.jpg', 200, 200)->size(300);

$this->withToken($this->tokenDe($cuenta))
    ->post('/api/v1/cliente/perfil/avatar', ['avatar' => $archivo], ['Accept' => 'application/json'])
    ->assertOk()
    ->assertJsonPath('usuario.avatar_url', 'https://res.cloudinary.com/demo/image/upload/avatares/ana.jpg');

$this->assertDatabaseHas('usuarios', ['id' => $cuenta->id_usuario, 'avatar_url' => 'https://res.cloudinary.com/demo/image/upload/avatares/ana.jpg']);
```

En la prueba inválida: `UploadedFile::fake()->create('nota.txt', 10, 'text/plain')` → 422, `Http::assertNothingSent()`, `avatar_url` sigue `null`.

- [ ] **Step 2: Ejecutar y ver el fallo**

Run: `php artisan test --filter=AvatarCloudinaryTest`
Expected: FAIL con 404 o columna inexistente.

- [ ] **Step 3: Crear la migración y el modelo**

Migración:

```php
Schema::table('usuarios', function (Blueprint $table) {
    $table->string('avatar_url', 255)->nullable()->after('direccion');
});
```

`down()`: `$table->dropColumn('avatar_url');`

Agregar `'avatar_url'` a `$fillable` de `Usuario` y a `UsuarioResource`.

- [ ] **Step 4: Implementar `CloudinaryService`**

```php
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

    $respuesta = Http::attach(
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
```

- [ ] **Step 5: Crear request, controlador y ruta**

`AvatarUploadRequest`:

```php
'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
```

`ClienteAvatarController::store(AvatarUploadRequest $request, CloudinaryService $cloudinary)`:
actualiza `$request->user()->usuario->avatar_url`, responde `{"usuario": new UsuarioResource($usuario->fresh())}` y convierte `RuntimeException` en `502` con `message` en español.

Ruta dentro del grupo `cliente` protegido:

```php
Route::post('/perfil/avatar', [ClienteAvatarController::class, 'store'])->name('cliente.perfil.avatar');
```

Agregar `avatar_url` a las respuestas de `registrar` y `in` de `AuthClienteController`.

- [ ] **Step 6: Configurar credenciales**

`config/services.php`:

```php
'cloudinary' => [
    'cloud_name' => env('CLOUDINARY_CLOUD_NAME'),
    'api_key' => env('CLOUDINARY_API_KEY'),
    'api_secret' => env('CLOUDINARY_API_SECRET'),
],
```

`.env.example` con las tres variables vacías. Actualizar la sección 7 del spec para que diga `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`.

- [ ] **Step 7: Ejecutar pruebas**

Run: `php artisan test --filter=AvatarCloudinaryTest`
Expected: PASS (5 pruebas).

- [ ] **Step 8: Commit**

```bash
git add app database routes config tests .env.example docs/superpowers/specs/2026-12-07-proyecto-final-design.md
git commit -m "feat(final-api): avatar de usuario en Cloudinary"
```

---

## Task 2: Login con Google (API)

**Files:**
- Create: `app/Services/GoogleTokenService.php`
- Create: `app/Http/Requests/GoogleLoginRequest.php`
- Create: `app/Http/Controllers/GoogleAuthController.php`
- Create: `tests/Feature/GoogleAuthTest.php`
- Modify: `config/services.php`
- Modify: `routes/api.php`
- Modify: `.env.example`

**Interfaces:**
- Consumes: `POST /api/v1/cliente/auth/google` con `{"id_token": "..."}` (público).
- Produces: `GoogleTokenService::verificar(string $idToken): ?array`; devuelve el payload de Google solo si `aud` coincide con `GOOGLE_CLIENT_ID`.
- Produces: `200 {"token": "...", "usuario": {"id", "nombre", "apellido", "correo", "avatar_url"}}`.
- Errores: 422 sin `id_token`; 401 token inválido, `aud` ajeno o correo no verificado; 403 usuario deshabilitado.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/Feature/GoogleAuthTest.php` usando `CreaCuentaCliente`:

```php
public function test_token_valido_crea_usuario_y_cuenta_google(): void
public function test_correo_existente_se_enlaza_al_mismo_usuario(): void
public function test_cuenta_google_existente_con_correo_se_migra_al_sub(): void
public function test_audiencia_distinta_devuelve_401_y_no_crea_usuario(): void
public function test_correo_no_verificado_devuelve_401(): void
public function test_sin_id_token_devuelve_422(): void
public function test_usuario_deshabilitado_devuelve_403(): void
```

Payload falso base:

```php
Http::fake([
    'oauth2.googleapis.com/*' => Http::response([
        'sub' => 'google-123',
        'email' => 'nuevo@test.com',
        'email_verified' => true,
        'given_name' => 'Nuevo',
        'family_name' => 'Cliente',
        'aud' => config('services.google.client_id'),
    ], 200),
]);
```

La prueba de audiencia usa `'aud' => 'otra-app'` y espera 401 + `assertDatabaseCount('usuarios', 0)`.

- [ ] **Step 2: Ejecutar y ver el fallo**

Run: `php artisan test --filter=GoogleAuthTest`
Expected: FAIL con 404.

- [ ] **Step 3: Implementar `GoogleTokenService`**

```php
public function verificar(string $idToken): ?array
{
    $clientId = config('services.google.client_id');
    if (! $clientId) {
        return null;
    }

    $respuesta = Http::get('https://oauth2.googleapis.com/tokeninfo', [
        'id_token' => $idToken,
    ]);

    if (! $respuesta->successful()) {
        return null;
    }

    $payload = $respuesta->json();
    if (($payload['aud'] ?? null) !== $clientId) {
        return null;
    }

    return $payload;
}
```

- [ ] **Step 4: Implementar el controlador**

`GoogleAuthController::__invoke(GoogleLoginRequest $request, GoogleTokenService $google)`:

1. `verificar`; si `null` o `email_verified` es falso (`filter_var(..., FILTER_VALIDATE_BOOLEAN)`) → 401 `{"message":"Token de Google inválido."}`.
2. Buscar `CuentaAcceso` con `proveedor='Google'` e `identificador_externo=$payload['sub']`.
3. Si no existe, buscar `Usuario` por `correo`; si no existe, crear con `Rol::firstOrCreate(['nombre' => 'Cliente'], ['descripcion' => 'Cliente registrado', 'estado' => 1])`, `telefono=''`, `direccion=''`, `estado=1`, `fecha_registro=now()`.
4. Crear `CuentaAcceso` con `proveedor='Google'`, `identificador_externo=$sub`, `contrasena_hash=Hash::make(Str::random(40))`, `fecha_ultimo_acceso=now()`.
5. Si existía una cuenta Google con `identificador_externo` igual al correo (datos viejos), actualizarla al `sub` en vez de duplicar.
6. Si `$usuario->estado` es falso → 403.
7. Responder token Sanctum y usuario con `avatar_url`.

Ruta pública dentro de `Route::prefix('cliente')`:

```php
Route::post('/auth/google', GoogleAuthController::class)->name('cliente.auth.google');
```

- [ ] **Step 5: Configurar**

`config/services.php`:

```php
'google' => [
    'client_id' => env('GOOGLE_CLIENT_ID'),
],
```

`.env.example`: `GOOGLE_CLIENT_ID=`.

- [ ] **Step 6: Ejecutar pruebas**

Run: `php artisan test --filter=GoogleAuthTest`
Expected: PASS (7 pruebas).

- [ ] **Step 7: Commit**

```bash
git add app routes config tests .env.example
git commit -m "feat(final-api): login con Google y sincronizacion con Sanctum"
```

---

## Task 3: reCAPTCHA en el registro (API)

**Files:**
- Create: `app/Services/RecaptchaService.php`
- Create: `tests/Feature/RecaptchaRegistroTest.php`
- Modify: `app/Http/Requests/ClienteRegistroRequest.php`
- Modify: `app/Http/Controllers/AuthClienteController.php`
- Modify: `config/services.php`
- Modify: `.env.example`

**Interfaces:**
- Consumes: `POST /api/v1/cliente/register` con `recaptcha_token` opcional.
- Produces: `RecaptchaService::verificar(string $token, ?string $ip = null): bool`; devuelve `true` si `RECAPTCHA_ENABLED=false`.
- Errores: 422 `{"message":"No se pudo verificar reCAPTCHA. Intente de nuevo."}` sin crear usuario.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/Feature/RecaptchaRegistroTest.php`:

```php
public function test_registro_con_recaptcha_valido_devuelve_201(): void
public function test_recaptcha_invalido_devuelve_422_y_no_crea_usuario(): void
public function test_recaptcha_activo_sin_token_devuelve_422(): void
public function test_con_recaptcha_desactivado_el_registro_sigue_funcionando(): void
```

En las pruebas de recaptcha activo:

```php
config(['services.recaptcha.enabled' => true, 'services.recaptcha.secret' => 'test-secret']);
Http::fake([
    'www.google.com/recaptcha/api/siteverify' => Http::response(['success' => true], 200),
]);
```

Payload de registro completo: `nombre`, `apellido`, `correo` único, `telefono`, `direccion`, `password`, `password_confirmation` y `recaptcha_token`.

La prueba inválida espera 422 y `assertDatabaseCount('usuarios', 0)`.

- [ ] **Step 2: Ejecutar y ver el fallo**

Run: `php artisan test --filter=RecaptchaRegistroTest`
Expected: FAIL (la verificación todavía no existe).

- [ ] **Step 3: Implementar `RecaptchaService`**

```php
public function verificar(string $token, ?string $ip = null): bool
{
    if (! config('services.recaptcha.enabled')) {
        return true;
    }
    if ($token === '') {
        return false;
    }

    $respuesta = Http::asForm()->post('https://www.google.com/recaptcha/api/siteverify', array_filter([
        'secret' => config('services.recaptcha.secret'),
        'response' => $token,
        'remoteip' => $ip,
    ]));

    return $respuesta->successful() && $respuesta->json('success') === true;
}
```

- [ ] **Step 4: Enganchar al registro**

`ClienteRegistroRequest`: agregar `'recaptcha_token' => ['nullable', 'string', 'max:2048']`.

`AuthClienteController::registrar(ClienteRegistroRequest $request, RecaptchaService $recaptcha)`:
antes de crear, llamar `verificar($datos['recaptcha_token'] ?? '', $request->ip())`; si falla, responder 422 con el mensaje indicado.

- [ ] **Step 5: Configurar**

```php
'recaptcha' => [
    'enabled' => (bool) env('RECAPTCHA_ENABLED', false),
    'secret' => env('RECAPTCHA_SECRET_KEY'),
],
```

`.env.example`: `RECAPTCHA_ENABLED=false` y `RECAPTCHA_SECRET_KEY=`.

- [ ] **Step 6: Ejecutar pruebas**

Run: `php artisan test --filter=RecaptchaRegistroTest`
Expected: PASS (4 pruebas).

- [ ] **Step 7: Commit**

```bash
git add app config tests .env.example
git commit -m "feat(final-api): verificacion de reCAPTCHA en el registro"
```

---

## Task 4: Donación monetaria con Stripe (API)

**Files:**
- Create: `config/frontend.php`
- Create: `app/Services/StripeCheckoutService.php`
- Create: `app/Http/Requests/DonacionCheckoutRequest.php`
- Create: `app/Http/Requests/DonacionConfirmarRequest.php`
- Create: `app/Http/Controllers/ClienteDonacionMonetariaController.php`
- Create: `tests/Feature/DonacionStripeTest.php`
- Modify: `routes/api.php`
- Modify: `config/services.php`
- Modify: `.env.example`

**Interfaces:**
- Consumes: `POST /api/v1/cliente/donaciones/checkout` con `{"monto": 100}` (protegido).
- Produces: `201 {"url": "https://checkout.stripe.com/..."}`; crea `Pago` con `tipo_recurso='donacion'`, `estado_pago='Pendiente'`, `referencia_pasarela=<session id>`, `monto_pagado=<monto>`.
- Consumes: `POST /api/v1/cliente/donaciones/confirmar` con `{"session_id": "cs_test_..."}`.
- Produces: `200 {"pago": {...}}` con `estado_pago='Aprobado'`.
- `StripeCheckoutService::crearSesion(int $montoMxn, int $idUsuario, string $successUrl, string $cancelUrl): array{id:string,url:string}`.
- `StripeCheckoutService::obtenerSesion(string $sessionId): array`.
- No se usa webhook: si el usuario paga pero no vuelve a `/donar/resultado`, el pago queda
  `Pendiente` en el historial. La demo se completa volviendo al `success_url`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/Feature/DonacionStripeTest.php`:

```php
public function test_checkout_valido_crea_pago_pendiente_y_devuelve_url(): void
public function test_monto_menor_a_10_devuelve_422(): void
public function test_monto_mayor_a_5000_devuelve_422(): void
public function test_monto_decimal_devuelve_422(): void
public function test_confirmar_pago_aprobado_actualiza_el_pago(): void
public function test_confirmar_pago_no_pagado_devuelve_422(): void
public function test_confirmar_sesion_de_otro_usuario_devuelve_404(): void
public function test_confirmar_dos_veces_es_idempotente(): void
public function test_donacion_sin_token_devuelve_401(): void
```

Fake de creación:

```php
Http::fake([
    'api.stripe.com/v1/checkout/sessions' => Http::response([
        'id' => 'cs_test_123',
        'url' => 'https://checkout.stripe.com/c/pay/cs_test_123',
    ], 200),
]);
```

Fake de consulta:

```php
Http::fake([
    'api.stripe.com/v1/checkout/sessions/cs_test_123' => Http::response([
        'id' => 'cs_test_123',
        'client_reference_id' => (string) $cuenta->id_usuario,
        'payment_status' => 'paid',
        'amount_total' => 10000,
    ], 200),
]);
```

La prueba de idempotencia confirma dos veces y espera 200 en ambas, un solo `Pago` Aprobado y el mismo `numero_serie_transaccion`.

- [ ] **Step 2: Ejecutar y ver el fallo**

Run: `php artisan test --filter=DonacionStripeTest`
Expected: FAIL con 404.

- [ ] **Step 3: Configurar Stripe y el frontend**

`config/services.php`:

```php
'stripe' => [
    'secret' => env('STRIPE_SECRET'),
],
```

`config/frontend.php`:

```php
return [
    'url' => rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/'),
];
```

`.env.example`: `STRIPE_SECRET=`, `FRONTEND_URL=http://localhost:5173`.

- [ ] **Step 4: Implementar `StripeCheckoutService`**

Crear sesión con Basic Auth (`usuario = STRIPE_SECRET`, contraseña vacía) y `asForm()`:

```php
[
    'mode' => 'payment',
    'success_url' => $successUrl,
    'cancel_url' => $cancelUrl,
    'client_reference_id' => (string) $idUsuario,
    'line_items' => [[
        'price_data' => [
            'currency' => 'mxn',
            'unit_amount' => $montoMxn * 100,
            'product_data' => ['name' => 'Donación voluntaria - Redistribución de Alimentos'],
        ],
        'quantity' => 1,
    ]],
    'metadata' => ['id_usuario' => (string) $idUsuario],
]
```

Si la respuesta no es exitosa, lanzar `RuntimeException`. `obtenerSesion` hace `GET /v1/checkout/sessions/{id}` con la misma autenticación.

- [ ] **Step 5: Implementar el controlador**

`checkout`:
- Valida `monto` entero 10–5000.
- Crear sesión con `success_url = config('frontend.url').'/donar/resultado?session_id={CHECKOUT_SESSION_ID}'` y `cancel_url = config('frontend.url').'/donar'`.
- Guardar `Pago` con `numero_serie_transaccion = 'PEND-'.Str::upper(Str::random(12))`, `metodo_pago='stripe'`, `fecha_pago=now()`, `hora_pago=now()`, `estado_pago='Pendiente'`, `mensaje_respuesta='Checkout iniciado'`.
- Responder `{"url": ...}` con 201.

`confirmar`:
- Buscar `Pago` por `referencia_pasarela` + `id_usuario` + `tipo_recurso='donacion'`; si no existe → 404.
- Si ya está `Aprobado` → 200 con el mismo pago, sin llamar a Stripe.
- Consultar la sesión; si `client_reference_id` no coincide → 403; si `payment_status !== 'paid'` → 422; si `amount_total / 100` no coincide con el monto del `Pago` → 422 (no se aprueba un monto distinto al solicitado).
- Actualizar `numero_serie_transaccion` a `TXN-{YmdHis}-{6 aleatorios}`, `fecha_pago`, `hora_pago`, `monto_pagado = amount_total / 100`, `estado_pago='Aprobado'`, `mensaje_respuesta='Pago confirmado por Stripe.'`.
- Responder `{"pago": ...}`.

Rutas protegidas:

```php
Route::post('/donaciones/checkout', [ClienteDonacionMonetariaController::class, 'checkout'])->name('cliente.donaciones.checkout');
Route::post('/donaciones/confirmar', [ClienteDonacionMonetariaController::class, 'confirmar'])->name('cliente.donaciones.confirmar');
```

- [ ] **Step 6: Ejecutar pruebas**

Run: `php artisan test --filter=DonacionStripeTest`
Expected: PASS (9 pruebas).

- [ ] **Step 7: Commit**

```bash
git add app routes config tests .env.example
git commit -m "feat(final-api): donacion monetaria con Stripe Checkout"
```

---

## Task 5: CORS, datos de producción y configuración de Railway

**Files:**
- Create: `config/cors.php`
- Create: `database/seeders/ProduccionSeeder.php`
- Create: `tests/Feature/CorsTest.php`
- Create: `tests/Feature/ProduccionSeederTest.php`
- Create: `railway.json`
- Modify: `.env.example`

**Interfaces:**
- `GET /api/v1/cliente/catalogo` con `Origin` permitido devuelve `Access-Control-Allow-Origin`.
- `ProduccionSeeder` es idempotente: rol Cliente, 4 categorías, 4 alimentos, admin `admin` y cliente demo.
- `railway.json` arranca con migraciones y sirve en `$PORT`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`CorsTest`:

```php
public function test_cors_permite_el_origen_configurado(): void
{
    config(['cors.allowed_origins' => ['https://equipo.vercel.app']]);

    $this->withHeader('Origin', 'https://equipo.vercel.app')
        ->getJson('/api/v1/cliente/catalogo')
        ->assertOk()
        ->assertHeader('Access-Control-Allow-Origin', 'https://equipo.vercel.app');
}
```

`ProduccionSeederTest`:

```php
public function test_el_seeder_es_idempotente(): void
{
    $this->seed(ProduccionSeeder::class);
    $this->seed(ProduccionSeeder::class);

    $this->assertSame(1, Usuario::where('correo', 'demo@redistribucion.test')->count());
    $this->assertDatabaseHas('administradores', ['username' => 'admin']);
    $this->assertSame(4, Alimento::count());
}
```

- [ ] **Step 2: Ejecutar y ver el fallo**

Run: `php artisan test --filter='CorsTest|ProduccionSeederTest'`
Expected: FAIL (no existe configuración ni seeder).

- [ ] **Step 3: Crear `config/cors.php`**

```php
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_filter(explode(',', (string) env('FRONTEND_URL', 'http://localhost:5173')))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
```

- [ ] **Step 4: Crear `ProduccionSeeder`**

```php
$rol = Rol::firstOrCreate(
    ['nombre' => 'Cliente'],
    ['descripcion' => 'Cliente registrado', 'estado' => 1],
);

$categorias = [
    'Frutas' => 'Frutas frescas.',
    'Verduras' => 'Verduras frescas.',
    'Granos' => 'Granos y cereales.',
    'Lácteos' => 'Productos lácteos.',
];

$alimentos = [
    'Manzana' => ['Frutas', 'Manzana roja.'],
    'Zanahoria' => ['Verduras', 'Zanahoria fresca.'],
    'Arroz' => ['Granos', 'Arroz blanco.'],
    'Leche' => ['Lácteos', 'Leche entera.'],
];

foreach ($alimentos as $nombre => [$categoria, $descripcion]) {
    $cat = CategoriaAlimento::firstOrCreate(
        ['nombre' => $categoria],
        ['descripcion' => $categorias[$categoria], 'estado' => 1],
    );

    Alimento::firstOrCreate(
        ['nombre' => $nombre],
        [
            'id_categoria' => $cat->id_categoria,
            'descripcion' => $descripcion,
            'estado' => 1,
            'imagen' => null,
        ],
    );
}

Administrador::firstOrCreate(
    ['username' => 'admin'],
    [
        'nombre_completo' => 'Administrador Principal',
        'password' => Hash::make(env('ADMIN_PASSWORD', 'admin123')),
        'activo' => true,
        'nivel' => 3,
    ],
);

$correo = env('DEMO_CLIENTE_CORREO', 'demo@redistribucion.test');

$usuario = Usuario::firstOrCreate(
    ['correo' => $correo],
    [
        'id_rol' => $rol->id,
        'nombre' => 'Cliente',
        'apellido' => 'Demo',
        'telefono' => '3300000000',
        'direccion' => 'Calle Demo 123',
        'fecha_registro' => now(),
        'estado' => 1,
    ],
);

CuentaAcceso::firstOrCreate(
    ['id_usuario' => $usuario->id, 'proveedor' => 'Correo'],
    [
        'identificador_externo' => $correo,
        'contrasena_hash' => Hash::make(env('DEMO_CLIENTE_PASSWORD', '12345678')),
        'fecha_ultimo_acceso' => now(),
    ],
);
```

`roles.descripcion`, `roles.estado`, `categorias_alimento.descripcion` y
`categorias_alimento.estado` son obligatorios: no los omitas en el `firstOrCreate`.

- [ ] **Step 5: Crear `railway.json`**

```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": { "builder": "NIXPACKS" },
  "deploy": {
    "startCommand": "php artisan migrate --force && php artisan serve --host=0.0.0.0 --port=$PORT",
    "healthcheckPath": "/up",
    "healthcheckTimeout": 120,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 3
  }
}
```

- [ ] **Step 6: Completar `.env.example`**

Agregar `DB_URL=`, `FRONTEND_URL=http://localhost:5173`, `DEMO_CLIENTE_CORREO=demo@redistribucion.test`, `DEMO_CLIENTE_PASSWORD=12345678`, `ADMIN_PASSWORD=admin123` y las variables de las tareas 1–4.

Cambiar `DB_PASSWORD=2004` por `DB_PASSWORD=` (hoy el archivo de ejemplo trae la
contraseña local real; no debe publicarse). Verificar que ninguna llave real quede en
`.env.example`.

Opcional para producción, documentado en el README: `LOG_CHANNEL=stderr`,
`SESSION_DRIVER=file`, `CACHE_STORE=file`, `QUEUE_CONNECTION=sync`.

- [ ] **Step 7: Ejecutar la suite completa**

Run: `php artisan test`
Expected: toda la suite en verde, incluidas las tareas 1–4.

- [ ] **Step 8: Commit**

```bash
git add config database tests railway.json .env.example
git commit -m "feat(final-api): CORS, seeder de produccion y arranque en Railway"
```

---

## Task 6: Base del cliente, variables de entorno, nombres y menú móvil

**Files:**
- Create: `final-web/.env.example`
- Create: `final-web/vercel.json`
- Modify: `final-web/src/config.ts`
- Modify: `final-web/src/main.tsx`
- Modify: `final-web/src/layout/PublicLayout.tsx`

**Interfaces:**
- `config.ts` exporta `API_BASE`, `GOOGLE_CLIENT_ID`, `RECAPTCHA_SITE_KEY` y `EQUIPO`.
- `PublicLayout` muestra un botón de menú en móvil (`aria-label="Abrir menú"`) y el pie con los nombres.
- `vercel.json` reescribe todas las rutas a `index.html`.

- [ ] **Step 1: Configurar el entorno del cliente**

`src/config.ts`:

```ts
export const API_BASE =
  import.meta.env.VITE_API_BASE ?? 'http://127.0.0.1:8000/api/v1/cliente'

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
export const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY ?? ''
export const EQUIPO = ['Nombre Apellido', 'Nombre Apellido'] // reemplazar por los nombres reales
```

`.env.example`:

```
VITE_API_BASE=http://127.0.0.1:8000/api/v1/cliente
VITE_GOOGLE_CLIENT_ID=
VITE_RECAPTCHA_SITE_KEY=
```

- [ ] **Step 2: Nombres en consola y pie**

En `main.tsx`, antes de `createRoot`:

```ts
console.info(`Equipo: ${EQUIPO.join(' · ')}`)
```

En el `<footer>` de `PublicLayout`, mostrar `EQUIPO.join(' · ')` además del texto del proyecto.

- [ ] **Step 3: Menú móvil**

Extraer un arreglo `enlaces` con `{ to, texto, privado }`:

```ts
const enlaces = [
  { to: '/catalogo', texto: 'Catálogo', privado: false },
  { to: '/informacion', texto: 'Información', privado: false },
  { to: '/apartados', texto: 'Apartados', privado: false },
  { to: '/panel', texto: 'Panel', privado: true },
  { to: '/mis-pedidos', texto: 'Mis pedidos', privado: true },
  { to: '/mis-apartados', texto: 'Mis apartados', privado: true },
  { to: '/mis-reservaciones', texto: 'Mis reservaciones', privado: true },
  { to: '/donar', texto: 'Donar', privado: true },
  { to: '/historial-pagos', texto: 'Historial', privado: true },
  { to: '/perfil', texto: 'Mi perfil', privado: true },
]
```

El `<nav>` de escritorio conserva `hidden md:flex` y mapea `enlaces` mostrando los públicos y, solo con sesión, los privados (`enlaces.filter((e) => !e.privado || sesion)`). Agregar un botón `md:hidden` con iconos `Menu`/`X` de `lucide-react` que alterna `menuAbierto`; debajo del header, un panel `md:hidden` que mapea los mismos enlaces y se cierra al hacer clic. `aria-expanded={menuAbierto}` y `aria-controls="menu-movil"`.

- [ ] **Step 4: Reescrituras de Vercel**

`vercel.json`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

- [ ] **Step 5: Verificar**

Run: `npm run build`
Expected: build sin errores.

Run: `npm run lint`
Expected: sin errores nuevos.

- [ ] **Step 6: Commit**

```bash
git add .env.example vercel.json src/config.ts src/main.tsx src/layout/PublicLayout.tsx
git commit -m "feat(final-web): entorno configurable, nombres del equipo y menu movil"
```

---

## Task 7: Avatar en el cliente

**Files:**
- Create: `final-web/src/services/avatar.ts`
- Modify: `final-web/src/services/http.ts`
- Modify: `final-web/src/services/sesion.ts`
- Modify: `final-web/src/pages/ProfilePage.tsx`
- Modify: `final-web/src/layout/PublicLayout.tsx`

**Interfaces:**
- `http.ts` acepta `formData?: FormData` y no fuerza `Content-Type: application/json` en ese caso.
- `subirAvatar(archivo: File): Promise<UsuarioSesion>`.
- `UsuarioSesion` incluye `avatar_url?: string`.
- `actualizarUsuarioSesion(usuario: UsuarioSesion): void`.

- [ ] **Step 1: Extender la capa HTTP**

En `Opciones` agregar `formData?: FormData`. En `request`:

```ts
if (formData) {
  // sin Content-Type: el navegador agrega el boundary
} else if (cuerpo !== undefined) {
  headers.set('Content-Type', 'application/json')
}
...
body: formData ?? (cuerpo === undefined ? undefined : JSON.stringify(cuerpo))
```

- [ ] **Step 2: Servicio de avatar**

`src/services/avatar.ts`:

```ts
export async function subirAvatar(archivo: File): Promise<UsuarioSesion> {
  const formData = new FormData()
  formData.append('avatar', archivo)
  const respuesta = await privateFetch('perfil/avatar', { metodo: 'POST', formData })
  const cuerpo = (await respuesta.json()) as { usuario: UsuarioSesion }
  return cuerpo.usuario
}
```

En `sesion.ts`, agregar `avatar_url?: string` y:

```ts
export function actualizarUsuarioSesion(usuario: UsuarioSesion): void {
  const actual = leerSesion()
  if (actual) guardarSesion({ ...actual, usuario })
}
```

- [ ] **Step 3: Interfaz de perfil**

En `ProfilePage`, agregar sobre el `<dl>`:

- `<img>` circular con `usuario.avatar_url` o un placeholder.
- `<input type="file" accept="image/png,image/jpeg,image/webp">`.
- Botón "Subir avatar" con estado `subiendo`.
- Al terminar: `setUsuario(actualizado)`, `actualizarUsuarioSesion(actualizado)` y aviso "Avatar actualizado.".
- Errores con `errorMessage(e)`.

- [ ] **Step 4: Avatar en el header**

En `PublicLayout`, si `sesion.usuario.avatar_url`, mostrar `<img src=... alt="Avatar" className="h-8 w-8 rounded-full object-cover">`; si no, conservar el nombre.

- [ ] **Step 5: Verificar**

Run: `npm run build`
Expected: build sin errores.

Prueba manual con Cloudinary configurado: subir una imagen y ver la URL en la respuesta de red y en el perfil.

- [ ] **Step 6: Commit**

```bash
git add src/services src/pages/ProfilePage.tsx src/layout/PublicLayout.tsx
git commit -m "feat(final-web): subida y visualizacion del avatar"
```

---

## Task 8: Login con Google en el cliente

**Files:**
- Create: `final-web/src/types/google.d.ts`
- Create: `final-web/src/components/GoogleLoginButton.tsx`
- Modify: `final-web/src/services/auth.ts`
- Modify: `final-web/src/pages/LoginPage.tsx`

**Interfaces:**
- `iniciarSesionGoogle(idToken: string): Promise<SesionCliente>` llama `POST auth/google`.
- `GoogleLoginButton` carga `https://accounts.google.com/gsi/client`, renderiza el botón y navega a `/perfil` al autenticar.
- Si `GOOGLE_CLIENT_ID` está vacío, el componente no renderiza nada.

- [ ] **Step 1: Declarar los tipos globales**

`src/types/google.d.ts` declara `window.google.accounts.id.initialize` y `renderButton`. Exportar `{}` para que sea módulo.

- [ ] **Step 2: Servicio de autenticación**

`auth.ts`:

```ts
export async function iniciarSesionGoogle(idToken: string): Promise<SesionCliente> {
  const respuesta = await publicRequest('auth/google', {
    metodo: 'POST',
    cuerpo: { id_token: idToken },
  })
  const cuerpo = await leerJson<RespuestaAuth>(respuesta)
  const sesion: SesionCliente = { token: cuerpo.token, usuario: cuerpo.usuario }
  guardarSesion(sesion)
  return sesion
}
```

- [ ] **Step 3: Componente del botón**

`GoogleLoginButton` recibe `onError: (mensaje: string) => void`. Carga el script una sola vez (id `google-gsi`), inicializa con `client_id: GOOGLE_CLIENT_ID` y `callback: async ({ credential }) => { await iniciarSesionGoogle(credential); navigate('/perfil') }`. Errores → `onError(errorMessage(e))`. Renderiza el botón en un `<div ref>`.

- [ ] **Step 4: Integrar en el login**

En `LoginPage`, debajo del formulario:

```tsx
{GOOGLE_CLIENT_ID && <GoogleLoginButton onError={setError} />}
```

Separador visual "o continúa con".

- [ ] **Step 5: Verificar**

Run: `npm run build`
Expected: build sin errores.

Prueba manual con un Client ID real: el botón aparece, abre Google y termina en `/perfil`.

- [ ] **Step 6: Commit**

```bash
git add src/types src/components/GoogleLoginButton.tsx src/services/auth.ts src/pages/LoginPage.tsx
git commit -m "feat(final-web): login con Google Identity Services"
```

---

## Task 9: reCAPTCHA en el registro del cliente

**Files:**
- Create: `final-web/src/components/Recaptcha.tsx`
- Modify: `final-web/src/types/google.d.ts` (agregar `window.grecaptcha`)
- Modify: `final-web/src/services/auth.ts`
- Modify: `final-web/src/pages/RegisterPage.tsx`

**Interfaces:**
- `Recaptcha({ onChange }: { onChange: (token: string) => void })` renderiza el checkbox v2.
- `DatosRegistro` incluye `recaptcha_token?: string`.
- Si `RECAPTCHA_SITE_KEY` está vacío, el widget no se muestra y el registro no exige token.

- [ ] **Step 1: Declarar `grecaptcha`**

Agregar a `google.d.ts`:

```ts
grecaptcha?: {
  render: (elemento: HTMLElement, opciones: Record<string, unknown>) => number
  reset: (widgetId?: number) => void
  getResponse: (widgetId?: number) => string
}
```

- [ ] **Step 2: Componente**

Cargar `https://www.google.com/recaptcha/api.js?render=explicit&hl=es` una sola vez, esperar `grecaptcha.ready` y renderizar en un `<div>` con `sitekey: RECAPTCHA_SITE_KEY`, `callback: onChange` y `expired-callback: () => onChange('')`. En el cleanup, `grecaptcha.reset(widgetId)`.

- [ ] **Step 3: Integrar en el registro**

`RegisterPage`:
- Estado `recaptchaToken`.
- Renderizar `<Recaptcha onChange={setRecaptchaToken} />` si `RECAPTCHA_SITE_KEY`.
- Antes de enviar: si `RECAPTCHA_SITE_KEY && !recaptchaToken`, mostrar "Completa el reCAPTCHA." y no llamar a la API.
- Enviar `recaptcha_token: recaptchaToken || undefined` dentro del cuerpo.

`DatosRegistro` agrega el campo opcional.

- [ ] **Step 4: Verificar**

Run: `npm run build`
Expected: build sin errores.

Prueba manual con las llaves v2: el checkbox aparece; sin marcarlo no se envía; al marcarlo el registro responde 201.

- [ ] **Step 5: Commit**

```bash
git add src/types/google.d.ts src/components/Recaptcha.tsx src/services/auth.ts src/pages/RegisterPage.tsx
git commit -m "feat(final-web): reCAPTCHA v2 en el registro"
```

---

## Task 10: Página Donar, resultado e historial

**Files:**
- Create: `final-web/src/services/donaciones.ts`
- Create: `final-web/src/pages/DonatePage.tsx`
- Create: `final-web/src/pages/DonationResultPage.tsx`
- Modify: `final-web/src/services/pagos.ts`
- Modify: `final-web/src/App.tsx`
- Modify: `final-web/src/layout/PublicLayout.tsx`
- Modify: `final-web/src/pages/PaymentHistoryPage.tsx`
- Modify: `final-web/src/pages/PaymentPage.tsx`
- Modify: `final-web/src/pages/MyOrdersPage.tsx`

**Interfaces:**
- `crearCheckoutDonacion(monto: number): Promise<string>` devuelve la URL de Stripe.
- `confirmarDonacion(sessionId: string): Promise<Pago>`.
- Rutas privadas `/donar` y `/donar/resultado`.
- `TipoRecursoPago` incluye `'donacion'`.
- Historial etiqueta las donaciones como "Donación".

- [ ] **Step 1: Servicio de donaciones**

`src/services/donaciones.ts`:

```ts
export async function crearCheckoutDonacion(monto: number): Promise<string> {
  const respuesta = await privateFetch('donaciones/checkout', { metodo: 'POST', cuerpo: { monto } })
  const cuerpo = (await respuesta.json()) as { url: string }
  return cuerpo.url
}

export async function confirmarDonacion(sessionId: string): Promise<Pago> {
  const respuesta = await privateFetch('donaciones/confirmar', { metodo: 'POST', cuerpo: { session_id: sessionId } })
  const cuerpo = (await respuesta.json()) as { pago: Pago }
  return cuerpo.pago
}
```

- [ ] **Step 2: Página Donar**

- Montos sugeridos `[50, 100, 200]` como botones seleccionables.
- Campo "Otro monto" que reemplaza la selección; validar entero entre 10 y 5000.
- Texto: "Los alimentos son gratuitos. Tu donación apoya transporte, empaque y almacenamiento."
- Botón "Donar con Stripe": llama `crearCheckoutDonacion(monto)` y hace `window.location.assign(url)`.
- Estados de carga y error con `errorMessage`.

- [ ] **Step 3: Página de resultado**

- `const [params] = useSearchParams()`; `session_id = params.get('session_id')`.
- Sin `session_id`: mensaje "No encontramos la sesión de pago."
- Con `session_id`: `confirmarDonacion(session_id)` en `useEffect`; mostrar "Donación aprobada" y el número de transacción, o el error.
- Enlace a `/historial-pagos`.

- [ ] **Step 4: Rutas y menú**

En `App.tsx`, dentro de `<RequireAuth />`:

```tsx
<Route path="/donar" element={<DonatePage />} />
<Route path="/donar/resultado" element={<DonationResultPage />} />
```

En `PublicLayout`, el enlace "Donar" ya está en `enlaces` desde Task 6; verificar que se renderiza antes de "Historial".

- [ ] **Step 5: Historial y enlaces**

- `pagos.ts`: `export type TipoRecursoPago = 'pedido' | 'apartado' | 'reservacion' | 'donacion'`.
- `PaymentHistoryPage.etiquetaRecurso`: `if (p.tipo_recurso === 'donacion') return 'Donación'`.
- `PaymentPage`: agregar junto a "Ver historial" un enlace "Donar" a `/donar`.
- `MyOrdersPage`: si el pedido está `pendiente`, agregar `<Link to="/pago">Pagar pedido</Link>`.

- [ ] **Step 6: Verificar**

Run: `npm run build`
Expected: build sin errores.

Prueba manual local: `/donar` muestra $50/$100/$200 y el monto libre; con Stripe sandbox redirige al checkout; `/donar/resultado` confirma y el historial muestra "Donación" con el monto.

- [ ] **Step 7: Commit**

```bash
git add src/services src/pages src/App.tsx src/layout/PublicLayout.tsx
git commit -m "feat(final-web): donacion con Stripe e historial separado"
```

---

## Task 11: Prueba de humo con Playwright

**Files:**
- Create: `final-web/playwright.config.ts`
- Create: `final-web/e2e/final.smoke.spec.ts`
- Modify: `final-web/package.json`

**Interfaces:**
- `npm run test:e2e` ejecuta la suite contra `http://127.0.0.1:5173`.
- Requiere la API local en `http://127.0.0.1:8000` con el cliente demo sembrado.

- [ ] **Step 1: Instalar Playwright**

```bash
npm i -D @playwright/test
npx playwright install chromium
```

Agregar `"test:e2e": "playwright test"` a `scripts`.

- [ ] **Step 2: Configurar**

`playwright.config.ts` con `testDir: './e2e'`, `use.baseURL = 'http://127.0.0.1:5173'`, `trace: 'on-first-retry'` y un solo proyecto Chromium.

- [ ] **Step 3: Escribir las pruebas**

```ts
test('el catalogo carga sin errores de consola', ...)
test('el menu movil abre y muestra las secciones privadas', ...) // viewport 375x812
test('donar muestra los montos sugeridos y el monto libre', ...) // login demo
test('donar/resultado sin session_id muestra un error claro', ...)
```

Para el login usar `input[name="correo"]`, `input[name="password"]` y el botón `Entrar` con `demo@redistribucion.test` / `12345678`.

- [ ] **Step 4: Ejecutar**

Con API y web encendidos:

```bash
npm run test:e2e
```

Expected: 4 pruebas PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json playwright.config.ts e2e
git commit -m "test(final-web): prueba de humo con Playwright"
```

---

## Task 12: Desplegar la API en Railway

**Files:**
- Ninguno (configuración y verificación).

**Interfaces:**
- API pública: `https://<servicio>.up.railway.app`.
- MySQL del mismo proyecto de Railway, conectado por `DB_URL`.

- [ ] **Step 1: Subir la rama**

```bash
git push origin final/api
```

- [ ] **Step 2: Crear el proyecto en Railway**

- Nuevo proyecto → Deploy from GitHub → repositorio del backend → rama `final/api`.
- Agregar MySQL al proyecto.
- En el servicio de Laravel, definir las variables de `Global Constraints` más:
  - `APP_KEY` (generar con `php artisan key:generate --show`).
  - `APP_URL=https://<servicio>.up.railway.app`.
  - `DB_CONNECTION=mysql` y `DB_URL=${{MySQL.MYSQL_URL}}` (referencia de Railway).
  - `APP_ENV=production`, `APP_DEBUG=false`, `LOG_CHANNEL=stderr`, `SESSION_DRIVER=file`, `CACHE_STORE=file`, `QUEUE_CONNECTION=sync`.
- Verificar que `railway.json` se detecte y que el healthcheck sea `/up`.

- [ ] **Step 3: Sembrar datos una sola vez**

En la consola/shell del servicio:

```bash
php artisan db:seed --class=ProduccionSeeder --force
```

Expected: admin `admin`, cliente `demo@redistribucion.test` y 4 alimentos.

- [ ] **Step 4: Verificar**

```bash
curl https://<servicio>.up.railway.app/up
curl https://<servicio>.up.railway.app/api/v1/cliente/catalogo
curl -i -X OPTIONS https://<servicio>.up.railway.app/api/v1/cliente/catalogo -H "Origin: https://<vercel>.vercel.app" -H "Access-Control-Request-Method: GET"
```

Expected: 200 en `/up` y catálogo; cabecera `Access-Control-Allow-Origin` con el dominio de Vercel (se configura en Task 13).

- [ ] **Step 5: Registrar la URL**

Anotar la URL de la API para `VITE_API_BASE`.

---

## Task 13: Desplegar el cliente en Vercel y configurar las cuentas de terceros

**Files:**
- `final-web/vercel.json` (ya creado en Task 6).

**Interfaces:**
- Cliente público: `https://<proyecto>.vercel.app`.
- Variables de Vercel: `VITE_API_BASE=https://<api>/api/v1/cliente`, `VITE_GOOGLE_CLIENT_ID`, `VITE_RECAPTCHA_SITE_KEY`.

- [ ] **Step 1: Desplegar el cliente**

- Subir `final/web`.
- Importar en Vercel, framework Vite, build `npm run build`, output `dist`.
- Agregar las tres variables de entorno.
- Desplegar y anotar el dominio.

- [ ] **Step 2: Configurar Google Cloud**

- Crear proyecto y pantalla de consentimiento (External/Testing).
- Agregar como usuarios de prueba las cuentas que se usarán en la demo.
- Crear credencial OAuth Client ID tipo Web.
- Orígenes autorizados: `http://localhost:5173` y `https://<proyecto>.vercel.app`.
- Copiar el Client ID a Railway (`GOOGLE_CLIENT_ID`) y a Vercel (`VITE_GOOGLE_CLIENT_ID`).

- [ ] **Step 3: Configurar reCAPTCHA v2**

- Crear sitio v2 "No soy un robot".
- Dominios: `localhost` y `<proyecto>.vercel.app`.
- Copiar site key a Vercel (`VITE_RECAPTCHA_SITE_KEY`) y secret a Railway (`RECAPTCHA_SECRET_KEY`), con `RECAPTCHA_ENABLED=true`.

- [ ] **Step 4: Configurar Cloudinary y Stripe**

- Cloudinary: copiar cloud name, API key y API secret a Railway.
- Stripe: modo test, copiar `STRIPE_SECRET` (sk_test_...). No se usa webhook.

- [ ] **Step 5: Cerrar el círculo de CORS y redesplegar**

- En Railway: `FRONTEND_URL=https://<proyecto>.vercel.app`.
- Redeploy de Railway y de Vercel para tomar las variables.
- Verificar preflight con `curl` (Task 12, Step 4).

- [ ] **Step 6: Verificación en producción**

1. Abrir la URL de Vercel en una ventana incógnito.
2. Registrarse con reCAPTCHA visible.
3. Cerrar sesión y entrar con Google.
4. Subir un avatar y verificar la URL de Cloudinary en la respuesta.
5. Crear un pedido desde el carrito.
6. Ir a Donar, elegir $100 y pagar con `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
7. Verificar en Historial la donación con monto y estado `Aprobado`.
8. Abrir la pestaña Network y confirmar `Authorization: Bearer` en las llamadas a la API, además de las llamadas a Google/reCAPTCHA/Stripe.

Expected: los ocho pasos funcionan sin errores de consola.

---

## Task 14: Documentación para el PDF y el video

**Files:**
- Create: `final-api/docs/proyecto-final/ARQUITECTURA.md`
- Create: `final-api/docs/proyecto-final/INTEGRACIONES.md`
- Create: `final-api/docs/proyecto-final/CUESTIONARIO.md`
- Create: `final-api/docs/proyecto-final/DESPLIEGUE.md`
- Create: `final-api/docs/proyecto-final/GUION_VIDEO.md`

**Interfaces:**
- Cada documento es texto listo para copiar al PDF `EquipoXX_ProyectoFinal_ClienteFrontend.pdf`.
- No incluye llaves reales ni secretos.

- [ ] **Step 1: ARQUITECTURA.md**

Incluir: dominio (alimentos gratis, donaciones voluntarias para logística), stack, diagrama Mermaid SPA → API → MySQL y las cuatro APIs, tabla de endpoints nuevos y decisión de diseño sobre el pago.

- [ ] **Step 2: INTEGRACIONES.md**

Una sección por API con: cuenta y credenciales necesarias, variables de entorno, flujo paso a paso, archivos del backend/frontend, ejemplo de request/response, manejo de errores y qué captura tomar para el PDF.

- [ ] **Step 3: CUESTIONARIO.md**

Responder las cinco preguntas del enunciado con el código real:

1. Flujo del `id_token` de Google → verificación → `CuentaAcceso` → token Sanctum.
2. Stripe Checkout: el backend crea la sesión, el navegador va a Stripe, la tarjeta nunca toca el servidor, se confirma con `payment_status=paid`.
3. Ventajas de Cloudinary frente a disco local (CDN, transformaciones, respaldo, ancho de banda).
4. reCAPTCHA: widget en el cliente, token, `siteverify` en el servidor, `success` y expiración.
5. `.env`, CORS (`FRONTEND_URL`), build de Vite, variables de Vercel y migraciones en Railway.

- [ ] **Step 4: DESPLIEGUE.md**

Tabla de variables por plataforma, pasos de Railway y Vercel, cómo sembrar producción, cómo verificar CORS y las URLs finales.

- [ ] **Step 5: GUION_VIDEO.md**

Guion de 5 minutos con los ocho pasos de la verificación de producción, recordatorio de mostrar fecha/hora, nombres en el pie y Network tab. Incluir el texto exacto del encuadre de donaciones.

- [ ] **Step 6: Revisar y commitear**

Verificar que no haya secretos, que las rutas y nombres coincidan con el código y que los nombres del equipo estén completos y ordenados por primer apellido.

```bash
git add docs/proyecto-final
git commit -m "docs(final): arquitectura, integraciones, despliegue y guion de demo"
```

---

## Verificación final de la rama

- [ ] `php artisan test` en `final/api`: todo en verde.
- [ ] `npm run build` y `npm run lint` en `final/web`: sin errores.
- [ ] `npm run test:e2e` en `final/web`: 4 pruebas en verde.
- [ ] Producción: registro con reCAPTCHA, login Google, avatar Cloudinary, pedido y donación Stripe con `4242 4242 4242 4242`.
- [ ] URL de Vercel y URL de Railway anotadas para el PDF y el video.
- [ ] Nombres del equipo visibles en el pie y en la consola.
