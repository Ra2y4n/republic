import type { State } from "./turn";
import { diplomacyOf } from "./diplomacy";
import { note, type Entry } from "./ledger";
import { applyEventStats } from "./stats";
import { next } from "./rng";

export type SecurityPhase = "peace" | "crisis" | "conflict" | "ceasefire";
export interface Defense {
  readiness: number; morale: number; tension: number; phase: SecurityPhase;
  lastActionMonth: number; conflictMonths: number; history: {month: number; text: string}[];
}
export const newDefense = (): Defense => ({ readiness: 42, morale: 60, tension: 28, phase: "peace", lastActionMonth: 0, conflictMonths: 0, history: [] });
export const defenseOf = (s: State): Defense => s.defense ?? newDefense();
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export const defenseActions = [
  { id: "review", name: "Readiness review", description: "Fund maintenance and oversight. Improves readiness without heightening tensions.", capital: 2, cash: -9 },
  { id: "mobilize", name: "Emergency mobilization", description: "Raises readiness and morale, but heightens the border crisis.", capital: 3, cash: -18 },
  { id: "mediation", name: "Request neutral mediation", description: "Seek a diplomatic reduction of tensions; success depends on regional relations.", capital: 2, cash: -5 },
  { id: "relief", name: "Civilian relief initiative", description: "Fund relief and civil institutions, improving public trust and morale.", capital: 2, cash: -12 },
  { id: "mandate", name: "Authorize emergency war mandate", description: "Enter an abstract conflict. The Treasury and the Ledger will carry the costs.", capital: 4, cash: -15 },
  { id: "ceasefire", name: "Negotiate a ceasefire", description: "Suspend the conflict and accept a reconstruction obligation.", capital: 3, cash: -8 },
] as const;

export function defenseActionReason(s: State, id: string): string | null {
  const a=defenseActions.find(x=>x.id===id), d=defenseOf(s);
  if(!a) return "Unknown directive.";
  if(s.month>12) return "The term has ended.";
  if(d.lastActionMonth===s.month) return "One defense directive per month.";
  if(s.capital<a.capital) return "Insufficient political capital.";
  if(s.treasury+a.cash<-150) return "Insufficient borrowing capacity.";
  if(id==="mandate" && (d.phase!=="crisis" || d.tension<70 || d.readiness<40)) return "Requires a severe crisis (70 tension) and 40 readiness.";
  if(id==="ceasefire" && d.phase!=="conflict") return "No active conflict.";
  return null;
}

export function issueDirective(s: State,id: string): State {
  if(defenseActionReason(s,id)) return s;
  const a=defenseActions.find(x=>x.id===id)!;
  let d={...defenseOf(s),lastActionMonth:s.month}, ledger=s.ledger, stats=s.stats, rng=s.rng;
  const addDebt=(entry: Omit<Entry,"status"|"renegotiations"|"origin"|"history">, text:string) => {
    ledger=[...ledger,note({...entry,status:"active",renegotiations:0,origin:"government"},s.month,text)];
  };
  let text: string=a.name+" authorized.";
  if(id==="review") d.readiness+=10;
  if(id==="mobilize"){d.readiness+=14;d.morale+=6;d.tension+=15;}
  if(id==="mediation"){
    const [roll,r]=next(rng);rng=r;
    const success=roll<0.45+diplomacyOf(s).relations.regional/200;
    d.tension-=success?22:5;text=success?"Neutral mediation reduced tensions.":"Mediation stalled; dialogue remains open.";
  }
  if(id==="relief"){d.morale+=8;stats=applyEventStats(stats,{trust:4,stability:2});}
  if(id==="mandate"){
    d.phase="conflict";d.tension=100;
    addDebt({id:`war-mandate-${s.month}`,title:"Emergency military funding commitments",creditor:"army",severity:4,cost:40,monthsLeft:3},"The war mandate created new military obligations.");
  }
  if(id==="ceasefire"){
    d.phase="ceasefire";d.tension=35;
    addDebt({id:`reconstruction-${s.month}`,title:"Post-conflict reconstruction and relief",creditor:"unions",severity:4,cost:35,monthsLeft:4},"The ceasefire entails a commitment to reconstruction.");
  }
  d={...d,readiness:clamp(d.readiness),morale:clamp(d.morale),tension:clamp(d.tension),history:[...d.history,{month:s.month,text}]};
  if(d.tension>=55 && d.phase==="peace")d.phase="crisis";
  return {...s,defense:d,ledger,stats,rng,capital:s.capital-a.capital,treasury:s.treasury+a.cash,log:[...s.log,`Month ${s.month}: ${text}`]};
}

export const defenseBudget = (s: State) => defenseOf(s).phase==="conflict" ? 25 : defenseOf(s).phase==="crisis" ? 6 : 0;

export function securityMonth(s: State): State {
  let d={...defenseOf(s)},ledger=s.ledger,stats=s.stats,log=s.log;
  const old=d.phase;
  if(d.phase==="conflict"){
    d.conflictMonths++;d.readiness-=7;d.morale-=5;
    stats=applyEventStats(stats,{trust:-4,stability:-3,economy:-3});
    ledger=[...ledger,note({id:`conflict-relief-${s.month}`,title:`Conflict-related relief obligations (${s.month}/1980)`,creditor:"unions",severity:3,cost:12,monthsLeft:3,status:"active",renegotiations:0,origin:"crisis"},s.month,"Conflict displaced public services and created relief obligations.")];
  } else {
    const relations=diplomacyOf(s).relations.regional;
    d.tension+= (s.month>=5&&s.month<=8?7:-2)+(relations<40?5:relations>=65?-5:0)+(s.stats.stability<30?3:0);
    d.readiness-=1;
    if(d.tension>=55)d.phase="crisis";
    else if(d.tension<40)d.phase="peace";
  }
  if(d.phase!==old){const text=d.phase==="crisis"?"Border tensions have become a formal crisis.":"Border tensions have eased.";d.history=[...d.history,{month:s.month,text}];log=[...log,`Month ${s.month}: ${text}`];}
  return {...s,defense:{...d,readiness:clamp(d.readiness),morale:clamp(d.morale),tension:clamp(d.tension)},ledger,stats,log};
}
