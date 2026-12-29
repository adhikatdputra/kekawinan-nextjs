// Self-check for src/lib/daily-limit.ts: pnpm test:daily-limit
import assert from "node:assert/strict";
import { withinDailyLimit } from "../src/lib/daily-limit";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
});

const save = (key: string, day: string) => withinDailyLimit(key, 3, day);
assert.deepEqual([1, 2, 3, 4, 5].map(() => save("a", "Mon")), [true, true, true, false, false]);
assert.equal(save("b", "Mon"), true, "another user has their own count");
assert.deepEqual([1, 2, 3, 4].map(() => save("a", "Tue")), [true, true, true, false], "a new day starts over");
store.set("a", "rusak");
assert.equal(save("a", "Tue"), true, "a broken value counts as unused");
console.log("daily limit ok");
