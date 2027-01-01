import assert from "node:assert/strict";
import { sumAmounts } from "./src/money.ts";

assert.deepEqual(sumAmounts(["0.1", "0.2", "19.99"]), { total: "20.29", invalid: 0 });
assert.deepEqual(sumAmounts(["1.10", "abc", "", "2"]), { total: "3.10", invalid: 2 });
assert.deepEqual(sumAmounts([]), { total: "0.00", invalid: 0 });
