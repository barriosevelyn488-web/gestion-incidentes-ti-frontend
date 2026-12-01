# Estructura del repositorio frontend · archivo por archivo

> **[A]** = Allison · **[E]** = Evelyn (solo `Dockerfile` y `nginx.conf`, Allison revisa). Cada archivo ya existe vacío con un encabezado de dueña, tarea y propósito.
> Repo del backend (contratos, Swagger y despliegue): [gestion-incidentes-ti-backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend)

## 1. Árbol

```
gestion-incidentes-ti-frontend/
├─ assets/
│  └─ img/                               [A] logo.svg
├─ css/
│  ├─ base.css                           [A] Reset, tipografía, responsive
│  ├─ components.css                     [A] Botones, tablas, badges, formularios, toasts, loader, tarjetas
│  ├─ dashboard.css                      [A] KPIs y grilla de gráficos
│  ├─ layout.css                         [A] Navbar, contenedores, grillas
│  └─ variables.css                      [A] Colores, fuentes, espacios, colores por estado/prioridad
├─ docs/
│  └─ ARQUITECTURA_FRONTEND.md           [A] Capas, pantallas, mocks y estados
├─ js/
│  ├─ components/
│  │  ├─ badges.js                       [A] Badge de estado, prioridad y verificado
│  │  ├─ estrellas.js                    [A] Calificación 1-5 con comentario
│  │  ├─ filtrosAnalitica.js             [A] Barra de filtros del dashboard
│  │  ├─ graficos.js                     [A] Crear/actualizar gráficos Chart.js
│  │  ├─ historialConsultas.js           [A] Lista de consultas anteriores
│  │  ├─ navbar.js                       [A] Menú superior con la página activa
│  │  ├─ panelAsistente.js               [A] Pinta Respondida / Sin resultados / Error
│  │  └─ tablaIncidentes.js              [A] Filas de la tabla de incidentes
│  ├─ pages/
│  │  ├─ conocimiento.js                 [A] Lógica de conocimiento.html
│  │  ├─ dashboard.js                    [A] Lógica de index.html
│  │  ├─ incidente.js                    [A] Lógica de incidente.html
│  │  └─ incidentes.js                   [A] Lógica de incidentes.html
│  ├─ utils/
│  │  ├─ formato.js                      [A] Fechas es-GT, porcentajes, horas
│  │  └─ validaciones.js                 [A] Validación de formularios en el navegador
│  ├─ api.js                             [A] ÚNICO fetch: arma URL, usa mocks, lanza errores del backend
│  ├─ config.js                          [A] API_BASE_URL local/producción y USE_MOCKS
│  └─ ui.js                              [A] toast(), loader(), estadoVacio(), confirmar()
├─ mocks/                                [A] JSON con la forma exacta del contrato (uno por endpoint)
├─ pages/
│  ├─ conocimiento.html                  [A] Artículos: listado, filtros, crear/editar, activar (RF02)
│  ├─ incidente.html                     [A] Detalle + asistente RAG + historial + estrellas (RF05/RF08)
│  └─ incidentes.html                    [A] Tabla, filtros, registro y cambio de estado (RF01)
├─ AI_USAGE.md                           [A] Uso de IA del frontend
├─ Dockerfile                            [E] nginx:alpine (Evelyn lo crea; Allison revisa)
├─ index.html                            [A] Dashboard: filtros, KPIs, gráficos, problemas frecuentes (RF07)
├─ nginx.conf                            [E] Sirve los estáticos (Evelyn lo crea; Allison revisa)
└─ README.md                             [A] Cómo abrirlo, capturas y link al backend
```

## 2. Capas del frontend

| Capa | Archivos | Hace | En palabras sencillas |
|---|---|---|---|
| Estructura | `index.html`, `pages/*.html` | Lo que se ve | La casa |
| Estilos | `css/*.css` | Colores, tipografía, componentes | La pintura |
| Configuración | `js/config.js` | URL del API y modo mock | — |
| Acceso a datos | `js/api.js` | **Único** `fetch`; si `ok:false` lanza el error del backend | El **teléfono** |
| Avisos | `js/ui.js` | toast, loader, estado vacío, confirmar | El **altavoz** |
| Componentes | `js/components/*.js` | Piezas reutilizables (badges, tabla, panel asistente, estrellas, gráficos) | Los muebles |
| Páginas | `js/pages/*.js` | Un archivo por pantalla: al cargar y al hacer clic | El **guion** de cada pantalla |
| Utilidades | `js/utils/*.js` | Formato y validaciones | — |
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
| `pages/incidente.html` | Allison | T10·T32 | Detalle + asistente RAG + historial + estrellas (RF05/RF08) |
| `pages/conocimiento.html` | Allison | T10·T21 | Artículos: listado, filtros, crear/editar, activar (RF02) |
| `css/variables.css` | Allison | T10 | Colores, fuentes, espacios, colores por estado/prioridad |
| `css/base.css` | Allison | T10 | Reset, tipografía, responsive |
| `css/layout.css` | Allison | T10 | Navbar, contenedores, grillas |
| `css/components.css` | Allison | T10 | Botones, tablas, badges, formularios, toasts, loader, tarjetas |
| `css/dashboard.css` | Allison | T33 | KPIs y grilla de gráficos |
| `js/config.js` | Allison | T10·T34·T55 | API_BASE_URL local/producción y USE_MOCKS |
| `js/api.js` | Allison | T10 | ÚNICO fetch: arma URL, usa mocks, lanza errores del backend |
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
