// v208 (R180): 보석 찾기 — 공개 평가(다른 구단) · 우리 평가(관찰로 좁아짐) · AI 지명 · 모의 순위 = 공개 평가 · 「보석?」 → 관찰 → 「보석」 · 지명하면 기록 · 소식 · 카드 · 새싹 대신 보석 표시
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();let g=0;while(S.phase==='season'&&!(S.dclass&&S.dclass.s===S.season)&&g++<40){UI.autoDays(7);UI.closeModal();}});
  // 1. 공개 평가: 고정(다시 불러도 같음) · 잠재 ±9 안 / 우리 평가(scout.est)를 바꿔도 모의 순위는 그대로(공개 평가로 매김)
  {const r=await p.evaluate(()=>{const S=SL.state();const ps=S.dclass.ids.map(id=>S.players[id]).filter(Boolean);const a=ps.map(q=>SL.consOf(q));const b=ps.map(q=>SL.consOf(q));const within=ps.every(q=>Math.abs(SL.consOf(q)-q.pot)<=9.5);
      const m0=JSON.stringify(SL.draftMock());const q=ps[ps.length-1];const e0=q.scout.est;q.scout.est=99;const m1=JSON.stringify(SL.draftMock());q.scout.est=e0;return {n:ps.length,same:a.join()===b.join(),within,mock:m0===m1};});
    r.n>0&&r.same&&r.within&&r.mock?ok(`공개 평가 ${r.n}명: 고정 · 잠재 ±9 안 · 우리 평가를 바꿔도 모의 순위 그대로`):bad('공개 평가 '+JSON.stringify(r));}
  // 2. 「보석?」(확신 낮음) → 관찰로 확신 0.5 이상 → 「보석」 / 차이 6 미만이면 둘 다 아님
  {const r=await p.evaluate(()=>{const S=SL.state();const ps=S.dclass.ids.map(id=>S.players[id]).filter(Boolean);const mk=SL.draftMock();const ord=ps.slice().sort((a,b)=>(mk[a.id]||999)-(mk[b.id]||999));const q=ord[3],z=ord[4];const c=SL.consOf(q);const top=Math.max(...ps.filter(x=>x!==q&&x.scout).map(x=>x.scout.est-SL.consOf(x)));const gq=Math.max(8,top+1);q.scout={est:c+gq,lo:c+gq-6,hi:c+gq+6,conf:0.3};   /* v219: 「보석?」은 차이 큰 5명까지 — 맨 위로 */z.scout={est:SL.consOf(z)+3,lo:0,hi:0,conf:0.9};
      UI.go('dev','draft');const t0=document.querySelector('.content').innerHTML;const a={hint:SL.gemOf(q),gem0:SL.gemOf(z)};q.scout.conf=0.6;UI.render();return Object.assign(a,{gem:SL.gemOf(q),hintTag:/보석\?/.test(t0)});});
    await p.screenshot({path:'/tmp/v208_class.png',fullPage:false});
    r.hint===false&&r.gem===true&&r.gem0===false&&r.hintTag?ok(`확신 0.3 → 보석 아님 · 후보 목록 「보석?」 · 확신 0.6 → 보석 · 차이 3 → 아님`):bad('보석 판정 '+JSON.stringify(r));}
  // 3. 드래프트: 우리 차례에 보석 지명 → p.gem(공개 · 우리 평가 · 예상 순위 · 지명 순위) · 소식 「[보석]」 · 지명판 칩 「보석 n」
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<8&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();let k=0;while(!SL.draftTurn()&&S.draft&&!S.draft.done&&k++<8){SL.advanceWeek();}if(!SL.draftTurn())return {skip:true};
      const av=SL.draftAvail();const fl=SL.gemFloor();const q=av.slice().reverse().find(x=>SL.consOf(x)+9>=fl)||av[0];const c=SL.consOf(q);q.scout={est:c+9,lo:c+5,hi:c+13,conf:0.8};   /* v226: 보석 바닥(v213 gemFloor) 위인 선수로 — 맨 끝 후보는 바닥 밑일 수 있음 */UI.go('dev','draft');const chip=[...document.querySelectorAll('.chiprow button')].map(x=>x.textContent).find(t=>/보석/.test(t));const tag=!!document.querySelector('.drrow .gemt, .gemt');
      const mk=SL.draftMock()[q.id];UI.draftPick(q.id,'dev');UI.closeModal();const nw=S.news.find(n=>/^\[보석\]/.test(n.text));return {g:q.gem,mk,chip,nw:nw&&nw.text,pid:q.id};});
    r.skip?ok('지명 차례가 오지 않음 — 건너뜀'):(r.g&&r.g.mock===r.mk&&r.g.no>0&&r.g.cons<r.g.est&&/보석/.test(r.chip||'')&&r.nw?ok(`보석 지명: 예상 ${r.g.mock}순위 → ${r.g.no}순위 · 칩 「${r.chip}」 · 「${r.nw}」`):bad('보석 지명 '+JSON.stringify(r)));
    // 4. 계약하면 우리 선수 카드 「보석」 줄 · 명단 이름 옆 보석 표시
    if(!r.skip){const r2=await p.evaluate(pid=>{const S=SL.state();SL.draftContract(pid,true);UI.openPlayer(pid);const t=document.querySelector('#modal').innerText;UI.closeModal();return {row:(t.match(/보석\s*[^\n]*드래프트[^\n]*/)||[''])[0],mine:S.players[pid].teamId===SL.userTeam().id};},r.pid);
      r2.mine&&/드래프트 \d+순위 · 예상 \d+순위 · 잠재 평가 우리 \S+ · 다른 구단/.test(r2.row)?ok(`카드 「${r2.row.replace(/\s+/g,' ')}」`):bad('보석 카드 '+JSON.stringify(r2));}}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v208 실패 ${fails}`:'v208 통과');process.exit(fails?1:0);})();
