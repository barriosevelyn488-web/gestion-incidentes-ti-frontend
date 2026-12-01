# Gestión de Incidentes TI · Frontend

🌐 **En línea:** https://gestion-incidentes-ti-frontend.vercel.app

> Proyecto Campuslands · Entrega: martes 01/12/2026 · Responsable: **Allison**
> Backend, n8n, base de datos, contratos y despliegue: [gestion-incidentes-ti-backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend)

Interfaz web de la plataforma de gestión de incidentes TI con analítica de datos y asistente RAG. **HTML5 + CSS3 + JavaScript (módulos ES)**, sin frameworks. Única librería externa: **Chart.js** (CDN).

> [!IMPORTANT]
> El frontend **solo** consume la API REST de Express (pasando siempre por `js/api.js`). Nunca llama a n8n, Qdrant ni Gemini.
> Contratos (fuente de verdad): [CONTRATOS_API.md](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/CONTRATOS_API.md)

## Pantallas

| Pantalla | Archivo | RF | Qué hace |
|---|---|---|---|
| Dashboard | `index.html` | RF07 | Filtros (fechas, categoría, prioridad), 4 KPI, gráficos Chart.js, problemas frecuentes |
| Incidentes | `pages/incidentes.html` | RF01 | Tabla paginada, filtros, registro, cambio de estado |
| Detalle + Asistente | `pages/incidente.html` | RF05 / RF08 | Consultar asistente (Respondida / Sin resultados / Error), historial, calificación 1-5 |
| Base de conocimiento | `pages/conocimiento.html` | RF02 | Listado, filtros, crear/editar, activar/desactivar |
| Asistente IA (portal de usuario) | `pages/asistente.html` | RF04 / RF05 / RF08 | Elegir o describir un problema, consultar el asistente, historial y calificación |

## Capturas

| Dashboard | Incidentes |
|---|---|
| ![Dashboard](docs/capturas/dashboard.png) | ![Incidentes](docs/capturas/incidentes.png) |
| **Detalle + Asistente RAG** | **Base de conocimiento** |
| ![Detalle](docs/capturas/detalle-asistente.png) | ![Conocimiento](docs/capturas/conocimiento.png) |

## Estructura

Árbol completo con la dueña y el propósito de cada archivo: [docs/ESTRUCTURA.md](docs/ESTRUCTURA.md)

```
gestion-incidentes-ti-frontend/
├─ assets/
│  └─ img/                           [A] logo.svg
├─ css/
│  ├─ base.css                       [A] Reset, tipografía, responsive
│  ├─ components.css                 [A] Botones, tablas, badges, formularios, toasts, loader, tarjetas
│  ├─ dashboard.css                  [A] KPIs y grilla de gráficos
│  ├─ layout.css                     [A] Navbar, contenedores, grillas
│  └─ variables.css                  [A] Colores, fuentes, espacios, colores por estado/prioridad
├─ docs/
│  └─ ARQUITECTURA_FRONTEND.md       [A] Capas, pantallas, mocks y estados
├─ js/
│  ├─ components/
│  │  ├─ badges.js                   [A] Badge de estado, prioridad y verificado
│  │  ├─ estrellas.js                [A] Calificación 1-5 con comentario
│  │  ├─ filtrosAnalitica.js         [A] Barra de filtros del dashboard
│  │  ├─ formularioIncidente.js      [M] Clase: alta de un problema nuevo (vista Asistente)
│  │  ├─ graficos.js                 [A] Crear/actualizar gráficos Chart.js
│  │  ├─ historialConsultas.js       [A] Lista de consultas anteriores
│  │  ├─ navbar.js                   [A] Menú superior con la página activa
│  │  ├─ panelAsistente.js           [A] Pinta Respondida / Sin resultados / Error
│  │  └─ tablaIncidentes.js          [A] Filas de la tabla de incidentes
│  ├─ pages/
│  │  ├─ conocimiento.js             [A] Lógica de conocimiento.html
│  │  ├─ asistente.js                [M] Lógica de asistente.html (portal de usuario)
│  │  ├─ dashboard.js                [A] Lógica de index.html
│  │  ├─ incidente.js                [A] Lógica de incidente.html
│  │  └─ incidentes.js               [A] Lógica de incidentes.html
│  ├─ utils/
│  │  ├─ formato.js                  [A] Fechas es-GT, porcentajes, horas
│  │  └─ validaciones.js             [A] Validación de formularios en el navegador
│  ├─ api.js                         [A] ÚNICO fetch: arma URL, usa mocks, lanza errores del backend
│  ├─ config.js                      [A] API_BASE_URL local/producción y USE_MOCKS
│  └─ ui.js                          [A] toast(), loader(), estadoVacio(), confirmar()
├─ mocks/                            [A] JSON con la forma exacta del contrato (uno por endpoint)
├─ pages/
│  ├─ asistente.html                 [M] Asistente IA de autoservicio (RF04/RF05/RF08)
│  ├─ conocimiento.html              [A] Artículos: listado, filtros, crear/editar, activar (RF02)
│  ├─ incidente.html                 [A] Detalle + asistente RAG + historial + estrellas (RF05/RF08)
│  └─ incidentes.html                [A] Tabla, filtros, registro y cambio de estado (RF01)
├─ AI_USAGE.md                       [A] Uso de IA del frontend
├─ Dockerfile                        [E] nginx:alpine (Evelyn lo crea; Allison revisa)
├─ index.html                        [A] Dashboard: filtros, KPIs, gráficos, problemas frecuentes (RF07)
├─ nginx.conf                        [E] Sirve los estáticos (Evelyn lo crea; Allison revisa)
├─ vercel.json                       [A] Proxy /api hacia el backend en producción
└─ README.md                         [A] Cómo abrirlo, capturas y link al backend
```

[A] Allison · [E] Evelyn · [M] Majo

## Reglas
- `<script type="module">` en cada página; sin variables globales.
- Toda llamada pasa por `js/api.js` (único fetch); los avisos con `js/ui.js`.
- Siempre 3 estados visuales: **cargando**, **vacío**, **error**.
- Datos de la API con `textContent` (no `innerHTML`).
- Desde la integración (T34) `USE_MOCKS = false`. Los JSON de `mocks/` siguen disponibles para probar sin backend (`USE_MOCKS = true`).

## Correr y desplegar

`js/config.js` elige la API según dónde se abre la página:

| Dónde | API que usa |
|---|---|
| **Vercel** (producción) | `/api` → `vercel.json` lo reenvía al backend (mismo dominio, sirve para las cookies del login) |
| **Live Server** (VS Code, puerto 5500) | Backend de producción en Vercel |
| **Docker** (nginx, puerto 8080) | Backend local en `http://localhost:3000/api` |

- **Desarrollo:** abrir esta carpeta en VS Code → `index.html` → **Go Live**.
- **Sistema completo:** clonar este repo y el backend como **carpetas hermanas** y, desde el backend, `docker compose up -d --build` → http://localhost:8080
- **Producción:** Vercel (Framework *Other*, sin build). Guía: [DESPLIEGUE.md](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/DESPLIEGUE.md)

## Documentación
- Arquitectura del frontend: [docs/ARQUITECTURA_FRONTEND.md](docs/ARQUITECTURA_FRONTEND.md)
- Plan de Allison: [docs/planificacion/02_Plan_Detallado_Allison_Frontend.pdf](docs/planificacion/02_Plan_Detallado_Allison_Frontend.pdf)
- Guía maestra: [docs/planificacion/01_Guia_Maestra_Arquitectura_Git_y_Despliegue.pdf](docs/planificacion/01_Guia_Maestra_Arquitectura_Git_y_Despliegue.pdf)
- Ramas, commits y PRs: [CONTRIBUTING.md](CONTRIBUTING.md) · Uso de IA: [AI_USAGE.md](AI_USAGE.md)

