// The one command: /thrifty:control [status | auto | standard | small | on [part] | off [part] | undo]
import { config, lastEvents, PARTS, save, saved, wipe, type Config, type Part } from './config.ts'

const NAMES: Record<Part, string> = {
  lean: 'lean    short rules that make work cheaper (standard profile only)',
  plan: 'plan    plan and check before "done" (small profile only)',
  map: 'map     shows Claude the code you ask about (projects with 400+ source files)',
  memory: 'memory  one sentence: save your corrections and rules',
}
const HELP = 'Use: status | auto | standard | small | on [part] | off [part] | undo. Parts: lean, plan, map, memory.'
const NEXT = 'It counts from your next chat (or after /clear).'

function status(c: Config): string {
  const how = c.profile === 'auto' ? 'auto: Haiku gets SMALL, every other model STANDARD' : `${c.profile.toUpperCase()}, chosen by you`
  const s = saved(), byEnv = JSON.stringify(s) !== JSON.stringify(c)
  const events = lastEvents(8).map(e => `  ${String(e.t ?? '').slice(0, 16).replace('T', ' ')}  ${e.event}: ${[e.profile && `profile ${e.profile}`, e.why, e.parts?.length && `sent ${e.parts.join(' + ')}`, e.chars !== undefined && `${e.chars} characters`, e.ms !== undefined && `${e.ms} ms`, e.message].filter(Boolean).join(', ')}`)
  return [
    `thrifty is ${c.enabled ? 'ON' : 'OFF'}. Profile: ${how}.${byEnv ? ' (A THRIFTY... environment variable changes your saved choice.)' : ''}`,
    ...PARTS.map(p => `  ${c.off.includes(p) ? 'off' : 'on '} ${NAMES[p]}`),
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
    save({ ...c, off: cmd === 'off' ? [...new Set([...c.off, part])] : c.off.filter(p => p !== part) })
    return `${part} is ${cmd}. ${NEXT}`
  }
  if (cmd === 'undo') {
    const n = wipe()
    save({ enabled: false, profile: 'auto', off: [] })
    return `Undone: ${n} files deleted (choices, code index, log) and thrifty is switched off. It never changed your projects or your Claude settings.\nTo remove it fully: /plugin uninstall thrifty@thrifty\nTo use it again: /thrifty:control on`
  }
  return `I do not know "${args.join(' ').slice(0, 60)}". ${HELP}`
}
