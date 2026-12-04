// v261 (R234 — 평가봇 v260 73점 ② ③ ④ ⑤): 해외 진출 허락 조건(순위 비율 · 대체) · 이적료 → 영입 예산 · 거절한 선수 시즌 제안 끝 · 키운 선수 해외 제안 없음 · 숙제 시즌 상한 · 높은 평균자책 투수 장비 밖 · 잠재 표시 · 돈으로 못 넘는 FA 카드 밖 · 보강 카드 중복 없음
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;for(let i=0;i<20;i++)SL.playDayAuto();});
  // 1. 거절한 선수: 그 시즌 해외 공식 제안 · 시즌 중 먼저 제안 다시 없음(offNo) · 해외 관심 처음 단계로
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&!SL.grownKeep(x,ut)&&SL.isFgnIn(x,'KR')&&SL.calcOvr(x)>=55);   /* v263: 해외 공식 제안은 외국인만 */if(!q)return {none:1};
      const us=Object.values(S.teams).find(t=>t.league==='US'&&!t.isUser);q.interest={team:us.id,lg:'US',stage:3};const cash=us.cash;us.cash=Math.max(us.cash,1e7);const o1=SL.makeOverseasOffer(q);if(!o1){us.cash=cash;return {o1:null};}
      SL.respondOffer(o1.id,'reject');q.interest={team:us.id,lg:'US',stage:3};const o2=SL.makeOverseasOffer(q);us.cash=cash;return {o1:!!o1,no:q.offNo&&q.offNo.n,o2:!!o2,name:q.name};});
    r.none?ok('(대상 없음 — 건너뜀)'):r.o1&&r.no===1&&!r.o2?ok(`${r.name}: 해외 공식 제안 거절 뒤 같은 시즌 다시 없음`):bad('거절 뒤 제안 '+JSON.stringify(r));}
  // 2. 키운 선수(grownKeep)는 진출 요청 겨울이 아니면 해외 공식 제안이 안 옴
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&x.age<=25&&!x.offNo);if(!q)return {none:1};const keep=JSON.stringify({d:q.dft,sc:q.scout,pot:q.pot});q.dft={s:S.season-1,team:ut.id,k:'d'};q.pot=Math.max(q.pot||0,80);if(q.scout)q.scout.est=Math.max(q.scout.est,80);
      const gk=SL.grownKeep(q,ut);const us=Object.values(S.teams).find(t=>t.league==='US'&&!t.isUser);const cash=us.cash;us.cash=1e7;q.interest={team:us.id,lg:'US',stage:3};const o=SL.makeOverseasOffer(q);us.cash=cash;const k=JSON.parse(keep);q.dft=k.d;q.scout=k.sc;q.pot=k.pot;if(o)S.market.offers=S.market.offers.filter(x=>x!==o);return {gk,o:!!o};});
    r.none?ok('(대상 없음 — 건너뜀)'):r.gk&&!r.o?ok('키운 선수 = 해외 공식 제안 없음(진출 요청 겨울만)'):bad('키운 선수 해외 제안 '+JSON.stringify(r));}
  // 3. 잠재 표시: 30세 이상 = 한 등급 · 범위는 두 칸까지
  {const r=await p.evaluate(()=>{const S=SL.state();const q=Object.values(S.players).find(x=>x.scout&&x.age>=30);const y=Object.values(S.players).find(x=>x.scout&&x.age<=22);if(!q||!y)return {none:1};const keep=JSON.stringify(y.scout);y.scout.lo=45;y.scout.hi=96;y.scout.est=72;const t2=SL.potText(y);y.scout=JSON.parse(keep);return {t1:SL.potText(q),t2};});
    r.none?ok('(건너뜀)'):!/~/.test(r.t1)&&r.t2==='A~S'?ok(`30세 이상 「${r.t1}」 한 등급 · 45 ~ 96 범위(평가 72) → 「${r.t2}」(이웃한 두 등급 — v264)`):bad('잠재 표시 '+JSON.stringify(r));}
  // 4. 돈으로 못 넘는 우승 원함 FA(S.noWin) = 살 수 없음(보강 카드 · 다음 후보 밖)
  {const r=await p.evaluate(()=>{const S=SL.state();const q=(S.fa||[]).map(id=>S.players[id]).find(Boolean);if(!q)return {none:1};S.noWin={};const a=UI.canBuyX?UI.canBuyX(q):null;S.noWin[q.id]=S.season;const b2=UI.canBuyX?UI.canBuyX(q):null;delete S.noWin[q.id];return {a,b2};});
    const s=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');
    (/function canBuy\(x,noRoster\)\{try\{const p=x\.p;if\(S\.noWin&&S\.noWin\[p\.id\]===S\.season\)return false;/.test(s)||(/function canBuy\(x,noRoster\)\{try\{const p=x\.p;if\(noWinOut\(p\)\)return false;/.test(s)&&/function noWinOut\(p\)\{return !!\(\(S\.noWin&&S\.noWin\[p\.id\]===S\.season\)/.test(s)))&&/S\.noWin\[p\.id\]=S\.season/.test(s)&&/!usedB\.includes\(x\.p\.id\)&&(!\(S\.bSkip[^\n]*?\)&&)?canBuy\(x\)/.test(s)?ok('「돈으로 못 넘음」 FA = canBuy 밖 · 보강 1 · 2순위 같은 선수 없음'):bad('noWin · usedB 소스');}
  // 5. 소스: 해외 진출 허락 조건(순위 비율 · 대체) · 이적료 → 영입 예산 · 허락 뒤 노랑 「빈자리 보강」 · 숙제 상한 · 평균자책 투수 · pace 2년 안
  {const s=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');const c=fs.readFileSync(path.resolve(__dirname,'../src/core_c.js'),'utf8');const pc=fs.readFileSync(path.resolve(__dirname,'../tools/playbot/pace.js'),'utf8');
    const k={again:/const topN=Math\.max\(1,Math\.round\(nT\*0\.3\)\)/.test(s)&&/drop<=1\|\|\(drop<=2&&/.test(s),fee:/BB\.xfer\+=b\.fee/.test(c),fill:/빈자리 \$\{esc\(SL\.UNIT_KO\[k\]/.test(s)&&/SL\.unitOf\(p\)/.test(s),cap:/const HW_CAP=\{eq:3,mentor:2,farm:3\}/.test(s),era:/lgEra\+1\.5/.test(s),pace:/2년 안 1위/.test(pc)&&/2년 안 우승/.test(pc)};
    Object.values(k).every(Boolean)?ok('허락 조건 순위 비율 · 대체 · 이적료 → 영입 예산 · 「빈자리 보강」 노랑 · 숙제 상한 장비 3 · 멘토 2 · 2군 3 · 평균자책 +1.5 투수 장비 밖 · pace 2년 안'):bad('소스 '+JSON.stringify(k));}
  // 6. 숙제 상한: 이번 시즌 장비 숙제 3번이면 다음 장비 숙제 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const H=S.hw||(S.hw={s:S.season,cur:null,seen:{},set:0,done:0,log:[]});const keep=JSON.stringify(H);H.log=[{kind:'eq'},{kind:'eq'},{kind:'eq'}];H.cur=null;H.kt={};H.seen={};S.day+=0;const t=UI.rebuildNow?UI.rebuildNow():null;const k=t&&t.kind;Object.assign(H,JSON.parse(keep));return {k};});
    r.k!=='eq'?ok(`장비 숙제 3번 뒤 이번 주 숙제 = ${r.k||'없음'}`):bad('숙제 상한 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v261 실패 ${fails}`:'v261 통과');process.exit(fails?1:0);})();
