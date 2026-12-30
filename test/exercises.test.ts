import { readFileSync } from 'fs'
import { describe, expect, test, vi } from 'vitest'

// The real IPC handlers run; only Electron itself is replaced.
const { handlers } = vi.hoisted(() => ({ handlers: {} as Record<string, (...args: any[]) => any> }))
vi.mock('electron', () => ({
  app: {},
  ipcMain: { handle: (name: string, fn: (...args: any[]) => any) => { handlers[name] = fn } },
}))
vi.mock('@electron-toolkit/utils', () => ({ is: { dev: true } }))

import { registerGrammarHandlers } from '../electron/main/ipc/grammar'
import { registerProgrammingHandlers } from '../electron/main/ipc/programming'

registerGrammarHandlers()
registerProgrammingHandlers()
const call = (name: string, ...args: unknown[]) => handlers[name](null, ...args)

const LANGS = ['go', 'python', 'rust', 'typescript', 'java', 'c', 'cpp']
const screen = readFileSync('src/modules/programming/ProgrammingModule.tsx', 'utf-8')
const screenIds = (lang: string) =>
  [...screen.matchAll(/\{ id: '([a-z-]+-\d+)', title:/g)].map((m) => m[1])
    .filter((id) => id.startsWith({ python: 'py', typescript: 'ts' }[lang] ?? `${lang}-`))

// Exercises whose content is still wrong. The list is exact: it fails when a new
// one appears and also when one is fixed and not removed from here.
const KNOWN_CONTENT_ERRORS = [
  'c-basics-008: starter accepted',
  'cpp-basics-009: starter accepted',
  'go-algorithms-014: starter accepted',
  'go-algorithms-017: starter accepted',
  'java-algorithms-008: starter accepted',
  'java-algorithms-009: starter accepted',
  'java-algorithms-010: solution rejected',
  'java-algorithms-011: solution rejected',
  'java-algorithms-012: solution rejected',
  'java-algorithms-013: solution rejected',
  'java-algorithms-014: solution rejected',
  'java-algorithms-015: solution rejected',
  'java-algorithms-016: solution rejected',
  'java-algorithms-017: solution rejected',
  'rust-algorithms-007: solution rejected',
  'rust-basics-008: solution rejected',
  'rust-basics-010: starter accepted',
  'ts-016: solution rejected',
  'ts-advanced-010: starter accepted',
  'ts-advanced-011: starter accepted',
  'ts-algorithms-007: solution rejected',
]

describe('programming', () => {
  test.each(LANGS)('every %s exercise listed can be opened', (lang) => {
    expect(call('prog:meta', lang).length).toBe(call('prog:list', lang).length)
    expect(call('prog:list', lang).length).toBeGreaterThan(0)
  })

  test('every exercise on the screen opens', () => {
    const ids = LANGS.flatMap((lang) => screenIds(lang).map((id) => [lang, id]))
    expect(ids.length).toBe([...screen.matchAll(/\{ id: '[^']+', title:/g)].length)
    const missing = ids.filter(([lang, id]) => {
      try { return call('prog:get', lang, id).id !== id } catch { return true }
    })
    expect(missing).toEqual([])
  })

  // Compiled languages are slow: CI sets EXERCISE_LANGS to check them all.
  const graded = (process.env.EXERCISE_LANGS ?? 'python').split(',')
  test.each(graded)('%s: the model solution passes and the starter code does not', (lang) => {
    const wrong: string[] = []
    const ids: string[] = []
    for (const path of call('prog:list', lang)) {
      const { id, solution, starterCode } = call('prog:get', lang, path)
      const submit = (code: string) => call('prog:submit', { exerciseId: id, language: lang, code })
      ids.push(id)
      if (!submit(solution).passed) wrong.push(`${id}: solution rejected`)
      if (submit(starterCode).passed) wrong.push(`${id}: starter accepted`)
    }
    expect(wrong.sort()).toEqual(KNOWN_CONTENT_ERRORS.filter((e) => ids.includes(e.split(':')[0])).sort())
  }, 900_000)
})

describe('grammar', () => {
  const ids: string[] = call('grammar:list').filter((path: string) => path.includes('/exercises/'))
  const solvedBy = (id: string, text: string) => call('grammar:validate', text, id).matchesSolution

  test('the untouched text never completes an exercise', () => {
    expect(ids.filter((id) => solvedBy(id, call('grammar:get', id).starterCode))).toEqual([])
  })

  test('the model answer always completes it, whatever the spacing', () => {
    expect(ids.filter((id) => !solvedBy(id, `  ${call('grammar:get', id).solution.replace(/ /g, '\n')} `))).toEqual([])
  })

  test('known mistakes are still explained', () => {
    const result = call('grammar:validate', 'She found an bug.', '001-articles-basic')
    expect(result.errors.map((e: any) => e.suggest)).toEqual(['a'])
  })
})
