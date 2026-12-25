// 둘째 시안(v2) 「한 이닝」: 지금 게임을 「타석」 진행으로 한 타석씩 넘기며 찍음 → P2/ (오른쪽 시안의 재료 — 그림은 모두 지금 게임 것)
// 쓰임: NODE_PATH=$(npm root -g) node tools/mock/inn2.js   → 그다음 python3 tools/mock/inn2.py
const {open}=require('./open.js');const fs=require('fs'),path=require('path');const d=path.join(__dirname,'P2');fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});
(async()=>{const o=await open({state:'season'}),p=o.p;await p.evaluate(()=>{SL.state().rng=28757>>>0;UI.startGame();});await p.waitForTimeout(500);
 for(let i=0;i<5;i++)await o.tap(/^이닝 끝까지/,500);await p.waitForTimeout(2600);await p.screenshot({path:d+'/a_before.png'});
 const st=()=>p.evaluate(()=>{const lg=SL.state().liveGame;return {inn:lg.inn,half:lg.half,outs:lg.outs,sc:lg.score.slice(),pa:lg.paCount,last:String((lg.log[lg.log.length-1]||{}).text||'')};});
 await p.evaluate(()=>UI.set('stepMode','pa'));const L=[];let k=0;
 for(let g=0;g<12;g++){const a=await st();await p.evaluate(()=>UI.step('pa'));await p.waitForTimeout(30);const b=await st();if(b.pa===a.pa&&b.inn===a.inn&&b.half===a.half)continue;   // 공수교대 안내 화면은 건너뜀
  k++;await o.film(d,'p'+k,48);const lg=await p.evaluate(()=>{const lg=SL.state().liveGame;const e=[...lg.log].reverse().find(x=>x.pid&&x.type!=='p');return e?{t:e.type,x:String(e.text).replace(/<[^>]+>/g,''),nm:SL.state().players[e.pid].name}:null;});L.push(Object.assign({k,sc:b.sc,outs:b.outs},lg));console.log(k,JSON.stringify(lg),b.sc.join(':'));if(b.half!==a.half||b.inn!==a.inn)break;}
 fs.writeFileSync(d+'/pa.json',JSON.stringify(L));await o.close();})();
