import { newGame } from '../dist/src/engine/newGame.js';
import { endMonth, propose, payDebt, courtParty, confidenceVote } from '../dist/src/engine/turn.js';
import { currentEvent, choose, eventChoiceReason } from '../dist/src/engine/events.js';
import { legacy } from '../dist/src/engine/legacy.js';

const plans = { idle: [], payer: [], builder: ['rail','works','civil','export'], fiscal: ['customs','tax','freeze'], balanced: ['customs','procurement','civil','export'] };
const reports=[];
for(const [name,plan] of Object.entries(plans)){
  let wins=0,money=0,arrears=0,score=0;
  for(let i=0;i<200;i++){
    let s=newGame(`preview-holdout-${i}`);
    while(s.month<=12){
      const e=currentEvent(s);if(e)s=choose(s,e.choices.findIndex((_,i)=>!eventChoiceReason(s,i)));
      for(const p of plan)s=propose(s,p);
      if(name!=='idle'){
        for(const d of s.ledger)if(d.monthsLeft<=1)s=payDebt(s,d.id);
        if(s.month>=8)for(const p of ['highland','labour','liberal'])s=courtParty(s,p);
      }
      s=endMonth(s);
    }
    const vote=confidenceVote(s);wins+=vote>=61?1:0;money+=s.treasury;
    arrears+=s.ledger.filter(x=>x.id.startsWith('arrears-')).length;score+=legacy(s,vote).score;
  }
  reports.push({strategy:name,winRate:`${wins/2}%`,meanTreasury:Math.round(money/200),meanArrears:(arrears/200).toFixed(1),meanLegacy:Math.round(score/200)});
}
console.table(reports);
