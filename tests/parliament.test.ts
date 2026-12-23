import { expect, test } from "vitest";
import { support } from "../src/engine/parliament";
import parties from "../src/data/parties.json";
test("starting Support matches the locked value", () => expect(support(parties)).toBe(41));
