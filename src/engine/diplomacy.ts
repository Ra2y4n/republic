import type { State } from "./turn";
import { note, type Entry } from "./ledger";
import { next } from "./rng";

export type Power = "westmark" | "orsk" | "regional";
export interface Diplomacy {
  relations: Record<Power, number>;
  alignment: number;
  lastActionMonth: number;
  deals: string[];
  sanctions: Power[];
  history: { month: number; text: string }[];
}

export const powers = [
  { id: "westmark", name: "Westmark", description: "Western financial and trade bloc." },
  { id: "orsk", name: "Orsk Varda", description: "Eastern industrial and security bloc." },
  { id: "regional", name: "Regional League", description: "Neighbouring republics and neutral trade partners." },
] as const;

export const newDiplomacy = (): Diplomacy => ({ relations: { westmark: 55, orsk: 45, regional: 50 }, alignment: 0, lastActionMonth: 0, deals: [], sanctions: [], history: [] });
export const diplomacyOf = (s: State) => s.diplomacy ?? newDiplomacy();
const clamp = (v: number) => Math.max(0, Math.min(100, v));

interface Action {
  id: string; name: string; description: string; power: Power; capital: number; cash: number;
  minimum: number; alignment: number; changes: Partial<Record<Power, number>>; unique?: boolean;
  debt?: Omit<Entry, "id" | "status" | "renegotiations" | "origin" | "history">;
}
export const foreignActions: Action[] = [
  { id: "west-aid", name: "Westmark stabilization package", description: "Immediate financial relief, at the price of future concessions and closer Western alignment.", power: "westmark", capital: 3, cash: 55, minimum: 45, alignment: -25, changes: { westmark: 14, orsk: -13 }, unique: true,
    debt: { title: "Westmark stabilization conditions", creditor: "westmark_bank", severity: 4, cost: 65, monthsLeft: 5 } },
  { id: "orsk-credit", name: "Orsk industrial credit", description: "Industrial financing with a long-term obligation and pressure to align eastward.", power: "orsk", capital: 3, cash: 55, minimum: 40, alignment: 25, changes: { orsk: 14, westmark: -13 }, unique: true,
    debt: { title: "Orsk industrial credit conditions", creditor: "orsk_varda", severity: 4, cost: 65, monthsLeft: 5 } },
  { id: "regional-trade", name: "Regional trade accord", description: "Pay to establish a recurring regional market; no superpower alignment required.", power: "regional", capital: 3, cash: -18, minimum: 55, alignment: 0, changes: { regional: 12 }, unique: true },
  { id: "neutral-conference", name: "Non-aligned conference", description: "Reduce alignment pressure and improve relations with regional partners.", power: "regional", capital: 2, cash: -5, minimum: 35, alignment: 0, changes: { regional: 8, westmark: 2, orsk: 2 } },
  { id: "western-envoy", name: "Dispatch envoy to Westmark", description: "A diplomatic mission improves relations without binding your republic to new loans.", power: "westmark", capital: 2, cash: -4, minimum: 0, alignment: -4, changes: { westmark: 10, orsk: -2 } },
  { id: "eastern-envoy", name: "Dispatch envoy to Orsk Varda", description: "Open dialogue with the Eastern bloc at a modest domestic and diplomatic cost.", power: "orsk", capital: 2, cash: -4, minimum: 0, alignment: 4, changes: { orsk: 10, westmark: -2 } },
];

const changeRelations = (d: Diplomacy, changes: Partial<Record<Power, number>>) => {
  const relations = { ...d.relations };
  for (const p of Object.keys(changes) as Power[]) relations[p] = clamp(relations[p] + (changes[p] ?? 0));
  return { ...d, relations };
};

export function foreignActionReason(s: State, id: string): string | null {
  const a = foreignActions.find(x => x.id === id), d = diplomacyOf(s);
  if (!a) return "Unknown diplomatic action.";
  if (s.month > 12) return "The term has ended.";
  if (d.lastActionMonth === s.month) return "One diplomatic initiative is available each month.";
  if (s.capital < a.capital) return "Insufficient political capital.";
  if (s.treasury + a.cash < -150) return "Insufficient borrowing capacity.";
  if (d.relations[a.power] < a.minimum) return `Requires ${a.minimum} relationship points.`;
  if (a.unique && d.deals.includes(id)) return "Agreement already signed.";
  return null;
}

export function conductDiplomacy(s: State, id: string): State {
  if (foreignActionReason(s, id)) return s;
  const a = foreignActions.find(x => x.id === id)!;
  const d = diplomacyOf(s);
  const [roll, rng] = next(s.rng);
  const success = a.unique || roll < 0.65 + d.relations[a.power] / 300;
  const changes = success ? a.changes : { [a.power]: 2 };
  const alignment = id === "neutral-conference" ? Math.round(d.alignment * 0.65) : Math.max(-100, Math.min(100, d.alignment + (success ? a.alignment : 0)));
  const text = success ? `${a.name}: agreement reached.` : `${a.name}: talks stalled; channels remain open.`;
  const diplomacy: Diplomacy = { ...changeRelations(d, changes), alignment, lastActionMonth: s.month,
    deals: a.unique ? [...d.deals, id] : d.deals, history: [...d.history, { month: s.month, text }] };
  const ledger = a.debt ? [...s.ledger, note({ ...a.debt, id: `foreign-${id}`, status: "active", renegotiations: 0, origin: "government" }, s.month, `Created by ${a.name}.`)] : s.ledger;
  return { ...s, rng, capital: s.capital - a.capital, treasury: s.treasury + a.cash, diplomacy, ledger, log: [...s.log, `Month ${s.month}: ${text}`] };
}

const creditorPower: Record<string, Power> = { westmark_bank: "westmark", orsk_varda: "orsk" };

/** Changes apply on status transitions, not repeatedly each month. */
export function foreignLedger(before: Entry[], after: Entry[], d: Diplomacy, month: number): Diplomacy {
  let result = d;
  for (const e of after) {
    const power = creditorPower[e.creditor];
    if (!power || before.find(x => x.id === e.id)?.status === e.status) continue;
    const delta = e.status === "disputed" ? -e.severity * 4 : e.status === "fulfilled" ? 8 : 0;
    if (!delta) continue;
    const text = `${e.title}: ${e.status === "disputed" ? "foreign relations deteriorated" : "creditor confidence improved"}.`;
    result = { ...changeRelations(result, { [power]: delta }), history: [...result.history, { month, text }] };
  }
  return result;
}

/** Monthly pressure and sanction thresholds include hysteresis to resist oscillation. */
export function foreignMonth(d: Diplomacy, month: number): Diplomacy {
  const changes: Partial<Record<Power, number>> = {};
  if (d.alignment >= 45) changes.westmark = -3;
  if (d.alignment <= -45) changes.orsk = -3;
  if (d.deals.includes("west-aid") && d.deals.includes("orsk-credit")) {
    changes.westmark = (changes.westmark ?? 0) - 2;
    changes.orsk = (changes.orsk ?? 0) - 2;
  }
  const adjusted = changeRelations(d, changes);
  const sanctions = (["westmark", "orsk"] as Power[]).filter(p => adjusted.relations[p] < (d.sanctions.includes(p) ? 40 : 25));
  const history = [...d.history];
  for (const p of sanctions) if (!d.sanctions.includes(p)) history.push({ month, text: `${powers.find(x=>x.id===p)!.name} imposed trade restrictions.` });
  for (const p of d.sanctions) if (!sanctions.includes(p)) history.push({ month, text: `${powers.find(x=>x.id===p)!.name} lifted trade restrictions.` });
  return { ...adjusted, sanctions, history };
}

export function foreignBudget(s: State) {
  const d = diplomacyOf(s);
  return { trade: d.deals.includes("regional-trade") ? 12 : 0, sanctions: d.sanctions.length * 16 };
}
