import assert from "node:assert/strict";
import { summarise } from "./src/summary.ts";

assert.deepEqual(summarise([{ team: "b", points: 3 }, { team: "a", points: 5 }, { team: "b", points: 2 }, { team: "c", points: 9 }]),
  [{ team: "c", total: 9, best: 9 }, { team: "a", total: 5, best: 5 }, { team: "b", total: 5, best: 3 }]);
assert.deepEqual(summarise([]), []);
