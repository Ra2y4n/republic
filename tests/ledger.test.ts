import { expect, test } from "vitest";
import { pay, refuse, renegotiate, tick, type Entry } from "../src/engine/ledger";
import data from "../src/data/ledger.json";
const debt = { ...(data[0] as Entry), monthsLeft: 1 };
test("matures, then disputes if ignored", () => {
  const called = tick([debt]);
  expect(called[0].status).toBe("called_in");
  expect(tick(called)[0].status).toBe("disputed");
});
test("fulfilled is final", () => expect(refuse(pay(debt)).status).toBe("fulfilled"));
test("renegotiation depends on the roll", () => {
  expect(renegotiate(debt, 0, 0.1).status).toBe("negotiated");
  expect(renegotiate(debt, 0, 0.99).status).toBe("active");
});
