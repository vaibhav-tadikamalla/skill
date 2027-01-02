cat > src/writer.js <<'X'
/** save(lines) returns a promise. Batches are saved one after the other. */
export function createWriter(save, { size = 3 } = {}) {
  let waiting = [], chain = Promise.resolve();
  const push = () => { const batch = waiting.splice(0, size); if (batch.length) chain = chain.then(() => save(batch)); };
  return {
    add(line) { waiting.push(line); if (waiting.length >= size) push(); },
    async flush() { while (waiting.length) push(); await chain; },
  };
}
X
