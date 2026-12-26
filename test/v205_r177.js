// v205 (R177): 크는 게 보이게 — 주간 종합 기록 · 등급 오름(한 번만) · 카드 「성장」 줄(그래프 · 다음 등급까지) · 새싹 표시 · 결산 등급 오름 · 주간 보고 등급 표시
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 다음 등급 계산: 반올림 경계(59.4 → B까지 0.1 · 72 → S까지 7.5 · 95 = 최고)
  {const r=await p.evaluate(()=>[SL.nextGrade(59.4),SL.nextGrade(72),SL.nextGrade(95.2)]);
    r[0].g==='B'&&r[0].need===0.1&&r[1].g==='S'&&r[1].need===7.5&&r[2]===null?ok('다음 등급: 59.4 → B까지 0.1 · 72 → S까지 7.5 · 95 = 최고 등급'):bad('다음 등급 '+JSON.stringify(r));}
  // 2. 등급 오름: 처음 본 선수는 기록만 · 오르면 S.gup + 소식 · 같은 등급 다시 안 셈 · 내려갔다 올라도 다시 안 셈
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=S.players[ut.lineup[0]];const g=SL.gIdx(SL.gradeOf(SL.calcOvr(q)));q.gmax=g-1;const n0=(S.gup||[]).length;const a=SL.gradeWatch(q,'test');const b=SL.gradeWatch(q,'test');
      const k0=q.attrs.contact;q.attrs.contact-=40;const c1=SL.gradeWatch(q,'test');q.attrs.contact=k0;const c2=SL.gradeWatch(q,'test');const nw=S.news.find(x=>/\[성장\]/.test(x.text)&&x.text.includes(q.name));
      return {a:a&&a.to===SL.gradeOf(SL.calcOvr(q)),b,c1,c2,n:(S.gup||[]).length-n0,nw:nw&&nw.text};});
    r.a&&r.b===null&&r.c1===null&&r.c2===null&&r.n===1&&/등급 .+ → .+ · 종합 \d+/.test(r.nw||'')?ok(`등급 오름 한 번만 · 소식 「${r.nw}」`):bad('등급 오름 '+JSON.stringify(r));}
  // 3. 2주 진행: 우리 선수 주간 종합 기록(p.og) 생김 · 성장 점 = 입단 → … → 지금
  {const r=await p.evaluate(()=>{const S=SL.state();UI.autoDays(14);UI.closeModal();const ut=SL.userTeam();const q=S.players[ut.lineup[1]];const P=SL.growPts(q);return {og:(q.og||[]).length,first:P[0]&&P[0].l,last:P[P.length-1]&&P[P.length-1].l,n:P.length};});
    r.og>=3&&/(입단|부임)/.test(r.first||'')&&r.last==='지금'&&r.n>=3?ok(`2주 뒤 주간 기록 ${r.og-1}칸 · 그래프 점 ${r.n}개(「${r.first}」 → 「${r.last}」)`):bad('주간 기록 '+JSON.stringify(r));}
  // 4. 선수 카드 「성장」 줄: 그래프 · 「입단 a → b」 · 「○까지 n」 막대 / 다른 구단 선수는 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.openPlayer(ut.lineup[1]);const m=document.querySelector('#modal');const row=m.querySelector('.pcgw');const o={has:!!row,svg:!!(row&&row.querySelector('svg.gspk')),txt:row&&row.innerText.replace(/\s+/g,' ')};UI.closeModal();
      const other=SL.krTeams().find(t=>!t.isUser);UI.openPlayer(other.lineup[0]);o.other=!!document.querySelector('#modal .pcgw');UI.closeModal();return o;});
    await p.waitForTimeout(300);
    r.has&&r.svg&&/(입단|부임) [\d.]+ → [\d.]+/.test(r.txt||'')&&/(까지 [\d.]+|최고 등급)/.test(r.txt||'')&&!r.other?ok(`카드 성장 줄: 「${r.txt}」 · 그래프 · 다른 구단 선수엔 없음`):bad('카드 성장 '+JSON.stringify(r));}
  await p.evaluate(()=>{const ut=SL.userTeam();UI.openPlayer(ut.lineup[1]);});await p.waitForTimeout(450);await p.screenshot({path:'/tmp/v205_card.png'});await p.evaluate(()=>UI.closeModal());
  // 5. 명단(휴대폰): 우리가 키운 선수 줄에만 새싹 표시
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.go('roster','list');const rows=[...document.querySelectorAll('.sqr')];const hg=ut.roster.filter(id=>SL.homegrown(S.players[id]));
      const marked=rows.filter(x=>x.querySelector('.hgm')).map(x=>x.querySelector('.plnm b').textContent);const want=hg.map(id=>S.players[id].name);return {rows:rows.length,marked,ok:marked.every(n=>want.includes(n)),hg:hg.length};});
    await p.screenshot({path:'/tmp/v205_roster.png'});
    r.rows>0&&r.ok&&(r.hg===0||r.marked.length>0)?ok(`명단 새싹 ${r.marked.length}명 = 우리가 키운 선수(${r.hg}명 중 보이는 줄)`):bad('새싹 '+JSON.stringify(r));}
  // 6. 시즌 결산 「등급 오름 n명」 칸: 그 시즌 우리 선수 등급 오름 = S.gup
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<6&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const R=S.lastRecap;if(!R)return {no:1};const ut=SL.userTeam();const n=(S.gup||[]).filter(x=>x.s===R.s&&S.players[x.pid]&&S.players[x.pid].teamId===ut.id).length;UI.seasonRecap();const m=document.querySelector('#modal');const t=m?m.innerText:'';const mm=t.match(/등급 오름 (\d+)명/);UI.closeModal();return {n,shown:mm?+mm[1]:0};});
    r.no?bad('결산 없음'):(r.n===r.shown?ok(`결산 「등급 오름 ${r.shown}명」 = 기록 ${r.n}`):bad('결산 등급 '+JSON.stringify(r)));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v205 실패 ${fails}`:'v205 통과');process.exit(fails?1:0);})();
