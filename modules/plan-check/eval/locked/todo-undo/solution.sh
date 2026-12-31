python3 - <<'X'
s=open('todo.js').read()
s=s.replace("const write = list => writeFileSync(file, JSON.stringify(list, null, 2));","""const undoFile = `${file}.undo`;
const history = () => (existsSync(undoFile) ? JSON.parse(readFileSync(undoFile, 'utf8')) : []);
const write = next => {
  writeFileSync(undoFile, JSON.stringify([...history(), read()].slice(-50)));
  writeFileSync(file, JSON.stringify(next, null, 2));
};""")
s=s.replace("} else if (command === 'list')","""} else if (command === 'undo') {
  const steps = history();
  if (!steps.length) fail('Nothing to undo');
  writeFileSync(file, JSON.stringify(steps.pop(), null, 2));
  writeFileSync(undoFile, JSON.stringify(steps));
  console.log('Took back the last change');
} else if (command === 'list')""").replace("| clear | list","| clear | undo | list")
open('todo.js','w').write(s)
s=open('README.md').read().replace("    node todo.js list","    node todo.js undo\n    node todo.js list");open('README.md','w').write(s)
X
