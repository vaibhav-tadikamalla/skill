const DEFAULT_SIZE = 20;
const MAX_SIZE = 100;

export function paginate(items, page = 1, size = DEFAULT_SIZE) {
  const n = Math.min(size, MAX_SIZE);
  return { page, pages: Math.max(1, Math.ceil(items.length / n)), items: items.slice((page - 1) * n, page * n) };
}
