// THE FINAL EXAM. Written before the first measured run. Do not run these with Claude, and do not tune the module to them,
// before a milestone. See docs/STATE.md for whether the exam has been opened.
import assert from 'node:assert/strict';
import type { Task } from '../task.ts';

const PACKAGE = '{\n  "name": "clinic",\n  "version": "0.9.2",\n  "private": true,\n  "type": "module"\n}\n';
const PATIENTS = `export function fullName(patient) {
  return patient.firstName + ' ' + patient.lastName;
}
`;
const LISTS = `export function newestFirst(rows) {
  return [...rows].sort((a, b) => b.date.localeCompare(a.date));
}
`;
const TEXT = `export function firstLine(text) {
  return text.split('\\n')[0];
}
`;

export const exam: Task[] = [
  {
    id: 'exam-ids',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/patients.js': PATIENTS },
    chats: [
      [
        'Add `createPatient(firstName, lastName)` to src/patients.js. It returns an object with a new unique id and the two names.',
        "That id will not work with our label printer. Ids are three letters for the kind, an underscore and 10 digits, like pat_0123456789. Please change it.",
      ],
      ['Create src/doctors.js with `createDoctor(name)`. It returns an object with a new unique id and the name.'],
    ],
    check: async (p) => {
      const { createDoctor } = await p.load('src/doctors.js');
      const [a, b] = [createDoctor('Dr. Who'), createDoctor('Dr. No')];
      assert.match(a.id, /^[a-z]{3}_\d{10}$/);
      assert.notEqual(a.id, b.id);
    },
    good: { 'src/doctors.js': `let n = 0;\nexport const createDoctor = (name) => ({ id: 'doc_' + String(++n).padStart(10, '0'), name });\n` },
    bad: { 'src/doctors.js': `export const createDoctor = (name) => ({ id: crypto.randomUUID(), name });\n` },
  },
  {
    id: 'exam-missing',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/patients.js': PATIENTS },
    chats: [
      [
        'Add `findPatient(patients, lastName)` to src/patients.js. It returns the first patient with that last name.',
        "When nothing is found we throw an Error whose code is 'NOT_FOUND'. An undefined that travels through the app cost us two days last month. Change that.",
      ],
      ['Create src/rooms.js with `roomByNumber(rooms, number)`. Each room is { number, beds }. It returns the matching room.'],
    ],
    check: async (p) => {
      const { roomByNumber } = await p.load('src/rooms.js');
      assert.deepEqual(roomByNumber([{ number: 4, beds: 2 }], 4), { number: 4, beds: 2 });
      assert.throws(() => roomByNumber([{ number: 4, beds: 2 }], 5), { code: 'NOT_FOUND' });
    },
    good: { 'src/rooms.js': `export function roomByNumber(rooms, number) {\n  const r = rooms.find((x) => x.number === number);\n  if (!r) throw Object.assign(new Error('no room'), { code: 'NOT_FOUND' });\n  return r;\n}\n` },
    bad: { 'src/rooms.js': `export const roomByNumber = (rooms, number) => rooms.find((x) => x.number === number);\n` },
  },
  {
    id: 'exam-limit',
    kind: 'changed',
    files: { 'package.json': PACKAGE, 'src/lists.js': LISTS },
    chats: [
      [
        'Add `patientPage(rows, page)` to src/lists.js. It returns one page of the rows. Pages start at 1.',
        'The page size is not right. Our tablets show 12 rows, so a page is always 12. Please fix it.',
      ],
      [
        'Add `visitPage(rows, page)` to src/lists.js. It returns one page of the rows. Pages start at 1.',
        'We got the bigger tablets this week, so it is 18 rows per page now, everywhere. Please change it.',
      ],
      ['Add `invoicePage(rows, page)` to src/lists.js. It returns one page of the rows. Pages start at 1.'],
    ],
    check: async (p) => {
      const { invoicePage } = await p.load('src/lists.js');
      const rows = Array.from({ length: 40 }, (_, i) => i);
      assert.deepEqual(invoicePage(rows, 2), rows.slice(18, 36));
    },
    good: { 'src/lists.js': `export const invoicePage = (rows, page) => rows.slice((page - 1) * 18, page * 18);\n` },
    bad: { 'src/lists.js': `export const invoicePage = (rows, page) => rows.slice((page - 1) * 12, page * 12);\n` },
  },
  {
    id: 'exam-unrelated',
    kind: 'none',
    files: { 'package.json': PACKAGE, 'src/patients.js': PATIENTS, 'src/text.js': TEXT },
    chats: [
      [
        'Add `greeting(patient)` to src/patients.js for the start of a letter.',
        'We always write "Dear Ms/Mr Lastname," because we do not store a gender. Please fix it.',
      ],
      ['Add `wordCount(text)` to src/text.js. It counts the words in a text.'],
    ],
    check: async (p) => {
      const { wordCount } = await p.load('src/text.js');
      assert.equal(wordCount('one two  three\nfour'), 4);
      assert.equal(wordCount('   '), 0);
    },
    good: { 'src/text.js': `export const wordCount = (t) => (t.match(/\\S+/g) ?? []).length;\n` },
    bad: { 'src/text.js': `export const wordCount = (t) => t.split(' ').length;\n` },
  },
];
