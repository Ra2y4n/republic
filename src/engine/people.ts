import characters from "../data/characters.json";
import type { State } from "./turn";
import { note, open } from "./ledger";
import { shift } from "./parliament";

export interface People { relations: Record<string,number>; lastActionMonth: number; promises: Record<string,string>; resolved: string[]; history: { month:number; text:string }[] }
const caucus: Record<string,string> = {castan:"order",doss:"liberal",ibarre:"unity",vell:"order",orlec:"unity",marrane:"liberal",kettary:"labour",oru:"highland",ferrow:"liberal",serrin:"unity"};
export const newPeople = (): People => ({relations:Object.fromEntries(characters.map(c=>[c.id,c.loyalty])),lastActionMonth:0,promises:{},resolved:[],history:[]});
export const peopleOf = (s:State) => s.people ?? newPeople();
const clamp=(n:number)=>Math.max(0,Math.min(100,n));

export const peopleActions = [
  {id:"audience",name:"Private audience",description:"Hear grievances and build a working relationship.",capital:2,cash:0},
  {id:"review",name:"Request archival review",description:"Uncover one additional clue through the civilian archives.",capital:2,cash:-3},
  {id:"pledge",name:"Promise institutional funding",description:"Win political support now, with a public funding commitment due in three months.",capital:3,cash:0}
] as const;

export function peopleActionReason(s:State,id:string,personId:string):string|null {
  const a=peopleActions.find(a=>a.id===id), c=characters.find(c=>c.id===personId),p=peopleOf(s);
  if(!a||!c)return "Unknown political decision.";
  if(s.month>12)return "The term has ended.";
  if(p.lastActionMonth===s.month)return "One political consultation per month.";
  if(s.capital<a.capital)return "Insufficient political capital.";
  if(s.treasury+a.cash<-150)return "Insufficient borrowing capacity.";
  if(id==="review"&&(s.clues[personId]??0)>=c.clues.length)return "All available archival clues have been recovered.";
  if(id==="pledge"&&p.promises[personId])return "A funding promise has already been recorded for this person.";
  if(id==="pledge"&&s.month>9)return "A three-month funding commitment cannot mature within this term.";
  return null;
}

export function consultPerson(s:State,id:string,personId:string):State {
  if(peopleActionReason(s,id,personId))return s;
  const a=peopleActions.find(a=>a.id===id)!, c=characters.find(c=>c.id===personId)!,p=peopleOf(s);
  const relations={...p.relations},promises={...p.promises};
  let ledger=s.ledger,clues=s.clues,parties=s.parties;
  let text=a.name+": "+c.name+".";
  if(id==="audience")relations[personId]=clamp(relations[personId]+12);
  if(id==="review"){
    const seen=s.clues[personId]??0;clues={...clues,[personId]:seen+1};
    text+=" "+c.clues[seen];
    // Archival scrutiny strains the working relationship; it can reveal a sealed obligation.
    relations[personId]=clamp(relations[personId]-5);
    if(seen+1>=c.clues.length)ledger=ledger.map(e=>e.visibility==="sealed"&&e.creditor===personId?note({...e,visibility:"public"},s.month,"Civilian archival review exposed this obligation."):e);
  }
  if(id==="pledge"){
    const debtId="pledge-"+personId;
    promises[personId]=debtId;
    relations[personId]=clamp(relations[personId]+15);
    parties=shift(parties,caucus[personId],0.35);
    ledger=[...ledger,note({id:debtId,title:"Institutional funding pledge: "+c.name,creditor:personId,severity:3,cost:18,monthsLeft:3,status:"active",renegotiations:0,origin:"government"},s.month,"The President promised funding in exchange for institutional cooperation.")];
  }
  return {...s,capital:s.capital-a.capital,treasury:s.treasury+a.cash,ledger,clues,parties,people:{...p,relations,promises,lastActionMonth:s.month,history:[...p.history,{month:s.month,text}]},log:[...s.log,"Month "+s.month+": "+text]};
}

/** A promise changes the relationship only once when the ledger closes it. */
export function reconcilePromises(s:State):State {
  const p=peopleOf(s),relations={...p.relations},resolved=[...p.resolved],history=[...p.history];
  let log=s.log;
  for(const [id,debtId] of Object.entries(p.promises)){
    if(resolved.includes(debtId))continue;
    const e=s.ledger.find(e=>e.id===debtId);
    if(!e||open(e))continue;
    const name=characters.find(c=>c.id===id)?.name??id;
    const met=e.status==="fulfilled";
    relations[id]=clamp(relations[id]+(met?10:-30));
    resolved.push(debtId);
    const text=name+(met?" acknowledges the fulfilled funding promise.":" withdraws confidence after the funding promise was broken.");
    history.push({month:s.month,text});log=[...log,"Month "+s.month+": "+text];
  }
  return {...s,people:{...p,relations,resolved,history},log};
}
