const arrayFields=['ledger','parties','enacted','courted','seen','acted','log'];
export function parseSave(raw){
  const data=JSON.parse(raw);
  const s=data?.state;
  if(data?.version!==1||!s||!Number.isInteger(s.month)||s.month<1||s.month>13
    ||!['treasury','capital','rng','copper','answered','characterRng'].every(k=>Number.isFinite(s[k]))
    ||!arrayFields.every(k=>Array.isArray(s[k]))
    ||!['economy','unemployment','trust','stability','capacity'].every(k=>Number.isFinite(s.stats?.[k]))
    ||!s.clues||!s.lastCrisis||!s.parties.length
    ||!s.parties.every(p=>p&&typeof p.id==='string'&&Number.isInteger(p.seats)&&Number.isFinite(p.attitude))
    ||s.parties.reduce((n,p)=>n+p.seats,0)!==120
    ||!s.ledger.every(d=>d&&typeof d.id==='string'&&typeof d.title==='string'&&Number.isFinite(d.cost)&&d.cost>=0&&Number.isFinite(d.severity)&&Number.isFinite(d.monthsLeft)&&['active','called_in','negotiated','fulfilled','disputed','expired'].includes(d.status))
    ||!(data.result===null||(s.month===13&&Number.isInteger(data.result)&&data.result>=0&&data.result<=120)))throw Error('Invalid Republic save');
  return data;
}
