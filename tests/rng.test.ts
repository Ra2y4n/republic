import { expect, test } from "vitest";
import { next, seedFrom } from "../src/engine/rng";
test("same seed gives the same sequence", () => {
  const run = () => { let s = seedFrom("meren"); return [1, 2, 3].map(() => { const [v, n] = next(s); s = n; return v; }); };
  expect(run()).toEqual(run());
});
