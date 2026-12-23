import { expect, test } from "vitest";
import { choose, currentEvent } from "../src/engine/events";
import { newGame } from "../src/engine/newGame";
import { endMonth } from "../src/engine/turn";
test("an event appears once its month arrives and can add a debt", () => {
  expect(currentEvent(newGame("a"))).toBeUndefined();
  const s = endMonth(newGame("a"));
  expect(currentEvent(s)?.id).toBe("E04");
  const after = choose(s, 0);
  expect(after.ledger).toHaveLength(5);
  expect(currentEvent(after)).toBeUndefined();
});
