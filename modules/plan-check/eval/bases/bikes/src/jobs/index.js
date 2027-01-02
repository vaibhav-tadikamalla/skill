import { noShows } from './noShows.js';
import { thanks } from './thanks.js';

export const jobs = { noShows, thanks };

export const runJob = (db, name) => jobs[name](db);
