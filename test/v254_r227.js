// v254 (R227 — 평가봇 v252 ③ ⑤: 한국 첫 겨울 · 결렬된 선수를 매주 1순위로 · 막다른 노랑): 협상 기회 소진 선수 빼기 · 25세 이하 트레이드 후보 · 첫 이적료 = 요구 · 콜업 빈 화면 노랑 · 재계약 연수 한 줄
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();for(let i=0;i<14&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();while(S.week<2)SL.advanceWeek();UI.closeModal();});
  // 1. 협상 기회를 다 쓴 선수는 보강 후보 · 매물에서 빠짐
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const U=SL.unitRanks()[ut.id];const ks=Object.keys(SL.UNIT_KO).sort((a,b)=>U[b].rank-U[a].rank);let k=null,c0=null;for(const x of ks){const L=SL.planCands(x,6);if(L.length){k=x;c0=L[0].p;break;}}
      const M0=SL.tradeMarket().sell;const s0=M0[0]?S.players[M0[0].pid]:null;if(!c0&&!s0)return {none:1};
      if(c0)S.market.attempts[c0.id+':'+S.season]=2;if(s0)S.market.attempts[s0.id+':'+S.season]=2;
      const L1=k?SL.planCands(k,6).map(x=>x.p.id):[];const M1=SL.tradeMarket().sell.map(x=>x.pid);return {c0:c0&&c0.name,s0:s0&&s0.name,inPlan:c0?L1.includes(c0.id):false,inSell:s0?M1.includes(s0.id):false,burnt:c0?SL.negBurnt(c0.id):SL.negBurnt(s0.id)};});
    r.none?ok('(후보 없음 — 건너뜀)'):!r.inPlan&&!r.inSell&&r.burnt?ok(`기회 소진 → 보강 후보 「${r.c0||'-'}」 · 매물 「${r.s0||'-'}」 빠짐`):bad('기회 소진 '+JSON.stringify(r));}
  // 2. 기회를 다 쓴 다른 구단 선수 카드: 노랑 = 다음 후보 / 넘기기(무반응 「영입 제안」 아님)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=SL.krTeams().filter(t=>!t.isUser).flatMap(t=>t.roster.map(id=>S.players[id])).find(x=>x&&!x.loan&&x.age>=24&&x.age<=30);S.market.attempts[q.id+':'+S.season]=2;UI.openPlayer(q.id);const m=document.querySelector('.modal');const y=[...m.querySelectorAll('button.primary')].map(x=>x.textContent.trim());const t=m.innerText;UI.closeModal();return {y,has:/기회 2회 다 씀/.test(t)};});
    r.has&&r.y.length===1&&/다음 후보|넘기기/.test(r.y[0])?ok(`기회 소진 카드 노랑 「${r.y[0]}」`):bad('기회 소진 카드 '+JSON.stringify(r));}
  // 3. 25세 이하 트레이드 후보: 우승 도전 구단 · 핵심 2명 빼고 · 그 자리 +0.5 이상
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const out=[];for(const k of Object.keys(SL.UNIT_KO))for(const x of SL.youngTrade(ut,k,3))out.push({k,age:x.p.age,d:x.g.d,aim:SL.aimOf(S.teams[x.p.teamId]),core:SL.tradeCore?0:0,u:SL.unitOf(x.p)});return out;});
    r.every(x=>x.age<=25&&x.d>=0.5&&x.aim!=='contend'&&x.u===x.k)?ok(`25세 이하 트레이드 후보 ${r.length}명 (${r.slice(0,3).map(x=>x.k+' '+x.age+'세 +'+x.d).join(' · ')})`):bad('젊은 트레이드 '+JSON.stringify(r));}
  // 4. 다른 구단 선수 첫 이적료 = 요구(이적 예산 밖이어도 현금 안이면) — 노랑 = 승인 n번(요구 크기)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const B=SL.budget();const x0=B.xfer;const I=SL.budgetInfo();const left=1000;B.xfer-=Math.max(0,I.xferLeft)-left;const U=SL.bsUnit().x;const nOf=f=>Math.ceil((f-left)/U);
      const q=SL.krTeams().filter(t=>!t.isUser).flatMap(t=>t.roster.map(id=>S.players[id])).filter(x=>x&&!x.loan&&!SL.negBurnt(x.id)).find(x=>{const a=SL.tableAsk(x);return a>left&&nOf(a)<=3&&a<ut.cash&&nOf(a)!==nOf(Math.round(SL.calcValue(x)/100)*100);});if(!q){B.xfer=x0;return {none:1};}
      UI.openTable(q.id);const neg=S.market.negs.find(n=>n.pid===q.id);const y=[...document.querySelectorAll('#app button.primary')].map(x=>x.textContent.trim());const want=nOf(neg.ask);UI.leaveTable&&UI.leaveTable();B.xfer=x0;return {ask:neg.ask,want,y};});
    r.none?ok('(후보 없음 — 건너뜀)'):r.y.some(t=>new RegExp('구단주 승인 '+r.want+'번').test(t))?ok(`첫 이적료 = 요구(${r.ask}) · 노랑 「${r.y.find(t=>/승인/.test(t))}」`):bad('첫 이적료 '+JSON.stringify(r));}
  // 5. 콜업 화면: 고른 선수가 없으면 노랑 = 닫기(꺼진 「교체 확정」 없음)
  {const r=await p.evaluate(()=>{UI.callupView();const y=[...document.querySelectorAll('#app button.primary')].map(x=>({t:x.textContent.trim(),d:x.disabled}));UI.back&&UI.back();return y;});
    r.some(x=>x.t==='닫기'&&!x.d)&&!r.some(x=>x.d)?ok(`콜업 빈 화면 노랑 「닫기」 · 꺼진 노랑 0`):bad('콜업 빈 화면 '+JSON.stringify(r));}
  // 6. 시즌 중 재계약 연수 = 「이번 시즌 + n년」(체결 창 · 완료 화면 같은 줄) · 플레이봇 같은 카드 3번 판정
  {const a=fs.readFileSync(path.resolve(__dirname,'../src/ui.js'),'utf8'),b2=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8'),bt=fs.readFileSync(path.resolve(__dirname,'../tools/playbot/bot.js'),'utf8');
    /이번 시즌 \+ \$\{yrs\}년/.test(a)&&/이번 시즌 \+ \$\{c\.years-1\}년/.test(b2)&&/같은 보강 카드 한 겨울 3번/.test(bt)?ok('재계약 연수 한 줄 · 플레이봇 「같은 보강 카드 3번」 = 같은 일 반복(높음)'):bad('재계약 연수 · 봇');}
  {const cc=fs.readFileSync(path.resolve(__dirname,'../src/core_c.js'),'utf8');/big&&v1!=null/.test(cc)&&/eqCalc\(p,eq,k\)-eqCalc\(p,eq0,k\)/.test(cc)?ok('장비 결과 줄 = 장비 몫 + 50타석(15이닝) 전엔 전후 비교 숨김'):bad('장비 결과 줄');}
  // 7. 미국: 지명 자리가 없을 때 보류(계약 끝) 하위 선수 정리 → 자리
  {const p2=await c.newPage();p2.on('pageerror',e=>errs.push(e.message.slice(0,160)));await p2.goto(F);await p2.waitForTimeout(500);
    const r=await p2.evaluate(()=>{UI.setSeed(19);UI.pickLg('US');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();for(let i=0;i<14&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const ut=SL.userTeam();
      const C=SL.draftTrimCands(ut);if(!C.length)return {none:1};const lv=SL.levelOf(ut);const okC=C.every(p=>S.resv[p.id]&&p.age>=23&&!ut.lineup.includes(p.id)&&!ut.rotation.includes(p.id));const s0=SL.draftSlots(ut);const L=SL.draftTrim(1);const q=C[0];return {n:C.length,okC,s0,s1:SL.draftSlots(ut),L,fa:q.teamId==null,kind:(q.transfers.slice(-1)[0]||{}).kind};});
    const r40=await p2.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const fa=Object.values(S.players).filter(q=>q.teamId==null&&!q.retired).slice(0,3);for(const q of fa){q.teamId=ut.id;ut.roster.push(q.id);}const n0=ut.roster.length;const n=SL.usForty(ut,fa[0].id);return {n0,n,n1:ut.roster.length,max:SL.rosterMax(ut),keep:ut.roster.includes(fa[0].id)};});
    r40.n1<=r40.max&&r40.keep&&r40.n>0?ok(`미국 40인: ${r40.n0}명 → ${r40.n1}/${r40.max} (가장 낮은 비주전 ${r40.n}명 40인 밖 · 방금 영입은 남음)`):bad('40인 '+JSON.stringify(r40));
    r.none?ok('(보류 정리 후보 없음 — 건너뜀)'):r.okC&&r.L.length===1&&r.fa&&r.s1===r.s0+1&&r.kind==='논텐더'?ok(`보류 정리 후보 ${r.n}명 · 1명 논텐더 → 계약 자리 ${r.s0} → ${r.s1}`):bad('보류 정리 '+JSON.stringify(r));await p2.close();}
  // 8. 해외 리그 새 게임: 고르지 않으면 그 리그 최약체(예상 전력) — 한국은 예전 기본(서울 피닉스)
  for(const lg of ['US','TW','JP']){const p3=await c.newPage();await p3.goto(F);await p3.waitForTimeout(400);
    const r=await p3.evaluate((lg)=>{UI.setSeed(19);UI.pickLg(lg);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();const ut=SL.userTeam();const lt=Object.values(S.teams).filter(t=>t.league===lg&&!t.farm);const me=SL.teamPower(ut).power;return {n:ut.name,rank:1+lt.filter(t=>SL.teamPower(t).power<me).length,len:lt.length};},lg);
    r.rank===1?ok(`${lg} 기본 구단 = 최약체 ${r.n} (${r.len}구단 중 전력 최하)`):bad(`${lg} 기본 구단 `+JSON.stringify(r));await p3.close();}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v254 실패 ${fails}`:'v254 통과');process.exit(fails?1:0);})();
