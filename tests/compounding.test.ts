import { expect, test } from "vitest";
import { crises } from "../src/engine/compounding";
import type { Entry } from "../src/engine/ledger";
const e: Entry = { id: "x", title: "x", creditor: "army", severity: 2, cost: 5, monthsLeft: 3, status: "active", renegotiations: 0 };
test("three debts to one creditor start a crisis", () => {
  expect(crises([e, e], 1)).toEqual([]);
  expect(crises([e, e, e], 1)).toEqual(["army"]);
  expect(crises([e, e, e], 4, { army: 1 })).toEqual([]);
});
