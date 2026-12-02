# AI_USAGE.md · Uso de Inteligencia Artificial (Frontend)

> Documento requerido por el curso. Resume las herramientas de IA usadas en el frontend y qué revisó cada integrante. Registro general: [AI_USAGE.md del backend](https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend/blob/dev/AI_USAGE.md).

## 1. Herramientas

| Herramienta | Uso |
|---|---|
| Asistente de IA en el IDE | Planificación de pantallas, explicación de conceptos y revisión de código |
| Claude Code | Refactorización, correcciones y conexión de pantallas existentes con el backend |

## 2. Participación por integrante

| Integrante | En qué apoyó la IA | Qué hizo y validó la integrante |
|---|---|---|
| Allison | Propuesta de pantallas, estados y mapa endpoint → gráfico (asistente en el IDE) | Construyó el diseño PULSO: radar, tablero, mis tickets, registro, chat y dashboard |
| Majo | Vista del asistente, su paso a clases (POO), accesibilidad y documentación de producción (Claude Code) | Revisó y probó en el navegador con el backend |
| Evelyn | Conexión de mis tickets, tablero, radar, usuarios e historial con los endpoints de tickets, y correcciones (Claude Code) | Definió qué muestra cada rol y validó el recorrido de usuario y admin en el navegador |

## 3. Decisiones técnicas tomadas con apoyo de IA

| Decisión | Alternativa | Por qué |
|---|---|---|
| Mocks JSON idénticos al contrato | Esperar al backend | Permitió avanzar desde el día 1 |
| Chart.js por CDN | Librerías más pesadas o SVG manual | Visto en clase, simple e interactivo |
| Un único cliente HTTP (`js/api.js`) con cookie de sesión | `fetch` en cada página | Un solo lugar para errores y sesión vencida |

## 4. Lo que no se delegó

- Diseño visual y decisiones de experiencia de usuario.
- Revisión final de cada Pull Request, pruebas en el navegador, capturas y presentación.
