// Prints brief.txt with {guides} filled in. A line that starts with "web|" is only for projects with pages.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { docs, hasPages } from './brief.js';
const cwd = process.cwd(), guides = docs(cwd), web = hasPages(cwd);
process.stdout.write(readFileSync(join(import.meta.dirname, 'brief.txt'), 'utf8').trim().split('\n')
  .filter(l => web || !l.startsWith('web|')).map(l => l.replace(/^web\|/, '').replace('{guides}', guides.length ? ` (${guides.join(', ')})` : '').replace('{webcheck}', join(import.meta.dirname, 'webcheck.js'))).join('\n'));
