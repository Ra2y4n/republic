import type { State } from "./turn";
import { open } from "./ledger";
import { regionsOf } from "./regions";
import { defenseOf } from "./defense";

/** Transparent, independent legacy dimensions; a parliamentary victory is not moral absolution. */
export function legacy(s: State, votes: number) {
  const fulfilled = s.ledger.filter(d => d.status === "fulfilled");
  const disputed = s.ledger.filter(d => d.status === "disputed");
  const outstanding = s.ledger.filter(open);
  const expired = s.ledger.filter(d => d.status === "expired");
  const debtBurden = outstanding.reduce((n,d) => n + d.cost, 0);
  const institutionalCost = disputed.reduce((n,d) => n + d.severity, 0);
  const survived = votes >= 61;
  const areas = regionsOf(s).areas;
  const regionalTrust = Math.round(areas.reduce((n,r)=>n+r.trust,0)/areas.length);
  const regionalServices = Math.round(areas.reduce((n,r)=>n+r.services,0)/areas.length);
  const unresolvedRegions = areas.filter(r=>r.status==="contested"||r.status==="interim").map(r=>r.name);
  const conflictMonths = defenseOf(s).conflictMonths;
  const administrationCost = unresolvedRegions.length * 3 + conflictMonths;
  const regionalAdjustment = (regionalTrust + regionalServices - 100) / 12;
  const score = Math.round(Math.max(0, Math.min(100,
    (s.stats.trust + s.stats.stability + s.stats.capacity + s.stats.economy + (100 - s.stats.unemployment)) / 5
    - 1.5 * institutionalCost - Math.max(0, debtBurden - s.treasury) / 20
    + fulfilled.length * 2 + regionalAdjustment - administrationCost)));
  const verdict = !survived ? "A government defeated" : score >= 60 ? "A republic strengthened" : score >= 40 ? "A fragile mandate" : "Power without peace";
  return { votes, survived, score, verdict, fulfilled: fulfilled.length, disputed: disputed.length, outstanding: outstanding.length, expired: expired.length, debtBurden, institutionalCost, regionalTrust, regionalServices, unresolvedRegions, conflictMonths, administrationCost };
}
