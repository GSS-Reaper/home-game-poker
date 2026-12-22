// heads-up and short-stack behaviour of every style: node js/sim/headsup.js
const R="../";const {Table}=await import(R+'engine/table.js');const {RNG}=await import(R+'engine/cards.js');const {defaultRoster}=await import(R+'ap/cast.js');const {AP}=await import(R+'ap/player.js');const {Director}=await import(R+'ap/expression.js');
const rng=new RNG(5),C={};const T=(k,a)=>{(C[k]??={n:0})[a]=(C[k][a]??0)+1;C[k].n++;};
const chars=[...defaultRoster(31),...defaultRoster(77)];
for(let m=0;m<1400;m++){const two=rng.sample(chars,2).map(c=>new AP(c,{rng:new RNG(rng.int(1e9)),director:new Director(),humanName:'x'}));two.forEach(a=>a.startSession(24));
 const deep=m%2?2000:500;const t=new Table(two,{rng:new RNG(rng.int(1e9)),startingStack:deep,sb:25,bb:50});let ev=[];t.listeners.push(e=>ev.push(e));
 for(let h=0;h<30&&t.stacks.every(x=>x>0);h++){ev=[];t.playHandSync();let raised=0,v=0;const sb=ev[0].sbSeat;for(const e of ev){if(e.type!=='action')continue;const st=(e.stack+e.amount)/50,dep=st>8?'deep':'<=6bb';if(st>6&&st<=8)continue;
  if(e.street==='preflop'){if(e.seat===sb&&!v&&!raised){T('HU first in '+dep,e.action);T('  '+two[sb].char.family+' '+dep,e.action);}else if(raised&&e.toCallBefore)T('HU vs raise '+dep,e.action);if(e.action==='raise')raised++;v++;}
  else if(e.toCallBefore){T('post vs bet '+dep,e.action);const pr=e.toCallBefore/(e.toCallBefore+e.potBefore);if(pr<.12&&e.amount+e.stack===e.toCallBefore||(pr<.12&&e.action==='fold'&&e.stack<=e.toCallBefore))T('last chips, tiny price',e.action);}}}}
for(const[k,v]of Object.entries(C).sort())console.log(k.padEnd(28),String(v.n).padStart(6),['fold','call','raise','bet','check'].map(a=>v[a]?a+' '+(100*v[a]/v.n).toFixed(0)+'%':'').filter(Boolean).join('  '));
