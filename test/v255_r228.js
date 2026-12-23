// v255 (R228 — 평가봇 v252 리그 현실성 5점: 미국 팀 도루 228 ~ 257 · 일본 홈런왕 17 ~ 25 · 팀 홈런 59 ~ 76 · 득점 3.40 → 2.87 해마다 하락): 리그 도루 시도 배율 · 일본 홈런 · 공인구 조정 폭
const path=require('path');const SL=require(path.resolve(__dirname,'run.js'));let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
// 1. 설정: 미국 · 일본 도루 시도 배율 · 일본 홈런 · 공인구 폭(한국 · 대만 그대로)
{const E=SL.BAL.ENV,F=SL.LONG_FX;E.US.stl===0.5&&E.JP.stl<=0.6&&!E.KR.stl&&E.JP.hr>=0.72&&E.KR.hr===1.12&&F.ballLo===0.9&&F.ballHi===1.12&&F.ballStep===0.05&&F.ballDead===0.03?ok('도루 시도 배율 미국 0.5 · 일본 0.6 아래 · 일본 홈런 0.72 이상(v270: 0.48 · 0.80) · 공인구 0.90 ~ 1.12 · 한 해 ±0.05 · 3% 안 그대로'):bad('설정 '+JSON.stringify({us:E.US,jp:E.JP,f:[F.ballLo,F.ballHi,F.ballStep,F.ballDead]}));}
// 2. 한 시즌 엔진: 미국 팀 도루 · 일본 홈런 · 득점이 실제 범위 안
function one(lg,seed){SL.newGame(seed,2,{league:lg});let S=SL.state();S.auto={};let n=0;while(S.phase==='season'&&!S.post&&n++<600){SL.playDayAuto();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}
  const ut=SL.userTeam();const ts=SL.compTeams(SL.compOf(ut));const ids=new Set(ts.map(t=>t.id));const ps=Object.values(S.players).filter(p=>p.cur&&ids.has(p.teamId));const sum=k=>ps.reduce((a,p)=>a+(p.cur[k]||0),0);
  const games=ts.reduce((a,t)=>a+t.rec.w+t.rec.l,0)/2;const hrL=Math.max(...ps.filter(p=>!SL.isPitcher(p)).map(p=>p.cur.hr||0));return {sb:Math.round(sum('sb')/ts.length),hr:Math.round(sum('hr')/ts.length),rpg:Math.round(sum('pR')/Math.max(1,games)/2*100)/100,hrL};}
{const u=one('US',7);u.sb>=80&&u.sb<=175&&u.hr>=140&&u.hr<=230&&u.rpg>=3.7&&u.rpg<=5?ok(`미국 1시즌: 팀 도루 ${u.sb}(예전 257) · 팀 홈런 ${u.hr} · 경기당 ${u.rpg}점 · 홈런왕 ${u.hrL}`):bad('미국 '+JSON.stringify(u));}
{const j=one('JP',7);j.sb>=40&&j.sb<=120&&j.hr>=75&&j.hr<=135&&j.hrL>=22&&j.rpg>=3.1&&j.rpg<=4.2?ok(`일본 1시즌: 팀 도루 ${j.sb}(예전 154) · 팀 홈런 ${j.hr}(예전 76) · 홈런왕 ${j.hrL} · 경기당 ${j.rpg}점`):bad('일본 '+JSON.stringify(j));}
console.log(fails?`v255 실패 ${fails}`:'v255 통과');process.exit(fails?1:0);
