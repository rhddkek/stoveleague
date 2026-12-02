// v246 (R219): 결산 숫자 2 — 「겨울 영입이 바꾼 것」 = 단위 전력(불펜 포함) · 멘토 · 2군 집중 겹침 · 투자 화면 구장 증축 노랑 = 쓸 수 있는 돈 안일 때만 · 할 일 알약 아래 여백 · 장비 칸 「n칸」
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();let k=0;while(S.phase!=='offseason'&&k++<20)SL.testCmd('endSeason');UI.closeModal();UI.go('home');});
  // 1. 불펜 투수 영입만 있어도 「불펜 +n」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const U=SL.teamUnits(ut);const rp=ut.roster.map(id=>S.players[id]).filter(q=>q&&SL.isPitcher(q)&&!ut.rotation.includes(q.id)).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];const j0=rp.join;rp.join={s:S.season,ph:'offseason',t:ut.id};const row=UI.chk200.winterGain(S.season+1);rp.join=j0;return {row,name:rp.name};});
    r.row&&/불펜 \+[\d.]+/.test(r.row[1])&&/약 \+[\d.]+승\(계산\)/.test(r.row[1])?ok(`불펜 영입: 「${r.row[1]}」`):bad('불펜 영입 '+JSON.stringify(r));}
  // 2. 투자 화면: 구장 증축 노랑은 쓸 수 있는 돈 안일 때만
  {const r=await p.evaluate(()=>{UI.go('club','inv');const bt=[...document.querySelectorAll('#app button')].find(b=>/UI\.seatBuild/.test(b.getAttribute('onclick')||''));return bt?{cls:bt.className,t:bt.innerText.replace(/\s+/g,' ')}:null;});
    r&&!/primary/.test(r.cls)?ok(`구장 증축 「${r.t}」 테두리(쓸 수 있는 돈 밖)`):(r?bad('구장 증축 '+JSON.stringify(r)):ok('구장 증축 단추 없음'));}
  // 3. 소스: 겹침 · 알약 여백 · 칸
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/2군 집중과 겹침/.test(html)&&/멘토 겹침 \$\{ovM\}명/.test(html),b2=/body:has\(\.chainpill\) #app \.content\{padding-bottom:64px\}/.test(html),c2=!/SLOT \$\{i\+1\}/.test(html);a&&b2&&c2?ok('멘토 · 2군 겹침 표시 · 알약 아래 여백 · 「n칸」'):bad('소스 '+JSON.stringify({a,b2,c2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v246 실패 ${fails}`:'v246 통과');process.exit(fails?1:0);})();
