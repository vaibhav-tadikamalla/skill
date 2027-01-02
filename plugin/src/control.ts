// The one command: /thrifty:control [status | auto | standard | small | on [part] | off [part] | undo]
import { active, config, lastEvents, PARTS, save, saved, wipe, type Config, type Part, type Profile } from './config.ts'

const NAMES: Record<Part, string> = {
  cheap: 'cheap   Haiku does the work, Sonnet checks it; risky work stays with your model (standard profile only)',
  lean: 'lean    short rules that make work cheaper (standard profile only)',
  plan: 'plan    plan and check before "done" (small profile only)',
  map: 'map     shows Claude the code you ask about (git projects with 400+ source files)',
  memory: 'memory  one sentence: save your corrections and rules',
}
const NEVER: Record<Profile, Part[]> = { standard: ['plan'], small: ['lean', 'cheap'] }
const HELP = 'Use: status | auto | standard | small | on [part] | off [part] | undo. Parts: cheap, lean, plan, map, memory.'
const NEXT = 'It counts from your next chat (or after /clear).'

function status(c: Config): string {
  const how = c.profile === 'auto' ? 'auto: Haiku gets SMALL, every other model STANDARD' : `${c.profile.toUpperCase()}, chosen by you`
  const s = saved(), byEnv = JSON.stringify(s) !== JSON.stringify(c)
  const events = lastEvents(8).map(e => `  ${String(e.t ?? '').slice(0, 16).replace('T', ' ')}  ${e.event}: ${[e.profile && `profile ${e.profile}`, e.why, e.parts?.length && `sent ${e.parts.join(' + ')}`, e.chars !== undefined && `${e.chars} characters`, e.ms !== undefined && `${e.ms} ms`, e.message].filter(Boolean).join(', ')}`)
  return [
    `thrifty is ${c.enabled ? 'ON' : 'OFF'}. Profile: ${how}.${byEnv ? ' (A THRIFTY... environment variable changes your saved choice.)' : ''}`,
    'Parts (first column: standard profile, second: small profile):',
    ...PARTS.map(p => `  ${(['standard', 'small'] as Profile[]).map(f => NEVER[f].includes(p) ? ' - ' : active(c, f, p) ? 'on ' : 'off').join(' ')} ${NAMES[p]}`),
    'What ran last (kept only on this computer; times in UTC):', ...(events.length ? events : ['  nothing yet']), HELP,
  ].join('\n')
}

export function control(args: string[]): string {
  const [cmd = 'status', what] = args.join(' ').toLowerCase().trim().split(/\s+/).filter(Boolean)
  const c = saved(), part = PARTS.find(p => p === what)
  if (cmd === 'status') return status(config())
  if (cmd === 'auto' || cmd === 'standard' || cmd === 'small') { save({ ...c, enabled: true, profile: cmd }); return `Profile: ${cmd}. ${NEXT}` }
  if ((cmd === 'on' || cmd === 'off') && (!what || part)) {
    if (!part) { save({ ...c, enabled: cmd === 'on' }); return `thrifty is ${cmd}. ${cmd === 'on' ? NEXT : 'Rules already in this chat stay until /clear.'}` }
    const without = (l: Part[]) => l.filter(p => p !== part)
    save({ ...c, on: cmd === 'on' ? [...without(c.on), part] : without(c.on), off: cmd === 'off' ? [...without(c.off), part] : without(c.off) })
    return `${part} is ${cmd}. ${NEXT}`
  }
  if (cmd === 'undo') {
    const n = wipe()
    save({ enabled: false, profile: 'auto', on: [], off: [] })
    return `Undone: ${n} files deleted (choices, code index, log) and thrifty is switched off. It never changed your projects or your Claude settings.\nTo remove it fully: /plugin uninstall thrifty@thrifty\nTo use it again: /thrifty:control on`
  }
  return `I do not know "${args.join(' ').slice(0, 60)}". ${HELP}`
}
