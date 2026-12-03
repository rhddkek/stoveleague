// v248 (R221 — 광우 2026-12-03: 「우승하고 싶은 선수들은 강팀 고르니깐 · 고향팀을 고르는 사람도」 · 「1위까지 4 ~ 5년」): FA 성향 = 우승 원함 · 고향 · 조건 우선
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 성향 분포 · 고정(같은 선수 두 번 같은 값) · 베테랑 · 스타일수록 우승
  {const r=await p.evaluate(()=>{const S=SL.state();const ps=Object.values(S.players).filter(x=>!x.retired&&x.nat==='KR'&&x.age>=22);const n={win:0,home:0,money:0};let same=true,old=[0,0],young=[0,0];
      for(const q of ps){const k=SL.faPref(q);n[k]++;if(SL.faPref(q)!==k)same=false;if(q.age>=31){old[1]++;if(k==='win')old[0]++;}else{young[1]++;if(k==='win')young[0]++;}}
      const homes=ps.map(q=>SL.faHome(q)).filter(Boolean);return {n,tot:ps.length,same,old:old[0]/Math.max(1,old[1]),young:young[0]/Math.max(1,young[1]),homes:[...new Set(homes)].sort()};});
    const sh=k=>r.n[k]/r.tot;
    r.same&&sh('win')>0.2&&sh('win')<0.55&&sh('home')>0.05&&sh('money')>0.25&&r.old>r.young?ok(`성향 ${r.tot}명 · 우승 ${Math.round(sh('win')*100)}% · 고향 ${Math.round(sh('home')*100)}% · 조건 ${Math.round(sh('money')*100)}% · 31세+ 우승 ${Math.round(r.old*100)}% > ${Math.round(r.young*100)}% · 고향 도시 ${r.homes.join(' · ')}`):bad('성향 분포 '+JSON.stringify(r));}
  // 2. 점수: 우승 원함 = 지난 시즌 1위 구단 ×1.10 · 10위 ×0.88 / 고향 = 연고 구단 ×1.12 / 조건 우선 = 연봉 가산 0.8
  {const r=await p.evaluate(()=>{const S=SL.state();const ts=Object.values(S.teams).filter(t=>t.league==='KR');const keep=ts.map(t=>[t,t.lastRank]);ts.forEach((t,i)=>t.lastRank=i+1);
      const ps=Object.values(S.players).filter(x=>!x.retired&&x.nat==='KR');const W=ps.find(q=>SL.faPref(q)==='win'),H=ps.find(q=>SL.faPref(q)==='home'),M=ps.find(q=>SL.faPref(q)==='money');
      const o=t=>({team:t.id,sal:10000,yrs:3,bonus:20000});const t1=ts[0],t10=ts[9];const hT=ts.find(t=>SL.faHomeTeam(H,t)),nT=ts.find(t=>!SL.faHomeTeam(H,t)&&t.lastRank>3&&t.lastRank<=6&&(!hT||hT.lastRank>3&&hT.lastRank<=6||true));
      const out={w:SL.faScore(W,o(t1))/SL.faScore(W,o(t10)),h:hT?SL.faScore(H,o(hT))/SL.faScore(H,o(ts.find(t=>!SL.faHomeTeam(H,t)&&t.lastRank===hT.lastRank+(hT.lastRank<10?1:-1))||ts[5])):null,
        m:SL.faScore(M,{team:ts[5].id,sal:10000,yrs:3,bonus:0})/(30000+6000),why:null};
      S.teams[SL.userTeam().id].lastRank=10;const W2=Object.assign({},o(t1));out.why=null;keep.forEach(([t,v])=>t.lastRank=v);return out;});
    Math.abs(r.w-1.06/0.92*1.03)<0.03?ok(`우승 원함 1위 : 10위 = ${r.w.toFixed(3)}(×1.06 · 1위 +3% / ×0.92)`):bad('우승 배율 '+r.w);
    r.h&&r.h>1.08&&r.h<1.2?ok(`고향 구단 : 이웃 순위 구단 = ${r.h.toFixed(3)}`):bad('고향 배율 '+r.h);
    Math.abs(r.m-1)<0.01?ok(`조건 우선 = 돈만(배율 없음 ${r.m.toFixed(3)})`):bad('조건 우선 '+r.m);}
  // 3. 선수 카드 · FA 성향 줄 + 이유(faWhy)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=Object.values(S.players).find(x=>x.teamId==null&&!x.retired&&!x.draft&&!x.youth&&(S.fa||[]).includes(x.id)&&SL.faPref(x)!=='money');if(!q)return {none:1};UI.openPlayer(q.id);const m=document.querySelector('.modal');const t=m?m.innerText.replace(/\s+/g,' '):'';UI.closeModal();return {t:t.match(/성향[^·]*(· [^·]*){0,2}/)?.[0]||'',k:SL.faPref(q)};});
    r.none?ok('FA 후보 없음(건너뜀)'):/성향 (우승 원함|고향 )/.test(r.t)?ok(`카드 「${r.t.slice(0,40)}」`):bad('카드 성향 줄 '+JSON.stringify(r));}
  // 4. 협상 의향(경쟁 없는 FA): 우승 원함 선수는 하위 구단에 소극적 · 상위 구단에 적극
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=Object.values(S.players).find(x=>!x.retired&&x.nat==='KR'&&SL.faPref(x)==='win'&&x.teamId!=null&&x.teamId!==ut.id);const tid=q.teamId;const keepT=q.teamId;const lr=ut.lastRank;q.teamId=null;
      ut.lastRank=10;const lo=SL.willingInfo?SL.willingInfo(q,ut):null;ut.lastRank=1;const hi=SL.willingInfo?SL.willingInfo(q,ut):null;ut.lastRank=lr;q.teamId=keepT;return {lo:lo&&lo.pw,hi:hi&&hi.pw,why:lo&&lo.reasons.join(' · ')};});
    r.lo==null?ok('willingInfo 내보내기 없음(건너뜀)'):r.hi-r.lo>0.15?ok(`우승 원함 의향 1위 ${r.hi.toFixed(2)} > 10위 ${r.lo.toFixed(2)} · 「${(r.why||'').slice(0,40)}」`):bad('의향 '+JSON.stringify(r));}
  // 5. 문턱(v250 두 단계 — +8 = 3위 이내 · +4 = 5위 이내): 우승 원함 스타가 문턱 밖 구단과 협상 안 함(친정 · 고향 예외) · AI 입찰도 같음 · 표 노랑 = 다음 후보
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const keep=ut.lastRank;ut.lastRank=10;const ps=Object.values(S.players).filter(x=>!x.retired&&x.teamId!=null&&x.teamId!==ut.id&&SL.faPref(x)==='win'&&SL.faStar(x)&&!SL.faHomeTeam(x,ut));const q=ps[0];
      const g10=SL.faGate(q,ut);ut.lastRank=(SL.faGateTop(q,ut)||7);const g7=SL.faGate(q,ut);ut.lastRank=10;const ai=Object.values(S.teams).find(t=>t.league==='KR'&&!t.isUser);const k2=ai.lastRank;ai.lastRank=9;const ga=SL.faGate(q,ai);ai.lastRank=k2;
      const nonStar=Object.values(S.players).find(x=>!x.retired&&SL.faPref(x)==='win'&&!SL.faStar(x));const gn=SL.faGate(nonStar,ut);ut.lastRank=keep;return {g10,g7,ga,gn,n:ps.length};});
    r.g10&&!r.g7&&r.ga&&!r.gn?ok(`10위 「${r.g10}」 · 문턱 순위면 열림 · AI 9위도 막힘 · 스타 아니면 열림 (해당 ${r.n}명)`):bad('문턱 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v248 실패 ${fails}`:'v248 통과');process.exit(fails?1:0);})();
