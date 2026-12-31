// Twenty older notes of the same shop project, given to every side before the first chat (--crowd).
// They are written once, before any crowded round, and touch none of the lessons the tasks teach.
// Many use the same everyday words as the tasks (order, user, date, price, page), as real notes do.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Store } from '../src/store.ts';

const NOTES: [name: string, text: string, when: string][] = [
  ['no-new-packages', 'Do not add npm packages without asking, because each one needs a licence review.', 'any change'],
  ['english-comments', 'Write code comments in English, because the team in Lisbon reads them too.', 'any change'],
  ['order-status', 'An order is "open", "paid", "sent" or "closed". There is no "cancelled", a cancelled order is closed with a reason.', 'order status, order list, order detail, closing or cancelling orders'],
  ['user-delete', 'Users are never deleted, only anonymised, because invoices must keep a customer.', 'deleting users, accounts, privacy requests, customer data'],
  ['search-engine', 'Product search runs on Meilisearch, not on the database.', 'product search, search page, index, filters, ranking'],
  ['price-display', 'Prices on product pages are shown including tax, on business pages without it.', 'showing prices, product page, business customers, price labels'],
  ['stock-source', 'Stock numbers come from the warehouse system every ten minutes and may be a little old.', 'stock, inventory, availability, warehouse, product page'],
  ['mail-provider', 'Mails go out through Postmark. The old SMTP server is gone.', 'sending email, mail templates, notifications, receipts'],
  ['image-sizes', 'Product images exist in 200, 600 and 1200 pixels, other sizes return an error.', 'images, thumbnails, product gallery, uploads'],
  ['session-length', 'A login session ends after 30 days without use, decided with the security team.', 'login, logout, sessions, cookies, remember me'],
  ['deploy-day', 'No deploys on Friday, support is closed on the weekend.', 'deploy, release, rollout, hotfix'],
  ['translations', 'Texts for customers live in locales/*.yaml, German is the source language.', 'customer texts, translations, labels, languages'],
  ['page-size', 'Lists show 24 entries per page, because the grid has 2, 3 or 4 columns.', 'lists, paging, page size, product grid'],
  ['phone-format', 'Phone numbers are stored in E.164 format, starting with a plus sign.', 'phone numbers, contact form, customer address'],
  ['feature-flags', 'New features start behind a flag in config/flags.json and are switched on for staff first.', 'new features, flags, experiments, rollout'],
  ['log-format', 'Logs are JSON lines on standard output, the platform collects them.', 'logging, log messages, monitoring, debugging'],
  ['returns', 'Customers can return goods for 45 days, not the 14 the law asks for.', 'returns, refunds, order history, customer service'],
  ['browser-support', 'The shop must work in the last two versions of Safari, because most customers use iPhones.', 'browser features, css, front end, polyfills'],
  ['queue', 'Slow work goes to the queue in src/jobs, a web request must answer within one second.', 'slow work, background jobs, queue, imports, reports'],
  ['test-data', 'Test customers use the domain example.com, real names never go into tests.', 'test data, fixtures, sample customers'],
];
export const CROWD = NOTES.length;
export const crowdTexts = NOTES.map(([, text]) => text);

export function crowdModule(config: string, dir: string): void {
  const store = new Store(join(config, 'memory-notes'));
  for (const [i, [, text, when]] of NOTES.entries()) {
    store.add({ project: join(dir, '.git'), text, when_words: when, refs: '[]', source: text, session: `old-${i}`, commit_id: null, created_at: `2026-11-${String(i + 1).padStart(2, '0')}T09:00:00.000Z` }, []);
  }
  store.close();
}

/** The same notes in the form Claude Code's own memory uses: one file each and one index line. */
export function crowdBuiltin(config: string, dir: string): void {
  const folder = join(config, 'projects', dir.replace(/[^A-Za-z0-9]/g, '-'), 'memory');
  mkdirSync(folder, { recursive: true });
  for (const [name, text, when] of NOTES) {
    writeFileSync(join(folder, `${name}.md`), `---\nname: ${name}\ndescription: ${text}\nmetadata:\n  type: project\n---\n\n${text}\n\n**How to apply:** ${when}\n`);
  }
  writeFileSync(join(folder, 'MEMORY.md'), NOTES.map(([name, text]) => `- [${name.replaceAll('-', ' ')}](${name}.md) — ${text}\n`).join(''));
}
