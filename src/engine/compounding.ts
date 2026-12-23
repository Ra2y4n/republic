import type { Entry } from "./ledger";
const unresolved = (e: Entry) =>
  e.status === "active" || e.status === "called_in" || e.status === "disputed" ||
  (e.status === "negotiated" && e.renegotiations >= 2);
/** Creditors with three or more unresolved entries, outside their 6 month cooldown. */
export function crises(entries: Entry[], month: number, lastCrisis: Record<string, number> = {}): string[] {
  const count: Record<string, number> = {};
  for (const e of entries.filter(unresolved)) count[e.creditor] = (count[e.creditor] ?? 0) + 1;
  return Object.keys(count).filter((c) => count[c] >= 3 && month - (lastCrisis[c] ?? -6) >= 6);
}
