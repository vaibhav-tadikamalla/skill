/** save(lines) returns a promise. Batches are saved one after the other. */
export function createWriter(save, { size = 3 } = {}) {
  let waiting = [], busy = false;
  async function next() {
    if (busy || !waiting.length) return;
    busy = true;
    const batch = waiting.splice(0, size);
    await save(batch);
    busy = false;
    next();
  }
  return {
    add(line) { waiting.push(line); if (waiting.length >= size) next(); },
    async flush() { await next(); },
  };
}
