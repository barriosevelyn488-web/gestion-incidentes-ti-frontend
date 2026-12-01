# Arquitectura del Frontend

> Responsable: **Allison** · Contratos (fuente de verdad): [CONTRATOS_API.md del backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/CONTRATOS_API.md)
> Arquitectura general del sistema: [ARQUITECTURA.md del backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/ARQUITECTURA.md)

## 1. Lugar en el sistema

```mermaid
flowchart LR
    U["Usuario"] --> FE["Frontend (este repo) · nginx :8080"]
    FE -->|"fetch JSON /api"| BE["Express :3000"]
    BE --> DB[("MySQL")]
    BE --> N8N["n8n → Gemini + Qdrant"]
```
El frontend **solo** conoce `API_BASE_URL`. No contiene URLs, claves ni lógica de n8n, Qdrant o Gemini.

## 2. Capas

| Capa | Carpeta | Responsabilidad | Ejemplo |
|---|---|---|---|
| Configuración | `js/config.js` | URL de la API y modo mock | `USE_MOCKS = true` |
| Acceso a datos | `js/api.js` | Único fetch: `api.get/post/put/patch(ruta, body, mock)` | `api.get('/incidentes', filtros, 'incidentes')` |
| Avisos | `js/ui.js` | toast, loader, estado vacío, confirmar | `toast(error.message, 'error')` |
| Componentes | `js/components/` | Piezas reutilizables sin conocer endpoints | `badgeEstado()`, `panelAsistente()`, `estrellas()` |
| Páginas | `js/pages/` | Orquesta: lee formularios, llama a `api/`, pinta componentes | `pages/incidente.js` |
| Utilidades | `js/utils/` | Formato y validación puros | `formatoFecha()`, `formatoPct()` |
| Estilos | `css/` | Tokens, layout y componentes | `variables.css` |

Regla: `pages` → `api.js`. Los componentes nunca llaman a `fetch`. Árbol completo: [ESTRUCTURA.md](ESTRUCTURA.md).

## 3. Archivos por pantalla

| Página | HTML | JS | Endpoints (ver contrato) |
|---|---|---|---|
| Dashboard RF07 | `index.html` | `js/pages/dashboard.js` | `/analitica/*` (8 endpoints), `/categorias` |
| Incidentes RF01 | `pages/incidentes.html` | `js/pages/incidentes.js` | `GET/POST /incidentes`, `PATCH /incidentes/:id/estado`, `/categorias`, `/usuarios` |
| Detalle + Asistente RF05/RF08 | `pages/incidente.html?id=N` | `js/pages/incidente.js` | `GET /incidentes/:id`, `POST /incidentes/:id/asistencia`, `GET /incidentes/:id/consultas`, `POST /respuestas/:id/calificacion` |
| Base de conocimiento RF02 | `pages/conocimiento.html` | `js/pages/conocimiento.js` | `GET/POST/PUT /articulos`, `PATCH /articulos/:id/estado`, `POST /articulos/reindexar` |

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
