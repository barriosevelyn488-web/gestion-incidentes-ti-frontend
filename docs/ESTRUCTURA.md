# Estructura del repositorio frontend · archivo por archivo

> **[A]** = Allison · **[E]** = Evelyn (solo `Dockerfile` y `nginx.conf`, Allison revisa). Cada archivo ya existe vacío con un encabezado de dueña, tarea y propósito.
> Repo del backend (contratos, Swagger y despliegue): [gestion-incidentes-ti-backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend)

## 1. Árbol

```
gestion-incidentes-ti-frontend/
├─ assets/
│  └─ img/                                     [A] logo.svg
├─ css/
│  ├─ base.css                                 [A] Reset, tipografía, responsive
│  ├─ components.css                           [A] Botones, tablas, badges, formularios, toasts, loader, tarjetas
│  ├─ dashboard.css                            [A] KPIs y grilla de gráficos
│  ├─ layout.css                               [A] Navbar, contenedores, grillas
│  ├─ pulso.css                                [A+E] Diseño PULSO: radar, kanban, tarjetas, chat, modal, seguimiento e historial
│  └─ variables.css                            [A] Colores, fuentes, espacios, colores por estado/prioridad
├─ docs/
│  ├─ capturas/                                [A] Capturas de las pantallas
│  ├─ ARQUITECTURA_FRONTEND.md                 [A] Capas, pantallas, mocks y estados
│  └─ ESTRUCTURA.md                            [A] Este archivo
├─ js/
│  ├─ components/
│  │  ├─ badges.js                             [A] Badge de estado, prioridad y verificado
│  │  ├─ chatAsistente.js                      [A] Chat flotante del asistente RAG con fuentes y calificación
│  │  ├─ estrellas.js                          [A] Calificación 1-5 con comentario
│  │  ├─ filtrosAnalitica.js                   [A] Barra de filtros del dashboard
│  │  ├─ formularioIncidente.js                [M] Clase: alta de un problema nuevo (vista Asistente)
│  │  ├─ graficos.js                           [A] Crear/actualizar gráficos Chart.js
│  │  ├─ historialConsultas.js                 [A] Lista de consultas anteriores
│  │  ├─ iconos.js                             [A+E] Íconos SVG de línea (sin innerHTML)
│  │  ├─ modalRegistro.js                      [A+E] Ventana registrar/editar ticket con vista previa en el radar
│  │  ├─ navbar.js                             [A] Menú superior con la página activa
│  │  ├─ panelAsistente.js                     [A] Pinta Respondida / Sin resultados / Error
│  │  ├─ radar.js                              [A] Dibuja el radar: categoría por sector y prioridad por anillo
│  │  ├─ seguimientoTicket.js                  [E] Clase: acciones por rol, historial (eventos) y comentarios del ticket
│  │  └─ tablaIncidentes.js                    [A] Filas de la tabla de incidentes
│  ├─ pages/
│  │  ├─ asistente.js                          [M] Clase PaginaAsistente: lógica de asistente.html
│  │  ├─ conocimiento.js                       [A] Lógica de conocimiento.html
│  │  ├─ dashboard.js                          [A] Lógica de index.html
│  │  ├─ historial.js                          [E] Lógica de historial.html (GET /consultas)
│  │  ├─ incidente.js                          [A+E] Lógica de incidente.html: detalle, seguimiento y asistente
│  │  ├─ incidentes.js                         [A+E] Lógica de incidentes.html (filtros y estados del kanban)
│  │  ├─ login.js                              [E] Lógica de login.html: validación, sesión y redirección por rol
│  │  ├─ mis-tickets.js                        [A+E] Tickets del usuario: enviar a soporte, editar, borrar, radar
│  │  ├─ radar.js                              [A] Lógica de radar.html (GET /incidentes/radar)
│  │  ├─ tablero.js                            [A+E] Kanban de soporte: KPIs y 3 columnas (GET /incidentes/tablero)
│  │  └─ usuarios.js                           [E] Gestión de usuarios del admin
│  ├─ utils/
│  │  ├─ estados.js                            [E] Estados del ticket como los ve cada vista (Sin enviar, En revisión, Demorado, Resuelto)
│  │  ├─ formato.js                            [A] Fechas es-GT, porcentajes, horas
│  │  ├─ sesion.js                             [E] /auth/me, rol, protección de páginas y cierre de sesión
│  │  └─ validaciones.js                       [A] Validación de formularios en el navegador
│  ├─ api.js                                   [A] ÚNICO fetch (get/post/put/patch/delete): arma URL, cookie de sesión, errores del backend
│  ├─ config.js                                [A+E] API_BASE_URL local/producción, USE_MOCKS y MOSTRAR_CUENTAS_DEMO
│  └─ ui.js                                    [A] toast(), loader(), estadoVacio(), confirmar()
├─ mocks/                                      [A] JSON con la forma del contrato para trabajar sin backend (USE_MOCKS = true)
├─ pages/
│  ├─ asistente.html                           [M] Asistente IA de autoservicio (RF04/RF05/RF08)
│  ├─ conocimiento.html                        [A] Artículos: listado, filtros, crear/editar, activar (RF02)
│  ├─ historial.html                           [E] Historial de asistencias del asistente
│  ├─ incidente.html                           [A+E] Detalle + seguimiento (historial y comentarios) + asistente RAG + estrellas
│  ├─ incidentes.html                          [A] Tabla, filtros, registro y cambio de estado (RF01)
│  ├─ login.html                               [E] Inicio de sesión
│  ├─ mis-tickets.html                         [A] Tickets del usuario
│  ├─ radar.html                               [A] Radar de incidentes activos
│  ├─ tablero.html                             [A] Tablero kanban (solo ADMIN)
│  └─ usuarios.html                            [E] Usuarios (solo ADMIN)
├─ AI_USAGE.md                                 [Todas] Uso de IA del frontend
├─ Dockerfile                                  [E] nginx:alpine (Evelyn lo crea; Allison revisa)
├─ index.html                                  [A] Dashboard: filtros, KPIs, gráficos, problemas frecuentes (RF07)
├─ nginx.conf                                  [E] Sirve los estáticos (Evelyn lo crea; Allison revisa)
├─ README.md                                   [A] Pantallas, capturas, cómo correrlo y link al backend
└─ vercel.json                                 [A] Proxy /api hacia el backend en producción
```

## 2. Capas del frontend

| Capa | Archivos | Hace | En palabras sencillas |
|---|---|---|---|
| Estructura | `index.html`, `pages/*.html` | Lo que se ve | La casa |
| Estilos | `css/*.css` | Colores, tipografía, componentes | La pintura |
| Configuración | `js/config.js` | URL del API, modo mock y cuentas demo | — |
| Acceso a datos | `js/api.js` | **Único** `fetch`; si `ok:false` lanza el error del backend | El **teléfono** |
| Avisos | `js/ui.js` | toast, loader, estado vacío, confirmar | El **altavoz** |
| Componentes | `js/components/*.js` | Piezas reutilizables (badges, tabla, radar, chat, ventana de registro, seguimiento del ticket, estrellas, gráficos) | Los muebles |
| Páginas | `js/pages/*.js` | Un archivo por pantalla: al cargar y al hacer clic | El **guion** de cada pantalla |
| Utilidades | `js/utils/*.js` | Formato, validaciones, sesión y estados del ticket | — |
| Mocks | `mocks/*.json` | Respuestas falsas con la forma exacta del contrato | El ensayo |

Ninguna pantalla habla directo con el servidor: todas usan `api.js`. Si algo falla, `api.js` trae el mensaje del backend y `ui.js` lo muestra.

```js
// js/pages/incidentes.js — así se ve una pantalla (idea, no copiar)
import { api } from '../api.js';
import { toast, loader } from '../ui.js';
import { filaIncidente } from '../components/tablaIncidentes.js';

const cargar = async (filtros) => {
  loader(true);
  try {
    const { data, meta } = await api.get('/incidentes', filtros, 'incidentes');
    tbody.replaceChildren(...data.map(filaIncidente));
    total.textContent = meta.total;
  } catch (error) {
    toast(error.message, 'error');      // mensaje que viene del backend
  } finally {
    loader(false);
  }
};
```

## 3. Tabla de propiedad

| Archivo / carpeta | Dueña | Tarea | Para qué sirve |
|---|---|---|---|
| `index.html` | Allison | T10·T33 | Dashboard: filtros, KPIs, gráficos, problemas frecuentes (RF07) |
| `pages/incidentes.html` | Allison | T10·T20 | Tabla, filtros, registro y cambio de estado (RF01) |
| `pages/incidente.html` | Allison (+ Evelyn) | T10·T32 · Tickets | Detalle + seguimiento (historial y comentarios) + asistente RAG + estrellas |
| `pages/conocimiento.html` | Allison | T10·T21 | Artículos: listado, filtros, crear/editar, activar (RF02) |
| `pages/login.html` · `js/pages/login.js` · `js/utils/sesion.js` | Evelyn | Auth | Login, sesión por cookie, redirección y menú por rol |
| `pages/radar.html` · `js/pages/radar.js` · `js/components/radar.js` | Allison (+ Evelyn) | PULSO · Tickets | Radar de tickets activos (`GET /incidentes/radar`) |
| `pages/mis-tickets.html` · `js/pages/mis-tickets.js` | Allison (+ Evelyn) | PULSO · Tickets | Tickets del usuario: enviar a soporte, editar, borrar |
| `pages/tablero.html` · `js/pages/tablero.js` | Allison (+ Evelyn) | PULSO · Tickets | Kanban del admin con KPIs (`GET /incidentes/tablero`) |
| `pages/usuarios.html` · `js/pages/usuarios.js` | Evelyn | Tickets | Gestión de usuarios (`/admin/usuarios`) |
| `pages/historial.html` · `js/pages/historial.js` | Evelyn | Tickets | Historial de asistencias (`GET /consultas`) |
| `pages/asistente.html` · `js/pages/asistente.js` · `js/components/formularioIncidente.js` | Majo | Portal | Asistente de autoservicio (clases `PaginaAsistente`, `FormularioIncidente`) |
| `js/components/modalRegistro.js` · `chatAsistente.js` · `iconos.js` | Allison (+ Evelyn) | PULSO | Ventana registrar/editar, chat RAG flotante, íconos SVG |
| `js/components/seguimientoTicket.js` | Evelyn | Tickets | Clase `SeguimientoTicket`: acciones por rol, historial y comentarios |
| `js/utils/estados.js` | Evelyn | Tickets | Estados del ticket por vista |
| `css/pulso.css` | Allison (+ Evelyn) | PULSO | Estilos del diseño PULSO |
| `css/variables.css` | Allison | T10 | Colores, fuentes, espacios, colores por estado/prioridad |
| `css/base.css` | Allison | T10 | Reset, tipografía, responsive |
| `css/layout.css` | Allison | T10 | Navbar, contenedores, grillas |
| `css/components.css` | Allison | T10 | Botones, tablas, badges, formularios, toasts, loader, tarjetas |
| `css/dashboard.css` | Allison | T33 | KPIs y grilla de gráficos |
| `js/config.js` | Allison (+ Evelyn) | T10·T34·T55 | API_BASE_URL local/producción, USE_MOCKS y MOSTRAR_CUENTAS_DEMO |
| `js/api.js` | Allison | T10 | ÚNICO fetch (get/post/put/patch/delete): arma URL, envía la cookie, lanza errores del backend |
| `js/ui.js` | Allison | T10 | toast(), loader(), estadoVacio(), confirmar() |
| `js/components/navbar.js` | Allison | T10 | Menú superior con la página activa |
| `js/components/badges.js` | Allison | T20 | Badge de estado, prioridad y verificado |
| `js/components/tablaIncidentes.js` | Allison | T20 | Filas de la tabla de incidentes |
| `js/components/panelAsistente.js` | Allison | T32 | Pinta Respondida / Sin resultados / Error |
| `js/components/historialConsultas.js` | Allison | T32 | Lista de consultas anteriores |
| `js/components/estrellas.js` | Allison | T32 | Calificación 1-5 con comentario |
| `js/components/filtrosAnalitica.js` | Allison | T33 | Barra de filtros del dashboard |
| `js/components/graficos.js` | Allison | T33 | Crear/actualizar gráficos Chart.js |
| `js/pages/dashboard.js` | Allison | T33 | Lógica de index.html |
| `js/pages/incidentes.js` | Allison | T20 | Lógica de incidentes.html |
| `js/pages/incidente.js` | Allison | T32 | Lógica de incidente.html |
| `js/pages/conocimiento.js` | Allison | T21 | Lógica de conocimiento.html |
| `js/utils/formato.js` | Allison | T10 | Fechas es-GT, porcentajes, horas |
| `js/utils/validaciones.js` | Allison | T20 | Validación de formularios en el navegador |
| `mocks/` | Allison | T05 | JSON con la forma exacta del contrato (uno por endpoint) |
| `assets/img/` | Allison | T10 | logo.svg |
| `nginx.conf` | Evelyn | T35 | Sirve los estáticos (Evelyn lo crea; Allison revisa) |
| `Dockerfile` | Evelyn | T35 | nginx:alpine (Evelyn lo crea; Allison revisa) |
| `docs/ARQUITECTURA_FRONTEND.md` | Allison | T01 | Capas, pantallas, mocks y estados |
| `README.md` | Allison | T44 | Cómo abrirlo, capturas y link al backend |
| `AI_USAGE.md` | Allison | diario | Uso de IA del frontend |
