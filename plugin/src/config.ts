// What the user chose, and small state files. Everything lives in the plugin's own data folder; uninstalling removes it.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const PARTS = ['lean', 'plan', 'map', 'memory'] as const
export type Part = typeof PARTS[number]
export type Profile = 'standard' | 'small'
export interface Config { enabled: boolean; profile: 'auto' | Profile; off: Part[] }

export const dataDir = () => process.env.THRIFTY_DATA || process.env.CLAUDE_PLUGIN_DATA || join(homedir(), '.cache', 'thrifty')
const file = (name: string) => join(dataDir(), name)

const isPart = (x: unknown): x is Part => PARTS.includes(x as Part)
const profileOf = (x: unknown): Config['profile'] => x === 'standard' || x === 'small' ? x : 'auto'

/** The saved choice. A missing or damaged file means the defaults. */
export function saved(): Config {
  let c: any = {}
  try { c = JSON.parse(readFileSync(file('config.json'), 'utf8')) ?? {} } catch { /* defaults */ }
  return { enabled: c.enabled !== false, profile: profileOf(c.profile), off: Array.isArray(c.off) ? c.off.filter(isPart) : [] }
}

/** The saved choice, with THRIFTY=off, THRIFTY_PROFILE and THRIFTY_OFF=map,memory on top. */
export function config(): Config {
  const c = saved(), env = process.env
  return {
    enabled: c.enabled && !/^(off|0|false)$/i.test(env.THRIFTY ?? ''),
    profile: env.THRIFTY_PROFILE ? profileOf(env.THRIFTY_PROFILE.toLowerCase()) : c.profile,
    off: [...new Set([...c.off, ...(env.THRIFTY_OFF ?? '').split(',').map(s => s.trim().toLowerCase()).filter(isPart)])],
  }
}

function write(path: string, text: string) {
  mkdirSync(dataDir(), { recursive: true, mode: 0o700 })
  const tmp = `${path}.${process.pid}.tmp`
  writeFileSync(tmp, text, { mode: 0o600 })
  renameSync(tmp, path)
}
export const save = (c: Config) => write(file('config.json'), JSON.stringify(c) + '\n')

// Claude Code leaves the model out of the start event after /clear. The hooks of one window share a parent process, and
// every window begins with a start event that writes this file anew, so it can not belong to another window.
const modelFile = () => file(`model-${process.ppid}.json`)
export const rememberModel = (model: string) => { try { write(modelFile(), JSON.stringify({ model })) } catch { /* only a convenience */ } }
export const rememberedModel = (): string | undefined => { try { return String(JSON.parse(readFileSync(modelFile(), 'utf8')).model) } catch { return undefined } }
export function forgetModel() {
  try { rmSync(modelFile(), { force: true }); for (const f of readdirSync(dataDir())) if (/^model-\d+\.json$/.test(f) && statSync(file(f)).mtimeMs < Date.now() - 7 * 864e5) rmSync(file(f), { force: true }) } catch { /* nothing there */ }
}

/** One line per event in a local file, for `status`. Prompts and code are never written here. */
export function log(event: string, data: Record<string, unknown> = {}) {
  try {
    mkdirSync(dataDir(), { recursive: true, mode: 0o700 })
    const f = file('log.jsonl')
    if (existsSync(f) && statSync(f).size > 512 * 1024) renameSync(f, file('log.old.jsonl'))
    appendFileSync(f, JSON.stringify({ t: new Date().toISOString(), event, ...data }) + '\n', { mode: 0o600 })
  } catch { /* the log is optional */ }
}
export function lastEvents(n: number): any[] {
  try { return readFileSync(file('log.jsonl'), 'utf8').trim().split('\n').slice(-n).map(l => { try { return JSON.parse(l) } catch { return {} } }) } catch { return [] }
}

/** Deletes only files this plugin makes. */
export function wipe(keep: RegExp = /$^/) {
  const ours = /^(config\.json|model-\d+\.json|log(\.old)?\.jsonl|[0-9a-f]{16}\.(lock|db(-wal|-shm|-journal)?)|.*\.\d+\.tmp)$/
  let names: string[] = []
  try { names = readdirSync(dataDir()) } catch { return 0 }
  const mine = names.filter(f => ours.test(f) && !keep.test(f))
  for (const f of mine) rmSync(file(f), { recursive: true, force: true })
  return mine.length
}
