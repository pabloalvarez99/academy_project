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
    const wrong: unknown[] = []
    for (const path of call('prog:list', lang)) {
      const { id, solution, starterCode } = call('prog:get', lang, path)
      const submit = (code: string) => call('prog:submit', { exerciseId: id, language: lang, code })
      const solved = submit(solution)
      if (!solved.passed) wrong.push([id, 'solution rejected', solved.error ?? solved.testResults.find((t: any) => !t.passed)])
      if (submit(starterCode).passed) wrong.push([id, 'starter accepted'])
    }
    expect(wrong).toEqual([])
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
