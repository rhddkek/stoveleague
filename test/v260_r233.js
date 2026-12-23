// v260 (R233 — 평가봇 v257 ③ ④ ⑤ · 2-2 · 2-8 · 리그 현실성 측정): 장비 숙제 간격 · 장비 뒤 떨어진 선수 빼기 · 멘토 3주 · 입단 뒤 시즌 · 하락 경고 = 결산(같은 값) · 현금 리그 순위 · 반기 줄 ◯ ✗ · 재정 노랑 없음 · stats 규정
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;for(let i=0;i<30;i++)SL.playDayAuto();});
  // 1. 장비 뒤 성적이 떨어진 선수(eqBad): 타자 40타수+ · 장비 전 타율보다 .030 넘게 낮음 → 장비 숙제 후보에서 빠짐
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.lineup.map(id=>S.players[id]).find(x=>x&&(x.cur.ab||0)>=40);if(!q)return {none:1};
      const keep=JSON.stringify(q.cur);const base={g:q.cur.g,pa:q.cur.pa,ab:q.cur.ab,h:q.cur.h,hr:q.cur.hr,bb:q.cur.bb,rbi:q.cur.rbi,pG:0,pOuts:0,pER:0,pSO:0,pW:0};
      S.acts=(S.acts||[]).filter(x=>x.pid!==q.id);S.acts.unshift({pid:q.id,k:'eq',s:S.season,d:S.day,c:Object.assign({},base,{h:Math.round(base.ab*0.300)})});const b0=SL.eqBad(q);
      q.cur.ab=base.ab+50;q.cur.h=Math.round(base.ab*0.300)+8;const b1=SL.eqBad(q);const hw=UI.hwCands?UI.hwCands().filter(x=>x.kind==='eq'&&x.pid===q.id).length:0;q.cur=JSON.parse(keep);S.acts=S.acts.filter(x=>x.pid!==q.id);return {b0,b1,hw,name:q.name};});
    r.none?ok('(40타수 주전 없음 — 건너뜀)'):!r.b0&&r.b1&&r.hw===0?ok(`${r.name}: 장비 뒤 50타수 8안타(.160) → 장비 숙제 후보에서 빠짐`):bad('장비 뒤 하락 '+JSON.stringify(r));}
  // 2. 소스: 장비 숙제 1년차 5주 · 그 뒤 4주 · 멘토 3주 · 반기 재건 줄 = short(◯ ✗) · stats.js 규정 = 게임 시상과 같음
  {const s=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');const st=fs.readFileSync(path.resolve(__dirname,'../tools/playbot/stats.js'),'utf8');
    const a=/planYear\(P\)===1\?5:(4|6)/.test(s),m=/x\.kind==='mentor'&&H\.kt\.mentor!=null&&wk-H\.kt\.mentor<3/.test(s),h=/\$\{gpH\.parts\[0\]\.short\|\|/.test(s),q=/pa\|\|0\)>=3\.1\*G\)/.test(st)&&/pOuts\|\|0\)>=3\*G\)/.test(st);
    a&&m&&h&&q?ok('장비 숙제 1년차 5주 · 멘토 3주 · 반기 줄 ◯ ✗ · stats 규정 타석 3.1 · 이닝 1'):bad('소스 '+JSON.stringify({a,m,h,q}));}
  // 3. 입단 뒤 시즌(ourSeasons): 겨울에 들어온 선수는 다음 시즌부터 — 1군 기록이 없어도 시즌을 셈
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(Boolean);const keep=JSON.stringify({j:q.joinSnap,h:q.hist});q.hist=[];q.joinSnap=Object.assign({},q.joinSnap||{},{s:S.season-3,ph:'offseason'});const n=SL.ourSeasons(q,ut);const o=JSON.parse(keep);q.joinSnap=o.j;q.hist=o.h;return {n};});
    r.n===3?ok('3시즌 전 겨울 입단 → 「입단 뒤 3시즌」(1군 기록 없어도)'):bad('입단 뒤 시즌 '+JSON.stringify(r));}
  // 4. 하락 경고(unitImpact) = 단위 순위(unitRanks): 다른 구단끼리 선수가 옮겨도 같은 주에 같은 순위
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const im0=SL.unitImpact(ut,[]);const ai=SL.krTeams().filter(t=>!t.isUser);const A=ai[0],B=ai[1];const mv=A.lineup.find(id=>{const x=S.players[id];return x&&!SL.isPitcher(x);});
      A.roster=A.roster.filter(x=>x!==mv);A.lineup=A.lineup.filter(x=>x!==mv);B.roster.push(mv);S.players[mv].teamId=B.id;const im1=SL.unitImpact(ut,[]);const R=SL.unitRanks()[ut.id];const diff=im1.rows.filter(x=>R[x.k]&&R[x.k].rank!==x.rb).map(x=>x.k);return {diff};});
    r.diff.length===0?ok('다른 구단 선수 이동 뒤 하락 경고 순위 = 결산 단위 순위(차이 0)'):bad('단위 순위 '+JSON.stringify(r));}
  // 5. 모기업 줄에 현금 · 리그 순위(「★☆☆ · 시작 자금 −25%」 vs 478억)
  {const r=await p.evaluate(()=>{UI.go('club','mgr');const t=document.body.innerText.replace(/\s+/g,' ');const m=t.match(/현금 [\d,.]+억 리그 \d+위/);return m&&m[0];});
    r?ok(`모기업 줄 「${r}」`):bad('현금 순위 줄');}
  // 6. 재정 첫 쪽: 노란 채움 단추 없음(전환 · 승인은 테두리)
  {const r=await p.evaluate(()=>{UI.go('club','fin');const ys=[...document.querySelectorAll('.bbox button')].filter(x=>x.offsetParent&&(x.classList.contains('go')||x.classList.contains('primary'))).map(x=>x.textContent.trim());return ys;});
    !r.length?ok('재정 예산 조정 단추 = 테두리(첫 노랑이 「전환」이던 것)'):bad('재정 노랑 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v260 실패 ${fails}`:'v260 통과');process.exit(fails?1:0);})();
