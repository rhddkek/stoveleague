// v273 (R247 — 진행 UI/UX 2 · 한 주): 자동 진행 창(멈추는 일 · 하루씩 보기) · 7경기 보기 → 같은 창이 보고서로 · 보고서 점수 칸 · 다른 경기 · 그 주 큰 컷은 그날 차례에
const {chromium}=require('playwright');const path=require('path');const F='file://'+path.resolve(__dirname,'../stoveleague.html');
let fail=0;const ok=m=>console.log('  OK '+m),bad=m=>{fail++;console.log('  ✘ '+m);};
(async()=>{const b=await chromium.launch();const er=[];
  const open=async(w,h,mob)=>{const c=await b.newContext({viewport:{width:w,height:h},isMobile:!!mob,hasTouch:!!mob});const p=await c.newPage();p.on('pageerror',e=>er.push(e.message));await p.goto(F);await p.waitForTimeout(400);return p;};
  const fresh=(p,days)=>p.evaluate(n=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();SL.state().tutorialDone=true;UI.closeModal();if(UI.tourEnd)UI.tourEnd();for(let i=0;i<n;i++)SL.playDayAuto();UI.closeModal();UI.go('home');},days);
  const p=await open(390,780,1);const wait=t=>p.waitForTimeout(t);
  const at=sel=>p.evaluate(s=>{const e=[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&!e.disabled)[0];if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};},sel);
  const tap=async(q,w=350)=>{if(!q)return false;await p.touchscreen.tap(q.x,q.y);await wait(w);return true;};
  const btn7=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('#app button')].find(x=>/^7경기 (자동|더)/.test(x.innerText.trim())&&x.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
  const st=()=>p.evaluate(()=>({wkv:!!document.querySelector('#modal .wkv'),n:document.querySelectorAll('#modal .wkv .wkc:not(.off)').length,rec:(document.querySelector('#modal .wkrec')||{}).textContent||'',rep:!!document.querySelector('#modal .rsheet .report'),cut:!!document.getElementById('bigcut')}));
  const repInfo=()=>p.evaluate(()=>{const S=SL.state(),ut=SL.userTeam();const D=UI.chk273.days();const r=document.querySelector('#modal .report,#app .report');if(!r)return null;const sched=D.map(x=>{const g=S.schedule.find(g=>g.res&&g.day===x.d&&(g.home===ut.id||g.away===ut.id));return g?(g.home===ut.id?g.res.hs+':'+g.res.as:g.res.as+':'+g.res.hs):'?';});
    const comp=SL.compTeams(SL.compOf(ut)).length;const stat=r.querySelector('.stat3').innerText.replace(/\s+/g,' ');const dt=r.querySelector('details.rpmore');if(dt)dt.open=true;
    return {strip:[...r.querySelectorAll('.wkt.sm .wkc b')].map(e=>e.textContent),sched,w:D.filter(x=>x.my>x.op).length,l:D.filter(x=>x.my<x.op).length,stat,last:D.length?D[D.length-1].rank:null,now:SL.rankOf(ut),oth:r.querySelectorAll('.wko .wkor').length,comp,sum:dt?dt.querySelector('summary').innerText:''};});
  await fresh(p,20);const save=await p.evaluate(()=>JSON.stringify(SL.state()));const load=()=>p.evaluate(j=>{UI.closeModal();SL.setState(JSON.parse(j));UI.setTab('home');UI.closeModal();},save);
  // 1. 자동 검사 기본: 보기 없이 바로 보고서 · 점수 칸 = 실제 경기 · 다른 경기 = 그날 나머지 경기
  {await load();await tap(await btn7(),1200);const s=await st();const r=await repInfo();
    s.rep&&!s.wkv&&r&&r.strip.length===7&&r.strip.join()===r.sched.join()&&new RegExp(r.w+'승 '+r.l+'패').test(r.stat)&&r.last===r.now&&r.oth===r.comp/2-1&&/다른 경기/.test(r.sum)
      ?ok(`자동 검사 = 보기 없이 보고서 · 점수 칸 7(${r.strip.join(' ')}) = 일정 결과 · ${r.w}승 ${r.l}패 · 끝 순위 ${r.last}위 = 순위표 · 다른 경기 ${r.oth}줄`):bad('바로 보고서 '+JSON.stringify([s,r]).slice(0,500));}
  // 2. 자동 진행 창: 멈추는 일 세 칩 = 설정 값 · 누르면 바뀜 · 하루씩 보기 칩
  {await load();const r=await p.evaluate(()=>{const S=SL.state();const g=()=>{const o={};document.querySelectorAll('#modal .apk .chiprow button').forEach(e=>{o[e.innerText.replace(/ \d+\/\d+$/,'').trim()]=e.classList.contains('on');});return o;};UI.autoPick();const a=g();const s0=[!!S.settings.stopOnOffer,!!S.settings.stopOnCheck];
      UI.apTog('offer');UI.apTog('chk');UI.apTog('watch');UI.apTog('view');const b2=g();const s1=[!!S.settings.stopOnOffer,!!S.settings.stopOnCheck,Object.values(S.settings.watch||{}).some(Boolean)];const pv=JSON.parse(localStorage.getItem('stoveleague_prefs')||'{}').wkView;
      UI.apTog('offer');UI.apTog('chk');UI.apTog('watch');UI.apTog('view');const c=g();const rows=document.querySelectorAll('#modal .prow.act').length;UI.closeModal();return {a,b2,c,s0,s1,pv,rows};});
    const k=Object.keys(r.a);k.length===4&&r.rows===3&&r.a['제안 · 마감']===r.s0[0]&&r.a['약점 점검']===r.s0[1]&&k.every(x=>r.b2[x]===!r.a[x])&&r.s1[0]===!r.s0[0]&&r.s1[1]===!r.s0[1]&&r.pv===false&&k.every(x=>x==='볼 만한 경기'||r.c[x]===r.a[x])
      ?ok(`자동 진행 창 — 방식 3줄 + 칩 ${k.join(' · ')} · 칩 = 설정 값 · 누르면 설정이 바뀜(하루씩 보기 끔 = 저장)`):bad('자동 진행 창 '+JSON.stringify(r));}
  // 3. 보기: 칸이 하나씩 · 머리 승패 = 그때까지 · 끝나면 같은 창이 보고서 · 다시 열면 보고서
  {await load();await p.evaluate(()=>{window.__wkTest=1;});const t0=Date.now();await tap(await btn7(),200);let ns=[],bad1=null,rep=0,tEnd=0;
    for(let i=0;i<120;i++){const s=await st();if(s.wkv){if(!ns.length||ns[ns.length-1]!==s.n)ns.push(s.n);const D=await p.evaluate(()=>UI.chk273.days());const A=D.slice(0,s.n);const want=`${A.filter(x=>x.my>x.op).length}승 ${A.filter(x=>x.my<x.op).length}패`;if(s.rec.indexOf(want)!==0)bad1=[s.n,s.rec,want];}
      if(s.rep){rep=1;tEnd=Date.now()-t0;break;}await wait(90);}
    const r=await repInfo();await p.evaluate(()=>{UI.closeModal();UI.sheet('result');});await wait(400);const again=await st();
    const mono=ns.every((x,i)=>!i||x>ns[i-1]);rep&&!bad1&&mono&&ns[0]===0&&ns[ns.length-1]===7&&ns.length>=6&&tEnd>4500&&tEnd<11000&&r&&r.strip.length===7&&again.rep&&!again.wkv
      ?ok(`보기 — 칸 ${ns.join(' → ')} · 머리 승패 = 그때까지 · ${(tEnd/1000).toFixed(1)}초 뒤 같은 창이 보고서(점수 칸 7) · 다시 열면 보고서`):bad('보기 '+JSON.stringify([ns,bad1,rep,tEnd,again]));}
  // 4. 건너뛰기 · 속도 ×4 · 보기 끄기
  {await load();await tap(await btn7(),900);const mid=await st();await tap(await at('#modal .wkv .shbar button:last-child'),500);const a=await st();
    await load();await p.evaluate(()=>{UI.spdCycle&&0;const P=JSON.parse(localStorage.getItem('stoveleague_prefs')||'{}');});await p.evaluate(()=>{UI.setPref('gspd',4);});const t0=Date.now();await tap(await btn7(),100);let t4=0;for(let i=0;i<80;i++){const s=await st();if(s.rep){t4=Date.now()-t0;break;}await wait(60);}await p.evaluate(()=>{UI.setPref('gspd',1);});
    await load();await tap(await btn7(),900);await tap(await at('#modal .wkv .shbar button:first-child'),500);const o=await st();const pv=await p.evaluate(()=>JSON.parse(localStorage.getItem('stoveleague_prefs')||'{}').wkView);
    await load();await tap(await btn7(),1200);const o2=await st();await p.evaluate(()=>{UI.closeModal();UI.autoPick();UI.apTog('view');UI.closeModal();});const pv2=await p.evaluate(()=>JSON.parse(localStorage.getItem('stoveleague_prefs')||'{}').wkView);
    mid.wkv&&mid.n<7&&a.rep&&!a.wkv&&t4>0&&t4<3800&&o.rep&&pv===false&&o2.rep&&!o2.wkv&&pv2===true
      ?ok(`건너뛰기(${mid.n}칸째) → 바로 보고서 · 속도 ×4 = ${(t4/1000).toFixed(1)}초 · 「보기 끄기」 → 저장 · 다음 주는 바로 보고서 · 자동 ▾ 칩으로 다시 켬`):bad('건너뛰기 · 속도 · 끄기 '+JSON.stringify([mid,a,t4,o,pv,o2,pv2]));}
  // 5. 시즌 끝까지 · PC는 보기 없음
  {await load();await p.evaluate(()=>{UI.autoPickGo(999);});let seen=0;for(let i=0;i<40;i++){const s=await st();if(s.wkv)seen=1;await wait(120);}
    const pc=await open(1280,800,0);await fresh(pc,20);await pc.evaluate(()=>{window.__wkTest=1;UI.autoRun(7);});let pseen=0;for(let i=0;i<25;i++){if(await pc.evaluate(()=>!!document.querySelector('.wkv')))pseen=1;await pc.waitForTimeout(100);}
    const pr=await pc.evaluate(()=>{const r=document.querySelector('#app .report');return r?{strip:r.querySelectorAll('.wkt.sm .wkc').length,oth:r.querySelectorAll('.wko .wkor').length}:null;});await pc.context().close();
    !seen&&!pseen&&pr&&pr.strip===7&&pr.oth>=1?ok(`「시즌 끝까지」 · PC는 보기 없음 — PC 보고서 카드에 점수 칸 ${pr.strip} · 다른 경기 ${pr.oth}줄`):bad('보기 없는 곳 '+JSON.stringify([seen,pseen,pr]));}
  // 6. 그 주 큰 컷(부임 첫 승)은 미리 뜨지 않고 그날 차례에 · 건너뛰면 바로
  {const q=await open(390,780,1);const run=async(skip)=>{await fresh(q,0);await q.evaluate(()=>{window.__wkTest=1;window.__cutTest=1;});await q.waitForTimeout(300);await q.evaluate(()=>{UI.cutClose&&UI.cutClose(1);UI.closeModal();});
      const xy=await q.evaluate(()=>{const e=[...document.querySelectorAll('#app button')].find(x=>/^7경기 자동/.test(x.innerText.trim())&&x.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});if(!xy)return {no:1};await q.touchscreen.tap(xy.x,xy.y);
      let early=null,first=null,held=null,rep=0;for(let i=0;i<160;i++){const s=await q.evaluate(()=>({wkv:!!document.querySelector('#modal .wkv'),n:document.querySelectorAll('#modal .wkv .wkc:not(.off)').length,cut:!!document.getElementById('bigcut'),t:(document.querySelector('#bigcut .pxf')||{}).textContent||'',rep:!!document.querySelector('#modal .rsheet .report'),held:UI.chk273.held(),D:UI.chk273.days().map(x=>x.my>x.op?1:0)}));
        if(held==null&&s.wkv)held=s.held;const fw=s.D.indexOf(1);if(s.cut&&first==null)first={n:s.n,t:s.t,fw,wkv:s.wkv,rep:s.rep};if(s.cut&&s.wkv&&fw>=0&&s.n<fw+1)early=s.n;
        if(skip&&s.wkv&&!s.cut&&first==null){   /* 첫 칸이 열리기 전에 건너뜀 — 남은 컷은 보고서 위에 바로(단추 누름은 4번이 봄 · 여기는 창이 올라오는 중이라 함수로) */await q.evaluate(()=>UI.wkSkip());skip=0;}
        if(s.rep&&(first||i>150)){rep=1;break;}if(s.cut&&s.rep){rep=1;break;}await q.waitForTimeout(80);}
      return {early,first,held,rep};};
    const a=await run(0);const b2=await run(1);await q.context().close();
    a.first&&a.first.t==='부임 첫 승'&&a.first.wkv&&a.first.n===a.first.fw+1&&a.early==null&&a.held&&a.held[1]>=1&&a.rep&&b2.first&&b2.first.t==='부임 첫 승'&&b2.first.rep
      ?ok(`큰 컷 「부임 첫 승」 — 보기 ${a.first.n}칸째(첫 승 날)에 뜸 · 그 전엔 안 뜸 · 건너뛰면 보고서 위에 바로`):bad('큰 컷 차례 '+JSON.stringify([a,b2]));}
  er.length?bad('화면 오류 '+er.slice(0,3).join(' | ')):ok('화면 오류 없음');
  await b.close();console.log(fail?`\nv273_r247: ${fail}개 실패`:'\nv273_r247: 전부 통과');process.exit(fail?1:0);})();
