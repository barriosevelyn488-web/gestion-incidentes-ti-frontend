# Guía de contribución

Reglas obligatorias del equipo. El docente evalúa **historial progresivo, ramas, PRs, participación individual y claridad de commits**.

## 1. Ramas

```
main  ← solo recibe PRs desde dev al cierre de cada día (release) · protegida
 └── dev  ← integración · recibe PRs de feature/*, fix/*, docs/*, test/*, chore/*
      ├── feature/<area>-<tema>     ej. feature/backend-rf01-incidentes
      ├── fix/<area>-<bug>          ej. fix/frontend-filtro-fechas
      ├── docs/<tema>               ej. docs/informe-analitica
      ├── test/<tema>               ej. test/pruebas-majo
      └── chore/<tema>              ej. chore/docker-compose
```

- `<area>`: `frontend`, `backend`, `db`, `n8n`, `analitica`, `docker`.
- Cada rama nace de `dev` actualizado y vive **máximo 1 día**.
- Nunca se hace push directo a `main` ni a `dev`.

## 2. Ciclo de trabajo por tarea

```bash
git switch dev
git pull origin dev
git switch -c feature/backend-rf01-incidentes
# ... trabajar en pasos pequeños ...
git add <archivos>
git commit -m "feat(incidentes): listado con filtros y paginacion"
git push -u origin feature/backend-rf01-incidentes
gh pr create --base dev --fill        # o desde la web de GitHub
```

1. El PR usa la plantilla y referencia la tarea de la hoja (`T14`).
2. **Otra integrante** revisa y deja al menos un comentario real (qué entendió, qué mejorar).
3. Se hace merge con **"Create a merge commit"** (conserva el historial de cada autora).
4. Borrar la rama remota tras el merge.

## 3. Convención de commits (Conventional Commits en español)

```
<tipo>(<alcance>): <descripcion en minusculas, sin punto final>
```

| Tipo | Uso |
|---|---|
| `feat` | Nueva funcionalidad |
| `fix` | Corrección de error |
| `docs` | Documentación |
| `test` | Pruebas y evidencias |
| `refactor` | Cambio interno sin cambiar comportamiento |
| `chore` | Configuración, Docker, dependencias |
| `style` | Formato / CSS sin lógica |

Alcances sugeridos: `incidentes`, `articulos`, `asistencia`, `historial`, `analitica`, `n8n`, `db`, `frontend`, `docker`, `api`, `rag`.

✅ `feat(asistencia): bloquear descripcion vacia antes de llamar a n8n`
❌ `cambios`, `avance`, `final`, `ya funciona`

**Mínimo por integrante:** 4 commits significativos por día, cada uno de un solo propósito (~50–200 líneas).

## 4. Configuración inicial (cada integrante, una vez)

```bash
git config --global user.name "Nombre Apellido"
git config --global user.email "correo-de-tu-cuenta-github@ejemplo.com"   # debe coincidir con GitHub
mkdir incidentes-ti && cd incidentes-ti        # carpeta común: los 2 repos quedan como hermanos
git clone https://github.com/barriosevelyn488-web/gestion-incidentes-ti-backend.git
git clone https://github.com/barriosevelyn488-web/gestion-incidentes-ti-frontend.git
```

> Mismas reglas en los dos repositorios. Los contratos (`docs/CONTRATOS_API.md`) viven en el backend: si un PR del backend cambia un contrato, se avisa a Allison en el PR y ella ajusta sus mocks.

## 5. Cierre de cada día (release)

1. Todos los PRs del día aprobados y fusionados en `dev`.
2. Cada integrante agrega su entrada a `AI_USAGE.md` (PR `docs: bitacora IA dia N`).
3. Evelyn abre PR `dev → main` titulado `release vX.Y.0` con resumen del día.
4. Tras el merge: `git tag vX.Y.0 && git push origin vX.Y.0`.
5. Actualizar estados en la hoja de seguimiento.

| Día | Tag |
|---|---|
| 1 | `v0.1.0` · setup, contratos, BD, esqueletos |
| 2 | `v0.2.0` · CRUD, Flujo 1, SQL analítico |
| 3 | `v0.9.0` · RAG, historial, dashboard, pruebas |
| 4 | `v1.0.0` · entrega final |

## 6. Seguridad

- `.env` **nunca** se sube. Solo `.env.example` con valores de ejemplo.
- Antes de subir workflows de n8n: `pinData` vacío y `git grep -n "AIza"` sin resultados.
- No pegar claves en issues, PRs, capturas ni en `AI_USAGE.md`.

## 7. Modo tutoría técnica (directriz académica)

La IA se usa para **orientación conceptual, ejemplos parciales y revisión**, no para generar el proyecto completo. Cada integrante escribe y entiende su código, y registra cada uso relevante en `AI_USAGE.md`.
