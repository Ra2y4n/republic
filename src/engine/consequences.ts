import type { Entry } from "./ledger";
import { shift, type Party } from "./parliament";
/** The party that takes each creditor's side. */
export const backer: Record<string, string> = { army: "order", westmark_bank: "liberal", orsk_varda: "highland", castan: "order", doss: "liberal", ibarre: "unity", vell: "order", orlec: "unity", marrane: "liberal", kettary: "labour", oru: "highland", ferrow: "liberal", serrin: "unity" };
/** Applies once, in the month a debt first becomes disputed. */
export function fallout(before: Entry[], after: Entry[], parties: Party[]): Party[] {
  return after.reduce((ps, e) => {
    const was = before.find((b) => b.id === e.id)?.status;
    if (e.status !== "disputed" || was === "disputed") return ps;
    const hit = shift(ps, backer[e.creditor] ?? "unity", -e.severity * 0.25);
    return shift(hit, "unity", -e.severity * 0.05);
  }, parties);
}
