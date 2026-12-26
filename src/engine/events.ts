import events from "../data/events.json";
import { shift } from "./parliament";
import { applyEventStats } from "./stats";
import type { State } from "./turn";
import { defenseOf } from "./defense";
import { regionsOf } from "./regions";
import { note, type Entry } from "./ledger";

interface Choice {
  label: string; treasury?: number;
  parties?: Record<string, number>; stats?: Record<string, number>;
  debt?: { title: string; creditor: string; severity: number; monthsLeft: number; cost: number; visibility?: "public" | "sealed" };
}
/** The first unseen event whose conditions hold, or undefined for a quiet month. */
export function currentEvent(s: State) {
  if (s.month > 12 || s.answered === s.month) return undefined;
  const eligible=events.filter((e) => {
    const w = e.when as { from: number; treasuryBelow?: number; trustBelow?: number; stabilityBelow?: number; conflict?: boolean; district?: string; priority?: number };
    return !s.seen.includes(e.id) && s.month >= w.from && (w.treasuryBelow === undefined || s.treasury < w.treasuryBelow)
      && (w.trustBelow===undefined||s.stats.trust<w.trustBelow)
      && (w.stabilityBelow===undefined||s.stats.stability<w.stabilityBelow)
      && (!w.conflict||defenseOf(s).phase==="conflict")
      && (!w.district||regionsOf(s).areas.some(r=>r.id===w.district&&r.status==="interim"));
  });
  return eligible.sort((a,b)=>Number((b.when as {priority?:number}).priority??0)-Number((a.when as {priority?:number}).priority??0))[0];
}
export function eventChoiceReason(s:State,index:number):string|null {
  const choice=currentEvent(s)?.choices[index] as Choice|undefined;
  if(!choice)return "No such cabinet choice.";
  if(s.treasury+(choice.treasury??0)<-150)return "Insufficient borrowing capacity.";
  return null;
}
export function choose(s: State, index: number): State {
  const event = currentEvent(s);
  const c = event?.choices[index] as Choice | undefined;
  if (!event || !c || eventChoiceReason(s,index)) return s;
  let parties = s.parties;
  for (const [id, by] of Object.entries(c.parties ?? {})) parties = shift(parties, id, by);
  const ledger: Entry[] = c.debt
    ? [...s.ledger, note({ ...c.debt, id: `${event.id}-${s.month}`, status: "active", renegotiations: 0, origin: "government" }, s.month, `Created by decision: ${c.label}`)]
    : s.ledger;
  return {
    ...s, parties, ledger, stats: applyEventStats(s.stats, c.stats ?? {}),
    treasury: s.treasury + (c.treasury ?? 0), seen: [...s.seen, event.id], answered: s.month,
  };
}
