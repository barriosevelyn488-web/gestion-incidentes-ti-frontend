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
| Configuración | `js/config.js` | Clase `Config`: URL de la API y modo mock | `Config.USE_MOCKS = true` |
| Acceso a datos | `js/api.js` | Clase `ApiCliente` (única que usa fetch) y su instancia `api`: `api.get/post/put/patch/delete(ruta, body, mock)`; envía la cookie y redirige al login si recibe 401 | `api.get('/incidentes/tablero')` |
| Avisos | `js/ui.js` | Clase `Ui`: toast, loader, estado vacío, confirmar | `Ui.toast(error.message, 'error')` |
| Componentes | `js/components/` | Una clase por pieza reutilizable (algunas llaman a `api.js`: chat, ventana de registro, seguimiento) | `Badge.crear()`, `Radar.dibujar()`, `ChatAsistente.montar()`, `new ModalRegistro({...})` |
| Páginas | `js/pages/` | Una clase `Pagina*` por pantalla: guarda su estado, escucha eventos, llama a `api` y pinta componentes | `new PaginaIncidente().iniciar()` |
| Utilidades | `js/utils/` | Clases `Formato`, `Validaciones`, `Sesion` y `Estados` | `Formato.fechaHora()`, `Validaciones.incidente()`, `gestorSesion.obtener()`, `Estados.visible()` |
| Estilos | `css/` | Tokens, layout y componentes | `variables.css` |

Regla: nadie llama a `fetch` directamente; todo pasa por `api.js`.

**Todo el frontend está orientado a objetos.** No quedan funciones sueltas: cada archivo de `js/` exporta una clase (o una instancia de ella, como `api` y `gestorSesion`). Árbol completo: [ESTRUCTURA.md](ESTRUCTURA.md).

### POO: qué clases hay

| Tipo | Clases | Cómo se usan |
|---|---|---|
| Servicios con estado (instancia única) | `ApiCliente` → `api`, `Sesion` → `gestorSesion` | Se crean una vez y se importan ya listas |
| Utilidades sin estado (métodos estáticos) | `Config`, `Ui`, `Formato`, `Validaciones`, `Estados`, `Badge`, `Icono`, `Graficos`, `Radar`, `PanelAsistente`, `Estrellas`, `TablaIncidentes`, `HistorialConsultas`, `FiltrosAnalitica`, `Navbar` | `Formato.fechaHora(...)`, `Radar.dibujar(...)` |
| Componentes con estado (instancias) | `ChatAsistente` (una por página, con `ChatAsistente.montar()`), `ModalRegistro`, `SeguimientoTicket` | Guardan sus elementos y datos en `this` |
| Páginas | `PaginaLogin`, `PaginaDashboard`, `PaginaRadar`, `PaginaTablero`, `PaginaMisTickets`, `PaginaIncidentes`, `PaginaIncidente`, `PaginaConocimiento`, `PaginaHistorial`, `PaginaUsuarios` | `constructor()` toma los elementos del HTML; `iniciar()` monta el menú, escucha eventos y carga datos |

Conceptos que se ven en el código:
- **Encapsulamiento:** el estado de cada pantalla vive en su instancia (`this.filtros`, `this.pagina`, `this.seleccionado`), no en variables globales. `Graficos` guarda los gráficos creados en un campo privado `static #creados`, y `ChatAsistente` su instancia única en `static #instancia`.
- **Constructor e inyección:** `ApiCliente` recibe la URL y el modo mock; `Sesion` recibe el cliente de la API; `ModalRegistro` y `SeguimientoTicket` reciben sus datos y sus *callbacks* (`alRegistrar`, `alEditar`, `alCambiar`).
- **Singleton:** `ChatAsistente.montar()` crea el avatar una sola vez aunque varias partes lo pidan.
- **Getters:** `Config.API_BASE_URL`, `SeguimientoTicket.esAdmin` y `esDueno`.

### SOLID, con dónde verlo

- **S (una sola responsabilidad):** `ApiCliente` solo habla con el backend; `Formato` solo da formato; `Validaciones` solo valida; cada `Pagina*` solo coordina su pantalla.
- **O (abierto a extensión):** una pantalla nueva es una clase `Pagina*` nueva que usa los mismos componentes sin cambiarlos; un ícono nuevo es una entrada más en `Icono.FIGURAS`; un estado nuevo, una entrada en `Estados`.
- **L (sustitución):** cualquier objeto con `get/post/put/patch/delete` puede reemplazar a `api` (por ejemplo, los mocks devuelven el mismo `{ ok, data, meta }`).
- **I (interfaces pequeñas):** los componentes reciben solo lo que usan: `TablaIncidentes.pintar(tbody, incidentes, alCambiarEstado)` y `ModalRegistro({ categorias, usuario, alRegistrar, alEditar })`.
- **D (inversión de dependencias):** las páginas no usan `fetch` ni conocen la URL: dependen de `api`, que recibe su configuración por el constructor. `Sesion` recibe el cliente en lugar de crearlo.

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
| Nombres | archivos `kebab-case`, clases `PascalCase` (`PaginaRadar`), métodos `camelCase`, clases CSS `bloque__elemento--modificador` |
| Seguridad | Datos de la API con `textContent`; nada de `innerHTML` con texto del servidor |
| Accesibilidad | `label` en cada input, `button` para acciones, foco visible, contraste AA |
| Responsive | Probar 390 px y 1280 px; layout con CSS Grid/Flexbox |
| Fechas y números | `Intl.DateTimeFormat('es-GT')`, porcentajes con 1–2 decimales |
| Librerías | Solo Chart.js por CDN |

## 8. Despliegue (T35)

- `Dockerfile`: `FROM nginx:alpine` + copiar archivos estáticos a `/usr/share/nginx/html`.
- `nginx.conf`: servir estáticos y `index.html` por defecto.
- Se construye desde el `docker-compose.yml` del backend (`build: ../gestion-incidentes-ti-frontend`) → http://localhost:8080.
