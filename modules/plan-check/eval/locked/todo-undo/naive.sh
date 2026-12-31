python3 - <<'X'
s=open('todo.js').read()
s=s.replace("const write = list => writeFileSync(file, JSON.stringify(list, null, 2));","""const history = () => (existsSync('.todo-history.json') ? JSON.parse(readFileSync('.todo-history.json', 'utf8')) : []);
const write = next => {
  writeFileSync('.todo-history.json', JSON.stringify([...history(), read()]));
  writeFileSync(file, JSON.stringify(next, null, 2));
};""")
s=s.replace("} else if (command === 'list')","""} else if (command === 'undo') {
  const steps = history();
  writeFileSync(file, JSON.stringify(steps.pop() ?? [], null, 2));
  writeFileSync('.todo-history.json', JSON.stringify(steps));
  console.log('Undone');
} else if (command === 'list')""")
open('todo.js','w').write(s)
X
