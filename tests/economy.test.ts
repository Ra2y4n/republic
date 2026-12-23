import { expect, test } from "vitest";
import { revenue } from "../src/engine/economy";
test("the opening budget raises 300m", () => expect(revenue(45, 100)).toBe(300));
test("a copper crash cuts revenue", () => expect(revenue(45, 72)).toBeLessThan(300));
