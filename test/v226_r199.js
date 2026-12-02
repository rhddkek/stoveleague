// v226 (R199): 키운 선수가 뛰는 순간 — 콜업 숙제 = 그 자리 주전 · 선발과 1 안쪽 · 「기회 주기」 = 등록 + 자리(chanceSpot) · 출전 면담 기본 = 기회 약속(바로 주전) · 언더독 + 숙제 같은 주는 노랑 = 숙제 · 감독실 경기 카드 「언더독 기회」 · 편성 점검 노랑 = 자동 편성
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<4;i++){UI.autoDays(7);UI.closeModal();}});await p.waitForTimeout(400);await p.evaluate(()=>UI.closeModal());
  // 1. 출전 면담: 답이 없으면 기회 약속 → 1군 · 자리
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&!SL.inEntry(ut,x.id)&&!x.inj&&!SL.isPitcher(x)&&x.age<=25);if(!q)return {skip:1};S.grievances=(S.grievances||[]).filter(g=>g.pid!==q.id);S.grievances.push({pid:q.id,kind:'play',n:30,on:0,exp:S.clock-1,c:S.clock-5});const m0=q.morale;SL.grievanceTick?SL.grievanceTick():null;return {inE:SL.inEntry(ut,q.id),lu:ut.lineup.includes(q.id),dm:q.morale-m0,left:(S.grievances||[]).some(g=>g.pid===q.id)};});
    r.skip?ok('건너뜀'):(r.inE&&r.lu&&r.dm>0&&!r.left?ok(`출전 면담 답 없음 → 기회 약속 · 1군 주전 · 사기 +${r.dm}`):bad('면담 기본 '+JSON.stringify(r)));}
  // 2. 소스: 같은 주면 노랑 = 숙제 · 경기 카드 언더독 딱지 · 편성 점검 노랑 · 결과 창 결정 기본 「기회 약속」
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/const Uy=!!\(U&&U\.b\)&&!Tdir;/.test(html),b2=/<b class="due">언더독 기회<\/b>/.test(html),c2=/<button class="sm primary" style="margin-top:6px" onclick="UI\.lineupFix\(\)">자동 편성<\/button>/.test(html),d2=/def:g\.kind==='play'\?'기회 약속':'넘김'/.test(html);a&&b2&&c2&&d2?ok('같은 주면 노랑 = 숙제 · 경기 카드 「언더독 기회」 · 편성 점검 노랑 · 출전 면담 기본 「기회 약속」'):bad('소스 '+JSON.stringify({a,b2,c2,d2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v226 실패 ${fails}`:'v226 통과');process.exit(fails?1:0);})();
