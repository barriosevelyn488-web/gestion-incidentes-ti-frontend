# Gestión de Incidentes TI · Frontend

🌐 **En línea:** https://incidentes-ti.pamcing.me

> Proyecto Campuslands · Entrega: martes 01/12/2026 · Responsable: **Allison**
> Backend, n8n, base de datos, contratos y despliegue: [gestion-incidentes-ti-backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend)

Interfaz web de la plataforma de gestión de incidentes TI con analítica de datos y asistente RAG. **HTML5 + CSS3 + JavaScript (módulos ES)**, sin frameworks. Única librería externa: **Chart.js** (CDN).

> [!IMPORTANT]
> El frontend **solo** consume la API REST de Express (pasando siempre por `js/api.js`). Nunca llama a n8n, Qdrant ni Gemini.
> Contratos (fuente de verdad): [CONTRATOS_API.md](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/CONTRATOS_API.md)

## Pantallas

Al iniciar sesión, el **ADMIN** entra al Radar y el **USUARIO** a Mis tickets. El menú muestra solo lo que cada rol puede usar.

| Pantalla | Archivo | Rol | Qué hace |
|---|---|---|---|
| Login | `pages/login.html` | todos | Correo y contraseña (JWT en cookie httpOnly), validación de formato; sin credenciales a la vista |
| Radar | `pages/radar.html` | ambos | Tickets activos por categoría y urgencia (USUARIO: los suyos; ADMIN: todos), ficha y chat RAG |
| Mis tickets | `pages/mis-tickets.html` | USUARIO | Registrar, **Enviar a soporte**, editar, borrar, ver en el radar; estados Sin enviar / En revisión / Demorado / Resuelto |
| Tablero kanban | `pages/tablero.html` | ADMIN | KPIs del panel y columnas En revisión · Demorado · Resuelto; mover arrastrando o con botones |
| Usuarios | `pages/usuarios.html` | ADMIN | Listar, agregar (con contraseña), cambiar rol, activar/desactivar, editar y eliminar (sin tickets) |
| Detalle del ticket | `pages/incidente.html?id=N` | ambos | Datos, acciones por rol, **seguimiento** (historial y comentarios de soporte), asistente RAG y calificación |
| Incidentes | `pages/incidentes.html` | ADMIN | Tabla paginada con filtros, registro y cambio de estado con las reglas del kanban |
| Análisis (dashboard) | `index.html` | ambos | Filtros, KPIs y gráficos Chart.js (solo lectura para el USUARIO) |
| Historial | `pages/historial.html` | ambos | Todas las consultas al asistente con su resultado y calificación |
| Base de conocimiento | `pages/conocimiento.html` | ADMIN | Listado, filtros, crear/editar, activar/desactivar y reindexar |
| Asistente (avatar) | botón flotante en todas las pantallas | ambos | Saludo amable y preguntas libres; responde solo con la base de conocimiento de la empresa |

## Capturas

| Dashboard | Incidentes |
|---|---|
| ![Dashboard](docs/capturas/dashboard.png) | ![Incidentes](docs/capturas/incidentes.png) |
| **Detalle + Asistente RAG** | **Base de conocimiento** |
| ![Detalle](docs/capturas/detalle-asistente.png) | ![Conocimiento](docs/capturas/conocimiento.png) |

## Estructura

Árbol completo con la dueña y el propósito de cada archivo: [docs/ESTRUCTURA.md](docs/ESTRUCTURA.md). Capas, pantallas, flujo y estados: [docs/ARQUITECTURA_FRONTEND.md](docs/ARQUITECTURA_FRONTEND.md).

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
| **Servidor en producción** | `/api`: Caddy sirve el frontend y reenvía `/api` al backend (mismo dominio, sirve para las cookies del login) |
| **Live Server** (VS Code, puerto 5500) | Backend de producción (solo para ver el diseño: **el login no funciona**, ver nota abajo) |
| **Docker** (nginx, puerto 8080) | Backend local en `http://localhost:3000/api` |

- **Para probar con login:** usar el sitio en línea (https://incidentes-ti.pamcing.me) o Docker (`http://localhost:8080`).
- **Ojo con Live Server:** el navegador no guarda la cookie de sesión cuando la página (`127.0.0.1:5500`) y el backend (`incidentes-ti.pamcing.me`) están en dominios distintos, así que ahí no se puede iniciar sesión.
- **Desarrollo del diseño:** abrir esta carpeta en VS Code → `index.html` → **Go Live**.
- **Sistema completo:** clonar este repo y el backend como **carpetas hermanas** y, desde el backend, `docker compose up -d --build` → http://localhost:8080
- **Producción:** servidor propio con Docker Compose y Caddy; despliega el runner de GitHub al fusionar en `main`, sin build. Guía: [DESPLIEGUE.md](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/docs/DESPLIEGUE.md)

## Documentación
- Arquitectura del frontend: [docs/ARQUITECTURA_FRONTEND.md](docs/ARQUITECTURA_FRONTEND.md)
- Plan de Allison: [docs/planificacion/02_Plan_Detallado_Allison_Frontend.pdf](docs/planificacion/02_Plan_Detallado_Allison_Frontend.pdf)
- Guía maestra: [docs/planificacion/01_Guia_Maestra_Arquitectura_Git_y_Despliegue.pdf](docs/planificacion/01_Guia_Maestra_Arquitectura_Git_y_Despliegue.pdf)
- Ramas, commits y PRs: [CONTRIBUTING.md](CONTRIBUTING.md) · Uso de IA: [AI_USAGE.md](AI_USAGE.md)

