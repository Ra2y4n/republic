import { pay, refuse, renegotiate, open, visible, note, tick, type Entry } from "./ledger";
import { fallout, backer } from "./consequences";
import { share, shift, support, votes, type Party } from "./parliament";
import { applyMonthly, effect } from "./stats";
import { revenue, BASE_SPENDING } from "./economy";
import { next } from "./rng";
import tuning from "../data/tuning.json";
import { crises } from "./compounding";
import { actCharacters } from "./characters";
import policies from "../data/policies.json";
import { diplomacyOf, foreignLedger, foreignMonth, foreignBudget, type Diplomacy } from "./diplomacy";
import { defenseBudget, securityMonth, type Defense } from "./defense";
import { regionalBudget, regionalMonth, type Regions } from "./regions";
import { reconcilePromises, type People } from "./people";
export type Stat = "economy" | "unemployment" | "trust" | "stability" | "capacity";
export interface MonthlyRecord {month:number;treasury:number;trust:number;stability:number;economy:number;support:number;openDebts:number}
export interface State {
  month: number; rng: number; treasury: number; capital: number; copper: number;
  stats: Record<Stat, number>; ledger: Entry[]; parties: Party[];
  enacted: { id: string; wait: number; left: number }[];
  courted: string[];
  seen: string[]; answered: number; lastCrisis: Record<string, number>;
  characterRng: number; clues: Record<string, number>; acted: string[]; log: string[];
  lastBudget?: Budget;
  diplomacy?: Diplomacy;
  defense?: Defense;
  regions?: Regions;
  people?: People;
  monthlyRecords?: MonthlyRecord[];
}
const find = (id: string) => policies.find((p) => p.id === id)!;

export const BORROWING_LIMIT = -150;

export function policyReason(s: State, id: string): string|null {
  const p=find(id);
  if(!p)return "Unknown policy.";
  if(s.month>12)return "The term has ended.";
  if(s.enacted.some(e=>e.id===id))return "Already enacted.";
  if(p.money<0&&s.treasury<=BORROWING_LIMIT)return "Borrowing ceiling reached.";
  if(s.capital<p.pc)return "Insufficient political capital.";
  return null;
}
export function projectedPolicyVotes(s:State,id:string):number|null {
  const p=find(id);if(!p||!p.vote)return null;
  return votes(Object.entries(p.stances).reduce((ps,[party,v])=>shift(ps,party,v),s.parties));
}
export function propose(s: State, id: string): State {
  const p = find(id);
  // Past the borrowing limit nothing new that costs money can be started.
  if (policyReason(s,id)) return s;
  const capital = s.capital - p.pc;
  const stances = Object.entries(p.stances) as [string, number][];
  const forVote = stances.reduce((ps, [party, v]) => shift(ps, party, v), s.parties);
  if (p.vote && votes(forVote) < 61) return { ...s, capital };
  const parties = stances.reduce((ps, [party, v]) => shift(ps, party, v * tuning.stanceShift), s.parties);
  return { ...s, capital, parties, enacted: [...s.enacted, { id, wait: p.delay, left: 3 }] };
}

export function payDebt(s: State, id: string): State {
  const e = s.ledger.find((x) => x.id === id);
  if (!e || !open(e) || !visible(e) || s.month > 12 || s.treasury - e.cost < BORROWING_LIMIT) return s;
  const ledger = s.ledger.map((x) => (x.id === id ? note(pay(x), s.month, `Settled for ${x.cost}m.`) : x));
  return reconcilePromises({
    ...s, treasury: s.treasury - e.cost,
    ledger, diplomacy: foreignLedger(s.ledger, ledger, diplomacyOf(s), s.month),
    parties: shift(s.parties, backer[e.creditor] ?? "unity", 0.25),
  });
}

/** A formal rejection applies the political fallout immediately, exactly once. */
export function refuseDebt(s: State, id: string): State {
  const e = s.ledger.find(x => x.id === id);
  if (!e || !open(e) || !visible(e) || s.month > 12) return s;
  const ledger = s.ledger.map(x => x.id === id ? note(refuse(x), s.month, "Government formally refused the obligation.") : x);
  return reconcilePromises({ ...s, ledger, diplomacy: foreignLedger(s.ledger, ledger, diplomacyOf(s), s.month), parties: fallout(s.ledger, ledger, s.parties) });
}

/** A negotiation costs two capital even when it fails; repeat requests worsen terms. */
export function negotiateDebt(s: State, id: string): State {
  const e = s.ledger.find(x => x.id === id);
  if (!e || !open(e) || !visible(e) || s.capital < 2 || s.month > 12 || e.renegotiations >= 3) return s;
  const mood = s.parties.find(p => p.id === (backer[e.creditor] ?? "unity"))?.attitude ?? 0;
  const [roll, rng] = next(s.rng);
  const offered = renegotiate(e, mood, roll);
  const accepted = offered !== e;
  const result = accepted ? { ...offered, cost: Math.ceil(e.cost * 1.15) } : { ...e, renegotiations: e.renegotiations + 1 };
  const ledger = s.ledger.map(x => x.id === id ? note(result, s.month, accepted ? `Extension granted; settlement rises to ${result.cost}m.` : "Creditor refused new terms.") : x);
  return { ...s, rng, capital: s.capital - 2, ledger };
}

/** Spend political capital to win over one party. */
export function courtParty(s: State, party: string): State {
  if (s.month > 12 || !s.parties.some(p => p.id === party) || s.capital < 3 || s.courted.includes(party)) return s;
  return { ...s, capital: s.capital - 3, courted: [...s.courted, party], parties: shift(s.parties, party, tuning.courtShift) };
}

/** The division: political sentiment, public confidence and a seeded 10-point swing. */
export function confidenceVote(s: State): number {
  let rng = s.rng;
  const publicConfidence = ((s.stats.trust + s.stats.stability) / 2 - 50) / 250;
  const fiscalPressure = Math.max(0, -s.treasury - 50) / 1500;
  return Math.round(s.parties.reduce((total, p) => {
    const [roll, n] = next(rng); rng = n;
    return total + p.seats * Math.min(1, Math.max(0, share(p.attitude) + publicConfidence - fiscalPressure + (roll - 0.5) * 0.2));
  }, 0));
}

export interface Budget { revenue: number; spending: number; policyIncome: number; policyCost: number; balance: number; arrears: number; trade?: number; sanctions?: number; securityCost?: number; regionalRevenue?: number; regionalCost?: number }
export function forecast(s: State): Budget {
  const income = revenue(s.stats.economy, s.copper);
  let policyIncome = 0, policyCost = 0;
  for (const e of s.enacted) {
    const p = find(e.id);
    if (!p) continue;
    if (p.money < 0) {
      if (!p.temporary || e.wait > 0 || e.left > 0) policyCost -= p.money;
    } else if (!e.wait) policyIncome += p.money * (p.exact ? 1 : s.stats.capacity / 100);
  }
  const { trade, sanctions } = foreignBudget(s);
  const securityCost = defenseBudget(s);
  const regional = regionalBudget(s);
  const balance = income - BASE_SPENDING + policyIncome - policyCost + trade - sanctions - securityCost + regional.regionalRevenue - regional.regionalCost;
  return { revenue: income, spending: BASE_SPENDING, policyIncome, policyCost, trade, sanctions, securityCost, ...regional, balance, arrears: Math.max(0, BORROWING_LIMIT - s.treasury - balance) };
}

export function endMonth(s: State): State {
  if (s.month > 12) return s;
  let rng = s.rng;
  const budget = forecast(s);
  const deltas: Record<Stat, number[]> = { economy: [], unemployment: [], trust: [], stability: [], capacity: [] };
  const enacted = s.enacted.map((e) => {
    const p = find(e.id);
    if (!p) return e;
    if (e.wait > 0) return { ...e, wait: e.wait - 1 };
    if (e.left === 0) return e;
    for (const [stat, v] of Object.entries(p.effects) as [Stat, number][]) {
      const [roll, n] = next(rng); rng = n;
      deltas[stat].push(effect(v / 3, s.stats.capacity, roll));
    }
    return { ...e, left: e.left - 1 };
  });
  const rawTreasury = s.treasury + budget.balance;
  const treasury = Math.max(BORROWING_LIMIT, rawTreasury);
  if (treasury < 0) { deltas.trust.push(-2); deltas.stability.push(-2); }
  if (budget.arrears > 0) { deltas.trust.push(-3); deltas.stability.push(-3); deltas.capacity.push(-2); }
  if ((budget.sanctions ?? 0) > 0) { deltas.economy.push(-2); deltas.unemployment.push(1); }
  // The crash bites for two months; afterwards the economy drifts back toward its baseline.
  if (s.month === 6 || s.month === 7) deltas.economy.push(-4);
  else if (s.stats.economy < 45) deltas.economy.push(1);
  if (s.stats.economy < 40) deltas.unemployment.push(2);
  if (s.stats.unemployment > 65) deltas.stability.push(-1);
  const stats = { ...s.stats };
  for (const k of Object.keys(stats) as Stat[]) stats[k] = applyMonthly(stats[k], deltas[k]);
  let ledger = tick(s.ledger, s.month);
  // Crossing the borrowing limit brings the lender in, once.
  if (budget.arrears > 0) {
    ledger = [...ledger, note({ id: `arrears-${s.month}`, title: `Unpaid public obligations (${s.month}/1980)`, creditor: "unions", severity: 3, monthsLeft: 2, cost: Math.ceil(budget.arrears), status: "active", renegotiations: 0, origin: "crisis" }, s.month, "Borrowing ceiling reached; unpaid commitments recorded as arrears.")];
    if (!ledger.some(e => e.id === "lender-review")) ledger = [...ledger, note({ id: "lender-review", title: "Emergency lender review", creditor: "westmark_bank", severity: 4, monthsLeft: 2, cost: 60, status: "active", renegotiations: 0, origin: "crisis" }, s.month, "Creditors demanded a review after missed public payments.")];
  }
  const lastCrisis = { ...s.lastCrisis };
  for (const creditor of crises(ledger, s.month, lastCrisis)) {
    lastCrisis[creditor] = s.month;
    stats.stability = Math.max(0, stats.stability - 8);
  }
  const month = s.month + 1;
  let parties = fallout(s.ledger, ledger, s.parties);
  if (support(parties) > 0 && stats.trust < 35) parties = shift(parties, "unity", -0.1);
  // Unpaid salaries and lender alarm cost support every month the Treasury is deep in deficit.
  if (treasury < -100) for (const p of ["unity", "liberal"]) parties = shift(parties, p, -tuning.deficitAnger);
  const diplomacy = foreignMonth(foreignLedger(s.ledger, ledger, diplomacyOf(s), s.month), s.month);
  const security = securityMonth({ ...s, rng, treasury, enacted, stats, ledger, parties, lastCrisis, lastBudget: budget, diplomacy });
  const district = regionalMonth(security);
  const nextState=actCharacters({ ...reconcilePromises(district), month,
    copper: month === 6 ? 72 : month > 7 ? Math.min(100, s.copper + 6) : s.copper,
    capital: Math.min(12, s.capital + 2 + Math.floor(district.stats.trust / 25) + Math.floor(support(parties) / 25)) });
  return {...nextState,monthlyRecords:[...(s.monthlyRecords??[]),{month:s.month,treasury:nextState.treasury,trust:nextState.stats.trust,stability:nextState.stats.stability,economy:nextState.stats.economy,support:support(nextState.parties),openDebts:nextState.ledger.filter(open).length}]};
}
