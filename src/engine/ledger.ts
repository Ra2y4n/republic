export type Status = "active" | "called_in" | "negotiated" | "fulfilled" | "disputed" | "expired";
export interface Entry {
  id: string; title: string; creditor: string; severity: number; cost: number;
  monthsLeft: number; status: Status; renegotiations: number;
  origin?: "inherited" | "government" | "crisis";
  visibility?: "public" | "sealed";
  history?: { month: number; text: string }[];
}
export const open = (e: Entry) => ["active", "called_in", "negotiated"].includes(e.status);
export const visible = (e: Entry) => e.visibility !== "sealed";
export const note = (e: Entry, month: number, text: string): Entry => ({ ...e, history: [...(e.history ?? []), { month, text }] });
/** One month passes. An unanswered call-in becomes a dispute. */
export function tick(entries: Entry[], month = 0): Entry[] {
  return entries.map((e) => {
    if (e.status === "called_in") return note({ ...e, status: "disputed" }, month, "Deadline missed. Creditor disputes the obligation.");
    if (e.status !== "active" && e.status !== "negotiated") return e;
    const monthsLeft = Math.max(0, e.monthsLeft - 1);
    const next: Entry = { ...e, monthsLeft, status: monthsLeft === 0 ? "called_in" : e.status };
    return monthsLeft === 0 ? note({ ...next, visibility: "public" }, month, "Creditor calls in the obligation. The file is unsealed.") : next;
  });
}
const closed = (s: Status) => s === "fulfilled" || s === "expired" || s === "disputed";
export function pay(e: Entry): Entry {
  return closed(e.status) ? e : { ...e, status: "fulfilled" };
}
export function refuse(e: Entry): Entry {
  return closed(e.status) ? e : { ...e, status: "disputed" };
}
/** roll is a seeded value in [0,1); mood is the creditor's, -2 to 2. */
export function renegotiate(e: Entry, mood: number, roll: number): Entry {
  if (closed(e.status)) return e;
  const chance = Math.min(0.9, Math.max(0.1, 0.5 + 0.1 * mood - 0.2 * e.renegotiations));
  return roll < chance
    ? { ...e, status: "negotiated", monthsLeft: Math.max(4, e.monthsLeft + 2), renegotiations: e.renegotiations + 1 }
    : e;
}
