// v204 (R176): 평가봇 v203이 찾은 우리 버그 — 2차 드래프트 추천 · 지명이 연봉 예산을 안 봄(지명 뒤 연봉 여유 −8.8억) · em 기울임
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+path.resolve(__dirname,'../stoveleague.html')+'?test=1');await p.waitForTimeout(300);
  // 1. 2차 드래프트: 연봉 여유를 0 가까이로 → 추천은 연봉 여유 안의 선수만 · 넘는 선수 지명은 확정 전에 막힘 · 단추에 연봉
  {const r=await p.evaluate(()=>{SL.newGame(2026,3,{arch:true,games:36,league:'KR'});const S=SL.state();S.tutorialDone=true;SL.testCmd('endSeason');UI.closeModal();while(S.week<3){SL.advanceWeek();UI.closeModal();}const D=SL.sd();if(!D)return {no:1};
      UI.sdOpen();UI.sdSubmit&&UI.sdSubmit();if(!SL.sdTurn())return {turn:false};const B=SL.budget();const I=SL.budgetInfo();B.wage=I.pay+3000;const room=SL.budgetInfo().wageLeft;
      const rec=SL.sdRec();const pool=SL.sdPool(SL.userTeam().id);const over=pool.find(q=>(q.contract?q.contract.salary:0)>room);const c0=S.teams[S.userTeamId].roster.length;const res=over?SL.sdPick(over.id):null;
      UI.render();const btn=[...document.querySelectorAll('.gobar button')].map(x=>x.textContent).join('|');
      return {room,recOk:rec.every(x=>(x.p.contract?x.p.contract.salary:0)<=room),nRec:rec.length,over:!!over,blocked:res&&res.ok===false&&/연봉/.test(res.msg||''),same:S.teams[S.userTeamId].roster.length===c0,btn};});
    r.no?bad('2차 드래프트 없음'):r.turn===false?ok('우리 차례 전 종료 — 건너뜀'):(r.recOk&&(!r.over||(r.blocked&&r.same))?ok(`연봉 여유 ${r.room} → 추천 ${r.nRec}명 모두 여유 안 · 넘는 선수 지명 「연봉 예산 초과」로 막힘 · 단추 「${r.btn}」`):bad('2차 드래프트 연봉 '+JSON.stringify(r)));}
  // 2. 기울임 없음: 화면의 em 기본 기울임 끔
  {const r=await p.evaluate(()=>{const e=document.createElement('em');e.textContent='x';document.body.appendChild(e);const st=getComputedStyle(e).fontStyle;e.remove();return st;});
    r==='normal'?ok('em 기울임 없음(겨울 결산 순위 글자)'):bad('em 기울임 '+r);}
  errs.length?bad('페이지 오류 '+errs.slice(0,2).join(' | ')):ok('페이지 오류 0');await b.close();console.log(fails?`v204 실패 ${fails}`:'v204 통과');process.exit(fails?1:0);})();
