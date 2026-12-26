// v208 (R181): 원석 시장 · 협상 「요구대로」 기본 — 원석 = 25세 이하 · 우리가 보는 잠재 − 종합 10 이상 · 잠재 65 이상 / FA 목록 「원석 n」 거르기 · 이름 옆 「원석 C→B」 / 처음 여는 협상 = 선수 요구 그대로 → 노란 「계약 확정」 한 번
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 원석 판정 = 규칙(나이 · 잠재 − 종합 · 잠재 하한)
  {const r=await p.evaluate(()=>{const S=SL.state();const X=SL.RAW_FX;const all=Object.values(S.players).filter(q=>q&&!q.retired).slice(0,3000);const want=q=>q.age<=X.age&&((q.scout?q.scout.est:q.pot)-SL.calcOvr(q))>=X.gap&&(q.scout?q.scout.est:q.pot)>=X.min;return {n:all.filter(SL.rawOf).length,same:all.every(q=>SL.rawOf(q)===want(q)),X};});
    r.same&&r.n>0?ok(`원석 판정: ${r.X.age}세 이하 · 잠재 − 종합 ${r.X.gap}+ · 잠재 ${r.X.min}+ → ${r.n}명`):bad('원석 판정 '+JSON.stringify(r));}
  // 2. FA 시장: 「원석 n」 칩 = 그 편(타자/투수) 원석 수 · 누르면 원석만 · 이름 옆 「원석 C→B」
  {const r=await p.evaluate(()=>{const S=SL.state();UI.go('market','fa');const n=S.fa.map(id=>S.players[id]).filter(q=>q&&!q.retired&&!SL.isPitcher(q)&&SL.rawOf(q)).length;const chip=[...document.querySelectorAll('.stvsort button')].map(x=>x.textContent).find(t=>/원석/.test(t));UI.faF('raw',true);const rows=[...document.querySelectorAll('.stvt tbody tr,.plr.far')].filter(x=>x.matches('.plr')||x.querySelector('td.tn'));const tags=rows.filter(x=>x.querySelector('small.tg.raw')).length;UI.faF('raw',false);return {n,chip,rows:rows.length,tags,tag:rows[0]&&rows[0].querySelector('small.tg.raw')&&rows[0].querySelector('small.tg.raw').textContent};});
    await p.screenshot({path:'/tmp/v208_fa_raw.png'});
    (r.n===0&&!r.chip)||(r.chip===`원석 ${r.n}`&&r.rows===r.n&&r.tags===r.n&&/원석 [A-Z]+→[A-Z]+/.test(r.tag||''))?ok(`FA 「${r.chip||'원석 없음'}」 · 거르면 ${r.rows}줄 모두 「${r.tag||'-'}」 꼴`):bad('FA 원석 '+JSON.stringify(r));}
  // 3. 처음 여는 FA 협상: 내 제안 = 선수 요구(협상 계산 negAsk) · 노란 단추 「계약 확정」 → 한 번에 계약 · 지출 = 확인 줄
  {const r=await p.evaluate(()=>{const S=SL.state();const q=S.fa.map(id=>S.players[id]).filter(x=>x&&!x.retired).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b))[0];UI.openTable(q.id);const d=document.querySelector('.dec3');const want=d&&d.querySelector(':scope>div:first-child b');const me=d&&d.querySelector('.me b');return {pid:q.id,want:want&&want.textContent,me:me&&me.textContent,btn:(document.querySelector('.gobar button.primary')||{}).textContent};});
    if(!r.btn){bad('협상 단추 없음 '+JSON.stringify(r));}
    else{const r2=await p.evaluate(pid=>{const S=SL.state();const ut=SL.userTeam();document.querySelector('.gobar button.primary').click();const m=document.querySelector('#modal');if(m&&/확정 전 확인/.test(m.innerText)){const y=[...m.querySelectorAll('button')].find(x=>/확정|계약/.test(x.textContent)&&x.classList.contains('primary'));y&&y.click();}return {mine:S.players[pid].teamId===ut.id};},r.pid);
      r.want&&r.want===r.me&&/계약 확정/.test(r.btn)&&r2.mine?ok(`처음 협상: 선수 요구 ${r.want} = 내 제안 ${r.me} · 노란 단추 「${r.btn}」 → 한 번에 계약`):bad('요구대로 기본 '+JSON.stringify({r,r2}));}}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v208 (R181) 실패 ${fails}`:'v208 (R181) 통과');process.exit(fails?1:0);})();
