import { confidenceVote, courtParty, endMonth, payDebt, propose, type State } from "../src/engine/turn";
import { newGame } from "../src/engine/newGame";
import { next, seedFrom } from "../src/engine/rng";
import { choose, currentEvent } from "../src/engine/events";
import policies from "../src/data/policies.json";
const ids = policies.map((p) => p.id);
let r = seedFrom("bot");
const rand = () => { const [v, n] = next(r); r = n; return v; };
const plan = (list: string[], pays: boolean) => (s: State) => {
  if (pays) for (const d of s.ledger) s = payDebt(s, d.id);
  for (const id of list) s = propose(s, id);
  // Late in the term, lobby the parties that can still be moved.
  if (pays && s.month >= 8) for (const p of ["highland", "labour", "liberal"]) s = courtParty(s, p);
  return s;
};
const bots: Record<string, (s: State) => State> = {
  nothing: (s) => s,
  payer: plan([], true),
  builder: plan(["rail", "works", "civil"], false),
  "tax+pay": plan(["tax", "civil", "rail"], true),
  random: (s) => {
    if (rand() < 0.5) s = propose(s, ids[Math.floor(rand() * ids.length)]);
    for (const d of s.ledger) if (rand() < 0.3) s = payDebt(s, d.id);
    return s;
  },
};
export function run() {
  return Object.entries(bots).map(([name, act]) => {
    r = seedFrom("bot");
    let wins = 0, money = 0;
    for (let i = 0; i < 200; i++) {
      let s = newGame(`seed-${i}`);
      while (s.month < 12) {
        const e = currentEvent(s);
        if (e) s = choose(s, Math.floor(rand() * e.choices.length));
        s = endMonth(act(s));
      }
      if (confidenceVote(s) >= 61) wins++;
      money += s.treasury;
    }
    return { name, wins: wins / 2, treasury: Math.round(money / 200) };
  });
}
