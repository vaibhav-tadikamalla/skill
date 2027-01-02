// The texts Claude gets at the start of a chat. Order is fixed, and the same choices always give the same bytes, so caching works.
// Every sentence here was measured. Changing one makes the numbers in the README worthless until it is measured again.
import { readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { active, type Config, type Part, type Profile } from './config.ts'

const ROOT = new URL('..', import.meta.url)
const file = (name: string) => readFileSync(new URL(`rules/${name}`, ROOT), 'utf8').trim()

export const MEMORY = 'When the user corrects your work or mentions a rule, decision or fact about this project, save it to your memory before you finish, even if they do not ask you to remember it.'

/** Haiku gets the small-model profile, everything else the standard one. Undefined when the name says neither. */
export const profileFor = (model: string | undefined): Profile | undefined => !model ? undefined : /haiku/i.test(model) ? 'small' : 'standard'

/** A shallow look for web pages, so that other projects do not pay for the web line. */
export function hasPages(dir: string, depth = 2): boolean {
  const subs: string[] = []
  try {
    for (const e of readdirSync(dir, { withFileTypes: true }).slice(0, 300)) {
      if (e.isFile() && /\.(html?|vue|svelte|jsx|tsx|astro)$/i.test(e.name)) return true
      if (e.isDirectory() && !e.name.startsWith('.') && !/^(node_modules|dist|build|vendor|target|venv)$/.test(e.name)) subs.push(join(dir, e.name))
    }
  } catch { return false }
  return depth > 0 && subs.slice(0, 40).some(d => hasPages(d, depth - 1))
}

/** The project's own guides, by name. Names come from the project, so only plain ones are passed on. CLAUDE.md is already loaded. */
export function docs(dir: string): string[] {
  const list = (sub: string) => {
    try { return readdirSync(join(dir, sub), { withFileTypes: true }).filter(e => e.isFile() && /^[\w.-]{1,40}\.(md|rst|adoc)$/i.test(e.name)).map(e => sub + e.name).sort() } catch { return [] }
  }
  return [...list(''), ...list('docs/')].filter(f => !/(^|\/)(claude|license|licence|changelog|code_of_conduct|security-policy)\b/i.test(f)).slice(0, 8)
}

/** plan-check 0.1.0, word for word. */
export function brief(webcheckPath: string, web: boolean, guides: string[] = []): string {
  return [
    'plan-check:',
    '- Tiny fix (a typo, a text, one value): edit, then answer. No plan, no test run; skip the rest of this list.',
    `- Otherwise read the project's docs and rules first${guides.length ? ` (here: ${guides.join(', ')}; open those that may bear on the task before you edit)` : ''}. Then note in 2-5 short lines what must be true at the end, including edge cases and every other place the change touches.`,
    '- If a fact only the user can know is missing and a wrong guess would matter, stop before editing and ask: at most 3 questions, each with a suggested default. Do not build a placeholder instead.',
    '- Bug: find the cause before fixing, then read the other code that uses the same part and look for the same fault there.',
    '- Add few, short tests, and prove those lines with one short run after the last edit. Do not repeat checks that passed. Never weaken a test. After 3 failed tries, stop and say what is still broken.',
    ...(!web ? [] : [`- Web page: node "${webcheckPath}" <file.html | localhost URL> lists its faults. Add --run '<script>' to test behaviour in it, instead of setting up a browser yourself.`]),
  ].join('\n')
}

/** The rules for a request: plan-check when the cheap model works, lean-output when the user's own model does. */
export const rulesFor = (cheap: boolean, c: Config, cwd: string): string =>
  cheap ? `${brief(new URL('dist/webcheck.js', ROOT).pathname, hasPages(cwd), docs(cwd))}\n${file('quick.md')}` : active(c, 'standard', 'lean') ? file('lean.md') : ''
export const reviewRules = () => file('review.md')

/** False when the user switched Claude Code's own memory off: then the memory sentence would ask for something impossible. */
export function memoryOn(cwd: string): boolean {
  const env = process.env.CLAUDE_CODE_DISABLE_AUTO_MEMORY
  if (env && !/^(0|false)$/i.test(env)) return false
  const home = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')
  let on = true
  for (const f of [join(home, 'settings.json'), join(cwd, '.claude/settings.json'), join(cwd, '.claude/settings.local.json')])
    try { const v = JSON.parse(readFileSync(f, 'utf8')).autoMemoryEnabled; if (typeof v === 'boolean') on = v } catch { /* no such file */ }
  return on
}

/** Everything for the start of a chat, in this order: lean-output or plan-check, then memory. The map speaks with each request instead. */
export function startText(profile: Profile, c: Config, cwd: string): { text: string; parts: string[] } {
  const on = (p: Part) => active(c, profile, p)
  const out: [string, string][] = []
  if (profile === 'standard') {
    // With the cheap part the mod sends the rules with the first request, because only then it knows who will work.
    if (on('lean') && !on('cheap')) out.push(['lean', file('lean.md')])
  } else {
    if (on('plan')) out.push(['plan', brief(new URL('dist/webcheck.js', ROOT).pathname, hasPages(cwd), docs(cwd))])
  }
  if (on('memory') && memoryOn(cwd)) out.push(['memory', MEMORY])
  return { text: out.map(x => x[1]).filter(Boolean).join('\n\n'), parts: out.filter(x => x[1]).map(x => x[0]) }
}
