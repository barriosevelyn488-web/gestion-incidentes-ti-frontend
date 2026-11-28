# Gestión de Incidentes TI · Frontend

> Proyecto Campuslands · Entrega: martes 01/12/2026 · Responsable: **Allison**
> Backend, n8n, base de datos, contratos y despliegue: [gestion-incidentes-ti-backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend)

Interfaz web de la plataforma de gestión de incidentes TI con analítica de datos y asistente RAG. **HTML5 + CSS3 + JavaScript (módulos ES)**, sin frameworks. Única librería externa: **Chart.js** (CDN).

> [!IMPORTANT]
> El frontend **solo** consume la API REST de Express (`http://localhost:3000/api`). Nunca llama a n8n, Qdrant ni Gemini.
> Contratos (fuente de verdad): [CONTRATOS_API.md](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/CONTRATOS_API.md)

## Pantallas

| Pantalla | Archivo | RF | Qué hace |
|---|---|---|---|
| Dashboard | `index.html` | RF07 | Filtros (fechas, categoría, prioridad), 4 KPI, gráficos Chart.js, problemas frecuentes |
| Incidentes | `pages/incidentes.html` | RF01 | Tabla paginada, filtros, registro, cambio de estado |
| Detalle + Asistente | `pages/incidente.html` | RF05 / RF08 | Consultar asistente (Respondida / Sin resultados / Error), historial, calificación 1-5 |
| Base de conocimiento | `pages/conocimiento.html` | RF02 | Listado, filtros, crear/editar, activar/desactivar |

## Estructura

```
gestion-incidentes-ti-frontend/
├── index.html
├── pages/            incidentes.html · incidente.html · conocimiento.html
├── css/              variables · base · layout · components · dashboard
├── js/
│   ├── config.js     API_BASE_URL = 'http://localhost:3000/api' · USE_MOCKS
│   ├── api/          http.js + un archivo por recurso
│   ├── components/   toast, loader, badge, table, rating, charts
│   ├── pages/        lógica de cada página
│   └── utils/        format, validators, dom
├── mocks/            JSON idénticos a los contratos (trabajo sin backend)
├── nginx.conf        (T35)
└── Dockerfile        nginx:alpine (T35)
```

## Reglas
- `<script type="module">` en cada página; sin variables globales.
- Toda llamada pasa por `js/api/http.js`; si `ok === false` se muestra `error.message`.
- Siempre 3 estados visuales: **cargando**, **vacío**, **error**.
- Datos de la API con `textContent` (no `innerHTML`).
- `USE_MOCKS = true` hasta que el endpoint real esté en `dev` del backend.

## Correr
- Desarrollo: Live Server (VS Code) sobre esta carpeta.
- Sistema completo: clonar este repo y el backend como **carpetas hermanas** y, desde el backend, `docker compose up -d --build` → http://localhost:8080

## Documentación
- Arquitectura del frontend: [docs/ARQUITECTURA_FRONTEND.md](docs/ARQUITECTURA_FRONTEND.md)
- Plan de Allison: [docs/planificacion/02_Plan_Detallado_Allison_Frontend.pdf](docs/planificacion/02_Plan_Detallado_Allison_Frontend.pdf)
- Guía maestra: [docs/planificacion/01_Guia_Maestra_Arquitectura_Git_y_Despliegue.pdf](docs/planificacion/01_Guia_Maestra_Arquitectura_Git_y_Despliegue.pdf)
- Ramas, commits y PRs: [CONTRIBUTING.md](CONTRIBUTING.md) · Uso de IA: [AI_USAGE.md](AI_USAGE.md)

