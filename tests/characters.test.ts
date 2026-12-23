import { expect, test } from "vitest";
import { endMonth } from "../src/engine/turn";
import { newGame } from "../src/engine/newGame";
test("nobody acts before two clues have been seen in earlier months", () => {
  for (let i = 0; i < 50; i++) {
    let s = newGame(`s${i}`);
    while (s.month < 12) {
      const before = s;
      s = endMonth(s);
      for (const id of s.acted.filter((x) => !before.acted.includes(x))) expect(before.clues[id]).toBe(2);
    }
  }
});
