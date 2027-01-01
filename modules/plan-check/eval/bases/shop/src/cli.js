// node src/cli.js jobs [file]   runs the night jobs on the data file
import { loadDb, saveDb } from './lib/store.js';
import { jobs, runJob } from './jobs/registry.js';

const [what, file = 'data.json'] = process.argv.slice(2);
if (what === 'jobs') {
  const db = loadDb(file);
  for (const name of Object.keys(jobs)) console.log(name, runJob(db, name));
  saveDb(db, file);
} else {
  console.error('usage: node src/cli.js jobs [file]');
  process.exitCode = 1;
}
