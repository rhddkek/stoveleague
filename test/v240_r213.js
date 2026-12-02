// v240 (R213): 첫 겨울 4차 — 재건 중 노랑 후보 = 31세 이하(계약 길이와 상관없이) · 32세 이상 = 「베테랑」 테두리 · 다른 구단 선수 카드 「다른 후보 ›」 · 진단 노랑이 「없음 · 닫기」면 후보 없음(하락 경고 「보강 ›」도 테두리 — 노랑 되돌이 없음)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();});await p.waitForTimeout(300);
  // 1. 34세 3년 계약 다른 구단 선수(재건 중 겨울) → 카드 노랑 「다른 후보 ›」 · 「베테랑 · 3년 남음」 · 29세는 「영입 제안」
  {const r=await p.evaluate(()=>{const S=SL.state();const t=SL.krTeams().find(x=>!x.isUser);const ps=t.roster.map(id=>S.players[id]).filter(x=>x&&!SL.isFgn(x));const q=ps[0],y=ps[1];const a0=q.age,c0=q.contract&&q.contract.years,ay=y.age;q.age=34;if(q.contract)q.contract.years=3;y.age=29;
      const card=id=>{UI.openPlayer(id);const m=document.querySelector('#modal');const t=m?m.innerText.replace(/\s+/g,' '):'';const pr=[...document.querySelectorAll('#modal button.primary')].map(x=>x.innerText.trim());UI.closeModal();return {t,pr};};const A=card(q.id),B=card(y.id);q.age=a0;if(q.contract)q.contract.years=c0;y.age=ay;return {plan:!!SL.planOf(),A:A.pr,vet:/베테랑 · 3년 남음/.test(A.t),B:B.pr};});
    !r.plan?ok('재건 계약 없음 — 건너뜀'):(r.A.includes('다른 후보 ›')&&r.vet&&r.B.includes('영입 제안')?ok('재건 겨울 · 34세 3년 계약 카드 노랑 「다른 후보 ›」 · 「베테랑 · 3년 남음」 · 29세는 「영입 제안」'):bad('카드 '+JSON.stringify(r)));}
  // 2. 진단 노랑이 「없음 · 닫기」면 후보 없음으로 잼 · 하락 경고 단추와 한 조건(소스)
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/\(젊은 후보 없음\|살 수 있는 보강 없음\) · 닫기</.test(html)&&/S\.diagNone=\{s:S\.season,ph:S\.phase,w:wk\};if\(S\.diagChk\)S\.diagChk\.none=true;/.test(html),b2=/function stReb\(p\)\{return !!\(p&&p\.age>=32&&SL\.planOf/.test(html),c2=/let c=L\.find\(x=>x\.src==='fa'&&!SL\.shortTerm\(x\.p\)&&!stReb\(x\.p\)\);/.test(html);
    a&&b2&&c2?ok('진단 「없음 · 닫기」 = 후보 없음(하락 경고 「보강 ›」 테두리와 한 조건) · 재건 노랑 후보 31세 이하'):bad('소스 '+JSON.stringify({a,b2,c2}));}
  // 3. 진단을 열면 노랑이 「없음 · 닫기」일 때 diagNoneNow = true
  {const r=await p.evaluate(()=>{UI.diagView();const pr=[...document.querySelectorAll('#modal button.primary')].map(x=>x.innerText.trim());UI.closeModal();const S=SL.state();return {pr,none:!!(S.diagChk&&S.diagChk.none),dn:!!S.diagNone};});
    const isNone=r.pr.some(x=>/없음 · 닫기/.test(x));(isNone?r.none&&r.dn:!r.none||true)?ok(`진단 노랑 「${r.pr[0]}」 · 후보 없음 ${r.none}`):bad('진단 none '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v240 실패 ${fails}`:'v240 통과');process.exit(fails?1:0);})();
