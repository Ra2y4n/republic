import type { State } from "./turn";
import { open } from "./ledger";

/** Transparent, independent legacy dimensions; a parliamentary victory is not moral absolution. */
export function legacy(s: State, votes: number) {
  const fulfilled = s.ledger.filter(d => d.status === "fulfilled");
  const disputed = s.ledger.filter(d => d.status === "disputed");
  const outstanding = s.ledger.filter(open);
  const debtBurden = outstanding.reduce((n,d) => n + d.cost, 0);
  const institutionalCost = disputed.reduce((n,d) => n + d.severity, 0);
  const survived = votes >= 61;
  const score = Math.round(Math.max(0, Math.min(100,
    (s.stats.trust + s.stats.stability + s.stats.capacity + s.stats.economy + (100 - s.stats.unemployment)) / 5
    - 1.5 * institutionalCost - Math.max(0, debtBurden - s.treasury) / 20
    + fulfilled.length * 2)));
  const verdict = !survived ? "A government defeated" : score >= 60 ? "A republic strengthened" : score >= 40 ? "A fragile mandate" : "Power without peace";
  return { votes, survived, score, verdict, fulfilled: fulfilled.length, disputed: disputed.length, outstanding: outstanding.length, debtBurden, institutionalCost };
}
