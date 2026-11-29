# Actividad 5.1 — Requisitos y rutas

Fuente: `C:\Users\Usuario1\moodle_scrape\actividades_moodle.md` (sección 5.1, líneas 2470-2728).

## Resumen

Actividad 5.1: cliente frontend admin (React + Vite + Tailwind v4) consumiendo la API REST administrativa de Laravel, mostrando datos e imágenes, sin autenticación Sanctum temporalmente.

## Requisitos y ubicación en el repo

| # | Requisito (5.1) | Estado | Dónde está |
|---|---|---|---|
| 1A | Nuevo proyecto cliente independiente con módulo HTTP configurado hacia la URL base de la API admin | Implementado | `frontend/package.json`, `frontend/src/config.ts` (`API_BASE`, `apiUrl()`), `frontend/src/services/http.ts` |
| 1B | Desactivar temporalmente `auth:sanctum` en rutas admin de Laravel para pruebas sin token | Implementado (temporal, restaurar en 5.2) | `routes/api.php` — grupo `v1/admin` tiene `auth:sanctum` y `EnsureEsAdmin` comentados; grupo `cliente` conserva `auth:sanctum` + `EnsureEsCliente` |
| 2 | Servicio HTTP con `getRecursos()`, `getRecursoById(id)`, manejo de errores e imágenes/URLs | Implementado | `frontend/src/services/http.ts` (`sendrequest<T>` recorre `links.next`), `frontend/src/services/*.ts` (`getRecursos`, `getRecursosById`), `frontend/src/services/errores.ts` (`ApiError`, `errorMessage`), `frontend/src/config.ts` (`IMAGEN_PLACEHOLDER`) |
| 3A | Vista principal/dashboard: listado en tarjetas/lista, imagen principal, datos textuales, spinner de carga | Implementado | `frontend/src/pages/*Page.tsx` (10 páginas), `frontend/src/components/Spinner.tsx`, `frontend/src/layout/PageShell.tsx`, `frontend/src/layout/Sidebar.tsx` |
| 3B | Vista de detalle: al seleccionar recurso, mostrar detalle completo; imagen en alta resolución/galería vinculada | Implementado (panel lateral de detalle) | `frontend/src/components/PanelLateral.tsx`, `frontend/src/pages/*Page.tsx` (`abrir`, `detalle`, `estadoDetalle`) |
| 4 | Validar estados HTTP (200/404/500), mensajes/vistas de contingencia cuando API no disponible o vacía, placeholder si imagen no accesible | Implementado | `frontend/src/services/errores.ts`, `frontend/src/services/http.ts`, `frontend/src/services/*.ts` (`ApiError` por status/red), `frontend/src/pages/*Page.tsx` (`mensajeError`, `mensajeErrorDetalle`, estado `vacio`), `frontend/src/config.ts` (`IMAGEN_PLACEHOLDER`) |
| 5 | Pruebas de integración: backend sin auth, carga datos/imágenes, reflejo de cambios, comportamiento ante lentitud/fallos | Pendiente ejecución/evidencia manual | Verificación manual con backend Laravel + navegador/Network |
| 6A | Repositorio público del proyecto cliente | Pendiente entrega | Repo git: rama actual `node/react`, remoto configurado |
| 6B | Video demostrativo (máx 5 min, 720p, fecha/hora, rutas auth comentadas, carga datos/imágenes, explicación HttpClient, detalle, pantalla completa) | Pendiente (ignorado por ahora) | N/A |
| 6C | PDF `EquipoXX_Practica_5.1_Cliente_HttpClient.pdf` con portada, arquitectura, evidencias, cuestionario 5 preguntas | Pendiente (ignorado por ahora) | N/A |

## Mapa de rutas/archivos clave

### Backend (Laravel)

| Ruta/archivo | Propósito |
|---|---|
| `routes/api.php` | Rutas API v1. Grupo `admin` sin `auth:sanctum` temporalmente (F1/5.1). Grupo `cliente` conserva auth. |

### Configuración frontend

| Ruta/archivo | Propósito |
|---|---|
| `frontend/src/config.ts` | `API_BASE`, `apiUrl(recurso)`, `IMAGEN_PLACEHOLDER`. |
| `frontend/src/services/http.ts` | `sendrequest<T>(url)` — fetch paginado, sigue `links.next`, lanza `ApiError` por HTTP/red. |
| `frontend/src/services/errores.ts` | `ApiError(status, message)`, `MENSAJES_ERROR` (diccionario), `errorMessage(error)`. |

### Servicios (capa HTTP por recurso)

| Ruta/archivo | Endpoint consumido |
|---|---|
| `frontend/src/services/acciones.ts` | `apiUrl("acciones-importantes")`, `.../{id}` |
| `frontend/src/services/administradores.ts` | `apiUrl("administradores")`, `.../{id}` |
| `frontend/src/services/alimentos.ts` | `apiUrl("alimentos")`, `.../{id}` |
| `frontend/src/services/categorias.ts` | `apiUrl("categorias")`, `.../{id}` |
| `frontend/src/services/cuentasAcceso.ts` | `apiUrl("cuentas-acceso")`, `.../{id}` |
| `frontend/src/services/donaciones.ts` | `apiUrl("donaciones")`, `.../{id}` |
| `frontend/src/services/entregas.ts` | `apiUrl("entregas")`, `.../{id}` |
| `frontend/src/services/roles.ts` | `apiUrl("roles")`, `.../{id}` |
| `frontend/src/services/solicitudes.ts` | `apiUrl("solicitudes")`, `.../{id}` |
| `frontend/src/services/usuarios.ts` | `apiUrl("usuarios")`, `.../{id}` |

### Páginas/vistas

| Ruta/archivo | Vista |
|---|---|
| `frontend/src/pages/AccionesPage.tsx` | Acciones importantes (log auditoría) |
| `frontend/src/pages/AdministradoresPage.tsx` | Administradores |
| `frontend/src/pages/AlimentosPage.tsx` | Alimentos / catálogo |
| `frontend/src/pages/CategoriasPage.tsx` | Categorías |
| `frontend/src/pages/CuentasAccesoPage.tsx` | Cuentas de acceso |
| `frontend/src/pages/DonacionesPage.tsx` | Donaciones |
| `frontend/src/pages/EntregasPage.tsx` | Entregas |
| `frontend/src/pages/RolesPage.tsx` | Roles |
| `frontend/src/pages/SolicitudesPage.tsx` | Solicitudes |
| `frontend/src/pages/UsuariosPage.tsx` | Usuarios |

### Componentes/layout compartidos

| Ruta/archivo | Propósito |
|---|---|
| `frontend/src/components/Spinner.tsx` | Spinner reutilizable (`animate-spin`) para cargas listado/detalle. |
| `frontend/src/components/PanelLateral.tsx` | Panel lateral de detalle. |
| `frontend/src/layout/PageShell.tsx` | Shell/layout de página. |
| `frontend/src/layout/Sidebar.tsx` | Navegación lateral. |

### Tipos

| Ruta/archivo | Propósito |
|---|---|
| `frontend/src/types/*.ts` | Tipos TS de recursos (`alimento`, `rol`, `usuario`, etc.) y `campo`. |

## Notas

- **F1-F5** completados en código; **F6** (video/PDF/entrega) pendiente/ignorado por ahora.
- 5.1 requiere auth admin desactivada temporalmente; **5.2 la reactiva** y agrega login/token/interceptor/guards/logout.
- Verificación rápida hecha: `cd frontend; npx --no-install tsc --noEmit` pasa.
