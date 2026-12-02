// v244 (R217): 갈림길과 재투자 — 결산 「겨울 영입이 바꾼 것」(winterGain) · 한국 첫 겨울 남는 현금 할 일(쓸 수 있는 돈 = 남길 돈 넘는 몫과 현금 5% 중 큰 쪽) · 캠프 기본 = 돈이 넉넉하면 효과 큰 캠프 · 보강 카드 두 길(지금 전력 노랑 · 3년 뒤 테두리)
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();let k=0;while(S.phase!=='offseason'&&k++<20)SL.testCmd('endSeason');UI.closeModal();UI.go('home');});
  // 1. 한국 첫 겨울(2주차) 남는 현금 할 일 → 창 노랑 = 훈련장 증설
  {const r=await p.evaluate(()=>{const S=SL.state();S.auto=S.auto||{};for(const a of Object.keys(SL.AUTO_KEYS))S.auto[a]=true;SL.autoRun();if(SL.draftTurn&&SL.draftTurn())SL.draftAuto();SL.advanceWeek();UI.closeModal();for(const a of Object.keys(SL.AUTO_KEYS))S.auto[a]=false;const ut=SL.userTeam();const B=SL.budget();const it=UI.todoItems().find(x=>x.k==='cash');let y=null;if(it){UI.cashUse();y=[...document.querySelectorAll('#modal button.primary')].map(b=>b.innerText.trim());UI.closeModal();}return {cash:Math.round(ut.cash*0.0005),res:Math.round(((B?B.wage*2:0)+400000)*0.0005),it:it&&it.title,y};});
    r.it&&r.y&&r.y.some(t=>/^(훈련장 Lv\.\d|해외 유소년 아카데미 · .+) · /.test(t))?ok(`한국 첫 겨울 · 현금 ${r.cash}억(남길 돈 ${r.res}억) → 할 일 「${r.it}」 · 노랑 「${r.y[0]}」`):bad('남는 현금 '+JSON.stringify(r));}
  // 2. 캠프 기본 = 효과 큰 캠프
  {const r=await p.evaluate(()=>{UI.campOpen();const on=document.querySelector('#modal .campr.on');const t=on?on.innerText.replace(/\s+/g,' '):'';UI.closeModal();return t;});
    /애리조나/.test(r)?ok(`캠프 기본 「${r.slice(0,30)}」`):bad('캠프 기본 '+r);}
  // 3. 보강 카드 두 길(있으면): 노랑 후보 · 테두리 「3년 뒤 · ○○」
  {const r=await p.evaluate(()=>{const L=UI.todoItems().filter(x=>/^boost/.test(x.k||''));return L.map(x=>({t:x.title,b2:x.btn2||null,on2:x.on2||null,hot:!!x.hot}));});
    const two=r.filter(x=>x.b2&&/^3년 뒤 · /.test(x.b2));two.every(x=>/openPlayer/.test(x.on2||''))?ok(`보강 카드 ${r.length}장 · 두 길 ${two.length}장${two.length?' 「'+two[0].b2+'」':''}`):bad('두 길 '+JSON.stringify(r));}
  // 4. 결산 「겨울 영입이 바꾼 것」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.lineup.map(id=>S.players[id]).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];const j0=q.join;q.join={s:S.season,ph:'offseason',t:ut.id};const row=UI.chk200.winterGain(S.season+1);q.join=j0;const none=UI.chk200.winterGain(S.season+1);return {row,none,name:q.name};});
    r.row&&r.row[0]==='겨울 영입이 바꾼 것'&&new RegExp('^1명(\\(25세 이하 1\\))? '+r.name+' · .+ \\+[\\d.]+ · 약 \\+[\\d.]+승\\(계산\\)').test(r.row[1])   /* v246: 단위 전력 */?ok(`결산 「${r.row[0]} · ${r.row[1]}」`):bad('겨울 영입 '+JSON.stringify(r));}
  // 5. 개막 전 확인: 못 하는 신인 계약은 단추 대신 이유(draftSignBlock)
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();return {f:typeof SL.draftSignBlock,x:SL.draftSignBlock(ut.roster[0])};});r.f==='function'&&r.x==='지명 선수 아님'?ok('draftSignBlock — 지명 선수 아님'):bad('draftSignBlock '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v244 실패 ${fails}`:'v244 통과');process.exit(fails?1:0);})();
