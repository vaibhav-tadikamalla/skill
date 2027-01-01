import { anonymiseOld } from './anonymiseOld.js';
import { autoCancel } from './autoCancel.js';
import { reminders } from './reminders.js';

/** Started every night, in this order. */
export const jobs = { reminders, autoCancel, anonymise: anonymiseOld };

export function runJob(db, name) {
  const job = jobs[name];
  if (!job) throw new Error(`No job ${name}`);
  return job(db);
}
