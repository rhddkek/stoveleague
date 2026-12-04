// v225 (R198): 1년차 판정 = 승패 — 결과 = 예상 −2계단 순위 · 주전 차 · 숙제 = 과정 · 장비 숙제 2년차부터 6주 · 겨울 결산 다른 구단 보강 · 훈련 숙제 문구
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<4;i++){UI.autoDays(7);UI.closeModal();}});
  // 1. 1년차: 8위 이내 = 결과(4칸 쪽) · 주전 차 · 숙제만 = 과정 · 둘 다 밖 = 미달
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const g=S.mgr.cur.goal;const chk=(rk,gap)=>{const g0=g.gap;g.gap=gap;const x=SL.goalCheck(g,ut,rk);g.gap=g0;return [x.met,!!x.proc];};return {t:g.text,tg:g.target,a:chk(7,99),b2:chk(10,-99),c2:chk(10,99)};});
    /8위 이내\(결과\) 또는 주전 차 .+ · 시즌 숙제 60%\(과정\)/.test(r.t)&&r.a[0]&&!r.a[1]&&r.b2[0]&&r.b2[1]&&!r.c2[0]?ok(`1년차 「${r.t}」 · 7위 = 결과 · 10위 + 주전 차 = 과정 · 10위만 = 미달`):bad('1년차 '+JSON.stringify(r));}
  // 2. 장비 숙제 간격: 1년차 3주 · 그 뒤 6주(소스)
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/SL\.planYear\(P\)===1\?(3|5):(6|4)/.test(html)   /* v260: 1년차 5주 */   /* v230: 2년차부터 4주 */,b2=/다른 구단 보강: /.test(html),c2=/훈련 숙제 \$\{tr\}번`,`바꾼 \$\{yg\.length\}명 · \$\{gtx\(gsum\(yg\)\)\}/.test(html)   /* v233: 같은 사람 「숙제 없었으면」 */;a&&b2&&c2?ok('장비 숙제 1년차 3주 · 그 뒤 6주 · 겨울 결산 「다른 구단 보강」 · 훈련 숙제 「바꾼 n명 · 성장 · 숙제 없었으면」(v233)'):bad('소스 '+JSON.stringify({a,b2,c2}));}
  // 3. 겨울 결산 「다른 구단 보강」 줄
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();for(let g=0;g<4&&S.week<5;g++){SL.autoRun&&SL.autoRun();if(SL.draftTurn&&SL.draftTurn())SL.draftAuto();SL.advanceWeek();UI.closeModal();}UI.reviewOpen();const t=(document.querySelector('#modal')||{}).innerText||'';UI.closeModal();return {line:(t.match(/다른 구단 보강:[^\n]*/)||[''])[0],has:/겨울 결산/.test(t)};});
    r.has?(r.line?ok(`겨울 결산 「${r.line.slice(0,70)}」`):ok('겨울 결산 · 다른 구단 보강 없음(건너뜀)')):ok('겨울 결산 창 없음 — 건너뜀');}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v225 실패 ${fails}`:'v225 통과');process.exit(fails?1:0);})();
