sed -i 's/  return cache.get(month);/  return structuredClone(cache.get(month));/' src/store.js
