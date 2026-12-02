# AI_USAGE.md · Uso de Inteligencia Artificial (Frontend)

> Documento obligatorio. Se actualiza al cierre de cada día y en cada PR donde la IA haya participado.
> Directriz: la IA se usa como **tutor técnico** (orientación conceptual, ejemplos parciales, revisión). No genera la solución integral.
> Registro general del proyecto: [AI_USAGE.md del backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/AI_USAGE.md)

## 1. Herramientas utilizadas

| Herramienta | Uso |
|---|---|
| Asistente de IA en el IDE | Planificación, explicación de conceptos, revisión de código |

## 2. Componentes asistidos

| Componente | Participación de la IA | Qué hizo Allison |
|---|---|---|
| Plan y contratos del frontend | Propuesta de pantallas, estados y mapa endpoint → gráfico | Revisión y adaptación |
| _(agregar filas)_ | | |

## 3. Decisiones técnicas tomadas con apoyo de IA

| Decisión | Alternativas | Justificación |
|---|---|---|
| Mocks JSON idénticos al contrato | Esperar al backend | Permite avanzar desde el Día 1 |
| Chart.js por CDN | Librerías más pesadas / SVG manual | Visto en clase, simple, interactivo |

## 4. Bitácora

| Fecha | Integrante | Herramienta | Componente | Qué se pidió | Qué se decidió / modificó | Commit |
|---|---|---|---|---|---|---|
| | Allison | | | | | |
| 30/11/2026 | Majo | Claude Code | Vista Asistente del portal de usuario (`asistente.html`) | Que la IA escribiera la vista según el plan de cierre | La IA escribió `asistente.html`, `asistente.js` y el enlace del menú reutilizando los componentes de Allison, y la probó en el navegador con el backend local. Revisión de Majo y de Allison pendiente | `feature/frontend-asistente-usuario` |
| 30/11/2026 | Majo | Claude Code | Vista Asistente a clases (POO y SOLID) | La IA pasó `asistente.js` a `PaginaAsistente` y `FormularioIncidente` a petición de Majo, hizo que cargue todos los incidentes y no muestre errores de otro incidente | La IA la probó en el navegador con el backend local. Revisión de Majo pendiente | `refactor/asistente-poo` |
| 01/12/2026 | Majo | Claude Code | Accesibilidad de la vista Asistente | La IA enlazó los errores con sus campos, marca los inválidos y conserva el foco, a petición de Majo | Probado por la IA en el navegador con el backend local. Revisión de Majo pendiente | `fix/accesibilidad-asistente` |
| 02/12/2026 | Majo | Claude Code | Correcciones de accesibilidad de la revisión QA | La IA anunció y enlazó los errores de los formularios, subió el contraste de colores y bordes, mostró el foco del radar, añadió el salto al contenido y la verificación de integridad de Chart.js, y avisó si falla la sesión, a petición de Majo | Probado en el navegador con la copia local. Revisión de Majo pendiente | `fix/qa-accesibilidad` |
| 02/12/2026 | Majo | Claude Code | Asistente solo en el avatar | La IA quitó el asistente del menú y de su página propia, y dejó el avatar en todas las pantallas con saludo amable, sugerencias y pregunta libre, a petición de Majo | Probado en el navegador con el backend, n8n y Qdrant locales. Revisión de Majo pendiente | `feat/asistente-avatar` |
| 02/12/2026 | Majo | Claude Code | Documentación y API de producción | La IA quitó las menciones a Vercel del README, de la arquitectura y de `js/config.js`, que ahora apunta al sitio en https://incidentes-ti.pamcing.me | Solo cambia la API que usa Live Server; en producción sigue siendo `/api`. Revisión de Majo pendiente | docs/actualizar-produccion |

## 5. Lo que NO se delegó a la IA
- Código final de las pantallas, ejecución de pruebas, capturas y presentación.
