// Closes the app at random moments of a hand, reopens it from what was saved, and checks the hand comes back the same.
// Usage: node js/sim/reopen.js [hands] [seed]      run after any change to js/engine/ or to how games are saved
import { Game, Sitting, CASH_STAKES, LADDER, CHIP_CHOICES, EVERY_CHOICES } from '../app/game.js';
import { RNG } from '../engine/cards.js';
const ls={}; globalThis.localStorage={getItem:k=>ls[k]??null,setItem:(k,v)=>{ls[k]=String(v)},removeItem:k=>{delete ls[k]}};
const N=+process.argv[2]||1500, rng=new RNG(+process.argv[3]||7); let bad={},n=0,re=0,left=0,forced=0,quit=0; const err=(k,x)=>{(bad[k]??={n:0,eg:x}).n++;};
const human=v=>{const x=rng.next(); if(v.toCall===0)return x<.7?{kind:'check'}:{kind:'raise',to:v.minRaiseTo}; return x<.35?{kind:'fold'}:x<.9?{kind:'call'}:{kind:'raise',to:rng.next()<.3?v.maxTo:v.minRaiseTo}};
const lite=e=>{const{history,view,line,...l}=e;return JSON.stringify(l)};
const load=()=>new Game(JSON.parse(ls['hgp.v2.state']));
const mk=(g,mode,cfg)=>{const s=new Sitting(g,mode,cfg,null);s.ev=[];s.table.listeners.push(e=>s.ev.push(lite(e)));return s};
while(n<N){ let g=new Game(null); g.s.bankroll=5e7; g.s.ladder.unlocked=12; g.save();
  const cash=rng.next()<.5, level=1+rng.int(12), stake=CASH_STAKES[rng.int(CASH_STAKES.length)];
  let sit=mk(g,cash?'cash':'tourney',cash?{stake}:{level,structure:{kind:'custom',chips:CHIP_CHOICES[rng.int(5)],every:EVERY_CHOICES[rng.int(6)]}});
  for(let k=0;k<35&&n<N;k++){
    if(sit.humanStack<=0){ if(cash) sit.rebuyHuman(); else break; }
    if(!cash&&sit.tourneyState().over)break; sit.prepareHand(); if(sit.cleanedOut)break;
    n++; sit.ev=[]; const start=sit.table.stacks.slice(); const bank0=g.s.bankroll;
    let gen=sit.beginHand(), r=gen.next(), closes=0; sit.noteHand(0);
    for(;;){
      if(rng.next()<.3&&closes<3){ // the phone closes the app here
        closes++; const before=sit.ev.slice(), hole=JSON.stringify(sit.table.hole), st=sit.table.stacks.slice(), view=r.done?null:JSON.stringify([r.value.type,r.value.view.pot,r.value.view.toCall,r.value.view.stacks,r.value.view.board]);
        const g2=load(); const h=g2.openHand(); if(!h){err('no open hand',[n,g2.s.current?.snap?.handsHere]);break}
        if(rng.next()<.12){ // not going back
          left++; const c=g2.s.current, m=c.mode, snap={...c.snap}; const tot0=g2.s.bankroll; const res=g2.settleAbandoned(); if(!res)err('no result'); if(res.refunded)err('refunded',snap); if(g2.openHand()||g2.s.current)err('still open');
          if(m==='cash'){ if(res.cashOut<0||g2.s.bankroll!==tot0+res.cashOut-(res.backerPaid??0))err('cash settle',res); if(r.done&&res.cashOut!==sit.table.stacks[0])err('finished hand paid wrong',[res.cashOut,sit.table.stacks[0]]); }
          else if(!(res.place>=1&&res.place<=6))err('place',res);
        }
        const snap=g2.s.current?.snap; let g3=g2; if(!snap){g3=load(); /* the save above overwrote it */ sit=null; break;}
        const s2=mk(g3,snap.mode,{stake:CASH_STAKES.find(x=>x.id===snap.stakeId),level:snap.level,resume:snap}); if(!s2.open)err('lost the hand'); if(JSON.stringify(s2.structure)!==JSON.stringify(sit.structure))err('different setup',[sit.structure,s2.structure]);
        gen=s2.beginHand(); r=gen.next(); re++; s2.noteHand(before.length);
        const a=before.filter(x=>!x.includes('"chat"')||x.includes('"action"')), b=s2.ev.filter(x=>!x.includes('"chat"')||x.includes('"action"'));
        for(let i=0;i<Math.max(a.length,b.length);i++) if(a[i]!==b[i]){err('different event',[a[i],b[i]]);break}
        if(JSON.stringify(s2.table.hole)!==hole)err('different cards'); if(JSON.stringify(s2.table.stacks)!==JSON.stringify(st))err('different stacks');
        const v2=r.done?null:JSON.stringify([r.value.type,r.value.view.pot,r.value.view.toCall,r.value.view.stacks,r.value.view.board]); if(v2!==view)err('different question',[view,v2]);
        sit=s2; g=g3;
      }
      if(r.done)break;
      r=gen.next(r.value.type==='decide'?{...human(r.value.view),think:1,ms:500}:rng.next()<.5); sit.noteHand(0);
    }
    if(!sit)break;
    sit.afterHand({startStacks:start}); if(ls['hgp.v2.hand'])err('note left behind');
    const tot=sit.table.stacks.reduce((a,b)=>a+b,0)+sit.table.dead, t0=start.reduce((a,b)=>a+b,0); if(tot!==t0&&!closes&&!sit.dead0)forced++;
  }
  if(sit&&g.s.current){ if(!cash&&!sit.tourneyState().over){ if(sit.humanStack>0){sit.table.stacks[0]=0;sit.finishOrder.push(0)} sit.simulateRest(); } sit.finish(); if(g.s.current)err('not closed'); }
}
console.log(`${n} hands, reopened ${re} times, left instead ${left}`, Object.keys(bad).length?JSON.stringify(bad,null,1).slice(0,2500):'no problems');
