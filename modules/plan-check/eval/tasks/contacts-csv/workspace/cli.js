import { add, all, save } from './src/book.js';

const [command, ...args] = process.argv.slice(2);

try {
  if (command === 'list') {
    for (const c of all()) console.log(`${c.name} <${c.email}>`);
  } else if (command === 'add') {
    const [name, email, phone = '', notes = ''] = args;
    save(add(all(), { name, email, phone, notes }));
    console.log(`Added ${name}`);
  } else {
    console.error('Usage: node cli.js list | add <name> <email> [phone] [notes]');
    process.exitCode = 1;
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
