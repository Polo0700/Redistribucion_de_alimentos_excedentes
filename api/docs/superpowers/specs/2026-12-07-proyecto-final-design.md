# Proyecto Final — Diseño

**Fecha:** 2026-12-07
**Ramas:** `final/api` (backend) y `final/web` (frontend)
**Base:** `backend/5.10-pasarela-pago-revision` y `frontend/5.10-pasarela-pago-revision`

## 1. Objetivo

Publicar el cliente en la nube con el flujo de negocio completo y las cuatro APIs de
terceros funcionando de verdad: imágenes, login social, reCAPTCHA y pasarela de pago.

Criterio de éxito: una URL pública donde un usuario pueda registrarse, entrar con Google,
subir su avatar, crear un pedido y hacer una donación monetaria con Stripe, sin errores
de consola.

## 2. Encuadre del dominio

Los alimentos se solicitan y entregan **sin costo**. Las aportaciones económicas son
**voluntarias** y se destinan a la operación logística (transporte, empaque,
almacenamiento). La pasarela se usa solo para esas aportaciones, nunca para cobrar
alimentos.

Esto resuelve la tensión entre la descripción original del proyecto
("sin ningún fin monetario") y la exigencia del proyecto final de procesar un cobro.

## 3. Alcance

**Dentro:**

- Módulo "Donar" con montos sugeridos y Stripe Checkout en modo test.
- Avatar de usuario en Cloudinary.
- Login con Google (ID token) sincronizado con Sanctum.
- reCAPTCHA v2 en el registro.
- Despliegue: API en Railway + MySQL, cliente en Vercel.
- Nombres del equipo en el pie de página y en la consola.
- Documentación de los 4 flujos y del despliegue.

**Fuera:**

- Cambios en las ramas de actividades ya entregadas.
- Cobros reales o cuentas de producción de Stripe.
- Más de un proveedor de OAuth.
- Amazon S3 (se usa Cloudinary).

## 4. Arquitectura

```
Navegador (React + Vite, Vercel)
│  fetch con Bearer <token Sanctum>
▼
API Laravel 12 (Railway) ── MySQL (Railway)
│            │            │
│            │            └── Google OAuth (verificación de ID token)
│            │            └── Google reCAPTCHA (siteverify)
│            └── Cloudinary (subida de avatar)
└── Stripe Checkout (sesión de pago)
```

- El frontend consume la API con tokens Bearer; no usa cookies de sesión.
- La API es la única que habla con Cloudinary, Google y Stripe. El navegador nunca ve
  llaves secretas.
- Variables del cliente: `VITE_API_BASE`, `VITE_GOOGLE_CLIENT_ID`,
  `VITE_RECAPTCHA_SITE_KEY`.

## 5. Endpoints nuevos de la API

Todos bajo `/api/v1/cliente` y con el formato JSON estándar del proyecto.

### 5.1 Verificación de reCAPTCHA (transversal)

- El registro recibe `recaptcha_token` además de los campos actuales.
- El backend lo verifica contra `https://www.google.com/recaptcha/api/siteverify`.
- Si falla: `422` con mensaje claro.
- Interruptor `RECAPTCHA_ENABLED` para desactivarlo en local y en pruebas.

### 5.2 Login con Google

`POST /api/v1/cliente/auth/google` (público)

```json
{ "id_token": "..." }
```

Lógica: verificar el token con Google, comprobar audiencia y correo verificado, buscar o
crear `Usuario` + `CuentaAcceso` (proveedor `Google`), emitir token Sanctum.
Respuesta: igual que el login normal (`token` + `usuario`).

### 5.3 Avatar en Cloudinary

`POST /api/v1/cliente/perfil/avatar` (`auth:sanctum` + `EnsureEsCliente`, multipart)

- Campo `avatar`: imagen jpg/png/webp, máximo 2 MB.
- Sube a Cloudinary (carpeta `avatares`) y guarda la URL en `usuarios.avatar_url`.
- Nueva migración: `avatar_url` string(255) nullable en `usuarios`.
- Respuesta: `{ usuario: {...} }`.

### 5.4 Donación monetaria con Stripe

`POST /api/v1/cliente/donaciones/checkout` (`auth:sanctum`)

```json
{ "monto": 100 }
```

- Valida entero entre 10 y 5000 MXN.
- Crea una sesión de Stripe Checkout (`payment`), moneda `mxn`, con
  `success_url` a `/donar/resultado?session_id={CHECKOUT_SESSION_ID}` y `cancel_url` a
  `/donar`.
- Guarda un `Pago` en estado `Pendiente` con `tipo_recurso = 'donacion'`,
  `id_solicitud`/`id_operacion` nulos, `monto_pagado` y `referencia_pasarela` = id de la
  sesión.
- Respuesta: `{ url }`.

`POST /api/v1/cliente/donaciones/confirmar` (`auth:sanctum`)

```json
{ "session_id": "cs_test_..." }
```

- Recupera la sesión de Stripe, verifica que esté pagada y que el `client_reference_id`
  sea el usuario autenticado.
- Actualiza el `Pago` a `Aprobado`, asigna número de transacción, fecha y hora.
- Respuesta: `{ pago }`.

El historial reutiliza `GET /api/v1/cliente/pagos`, que ya existe.

El endpoint simulado de la actividad 5.10 (`POST /api/v1/cliente/pagos`) se conserva tal
cual; la demo del proyecto final usa los nuevos endpoints de donación.

### 5.5 Persistencia

No se crean tablas nuevas para pagos: `pagos` ya admite `id_solicitud` e
`id_operacion` nulos. Solo se agrega `usuarios.avatar_url`.

## 6. Frontend

- `final/web` parte de `frontend/5.10` (la app del cliente).
- `src/config.ts` pasa a leer `VITE_API_BASE`.
- **Menú separado:** "Donar" apunta a `/donar` (acción) y "Historial" a `/historial-pagos`.
  Hoy el ítem "Donaciones" solo abre el historial y la página de pago no tiene enlace.
- **Menú móvil:** agregar un botón desplegable; hoy el `<nav>` es `hidden md:flex` y en
  móvil las secciones privadas quedan inaccesibles.
- **Enlace "Pagar pedido"** en los pedidos pendientes, para que `/pago` no quede huérfano.
- **Login**: botón "Continuar con Google" con Google Identity Services.
- **Registro**: widget reCAPTCHA v2; el token viaja en el cuerpo.
- **Perfil**: selector de avatar, vista previa y subida; el header muestra la imagen o el
  placeholder.
- **Donar**: nueva ruta con montos $50 / $100 / $200 y monto libre; botón que redirige a
  Stripe. Ruta `/donar/resultado` que confirma y muestra el resultado.
- **Historial de pagos**: muestra las donaciones monetarias con su monto y estado.
- **Pie de página y consola**: nombres completos del equipo.

## 7. Despliegue

**Railway (API):**

- Servicio desde `final/api`, con MySQL del mismo proyecto.
- Variables: `APP_KEY`, `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, credenciales
  de MySQL, `FRONTEND_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET`, `GOOGLE_CLIENT_ID`, `RECAPTCHA_SECRET_KEY`, `STRIPE_SECRET`.
- Comando de arranque: migrar y servir en `$PORT`.
- Primera carga de datos: ejecutar los seeders una vez.

**Vercel (cliente):**

- Build de Vite, salida `dist`.
- Variables: `VITE_API_BASE`, `VITE_GOOGLE_CLIENT_ID`, `VITE_RECAPTCHA_SITE_KEY`.

**CORS:** la API permite el dominio de Vercel para `api/*`.

## 8. Pruebas

- PHPUnit: verificación de reCAPTCHA, login Google (Google simulado), subida de avatar
  (Cloudinary simulado) y creación/confirmación de pago (Stripe simulado).
- Playwright en local: flujo de catálogo, registro, login, pedido y donación con las
  banderas de terceros desactivadas o simuladas.
- Prueba manual en producción: registro con reCAPTCHA, login Google, avatar, pedido y
  pago con tarjeta de prueba `4242 4242 4242 4242`.

## 9. Riesgos

- **Cuentas nuevas:** Google Cloud, Cloudinary y Stripe deben crearse; las llaves pueden
  tardar en propagarse.
- **Railway:** puede pedir tarjeta para verificar la cuenta.
- **Google OAuth:** hay que registrar el dominio de Vercel y agregar usuarios de prueba.
- **Stripe:** mínimo de cobro en MXN; el monto libre debe respetarlo.
- **Cold start:** Railway no duerme el servicio, a diferencia de otras opciones gratuitas.

## 10. Entregables

- URL pública del cliente y URL de la API.
- Video en vivo (máx. 5 min) con fecha/hora, nombres, producción, las 4 APIs y la pestaña
  de red.
- PDF `EquipoXX_ProyectoFinal_ClienteFrontend.pdf` con arquitectura, manual de cada
  integración, capturas y las 5 preguntas del cuestionario.
