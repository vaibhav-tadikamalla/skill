// hippo-memory as a side of the comparison, allowed by the user for this only. Its hooks were read before they ran.
// Every start of the `hippo` program is sent into a closed room: no network, own process list, /root /home /run hidden,
// everything read-only except this run's throwaway folder, and an empty environment. HIPPO_BUILD names a folder outside the
// repository with the pinned source compiled by tsc only (no install or build script) and its Claude Code plugin.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crowdTexts } from '../crowd.ts';

const SECRET = /TOKEN(?!_FILE)|SECRET|PASSWORD|PASSWD|KEY|CREDENTIAL|^AWS_|^CLOUDSDK|^GOOGLE|^GIT_|^GH_|GITHUB|^DOCKER|MESSAGING|EMAIL|_UUID/;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const quoted = (s: string) => `'${s}'`;

export async function openHippo(base: string, app: string, config: string, env: NodeJS.ProcessEnv, crowd: boolean) {
  const build = process.env.HIPPO_BUILD;
  if (!build) throw new Error('HIPPO_BUILD is not set');
  const [home, bin, temp] = ['h', 'bin', 't'].map((d) => join(base, d));
  for (const d of [home, bin, temp]) mkdirSync(d);
  const room = `mount --make-rprivate / && mount --bind ${base} ${base} && for d in /root /home /run; do mount -t tmpfs -o size=1m tmpfs $d || exit 1; done; ` +
    `mount -o remount,ro,bind / && touch ${temp}/ready && exec sleep 3000`;
  const holder = spawn('unshare', ['--net', '--mount', '--pid', '--fork', '--kill-child', '--mount-proc', 'sh', '-c', room], { stdio: 'ignore' });
  let pid = '';
  for (let i = 0; i < 50 && !pid; i++) {
    await wait(100);
    try {
      execFileSync('test', ['-f', join(temp, 'ready')]);
      pid = execFileSync('pgrep', ['-P', String(holder.pid)], { encoding: 'utf8' }).trim();
    } catch { /* not ready yet */ }
  }
  if (!pid) { holder.kill('SIGKILL'); throw new Error('the closed room did not open'); }
  const enter = `nsenter -t ${pid} -n -m -p env -i PATH=/opt/node22/bin:/usr/bin:/bin HOME=${quoted(home)} TMPDIR=${quoted(temp)} CLAUDE_CONFIG_DIR=${quoted(config)} ` +
    // Its own switch for test runs: otherwise it skips what a script typed as the user.
    'HIPPO_CAPTURE_SCRIPTED=1 HIPPO_SKIP_AUTO_INTEGRATIONS=1';
  const start = `sh -c 'cd "$1" && shift && exec node --disable-warning=ExperimentalWarning ${join(build, 'dist/cli.js')} "$@"' hippo "$PWD" "$@"`;
  writeFileSync(join(bin, 'hippo'), `#!/bin/sh\nexec ${enter} ${start}\n`, { mode: 0o755 });
  const hippo = (...args: string[]) => execFileSync(join(bin, 'hippo'), args, { cwd: app, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  hippo('init', '--no-hooks', '--no-schedule', '--no-learn', '--no-embeddings');
  if (crowd) for (const text of crowdTexts) hippo('remember', text);
  const safe = Object.fromEntries(Object.entries(env).filter(([name]) => !SECRET.test(name)));
  return {
    env: { ...safe, HOME: home, PATH: `${bin}:${env.PATH}` } as NodeJS.ProcessEnv,
    args: ['--plugin-dir', join(build, 'claude-code-plugin')],
    tools: ',mcp__plugin_hippo-memory_hippo-memory',
    /** Its background workers save after the chat ends, so the next chat waits for them. */
    settle: async () => {
      for (let i = 0; i < 120; i++) {
        const busy = execFileSync('nsenter', ['-t', pid, '-p', '-m', 'ps', '-eo', 'stat=,comm='], { encoding: 'utf8' })
          .split('\n').filter((l) => /\bnode|MainThread/.test(l) && !l.trim().startsWith('Z'));
        if (busy.length === 0) return;
        await wait(500);
      }
      console.log('hippo: a background worker was still busy after 60 s');
    },
    memories: () => hippo('export'),
    close: () => holder.kill('SIGKILL'),
  };
}
