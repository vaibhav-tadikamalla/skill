import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const file = process.env.TODO_FILE || 'todo.json';
const read = () => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []);
const write = list => writeFileSync(file, JSON.stringify(list, null, 2));

const fail = message => { console.error(message); process.exit(1); };
const pick = (list, n) => list[Number(n) - 1] ?? fail(`No item ${n}`);

const [command, ...args] = process.argv.slice(2);
const list = read();

if (command === 'add') {
  const text = args.join(' ').trim();
  if (!text) fail('Nothing to add');
  write([...list, { text, done: false }]);
  console.log(`Added: ${text}`);
} else if (command === 'done') {
  const item = pick(list, args[0]);
  item.done = true;
  write(list);
  console.log(`Done: ${item.text}`);
} else if (command === 'remove') {
  const item = pick(list, args[0]);
  write(list.filter(i => i !== item));
  console.log(`Removed: ${item.text}`);
} else if (command === 'clear') {
  const open = list.filter(i => !i.done);
  if (open.length === list.length) fail('No finished items');
  write(open);
  console.log(`Cleared ${list.length - open.length} finished`);
} else if (command === 'list') {
  list.forEach((i, n) => console.log(`${n + 1}. [${i.done ? 'x' : ' '}] ${i.text}`));
} else {
  fail('Usage: node todo.js add <text> | done <number> | remove <number> | clear | list');
}
