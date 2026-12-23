import type { State } from "./turn";
import { defenseOf } from "./defense";
import { note } from "./ledger";
import { next } from "./rng";
import { applyEventStats } from "./stats";

export type RegionStatus = "civilian" | "contested" | "interim" | "autonomous";
export interface Region { id: string; name: string; role: string; trust: number; services: number; access: number; status: RegionStatus }
export interface Regions { areas: Region[]; lastActionMonth: number; history: { month: number; text: string }[] }
const initialAreas: Region[] = [
  { id: "meren", name: "Meren", role: "Capital and institutions", trust: 57, services: 62, access: 100, status: "civilian" },
  { id: "highlands", name: "Highlands", role: "Mining and rural communities", trust: 42, services: 39, access: 100, status: "civilian" },
  { id: "coast", name: "Coastal districts", role: "Ports and commerce", trust: 53, services: 50, access: 100, status: "civilian" },
  { id: "frontier", name: "Frontier district", role: "Border communities", trust: 49, services: 45, access: 100, status: "civilian" },
];
export const newRegions = (): Regions => ({ areas: initialAreas.map(r=>({...r})), lastActionMonth: 0, history: [] });
export const regionsOf = (s: State) => s.regions ?? newRegions();
const clamp = (n: number) => Math.max(0, Math.min(100, n));
export const regionalActions = [
  { id: "services", name: "Restore public services", description: "Investment in local infrastructure and community services.", capital: 2, cash: -11 },
  { id: "council", name: "Convene a local council", description: "Invite civic representatives to negotiate grievances and improve public confidence.", capital: 2, cash: -4 },
  { id: "rebuild", name: "Reconstruction grant", description: "Rebuild damaged public institutions with a deferred funding obligation.", capital: 3, cash: -7 },
  { id: "autonomy", name: "Negotiate autonomy charter", description: "Recognize local self-government through a regional accord.", capital: 3, cash: -3 },
  { id: "transition", name: "Restore civilian administration", description: "End interim administration when representative institutions and public services are ready.", capital: 3, cash: -6 },
] as const;

export function regionalActionReason(s: State, id: string, regionId: string): string | null {
  const a=regionalActions.find(x=>x.id===id), r=regionsOf(s).areas.find(x=>x.id===regionId);
  if(!a||!r)return "Unknown regional decision.";
  if(s.month>12)return "The term has ended.";
  if(regionsOf(s).lastActionMonth===s.month)return "One regional authorization per month.";
  if(s.capital<a.capital)return "Insufficient political capital.";
  if(s.treasury+a.cash<-150)return "Insufficient borrowing capacity.";
  if(id==="rebuild"&&r.services>=80)return "Services are already functioning well.";
  if(id==="autonomy"&&(r.id==="meren"||r.status==="autonomous"||r.status==="contested"||r.trust<40))return "Requires a non-capital district, local confidence of 40 and no active dispute.";
  if(id==="transition"&&(r.status!=="interim"||r.trust<50||r.services<50||r.access<65))return "Requires interim status, trust and services of 50, and administrative access of 65.";
  return null;
}

export function governRegion(s: State,id: string,regionId:string): State {
  if(regionalActionReason(s,id,regionId))return s;
  const a=regionalActions.find(x=>x.id===id)!, regions=regionsOf(s);
  let ledger=s.ledger;
  const areas=regions.areas.map(r=>{
    if(r.id!==regionId)return r;
    let nextRegion={...r};
    if(id==="services"){nextRegion.services+=12;nextRegion.trust+=5;}
    if(id==="council"){nextRegion.trust+=10;nextRegion.access+=6;}
    if(id==="rebuild"){
      nextRegion.services+=18;nextRegion.trust+=6;
      ledger=[...ledger,note({id:`regional-rebuild-${s.month}`,title:`Reconstruction grant: ${r.name}`,creditor:"unions",severity:3,cost:18,monthsLeft:4,status:"active",renegotiations:0,origin:"government"},s.month,"Deferred funding for the district's reconstruction.")];
    }
    if(id==="autonomy"){nextRegion.status="autonomous";nextRegion.trust+=12;nextRegion.access=100;}
    if(id==="transition"){nextRegion.status="civilian";nextRegion.trust+=8;nextRegion.access=100;}
    return {...nextRegion,trust:clamp(nextRegion.trust),services:clamp(nextRegion.services),access:clamp(nextRegion.access)};
  });
  const text=`${a.name}: ${areas.find(r=>r.id===regionId)!.name}.`;
  return {...s,ledger,capital:s.capital-a.capital,treasury:s.treasury+a.cash,regions:{...regions,areas,lastActionMonth:s.month,history:[...regions.history,{month:s.month,text}]},log:[...s.log,`Month ${s.month}: ${text}`]};
}

/** Local disruptions reduce tax collection; the cost of interim government remains visible. */
export function regionalBudget(s:State){
  const areas=regionsOf(s).areas;
  return { regionalRevenue:Math.round(areas.reduce((n,r)=>n+(r.services-49)/8+(r.trust-50)/12,0)), regionalCost:areas.filter(r=>r.status==="interim").length*7+areas.filter(r=>r.status==="contested").length*10 };
}

export function regionalMonth(s:State):State {
  const existing=regionsOf(s), defense=defenseOf(s);
  let rng=s.rng,history=[...existing.history],log=s.log;
  const areas=existing.areas.map(r=>{
    let area={...r};
    if(r.id==="frontier"&&defense.phase==="conflict"){
      const [roll,n]=next(rng);rng=n;
      area.status="contested";
      // Abstract administrative access, not a tactical battle simulation.
      area.access+=(defense.readiness+defense.morale-120)/14+(roll-0.5)*12-7;
      area.services-=6;area.trust-=5;
    }else if(r.status==="contested"){
      area.status="interim";area.access=Math.max(50,area.access);
    }else if(r.status==="interim"){
      area.access+=3;
      if(area.services<40)area.trust-=2;
    }
    if(s.lastBudget?.arrears)area.services-=2;
    if(s.stats.trust<35)area.trust-=1;
    if(area.status!==r.status){const text=`${area.name}: ${area.status} administration.`;history.push({month:s.month,text});log=[...log,`Month ${s.month}: ${text}`];}
    return {...area,trust:clamp(area.trust),services:clamp(area.services),access:clamp(area.access)};
  });
  const worst=areas.filter(r=>r.trust<30||r.services<25).length;
  return {...s,rng,regions:{...existing,areas,history},stats:worst?applyEventStats(s.stats,{stability:-Math.min(4,worst),trust:-Math.min(3,worst)}):s.stats,log};
}
