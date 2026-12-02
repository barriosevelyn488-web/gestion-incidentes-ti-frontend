# Arquitectura del Frontend

> Responsables: **Allison** (diseño PULSO y pantallas base) · **Evelyn** (login, tickets, usuarios, historial) · **Majo** (asistente de autoservicio) · Contratos (fuente de verdad): [CONTRATOS_API.md del backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/CONTRATOS_API.md)
> Arquitectura general del sistema: [ARQUITECTURA.md del backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/ARQUITECTURA.md)

## 1. Lugar en el sistema

```mermaid
flowchart LR
    U["Usuario"] --> FE["Frontend (este repo) · Vercel / nginx :8080"]
    FE -->|"fetch JSON /api + cookie httpOnly (credentials: include)"| BE["Express :3000"]
    BE --> DB[("MySQL")]
    BE --> N8N["n8n → Gemini + Qdrant"]
```
El frontend **solo** conoce `API_BASE_URL`. No contiene URLs, claves ni lógica de n8n, Qdrant o Gemini. El token nunca se guarda en `localStorage`: viaja en la cookie `httpOnly`.

### Navegación por rol

```mermaid
flowchart TB
    L["login.html"] -->|"POST /auth/login"| R{"rol"}
    R -->|"ADMIN"| AR["Radar (todos los tickets)"]
    R -->|"USUARIO"| MT["Mis tickets"]
    AR --- TB["Tablero kanban"] --- US["Usuarios"] --- AN["Análisis"] --- KB["Conocimiento"] --- IN["Incidentes (tabla)"]
    MT --- RU["Radar (los suyos)"] --- AU["Análisis (lectura)"] --- HI["Historial"]
    MT -->|"+ Nuevo incidente"| MR["Ventana registrar / editar"] -->|"POST /incidentes"| CH["Chat RAG (POST /incidentes/:id/asistencia)"]
    MT -->|"Enviar a soporte"| TB
    TB -->|"mover tarjeta"| MT
    AR & MT & TB --> DT["Detalle del ticket: acciones por rol, seguimiento y comentarios"]
```

## 2. Capas

| Capa | Carpeta | Responsabilidad | Ejemplo |
|---|---|---|---|
| Configuración | `js/config.js` | URL de la API y modo mock | `USE_MOCKS = true` |
| Acceso a datos | `js/api.js` | Único fetch: `api.get/post/put/patch/delete(ruta, body, mock)`; envía la cookie y redirige al login si recibe 401 | `api.get('/incidentes/tablero')` |
| Avisos | `js/ui.js` | toast, loader, estado vacío, confirmar | `toast(error.message, 'error')` |
| Componentes | `js/components/` | Piezas reutilizables (algunas llaman a `api.js`: chat, ventana de registro, seguimiento) | `badge()`, `dibujarRadar()`, `montarChat()`, clase `SeguimientoTicket` |
| Páginas | `js/pages/` | Orquesta: lee formularios, llama a `api/`, pinta componentes | `pages/incidente.js` |
| Utilidades | `js/utils/` | Formato, validaciones, sesión y estados del ticket | `fechaHora()`, `validarIncidente()`, `obtenerSesion()`, `estadoVisible()` |
| Estilos | `css/` | Tokens, layout y componentes | `variables.css` |

Regla: nadie llama a `fetch` directamente; todo pasa por `api.js`.

**Clases (POO) en el frontend:** `PaginaAsistente` y `FormularioIncidente` (asistente de autoservicio) y `SeguimientoTicket` (detalle del ticket). El resto son módulos ES con funciones puras y una responsabilidad cada uno (`radar.js` dibuja, `api.js` habla con el backend, `estados.js` traduce estados). Árbol completo: [ESTRUCTURA.md](ESTRUCTURA.md).

## 3. Archivos por pantalla

| Página | HTML | JS | Endpoints (ver contrato) |
|---|---|---|---|
| Login | `pages/login.html` | `js/pages/login.js`, `js/utils/sesion.js` | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| Radar | `pages/radar.html` | `js/pages/radar.js` | `GET /incidentes/radar`, `/categorias` |
| Mis tickets (USUARIO) | `pages/mis-tickets.html` | `js/pages/mis-tickets.js` | `GET/POST /incidentes`, `PUT/DELETE /incidentes/:id`, `PATCH /incidentes/:id/estado` |
| Tablero kanban (ADMIN) | `pages/tablero.html` | `js/pages/tablero.js` | `GET /incidentes/tablero`, `PATCH /incidentes/:id/estado` |
| Usuarios (ADMIN) | `pages/usuarios.html` | `js/pages/usuarios.js` | `GET/POST /admin/usuarios`, `PATCH/DELETE /admin/usuarios/:id` |
| Detalle del ticket | `pages/incidente.html?id=N` | `js/pages/incidente.js`, `js/components/seguimientoTicket.js` | `GET/PUT/DELETE /incidentes/:id`, `PATCH …/estado`, `GET …/eventos`, `POST …/comentarios`, `POST …/asistencia`, `GET …/consultas`, `POST /respuestas/:id/calificacion` |
| Incidentes (ADMIN) | `pages/incidentes.html` | `js/pages/incidentes.js` | `GET/POST /incidentes`, `PATCH /incidentes/:id/estado`, `/categorias`, `/usuarios` |
| Análisis | `index.html` | `js/pages/dashboard.js` | `/analitica/*` (8 endpoints), `/categorias` |
| Historial | `pages/historial.html` | `js/pages/historial.js` | `GET /consultas` |
| Base de conocimiento (ADMIN) | `pages/conocimiento.html` | `js/pages/conocimiento.js` | `GET/POST/PUT /articulos`, `PATCH /articulos/:id/estado`, `POST /articulos/reindexar` |
| Asistente (avatar) | todas las pantallas con sesión | `js/components/chatAsistente.js` | `POST /asistente/pregunta`, `POST /incidentes/:id/asistencia` |
| Chat flotante (todas) | — | `js/components/chatAsistente.js` | `POST /incidentes/:id/asistencia`, `POST /respuestas/:id/calificacion` |

Las pantallas de tickets, kanban, radar, usuarios e historial no tienen mocks: necesitan el backend con la migración `06_tickets_kanban.sql`.

## 4. Mocks (Contract-First)

| Mock | Endpoint que imita |
|---|---|
| `mocks/categorias.json` | `GET /categorias` |
| `mocks/usuarios.json` | `GET /usuarios` |
| `mocks/incidentes.json` | `GET /incidentes` (con `meta` de paginación) |
| `mocks/incidente-detalle.json` | `GET /incidentes/:id` |
| `mocks/incidente-creado.json` | `POST /incidentes` y `PATCH /incidentes/:id/estado` |
| `mocks/articulos.json` | `GET /articulos` |
| `mocks/articulo-guardado.json` | `POST`/`PUT /articulos` y `PATCH /articulos/:id/estado` (con `meta.indexacion`) |
| `mocks/asistencia-respondida.json` · `-sin-resultados.json` · `-error.json` | `POST /incidentes/:id/asistencia` (3 estados, 201) |
| `mocks/asistencia-400.json` | `POST /incidentes/:id/asistencia` con descripción vacía (400, `ok:false`) |
| `mocks/historial.json` | `GET /incidentes/:id/consultas` |
| `mocks/calificacion.json` | `POST /respuestas/:id/calificacion` |
| `mocks/analitica-<nombre>.json` | Cada `/analitica/<nombre>` (resumen + 7 indicadores) |

Cada mock usa **exactamente** el sobre `{ ok, data, meta }` del contrato. Si el contrato cambia por PR, se actualiza el mock en el mismo día.

## 5. Estados de UI obligatorios

| Situación | Qué se ve |
|---|---|
| Cargando | Loader / skeleton y botones deshabilitados |
| Vacío | Mensaje claro ("No hay incidentes con estos filtros") |
| Error de API (`ok:false`) | Toast con `error.message`; campos marcados con `error.details` |
| Error de red | Toast "No se pudo conectar con el servidor" + reintentar |
| Asistente `Respondida` | Solución, pasos numerados, fuentes con % de similitud |
| Asistente `Sin resultados` | Mensaje de ausencia de información (nunca texto inventado) |
| Asistente `Error` | Mensaje de servicio no disponible + reintentar |

## 6. Dashboard (RF07)

- Un objeto `filtros = { fecha_inicio, fecha_fin, categoria_id, prioridad }` → `URLSearchParams` sin vacíos.
- Al cambiar filtros: `Promise.all` de todos los endpoints de analítica → actualizar KPIs y gráficos (`chart.update()`; `destroy()` si se recrea).
- Gráficos: línea (tendencia), barras horizontales (categoría), dona (prioridad y resueltos/pendientes), barras (tiempo promedio y periodo), tabla (problemas frecuentes).
- Colores fijos por categoría y prioridad en `css/variables.css` / `charts.js` para que coincidan entre gráficos.
- Las cifras solo se muestran tal como llegan de la API (no se recalculan en el navegador).

## 7. Convenciones

| Tema | Regla |
|---|---|
| Módulos | `<script type="module" src="../js/pages/x.js">`; `import`/`export` con extensión `.js` |
| Nombres | archivos `kebab-case`, funciones `camelCase`, clases CSS `bloque__elemento--modificador` |
| Seguridad | Datos de la API con `textContent`; nada de `innerHTML` con texto del servidor |
| Accesibilidad | `label` en cada input, `button` para acciones, foco visible, contraste AA |
| Responsive | Probar 390 px y 1280 px; layout con CSS Grid/Flexbox |
| Fechas y números | `Intl.DateTimeFormat('es-GT')`, porcentajes con 1–2 decimales |
| Librerías | Solo Chart.js por CDN |

## 8. Despliegue (T35)

- `Dockerfile`: `FROM nginx:alpine` + copiar archivos estáticos a `/usr/share/nginx/html`.
- `nginx.conf`: servir estáticos y `index.html` por defecto.
- Se construye desde el `docker-compose.yml` del backend (`build: ../gestion-incidentes-ti-frontend`) → http://localhost:8080.
