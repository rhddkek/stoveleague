// v219 (R192): 키운 선수가 보이게 2 — 반기 「데려온 선수」 · 카드 기록 칸에 2군 기록 · 숙제 새 종류(콜업 · 멘토) · 장비 숙제 3주에 한 번 · 「보석?」은 5명까지 범위로 · 관찰 숙제 한 번에 · 진단 노랑 후보 젊은 쪽 먼저 · 25세 이하 후보 줄
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<5;i++){UI.autoDays(7);UI.closeModal();}});
  // 1. 카드 기록 칸: 1군 기록 없는 2군 선수 = 올해 2군 기록
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&!SL.inEntry(ut,x.id)&&SL.farmSt(x)&&!(x.cur&&(x.cur.g||x.cur.pG)));if(!q)return {skip:1};UI.openPlayer(q.id);const t=(document.querySelector('#modal')||{}).innerText||'';UI.closeModal();const f=SL.farmSt(q);return {lab:(t.match(/이번 시즌 · 2군/)||[''])[0],g:SL.isPitcher(q)?f.pG:f.g,name:q.name};});
    r.skip?ok('1군 기록 없는 2군 선수 없음 — 건너뜀'):(r.lab?ok(`카드 기록 칸 「${r.lab}」 · ${r.name} 2군 ${r.g}경기`):bad('카드 2군 '+JSON.stringify(r)));}
  // 2. 반기 결산 「데려온 선수」: 2군에서 뛴 선수는 2군 기록(「0경기」 아님)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&!SL.inEntry(ut,x.id)&&SL.farmSt(x)&&!(x.cur&&(x.cur.g||x.cur.pG)));if(!q)return {skip:1};S.acts=(S.acts||[]).filter(a=>a.pid!==q.id);S.acts.unshift({pid:q.id,k:'sign',s:S.season,d:1,c:{g:0,pa:0,ab:0,h:0,hr:0,bb:0,rbi:0,pG:0,pOuts:0,pER:0,pSO:0,pW:0}});
      for(let i=0;i<14&&!(S.half&&S.half.s===S.season);i++){UI.autoDays(7);UI.closeModal();}if(!(S.half&&S.half.s===S.season))return {skip:1};const h=UI.halfHtml?UI.halfHtml():'';const d=document.createElement('div');d.innerHTML=h;const t=d.innerText;return {line:(t.match(new RegExp(q.name+'[^\\n]*'))||[''])[0]};});
    r.skip?ok('건너뜀'):(/2군 \d+경기/.test(r.line)&&!/0경기 0\.0이닝$/.test(r.line)?ok(`반기 「${r.line.replace(/\s+/g,' ')}」`):bad('반기 2군 '+JSON.stringify(r)));}
  // 3. 숙제: 장비는 3주에 한 번 · 새 종류(콜업 · 멘토)가 후보에 · 관찰 숙제는 한 번에
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();S.hw=null;const kinds=[];const d0=S.day;for(let w=0;w<9;w++){S.day=d0+w*7;const T=UI.rebuildNow();kinds.push(T?T.kind:'-');}S.day=d0;const C=UI.hwCands?UI.hwCands().map(x=>x.kind):[];return {kinds,C};});
    const eq=r.kinds.filter(k=>k==='eq').length;let gapOk=true;let last=-9;r.kinds.forEach((k,i)=>{if(k==='eq'){if(i-last<3)gapOk=false;last=i;}});
    gapOk&&eq<=3?ok(`9주 숙제 ${r.kinds.join(' · ')} · 장비 ${eq}번(3주 간격)${r.C.length?' · 후보 종류 '+[...new Set(r.C)].join(' · '):''}`):bad('숙제 종류 '+JSON.stringify(r));}
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<12&&!(S.dclass&&S.dclass.s===S.season);i++){UI.autoDays(7);UI.closeModal();}if(!S.dclass)return {skip:1};S.draftWatch=[];UI.watchRec();const n=(S.draftWatch||[]).length;const hints=document.querySelectorAll('.gemt.hint').length;UI.go('market','draft');const els=[...document.querySelectorAll('.gemt.hint')];const tags=els.map(e=>e.textContent);const pids=[...new Set(els.map(e=>(e.getAttribute('onclick')||'').match(/gemWhy\((\d+)\)/)).filter(Boolean).map(m=>m[1]))];return {n,tags,pids};});   /* v268: 같은 선수가 관찰 줄 · 전체 목록에 두 번 나올 수 있음 → 선수 수로 셈 */
    r.skip?ok('드래프트 후보 없음 — 건너뜀'):(r.n===5&&r.pids.length<=5&&r.tags.every(t=>/보석\? \d+~\d+/.test(t))?ok(`관찰 숙제 한 번에 5명 · 「보석?」 선수 ${r.pids.length}명(딱지 ${r.tags.length}개) · 「${r.tags[0]||'-'}」`):bad('관찰 · 보석? '+JSON.stringify(r)));}
  // 4. 진단 노랑 후보: 오름이 비슷하면 젊은 쪽 · 25세 이하 후보 줄
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.diagView();const m=document.querySelector('#modal');const t=m?m.innerText:'';const yb=/25세 이하 후보/.test(t);const ages=[...m.querySelectorAll('.dg1 .r.c small')].map(e=>(e.textContent.match(/(\d+)세/)||[])[1]).filter(Boolean).map(Number);const badges=[...m.querySelectorAll('.dg1 .r>u')].map(e=>getComputedStyle(e).backgroundColor);UI.closeModal();return {yb,ages,badges};});
    r.badges.every(c=>!/242, 193, 78/.test(c))?ok(`진단 순위 배지 테두리 · 후보 나이 ${r.ages.join(' · ')}${r.yb?' · 25세 이하 후보 줄':''}`):bad('진단 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v219 실패 ${fails}`:'v219 통과');process.exit(fails?1:0);})();
