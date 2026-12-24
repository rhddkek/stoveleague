// 손잡이마다 144경기 승수를 얼마나 바꾸나 — 저장 파일의 우리 구단이 리그 상대와 같은 난수로 N경기씩(기록에 남기지 않음). 2026-12-24 큰 틀 보고서(review/참고/큰틀_보완점_v271.md)
// 쓰임: node tools/playbot/levers.js 9000 "" <저장.json> …   (둘째 자리 = 이름 일부로 거르기, 빈 칸 = 모두) → out/playbot/levers.json
// 승수 = (승률 − base 승률) × 144 · 오차 = √(2 × .24 ÷ N ÷ 저장 수) × 144
const SL=require(require('path').resolve(__dirname,'../../test/run.js'));const fs=require('fs');
const N=+process.argv[2]||4000;const only=(process.argv[3]||'').split(',').filter(Boolean);const files=process.argv.slice(4);
const P=id=>SL.state().players[id];const ovr=p=>SL.calcOvr(p);
const isP=p=>p.pos==='SP'||p.pos==='RP';
function sim(ut,N,tac){const S=SL.state();const opp=SL.compTeams(SL.compOf(ut)).filter(t=>t.id!==ut.id);const rng0=S.rng;let w=0,rs=0,ra=0,used=0,d=0;
  for(let i=0;i<N;i++){const o=opp[i%opp.length];const home=(Math.floor(i/opp.length)%2)===0;S.rng=777+i;const k=Math.floor(i/opp.length)%5;ut.rotIdx=k;o.rotIdx=k;
    const lg=SL.createGame(home?ut.id:o.id,home?o.id:ut.id,false);const my=home?1:0;
    if(!tac)SL.stepGame(lg);else{let n=0,pa=-1;while(!lg.done&&n<20000){if(lg.paCount!==pa&&!lg.balls&&!lg.strikes){pa=lg.paCount;const t=tac(lg,my);if(t){const r=SL.setTactic(lg,my,t);if(r&&r.ok){used++;if(lg.done)break;if(SL.TACTICS[t].now&&t!=='steal'&&t!=='dsteal'){n++;continue;}}}}SL.stepPitch(lg);n++;}}
    if(lg.score[my]>lg.score[1-my])w++;else if(lg.score[my]===lg.score[1-my])d++;rs+=lg.score[my];ra+=lg.score[1-my];}
  S.rng=rng0;return {w,d,n:N,wp:w/(N-d),rs:rs/N,ra:ra/N,used:used/N};}
const reord=(ut,f)=>{ut.lineup=f(ut.lineup.slice());if(ut.plt)for(const k of ['L','R'])if(ut.plt[k]&&ut.plt[k].lineup)ut.plt[k].lineup=f(ut.plt[k].lineup.slice());};
const bench=(ut)=>ut.roster.map(P).filter(p=>p&&!isP(p)&&!p.inj&&!ut.lineup.includes(p.id)).sort((a,b)=>ovr(b)-ovr(a));
const V={
 base:()=>{},
 '타순 거꾸로':ut=>reord(ut,L=>L.reverse()),
 '타순 약한 타자부터':ut=>reord(ut,L=>L.sort((a,b)=>ovr(P(a))-ovr(P(b)))),
 '주전 1명을 벤치로':ut=>{ut.plt=null;const best=ut.lineup.slice().sort((a,b)=>ovr(P(b))-ovr(P(a)))[0];const p=P(best);const c=bench(ut).find(q=>q.pos===p.pos)||bench(ut)[0];if(!c)return 'x';const i=ut.lineup.indexOf(best);ut.lineup[i]=c.id;ut.pos[c.id]=ut.pos[best];delete ut.pos[best];return `${p.name} ${p.pos} ${ovr(p)} → ${c.name} ${c.pos} ${ovr(c)}`;},
 '1선발 빠짐':ut=>{const r=ut.rotation.slice().sort((a,b)=>ovr(P(b))-ovr(P(a)))[0];const c=ut.roster.map(P).filter(p=>p&&isP(p)&&!p.inj&&!ut.rotation.includes(p.id)&&p.id!==ut.closer).sort((a,b)=>(b.attrs.stamina+ovr(b))-(a.attrs.stamina+ovr(a)))[0];ut.rotation[ut.rotation.indexOf(r)]=c.id;return `${P(r).name} ${ovr(P(r))} → ${c.name} ${c.pos} ${ovr(c)}`;},
 '마무리 = 가장 약한 불펜':ut=>{const b=ut.bullpen.filter(id=>P(id)&&!P(id).inj).sort((a,c)=>ovr(P(a))-ovr(P(c)));const o=ut.closer;ut.closer=b[0];ut.rpRole={};b.slice(-3).forEach(id=>ut.rpRole[id]='mop');return `${o!=null?P(o).name+' '+ovr(P(o)):'-'} → ${P(b[0]).name} ${ovr(P(b[0]))} · 상위 셋 패전조`;},
};
for(const k of ['run','big','small','def'])V['팀 전략 '+SL.STYLE[k].ko]=ut=>{if(SL.styleSet)SL.styleSet(k);ut.style=ut.style;return SL.styleOf?SL.styleOf(ut):'';};
V['강판 모두 빠르게']=ut=>{for(const id of ut.rotation){const p=P(id);p.pol=Object.assign({},p.pol,{hook:'early'});}};
V['강판 모두 늦게']=ut=>{for(const id of ut.rotation){const p=P(id);p.pol=Object.assign({},p.pol,{hook:'late'});}};
V['장비 3명(타자 컨택 · 파워 +1.2)']=ut=>{ut.lineup.slice().sort((a,b)=>ovr(P(a))-ovr(P(b))).slice(0,3).forEach(id=>{P(id).attrs.contact+=1.2;P(id).attrs.power+=1.2;P(id)._ov=null;});};
V['주전 9명 +1']=ut=>{ut.lineup.forEach(id=>{const a=P(id).attrs;for(const k of ['contact','power','eye','speed','defense'])if(a[k]!=null)a[k]+=1;});};
V['투수 전원 +1']=ut=>{ut.rotation.concat(ut.bullpen).forEach(id=>{const a=P(id).attrs;for(const k of ['velocity','control','breaking','stamina','stuff','movement'])if(a[k]!=null)a[k]+=1;});};
const drop=(p,n)=>{for(const k in p.attrs)if(typeof p.attrs[k]==='number')p.attrs[k]=Math.max(20,p.attrs[k]-n);p._ov=null;p._cap=null;};
V['1선발 −15점']=ut=>{const r=ut.rotation.slice().sort((a,b)=>ovr(P(b))-ovr(P(a)))[0];drop(P(r),15);};
V['주전 타자 1명 −15점']=ut=>{const r=ut.lineup.slice().sort((a,b)=>ovr(P(b))-ovr(P(a)))[1];drop(P(r),15);};
V['주전 타자 1명 +5점']=ut=>{const r=ut.lineup.slice().sort((a,b)=>ovr(P(b))-ovr(P(a)))[4];drop(P(r),-5);};
V['마무리 −15점']=ut=>{drop(P(ut.closer!=null?ut.closer:ut.bullpen[0]),15);};
const df=(lg,my)=>lg.score[my]-lg.score[1-my];const off=(lg,my)=>lg.half===my;
const T={
 '작전 · 도루(성공 80% 이상)':(lg,my)=>off(lg,my)&&Math.abs(df(lg,my))<5&&SL.tacOk(lg,my,'steal').ok&&(SL.tacOdds(lg,'steal')||0)>=80?'steal':null,
 '작전 · 도루(되는 대로)':(lg,my)=>off(lg,my)&&SL.tacOk(lg,my,'steal').ok?'steal':null,
 '작전 · 보내기 번트(7회~ · 1점 차)':(lg,my)=>off(lg,my)&&lg.inn>=7&&Math.abs(df(lg,my))<=1&&lg.outs===0&&SL.tacOk(lg,my,'bunt').ok?'bunt':null,
 '작전 · 보내기 번트(무사 주자 늘)':(lg,my)=>off(lg,my)&&lg.outs===0&&SL.tacOk(lg,my,'bunt').ok?'bunt':null,
 '작전 · 히트 앤드 런(늘)':(lg,my)=>off(lg,my)&&SL.tacOk(lg,my,'hitrun').ok?'hitrun':null,
 '작전 · 팀배팅(득점권 늘)':(lg,my)=>off(lg,my)&&lg.outs<2&&SL.tacOk(lg,my,'team').ok?'team':null,
 '작전 · 공 기다리기(늘)':(lg,my)=>off(lg,my)&&SL.tacOk(lg,my,'wait').ok?'wait':null,
 '작전 · 땅볼 유도(1루 주자 늘)':(lg,my)=>!off(lg,my)&&lg.bases[0]&&lg.outs<2&&SL.tacOk(lg,my,'gb').ok?'gb':null,
 '작전 · 땅볼 유도(늘)':(lg,my)=>!off(lg,my)&&SL.tacOk(lg,my,'gb').ok?'gb':null,
};
const out=JSON.parse(fs.existsSync('out/playbot/levers.json')?fs.readFileSync('out/playbot/levers.json','utf8'):'{}');
for(const f of files){const txt=fs.readFileSync(f,'utf8');const nm=f.split('/').pop();out[nm]=out[nm]||{};
  for(const k of [...Object.keys(V),...Object.keys(T)]){if(only.length&&!only.some(o=>k.includes(o)))continue;SL.load(txt);const ut=SL.userTeam();let note='';if(V[k])note=V[k](ut)||'';const t0=Date.now();const r=sim(ut,N,T[k]);r.note=note;r.sec=Math.round((Date.now()-t0)/100)/10;out[nm][k]=r;console.log(nm,k,'승률',r.wp.toFixed(4),'득점',r.rs.toFixed(2),'실점',r.ra.toFixed(2),r.used?('경기당 '+r.used.toFixed(2)+'번'):'',note,r.sec+'s');fs.writeFileSync('out/playbot/levers.json',JSON.stringify(out));}}
