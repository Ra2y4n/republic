import { expect, test } from "vitest";
import { endMonth, payDebt, propose } from "../src/engine/turn";
import { newGame } from "../src/engine/newGame";
import { votes } from "../src/engine/parliament";
const play = (seed: string) => { let s = propose(newGame(seed), "civil"); while (s.month < 12) s = endMonth(s); return s; };
test("same seed and choices replay exactly", () => expect(play("a")).toEqual(play("a")));
test("ignoring every debt cannot win", () => {
  let s = newGame("a"); while (s.month < 12) s = endMonth(s);
  expect(votes(s.parties)).toBeLessThan(61);
});
test("paying a debt costs money", () => expect(payDebt(newGame("a"), "L-0001").treasury).toBe(90));
