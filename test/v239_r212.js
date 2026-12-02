// v239 (R212): 노랑이 구단을 버리지 않게 · 해외 겨울 살리기 — 감독 제의: 재건 중이거나 제의 구단 전력이 낮으면 노랑 = 잔류 · 확인 창 노랑 = 취소 · 비교 한 줄 · 선택 업무 칸(하나씩 처리 밖) · 틀 문자열 노출 없음 / 일본 · 대만 · 미국 구단 전력 진단 = 맡은 리그 단위 순위(창이 열림) · 진단 안전망
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();});await p.waitForTimeout(300);
  // 1. 감독 제의(대만 구단) — 노랑 잔류 · 확인 창 노랑 취소 · 비교 줄 · 틀 문자열 없음 · 선택 업무
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const t=Object.values(S.teams).find(x=>x.league==='TW');S.jobOffers=[{id:S.nextOfferId++,team:t.id,kind:'job',goal:{text:'가을야구'},rankExp:3,n:6,expires:2,reason:'테스트'}];const o=S.jobOffers[0];
      UI.jobView(o.id);const pv=document.querySelector('.pv');const txt=pv?pv.innerText.replace(/\s+/g,' '):'';const prim=[...document.querySelectorAll('.pv .offerform button.primary')].map(x=>x.innerText.trim());const raw=/\$\{/.test(pv?pv.innerHTML:'');
      UI.confirmMove(o.id);const mprim=[...document.querySelectorAll('#modal button.primary')].map(x=>x.innerText.trim());UI.closeModal();UI.back&&UI.back();
      const chain=UI.chk200.chainItems().map(x=>x.title);const inChain=chain.some(x=>/감독 제의|타이/.test(x));return {plan:!!SL.planOf(),prim,mprim,cmp:(txt.match(/비교 [^·]*·[^·]*·[^·]*·?[^·]*/)||[''])[0],raw,inChain};});
    r.prim.includes('잔류한다')&&r.mprim.includes('취소')&&/비교 리그 수준/.test(r.cmp)&&!r.raw&&!r.inChain?ok(`감독 제의 노랑 「잔류한다」 · 확인 창 노랑 「취소」 · 「${r.cmp}」 · 하나씩 처리 밖`):bad('감독 제의 '+JSON.stringify(r));}
  // 2. 해외 리그 전력 진단: 시즌 · 겨울 모두 창이 열림 · 페이지 오류 0
  for(const lg of ['JP','TW','US']){const p2=await c.newPage();const e2=[];p2.on('pageerror',e=>e2.push(e.message.slice(0,120)));await p2.goto(F);await p2.waitForTimeout(500);
    const r=await p2.evaluate(lg=>{UI.setSeed(24680);UI.pickLg(lg);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const o={};UI.diagView();o.s=!!document.querySelector('#modal .dg1');UI.closeModal();const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.setTab('home');UI.diagView();o.w=!!document.querySelector('#modal .dg1');o.p=[...document.querySelectorAll('#modal button.primary')].map(x=>x.innerText.trim())[0]||'';UI.closeModal();const R=SL.unitRanks()[SL.userTeam().id];o.r=R?Object.keys(R).length:0;return o;},lg);
    r.s&&r.w&&r.r&&!e2.length?ok(`${lg} 진단 시즌 · 겨울 열림 · 단위 순위 ${r.r}개 · 노랑 「${r.p}」`):bad(`${lg} 진단 `+JSON.stringify(r)+' '+e2.join(' | '));await p2.close();}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v239 실패 ${fails}`:'v239 통과');process.exit(fails?1:0);})();
