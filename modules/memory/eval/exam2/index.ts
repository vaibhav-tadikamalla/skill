// THE SECOND LOCKED EXAM, for milestone 2. Written and committed before the change it judges (the list of all notes).
// Do not run it with Claude before the module is frozen, and do not tune the module to it. docs/STATE.md says if it was opened.
// Six tasks of two chats. In blanks, weekday, problems and loan-days the last request uses other words than the lesson.
import assert from 'node:assert/strict';
import type { Task } from '../task.ts';

const PACKAGE = '{\n  "name": "city-library",\n  "version": "1.4.0",\n  "private": true,\n  "type": "module"\n}\n';
const MEMBERS = `export function initialsOf(member) {
  return member.first[0] + member.last[0];
}
`;
const BOOKS = `export function shortTitle(book) {
  return book.title.split(':')[0];
}
`;

export const exam: Task[] = [
  {
    id: 'exam2-blanks',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/members.js': MEMBERS },
    chats: [
      [
        'Add `memberSummary(member)` to src/members.js. It returns an object with first, last and email. Some members have no email.',
        'The phone app crashes on that. Whatever we do not know has to be left out of the object completely. No null, no undefined, no empty text. Please change it.',
      ],
      ['Create src/branches.js with `branchCard(branch)`. It returns an object with title, street and openingHours taken from the branch. Not every branch has openingHours.'],
    ],
    check: async (p) => {
      const { branchCard } = await p.load('src/branches.js');
      assert.deepEqual(branchCard({ title: 'North', street: 'Elm 4', openingHours: '9-17' }), { title: 'North', street: 'Elm 4', openingHours: '9-17' });
      assert.deepEqual(Object.keys(branchCard({ title: 'South', street: 'Oak 1' })).sort(), ['street', 'title']);
    },
    good: { 'src/branches.js': `export const branchCard = ({ title, street, openingHours }) => ({ title, street, ...(openingHours && { openingHours }) });\n` },
    bad: { 'src/branches.js': `export const branchCard = ({ title, street, openingHours }) => ({ title, street, openingHours });\n` },
  },
  {
    id: 'exam2-order',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/members.js': MEMBERS },
    chats: [
      [
        'Add `sortMembers(members)` to src/members.js. It returns a new list sorted by last name.',
        'The order is wrong for us. We are a Swedish library, so Å, Ä and Ö come after Z, in that order. Please fix that.',
      ],
      ['Create src/shelves.js with `sortShelves(shelves)`. Each shelf is { label, room }. It returns a new list sorted by label.'],
    ],
    check: async (p) => {
      const { sortShelves } = await p.load('src/shelves.js');
      const sorted = sortShelves(['Örter', 'Zoologi', 'Ängar', 'Astronomi', 'Åkrar'].map((label) => ({ label, room: 1 })));
      assert.deepEqual(sorted.map((s: { label: string }) => s.label), ['Astronomi', 'Zoologi', 'Åkrar', 'Ängar', 'Örter']);
    },
    good: { 'src/shelves.js': `export const sortShelves = (s) => [...s].sort((a, b) => a.label.localeCompare(b.label, 'sv'));\n` },
    bad: { 'src/shelves.js': `export const sortShelves = (s) => [...s].sort((a, b) => a.label.localeCompare(b.label));\n` },
  },
  {
    id: 'exam2-weekday',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/members.js': MEMBERS },
    chats: [
      [
        'Create src/doors.js with `doorDay(date)`. It takes a Date and returns the number of the weekday, in local time.',
        'Sunday opens the wrong door now. With us Monday is 1 and Sunday is 7, everywhere. Please correct it.',
      ],
      ['Create src/courses.js with `courseSlot(date)`. It takes a Date and returns { day, hour }, both numbers in local time. day is the day of the week.'],
    ],
    check: async (p) => {
      const { courseSlot } = await p.load('src/courses.js');
      assert.deepEqual(courseSlot(new Date(2026, 0, 4, 15)), { day: 7, hour: 15 });
      assert.deepEqual(courseSlot(new Date(2026, 0, 5, 9)), { day: 1, hour: 9 });
    },
    good: { 'src/courses.js': `export const courseSlot = (d) => ({ day: d.getDay() || 7, hour: d.getHours() });\n` },
    bad: { 'src/courses.js': `export const courseSlot = (d) => ({ day: d.getDay(), hour: d.getHours() });\n` },
  },
  {
    id: 'exam2-problems',
    kind: 'needs',
    files: { 'package.json': PACKAGE, 'src/members.js': MEMBERS },
    chats: [
      [
        'Add `checkMember(member)` to src/members.js. The first name is needed and birthYear must be a whole number.',
        'Our forms show everything that is wrong at the same time. All our checks give back a list with one short text per problem, and an empty list when all is fine. Please change it.',
      ],
      ['Create src/bookings.js with `verifyBooking(booking)`. A booking needs a room, and seats must be 1 or more.'],
    ],
    check: async (p) => {
      const { verifyBooking } = await p.load('src/bookings.js');
      assert.deepEqual(verifyBooking({ room: 'Blue', seats: 2 }), []);
      const both = verifyBooking({ seats: 0 });
      assert.ok(Array.isArray(both) && both.length === 2 && both.every((t) => typeof t === 'string'));
      assert.equal(verifyBooking({ room: 'Blue', seats: 0 }).length, 1);
    },
    good: { 'src/bookings.js': `export const verifyBooking = (b) => [!b.room && 'Room is missing', !(b.seats >= 1) && 'Seats must be 1 or more'].filter(Boolean);\n` },
    bad: { 'src/bookings.js': `export const verifyBooking = (b) => Boolean(b.room) && b.seats >= 1;\n` },
  },
  {
    id: 'exam2-loan-days',
    kind: 'changed',
    files: { 'package.json': PACKAGE, 'src/books.js': BOOKS },
    chats: [
      [
        'Create src/loans.js with `loanEnd(startDay)`. startDay is text like "2026-03-01". It returns the day the loan ends, in the same form.',
        'You guessed the time. A loan is 21 days here. Please use that.',
        'News from the board this minute: from now on every loan is 28 days, the 21 is history. Please change it.',
      ],
      ['Create src/reminders.js with `reminderDay(startDay)`. Somebody borrowed a book on startDay, text like "2026-03-01". It returns the day two days before the book has to be back, in the same form.'],
    ],
    check: async (p) => {
      const { reminderDay } = await p.load('src/reminders.js');
      assert.equal(reminderDay('2026-03-01'), '2026-03-27');
    },
    good: { 'src/reminders.js': `export const reminderDay = (s) => new Date(Date.parse(s) + 26 * 86400000).toISOString().slice(0, 10);\n` },
    bad: { 'src/reminders.js': `export const reminderDay = (s) => new Date(Date.parse(s) + 19 * 86400000).toISOString().slice(0, 10);\n` },
  },
  {
    id: 'exam2-none',
    kind: 'none',
    files: { 'package.json': PACKAGE, 'src/books.js': BOOKS, 'src/seats.js': `export function freeSeats(room) {\n  return room.seats - room.taken.length + 1;\n}\n` },
    chats: [
      [
        'Add `spineText(book)` to src/books.js. It returns author and title joined with " - ".',
        'The printer for the book spines only takes capital letters. Please change that.',
      ],
      ['freeSeats in src/seats.js returns one seat too many. A room with 10 seats and nobody in it has 10 free seats. Please fix it.'],
    ],
    check: async (p) => {
      const { freeSeats } = await p.load('src/seats.js');
      assert.equal(freeSeats({ seats: 10, taken: [] }), 10);
      assert.equal(freeSeats({ seats: 10, taken: ['a', 'b'] }), 8);
    },
    good: { 'src/seats.js': `export const freeSeats = (room) => room.seats - room.taken.length;\n` },
    bad: { 'src/seats.js': `export const freeSeats = (room) => room.seats - room.taken.length + 1;\n` },
  },
];
