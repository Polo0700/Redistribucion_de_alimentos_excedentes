# Actividad 3.4 — Autorización de administradores por niveles

## Qué se implementó

Autorización por nivel para el área administrativa usando los mecanismos nativos de
Laravel: **Gates** centralizados, **middleware** de protección y directivas
`@can` / `@cannot` en las vistas Blade.

- Rama: `backend/3.4-niveles-admin`
- Base: `main` (proyecto con vistas Blade y guardia `admin`)

---

## 1. Niveles y permisos

| Operación | Nivel 1 | Nivel 2 | Nivel 3 |
| --- | :---: | :---: | :---: |
| Consultar información (`GET`) | ✅ | ✅ | ✅ |
| Crear registros (`POST`) | ❌ | ✅ | ✅ |
| Editar y restaurar (`PUT`, `PATCH`) | ❌ | ✅ | ✅ |
| Eliminar y borrar definitivamente (`DELETE`) | ❌ | ❌ | ✅ |
| Administrar cuentas de acceso | ❌ | ❌ | ✅ |

El nivel se lee siempre de la columna `administradores.nivel` del administrador
autenticado en el guardia `admin`. Nunca se toma de campos enviados por el navegador.

---

## 2. Base de datos

Migración: `database/migrations/2026_10_30_000000_add_crud_fields_to_administradores_table.php`

Agrega a `administradores`:

| Columna | Tipo | Uso |
| --- | --- | --- |
| `foto` | string(255), nullable | Imagen opcional del administrador |
| `nivel` | unsignedTinyInteger, default 1 | Nivel de autorización |
| `deleted_at` | timestamp, nullable | Borrado lógico (el modelo usa `SoftDeletes`) |

> La migración revisa columna por columna con `Schema::hasColumn` para no romper
> bases locales que ya las tengan.

El modelo `App\Models\Administrador` ya expone `nivel` en `$fillable`, lo castea a
entero y declara `NIVELES_PERMITIDOS = [1, 2, 3]`.

---

## 3. Gates (reglas centralizadas)

Archivo: `app/Providers/AppServiceProvider.php`, método `boot()`.

| Gate | Nivel mínimo |
| --- | --- |
| `admin.consultar` | 1 |
| `admin.crear` | 2 |
| `admin.editar` | 2 |
| `admin.eliminar` | 3 |
| `admin.gestionar-cuentas` | 3 |

Cada Gate recibe el administrador autenticado y comprueba `$usuario->nivel >= N`.

---

## 4. Protección en el servidor

Archivo: `app/Http/Middleware/AutorizaNivelAdmin.php`

Traduce la petición a la capacidad correspondiente:

| Petición | Gate aplicado |
| --- | --- |
| `GET` | `admin.consultar` |
| `POST` | `admin.crear` |
| `PUT`, `PATCH` | `admin.editar` |
| `DELETE` | `admin.eliminar` |
| Cualquier método sobre `cuentas-acceso.*` | `admin.gestionar-cuentas` |

Se aplica al grupo protegido de `routes/web.php`:

```php
Route::middleware(['auth:admin', AutorizaNivelAdmin::class])->group(function () {
    // todo el panel administrativo
});
```

Si el administrador no tiene el nivel requerido, responde **403** con el mensaje
`Tu nivel de administrador no permite esta operación.`

---

## 5. Vistas Blade

- `resources/views/layouts/app.blade.php`
  - `@can('admin.gestionar-cuentas')` oculta "Cuentas de acceso" a niveles 1 y 2.
  - `@cannot('admin.crear')` muestra el aviso "Tu nivel solo permite consultar".
  - Se muestra el nivel del administrador autenticado en el menú de usuario.
- Las 11 vistas `index` y las 11 `trashed` envuelven sus botones:
  - Crear → `@can('admin.crear')`
  - Editar y restaurar → `@can('admin.editar')`
  - Eliminar y borrar definitivamente → `@can('admin.eliminar')`

Ocultar un botón no protege la ruta: la restricción real la aplica el middleware.

---

## 6. Cuentas de prueba

`database/seeders/AdministradorSeeder.php`

| Usuario | Contraseña | Nivel | Estado |
| --- | --- | --- | --- |
| `admin` | `admin123` | 3 | Activa |
| `supervisor` | `admin123` | 2 | Activa |
| `consulta` | `admin123` | 1 | Activa |
| `inactivo` | `admin123` | 1 | Deshabilitada |

---

## 7. Pruebas

Archivo: `tests/Feature/NivelesAdminTest.php`

| Escenario | Resultado esperado |
| --- | --- |
| Visitante en el panel | Redirige al login |
| Nivel 1 consulta | 200 |
| Nivel 1 crea, edita o elimina | 403 |
| Nivel 1 abre cuentas de acceso | 403 |
| Nivel 2 crea y edita | Redirección correcta |
| Nivel 2 elimina | 403 |
| Nivel 2 abre cuentas de acceso | 403 |
| Nivel 3 elimina y abre cuentas de acceso | Correcto |

El trait `Tests\Concerns\AutenticaComoAdmin` crea un administrador de nivel 3 por
defecto, de modo que las pruebas de CRUD anteriores siguen pasando.

---

## 8. Cómo demostrarlo

1. `php artisan migrate:fresh --seed`
2. Entrar con `consulta` / `admin123` → solo consulta, sin botones de crear, editar ni eliminar.
3. Entrar con `supervisor` / `admin123` → puede crear y editar, no eliminar ni ver cuentas.
4. Entrar con `admin` / `admin123` → todo habilitado.
5. Forzar una URL restringida (por ejemplo `GET /categorias/create`) con nivel 1 → 403.

---

## 9. Adaptación a la API

Las mismas reglas se reutilizan en las ramas de API (`backend/4.3-4.4`,
`backend/5.9`, `backend/5.10`) mediante los mismos Gates y un middleware
equivalente que responde 403 en JSON. Esto cumple el apartado "Preparación para
una futura API" de la actividad: la autenticación la resuelve Sanctum y la
autorización la resuelven los Gates.
