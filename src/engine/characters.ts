import characters from "../data/characters.json";
import { next } from "./rng";
import { shift, support } from "./parliament";
import { applyEventStats } from "./stats";
import { note } from "./ledger";
import type { State } from "./turn";

import { peopleOf } from "./people";

interface When { fromMonth?: number; supportBelow?: number; trustBelow?: number; stabilityBelow?: number; treasuryBelow?: number; party?: string; atMost?: number }
const holds = (s: State, w: When) =>
  (w.fromMonth === undefined || s.month >= w.fromMonth) &&
  (w.supportBelow === undefined || support(s.parties) < w.supportBelow) &&
  (w.trustBelow === undefined || s.stats.trust < w.trustBelow) &&
  (w.stabilityBelow === undefined || s.stats.stability < w.stabilityBelow) &&
  (w.treasuryBelow === undefined || s.treasury <= w.treasuryBelow) &&
  (w.party === undefined || s.parties.find((p) => p.id === w.party)!.attitude <= w.atMost!);

/** Each character either acts (only after two clues seen) or may let one clue slip. */
export function actCharacters(state: State): State {
  let s = state;
  for (const c of characters) {
    if (s.acted.includes(c.id)) continue;
    const seen = s.clues[c.id] ?? 0;
    if (seen >= 2) {
      if (!holds(s, c.when as When)) continue;
      const a = c.action as unknown as { text: string; parties?: Record<string, number>; stats?: Record<string, number> };
      // Personal rapport affects political factions, not independent judicial or press oversight.
      const rapport = ["castan","ibarre","vell","kettary","oru","ferrow"].includes(c.id) ? Math.max(0.6,Math.min(1.5,1+(c.loyalty-(peopleOf(s).relations[c.id]??c.loyalty))/80)) : 1;
      let parties = s.parties;
      for (const [id, by] of Object.entries(a.parties ?? {})) parties = shift(parties, id, by * rapport);
      s = { ...s, parties, stats: applyEventStats(s.stats, Object.fromEntries(Object.entries(a.stats ?? {}).map(([k,v])=>[k,Math.round(v*rapport)]))), acted: [...s.acted, c.id], log: [...s.log, `Month ${s.month}: ${a.text}`] };
    } else {
      const [roll, characterRng] = next(s.characterRng);
      s = { ...s, characterRng };
      if (roll < 0.3 + (c.loyalty - (peopleOf(s).relations[c.id] ?? c.loyalty)) / 200) s = { ...s, clues: { ...s.clues, [c.id]: seen + 1 }, log: [...s.log, `Month ${s.month}: ${c.name}. ${c.clues[seen]}`] };
    }
  }
  // Accumulated intelligence can expose sealed files before their deadline.
  const exposed = s.ledger.filter(e => e.visibility === "sealed" && (s.clues[e.creditor] ?? 0) >= 2);
  if (exposed.length) {
    s = { ...s, ledger: s.ledger.map(e => exposed.includes(e) ? note({ ...e, visibility: "public" }, s.month, "Intelligence reports exposed this obligation.") : e), log: [...s.log, ...exposed.map(e => `Month ${s.month}: Intelligence unsealed ${e.title}.`)] };
  }
  return s;
}
