// Prints the brief of a variant. Older variants have {guides} and "web|" lines; those need the code of tag plan-check-v0.1.0.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
process.stdout.write(readFileSync(join(import.meta.dirname, 'brief.txt'), 'utf8').trim());
