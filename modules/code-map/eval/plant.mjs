// Puts a fault into a project copy. A task's plant.mjs exports
//   edits: [file, good text, faulty text]   each entry is one place the fix must reach
//   drop:  [file, name]                     tests that would show the fault; removed, and used again by the hidden check
//   cut:   [file, text]                     other text that goes with such a test
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const change = (dir, file, f) => { const p = join(dir, file), a = readFileSync(p, 'utf8'), b = f(a); if (a === b) throw new Error('nothing to change in ' + file); writeFileSync(p, b) }

export function plant(dir, { edits = [], drop = [], cut = [] }, undo = false) {
  for (const [file, good, bad] of edits) {
    const [from, to] = undo ? [bad, good] : [good, bad]
    change(dir, file, s => { if (s.split(from).length !== 2) throw new Error(`${file}: text found ${s.split(from).length - 1} times: ${from.slice(0, 80)}`); return s.replace(from, () => to) })
  }
  for (const [file, text] of cut) change(dir, file, s => s.replace(text, ''))
  for (const [file, name] of drop) change(dir, file, s => {
    const lines = s.split('\n'), i = lines.findIndex(l => l.includes(name)), pad = lines[i]?.match(/^\s*/)[0].length
    if (i < 0) throw new Error(`no test ${name} in ${file}`)
    let j = i + 1
    if (file.endsWith('.py')) while (j < lines.length && (!lines[j].trim() || lines[j].match(/^\s*/)[0].length > pad)) j++
    else { while (lines[j].match(/^\s*/)[0].length > pad || !lines[j].trim()) j++; j++ }
    lines.splice(i, j - i)
    return lines.join('\n')
  })
}

/** The last commit becomes the faulty state, with its message and dates kept. */
export function commit(dir, sh) {
  const date = sh('git', ['log', '-1', '--format=%cI'], { cwd: dir }).trim()
  sh('git', ['-c', 'user.name=dev', '-c', 'user.email=dev@example.com', 'commit', '-qa', '--amend', '--no-edit', '--no-verify'], { cwd: dir, env: { ...process.env, GIT_COMMITTER_DATE: date } })
}
