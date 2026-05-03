# EKS (Academy Project) — CLAUDE.md

App escritorio Electron para aprender programación, SQL, system design y gramática. Single-binary, offline-first, sin backend.

## Prioridad del proyecto

- **Activa:** EKS desktop (este repo). Foco actual: contenido (ejercicios YAML), motor de validación, módulos de skill tree.
- **Pausada:** ninguna otra plataforma.
- **Default código nuevo:** módulos en `src/modules/<dominio>/`, contenido en `resources/content/`, IPC en `electron/main/` + `electron/preload/`.
- **No pasa por web/API.** Todo corre en el binario.

## Bitácora obligatoria

`bitacora.md` en root. Único doc durable de contexto. Actualizar:

- Fin de sesión (siempre).
- Post-build / post-package (con versión + tamaño binario si aplica).
- Post-cambio significativo (módulo nuevo, schema DB, IPC nuevo, contenido masivo).

Formato: header `## YYYY-MM-DD — <tema>`, bullets cortos, errores entre backticks, links a commits/PRs.

## Ciclo de cierre obligatorio

Orden fijo, sin pedir confirmación, para features/fixes/refactors visibles:

1. Update `bitacora.md` con qué cambió y por qué.
2. Verificar: `npx tsc --noEmit` y `npm run build` (mínimo). Si toca electron main: `npm run package` smoke.
3. Commit Conventional Commits, terminando con `Co-Authored-By: Claude <noreply@anthropic.com>`.
4. `git push`.
5. Deploy: N/A para este proyecto. Si build genera `dist/*.exe`, anotar tamaño + ruta en bitácora.
6. Segunda pasada `bitacora.md` con SHA del commit + estado verificación.

NO aplicar ciclo a: WIP, lectura/exploración, debug puro sin merge, experimentos.

## Workflow

- Plan mode para tareas de 3+ pasos o decisiones arquitectónicas.
- Subagentes para research paralelo (lectura de módulos múltiples, audit de contenido, exploración de stack).
- Verificación antes de done: typecheck + build + sanity check del módulo tocado.
- Fix root cause. Cero parches temporales. Cero `// TODO` que no resuelves.

## Core principles

- **Simplicity first.** Mínimo código que resuelve. Nada de abstracciones especulativas.
- **No laziness.** Standard de senior. Lee el módulo completo antes de tocar.
- **Minimal impact.** Tocar solo lo necesario. No refactors de paso.

## Stack overview

- **Runtime:** Electron 34 (main + preload + renderer).
- **Renderer:** React 18 + React Router 7 + Zustand + Tailwind 3 + Monaco Editor.
- **Build:** electron-vite 3 (vite 6, TS 5.8). Packaging: electron-builder 25.
- **DB:** sql.js (SQLite WASM, sin native deps). Schemas en `resources/content/`.
- **Search:** minisearch.
- **Auth local:** bcryptjs (hash de passwords en SQLite local).
- **Content:** YAML (`js-yaml`) parseado en runtime.

### Dirs

- `electron/main/` — proceso main, IPC handlers.
- `electron/preload/` — `contextBridge` API expuesta al renderer.
- `src/App.tsx`, `src/main.tsx` — entry renderer.
- `src/modules/` — features: `auth`, `dashboard`, `grammar`, `knowledge`, `programming`, `search`, `settings`, `sql`, `system-design`.
- `src/lib/` — IPC client, types, utils.
- `src/stores/` — Zustand stores.
- `src/components/` — UI compartida (cva + tailwind-merge + lucide).
- `resources/content/` — YAML de ejercicios + SQL schemas. Bundled vía `extraResources`.
- `runtimes/` — runtimes externos para ejecutar ejercicios (Node/Python/Java/etc).
- `docs/plans/` — specs originales.
- `scripts/` — helpers (vacío hoy).

### Comandos

```bash
npm run dev          # electron-vite dev (hot-reload)
npm run build        # bundle main + preload + renderer
npm run preview      # preview build
npm run package      # build + electron-builder → dist/
npx tsc --noEmit     # type check
```

### Convenciones

- Módulo nuevo → carpeta en `src/modules/<nombre>/` con `index.tsx` + sub-componentes + (opcional) store local en `src/stores/`.
- IPC nuevo → handler en `electron/main/`, expuesto en `electron/preload/`, tipado en `src/lib/`.
- Contenido nuevo → YAML en `resources/content/<dominio>/`, validar shape antes de cargar.
- Iconos: `lucide-react` exclusivamente.
- Estilos: Tailwind utility-first + `cva` para variantes + `tailwind-merge` para merge seguro.
- Estado: Zustand. Nada de Context API.
- Persistencia: SQLite local vía sql.js. WASM ya en `extraResources`.

### Branch

- `main` — único activo. Builds numeradas en commits (`build N`).

---

## Reglas CLI

- Lee archivos antes de editar; no re-leer salvo cambio.
- Skip files >100KB salvo necesario.
- Prefer CLI directo (`gh`, `git`, `npm`) sobre MCP equivalentes.
- Errores: cita mensaje exacto entre backticks → root cause → fix una vez. No retry ciego.
- Output: sin saludos/recaps/sign-offs. Code blocks con language tag. Edits muestran solo líneas cambiadas.
- Accuracy: nunca adivinar APIs/versiones/flags/SHAs/paquetes — leer código o docs primero.
- Prefer editar archivo existente sobre crear nuevo.

---

## Obsidian Mind Vault — Segundo cerebro compartido

Vault path: `C:\Users\Administrator\Documents\obsidian-mind\`

### Mapa

- `brain/Gotchas.md` — trampas, bugs sutiles, comportamientos no obvios.
- `brain/Patterns.md` — patrones reusables (>2 usos).
- `brain/Key Decisions.md` — decisiones irreversibles o costosas de revertir.
- `brain/North Star.md` — visión y dirección.
- `brain/Skills.md` — capacidades del agente.
- `brain/Memories.md` — recuerdos cross-proyecto.
- `reference/EKS Architecture.md` — snapshot estructural de este proyecto.
- `work/active/` — features en curso.
- `work/archive/` — features cerrados.
- `work/incidents/` — postmortems.

### Protocolo inicio sesión

1. Leer `brain/Gotchas.md` filtrando por header `## EKS — *`.
2. Leer `brain/Key Decisions.md` si toca arquitectura/IPC/schema/packaging.
3. Leer `work/active/<feature>.md` si feature continúa.

### Protocolo cierre sesión

APPEND (nunca sobrescribir):

- Trampas nuevas → `brain/Gotchas.md` bajo `## EKS — <tema>`.
- Decisiones irreversibles → `brain/Key Decisions.md`.
- Patrones usados >2 veces → `brain/Patterns.md`.
- Features abiertos → `work/active/EKS - <feature>.md`.
- Cambios estructurales (módulo nuevo, schema, IPC) → update `reference/EKS Architecture.md`.

### Formato

Caveman comprimido: bullets/líneas, sin artículos, `X → Y` para causalidad, abreviaciones (DB/IPC/fn/impl/req), errores exactos en backticks.

### Reglas

- APPEND, no sobrescribir.
- Header `## EKS — <tema>` separa contextos cross-proyecto.
- Verificar antes de citar — vault puede estar stale.
- No duplicar bitácora del proyecto. Vault = patrones cross-sesión; bitácora = log cronológico local.
- Paths con espacios entre comillas dobles.
