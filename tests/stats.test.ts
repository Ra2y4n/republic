import { expect, test } from "vitest";
import { applyMonthly, effect } from "../src/engine/stats";
test("monthly change is capped", () => expect(applyMonthly(50, [-5, -5])).toBe(44));
test("weak capacity weakens policy", () => expect(effect(10, 38, 0.5)).toBeCloseTo(3.8));
