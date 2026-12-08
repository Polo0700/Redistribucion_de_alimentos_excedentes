# Niveles de administrador en la API (Actividad 3.4)

Las reglas de autorización de la Actividad 3.4 se reutilizan en la API sin cambiar
el mecanismo de autenticación: **Sanctum identifica** al administrador y los
**Gates deciden** qué puede hacer.

## Gates

Definidos en `app/Providers/AppServiceProvider.php`:

| Gate | Nivel mínimo |
| --- | --- |
| `admin.consultar` | 1 |
| `admin.crear` | 2 |
| `admin.editar` | 2 |
| `admin.eliminar` | 3 |
| `admin.gestionar-cuentas` | 3 |

## Middleware

`app/Http/Middleware/AutorizaNivelAdmin.php` se aplica al grupo administrativo en
`routes/api.php`, después de `EnsureEsAdmin`:

```php
Route::prefix('admin')->middleware([EnsureEsAdmin::class, AutorizaNivelAdmin::class])->group(...)
```

Traduce la petición a la capacidad:

| Petición | Capacidad |
| --- | --- |
| `GET` | `admin.consultar` |
| `POST` | `admin.crear` |
| `PUT`, `PATCH` | `admin.editar` |
| `DELETE` | `admin.eliminar` |
| `/api/v1/admin/administradores*` | `admin.gestionar-cuentas` |

`POST /api/v1/admin/logout` queda exento: solo exige estar autenticado.

Si el nivel no alcanza, responde **403** con el formato JSON estándar:

```json
{
  "success": false,
  "message": "Tu nivel de administrador no permite esta operación.",
  "data": null,
  "errors": null
}
```

## Cuentas de prueba

`database/seeders/AdministradorSeeder.php`

| Usuario | Contraseña | Nivel |
| --- | --- | --- |
| `admin` | `admin123` | 3 |
| `supervisor` | `admin123` | 2 |
| `consulta` | `admin123` | 1 |

## Pruebas

`tests/Feature/NivelesAdminTest.php` comprueba, por nivel:

- Nivel 1: consulta 200; crear, editar y eliminar 403; administradores 403.
- Nivel 2: crear 201 y editar 200; eliminar 403; administradores 403.
- Nivel 3: eliminar 200; administradores 200.
