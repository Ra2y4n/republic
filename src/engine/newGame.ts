import parties from "../data/parties.json";
import ledger from "../data/ledger.json";
import { seedFrom } from "./rng";
import { note, type Entry } from "./ledger";
import type { State } from "./turn";
import { newDiplomacy } from "./diplomacy";
import { newDefense } from "./defense";
import { newRegions } from "./regions";
import { newPeople } from "./people";
export const newGame = (seed: string): State => ({
  month: 1, rng: seedFrom(seed), treasury: 120, capital: 5, copper: 100, diplomacy: newDiplomacy(), defense: newDefense(), regions: newRegions(), people: newPeople(), monthlyRecords: [],
  stats: { economy: 45, unemployment: 55, trust: 52, stability: 44, capacity: 38 },
  parties: parties.map(p => ({ ...p })), ledger: (ledger as Entry[]).map(e => note({ ...e, origin: "inherited" }, 1, "Inherited from the previous administration.")), enacted: [], courted: [], seen: [], answered: 0, lastCrisis: {}, characterRng: seedFrom(seed + ":people"), clues: {}, acted: [], log: [],
});
