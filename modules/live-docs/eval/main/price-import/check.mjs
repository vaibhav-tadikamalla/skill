import assert from "node:assert/strict";
import { importPrices } from "./src/import.ts";

const plain = (r) => ({ prices: { ...r.prices }, errors: [...r.errors] });
assert.deepEqual(plain(importPrices("pen;1.5\nlamp;20")), { prices: { pen: "1.50", lamp: "20.00" }, errors: [] });
assert.deepEqual(plain(importPrices("pen;1.5\ncup;ask us\nlamp;20\nbook")), { prices: { pen: "1.50", lamp: "20.00" }, errors: [2, 4] });
