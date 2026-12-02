// v232 (R205): 언더독 = 볼 장면 — 언더독 기회 경기는 진행 방식 「언더독 타석까지」 · 중계 띠(⚡ 다음/지금 언더독 · ○○ vs ○○) · 그 타석 → 「언더독 성공 / 이번엔 막힘」 · 결산 「언더독 타석 n · 성공 n」 · 언더독 판정 = 장비 능력이 쓰인 결과만
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<3;i++){UI.autoDays(7);UI.closeModal();}});await p.waitForTimeout(400);await p.evaluate(()=>{UI.closeModal();UI.setTab('home');});
  const setup=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();for(let k=0;k<5&&!SL.userGameToday();k++)UI.autoDays(1),UI.closeModal();const gi=S.schedule.findIndex(g=>!g.res&&g.day>=S.day&&(g.home===ut.id||g.away===ut.id));const M=SL.preMatch(gi);const sp=S.players[M.op.sp.pid];for(const k in sp.attrs)sp.attrs[k]=Math.min(99,sp.attrs[k]+25);
      const B=ut.lineup.map(id=>S.players[id]).filter(Boolean).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b))[0];B.eq=['b_bal'];const U=UI.udChance();return {U:U&&{b:U.b},B:B.name,sp:sp.name};});
  if(!setup.U||!setup.U.b)bad('언더독 기회 만들기 실패 '+JSON.stringify(setup));else{
    // 1. 경기 시작 = 진행 방식 「언더독 타석까지」 · 띠
    await p.evaluate(()=>{UI.closeModal();UI.startGame();});await p.waitForTimeout(400);
    const r1=await p.evaluate(()=>{for(let i=0;i<3;i++){const m=document.querySelector('#modal');if(m&&m.offsetParent){const bt=[...m.querySelectorAll('button')].find(x=>/직접 지휘|시작|확인|닫기/.test(x.innerText));if(bt)bt.click();else UI.closeModal();}}const st=document.querySelector('.cmud');const g=document.querySelector('.cmgo .gold');return {strip:st?st.innerText:'',gold:g?g.innerText:'',mode:UI.get?UI.get('stepMode'):null};});
    /다음 언더독 · .+ · 장비 vs /.test(r1.strip)&&/언더독 타석까지/.test(r1.gold)?ok(`중계 띠 「${r1.strip}」 · 노랑 「${r1.gold}」`):bad('언더독 경기 시작 '+JSON.stringify(r1));
    // 2. 언더독 타석까지 → 그 타석(⚡ 언더독 타석 ▶) → 성공/막힘 · 기록
    const r2=await p.evaluate(()=>{const S=SL.state();let n=0,seen=null,res=null;for(;n<40&&S.liveGame&&!S.liveGame.done;n++){const g=document.querySelector('.cmgo .gold');const t=g?g.innerText:'';if(/⚡ 언더독 타석/.test(t)){seen=document.querySelector('.cmud')?document.querySelector('.cmud').innerText:'';g.click();res=(document.querySelector('.toast')||{}).innerText||'';break;}if(!/언더독/.test(t))break;g.click();const m=document.querySelector('#modal');if(m&&m.offsetParent)UI.closeModal();}const W=S.udw;return {n,seen,res,W:W&&{n:W.n,pa:W.pa,ok:W.ok}};});
    r2.seen&&/지금 언더독/.test(r2.seen)&&r2.W&&r2.W.pa===1?ok(`${r2.n}번 눌러 언더독 타석 「${r2.seen}」 → 「${(r2.res||'').replace(/\s+/g,' ').slice(0,50)}」 · 기록 타석 ${r2.W.pa} · 성공 ${r2.W.ok||0}`):bad('언더독 타석 '+JSON.stringify(r2));
    // 3. 경기 끝까지 누른 수(언더독 모드 + 이닝) · 끝내기
    const r3=await p.evaluate(()=>{const S=SL.state();let n=0;while(S.liveGame&&!S.liveGame.done&&n<80){const g=document.querySelector('.cmgo .gold');if(!g){UI.step('half');}else g.click();n++;const m=document.querySelector('#modal');if(m&&m.offsetParent)UI.closeModal();}const done=!S.liveGame||S.liveGame.done;if(S.liveGame)UI.endGame();UI.closeModal();return {n,done,W:S.udw&&{n:S.udw.n,pa:S.udw.pa}};});
    r3.done?ok(`경기 끝까지 더 ${r3.n}번 · 언더독 타석 ${r3.W&&r3.W.pa}`):bad('경기 끝 '+JSON.stringify(r3));}
  // 4. 판정 = 장비 능력이 쓰인 결과만 · 진행 방식 목록 · 결산 줄
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/if\(t==='hr'&&\(F\.has\('power'\)\|\|F\.has\('contact'\)\)\)return '홈런';/.test(html),b2=/let k=udPaOk\(B,e\);if\(!k\)continue;/.test(html)   /* v235: 결승타도 udPaOk가 성공인 타석만 */,c2=/\['ud','언더독','언더독 타석까지'\]/.test(html),d2=/언더독 타석 \$\{W\.pa\|\|0\} · 성공 \$\{W\.ok\|\|0\}/.test(html);a&&b2&&c2&&d2?ok('언더독 판정 = udPaOk(홈런 파워 · 컨택 · 결승타는 성공 타석만) · 진행 방식 「언더독」 · 결산 「언더독 타석 · 성공」'):bad('소스 '+JSON.stringify({a,b2,c2,d2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v232 실패 ${fails}`:'v232 통과');process.exit(fails?1:0);})();
