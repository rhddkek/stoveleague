// v270 (R244): 해외 리그 기록 — 실제 순위표(일본 2025 · 2026 · 대만 2024 · 2025) 범위 안. 한 시즌 × 두 시드 평균 · 한국 · 미국 설정 그대로 · 드래프트 규칙은 구단을 가리지 않음
const path=require('path');const SL=require(path.resolve(__dirname,'run.js'));let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
{const E=SL.BAL.ENV;E.KR.hit===0.905&&E.KR.zone===-0.03&&E.US.hit===0.79&&E.US.stl===0.5?ok('한국 · 미국 환경 그대로'):bad('한국 · 미국 '+JSON.stringify({k:E.KR,u:E.US}));}
function one(lg,seed){SL.newGame(seed,2,{league:lg});const S=SL.state();S.auto={};let n=0;while(S.phase==='season'&&!S.post&&n++<600){SL.playDayAuto();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}
  const ts=SL.compTeams(SL.compOf(SL.userTeam()));const ids=new Set(ts.map(t=>t.id));const ps=Object.values(S.players).filter(p=>p.cur&&ids.has(p.teamId));const s=k=>ps.reduce((a,p)=>a+(p.cur[k]||0),0);const g=ts.reduce((a,t)=>a+t.rec.w+t.rec.l+(t.rec.d||0),0);
  return {avg:s('h')/s('ab'),obp:(s('h')+s('bb'))/s('pa'),rpg:s('pR')/g,hr:s('hr')/ts.length,sb:s('sb')/ts.length};}
const mean=(lg,sd)=>{const A=sd.map(x=>one(lg,x));const o={};for(const k in A[0])o[k]=A.reduce((a,x)=>a+x[k],0)/A.length;return o;};
const R={JP:{avg:[.230,.256],obp:[.290,.315],rpg:[3.1,3.95],hr:[85,130],sb:[45,90]},TW:{avg:[.248,.275],obp:[.312,.338],rpg:[3.6,4.6],hr:[58,92],sb:[40,85]}};
for(const lg of ['JP','TW']){const m=mean(lg,[7,23]);const out=Object.entries(R[lg]).filter(([k,[a,b]])=>m[k]<a||m[k]>b).map(x=>x[0]);const t=`${lg==='JP'?'일본':'대만'}: 타율 ${m.avg.toFixed(3)} · 출루 ${m.obp.toFixed(3)} · 경기당 ${m.rpg.toFixed(2)}점 · 팀 홈런 ${Math.round(m.hr)} · 팀 도루 ${Math.round(m.sb)}`;out.length?bad(t+' — 범위 밖 '+out.join()):ok(t);}
console.log(fails?`v270 기록 실패 ${fails}`:'v270 기록 통과');process.exit(fails?1:0);
