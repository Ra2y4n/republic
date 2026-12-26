const arrayFields=['ledger','parties','enacted','courted','seen','acted','log'];
export function parseSave(raw){
  const data=JSON.parse(raw);
  const s=data?.state;
  if(data?.version!==1||!s||!Number.isInteger(s.month)||s.month<1||s.month>13
    ||!['treasury','capital','rng','copper','answered','characterRng'].every(k=>Number.isFinite(s[k]))
    ||!arrayFields.every(k=>Array.isArray(s[k]))
    ||!['economy','unemployment','trust','stability','capacity'].every(k=>Number.isFinite(s.stats?.[k]))
    ||!s.clues||!s.lastCrisis||!s.parties.length
    ||!s.ledger.every(d=>typeof d.id==='string'&&typeof d.title==='string'&&Number.isFinite(d.cost))
    ||!(data.result===null||(s.month===13&&Number.isInteger(data.result)&&data.result>=0&&data.result<=120)))throw Error('Invalid Republic save');
  return data;
}
