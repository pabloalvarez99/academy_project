# EKS (Academy Project) — Bitácora

## 2026-05-03 — Setup workflow + Obsidian Vault integration

- Reescrito `CLAUDE.md` con stack real detectado (Electron + React + TS + sql.js + Zustand).
- Añadido ciclo de cierre obligatorio: bitácora → typecheck/build → commit → push → segunda pasada bitácora.
- Añadido bloque Obsidian Mind Vault con mapa, protocolo inicio/cierre, formato caveman.
- Añadido reglas CLI globales (no adivinar, prefer CLI directo, edits mínimos).
- Creados `bitacora.md`, `tasks/todo.md`, `tasks/lessons.md`.
- Creado `reference/EKS Architecture.md` en vault con snapshot inicial.
- Sin cambios a código fuente.
- Commit `39fea01`. Push OK → `origin/main`.
- Deploy: N/A (Electron desktop, no cloud target). Distribución vía `npm run package`.
