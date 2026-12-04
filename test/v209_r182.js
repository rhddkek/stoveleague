// v209 (R182): 재건 3년 계약 — 예상 아래 두 칸 구단은 해임 판정 3시즌 끝부터 · 해마다 과정 목표 · 달성하면 다음 시즌 연봉 한도 +1묶음 · 구단주 신뢰 1 ~ 5 · 새 게임 · 부임 · 내 팀 · 감독실 · 결산에 보임
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(700);
  // 1. 새 게임 둘째 걸음: 기본 구단(서울 피닉스 · 예상 10위) 칸에 「재건 3년 계약」 · 강팀엔 없음
  {const r=await p.evaluate(()=>{UI.pickLg('KR');UI.ngStep(2);const a=document.querySelector('.tpvplan');const t=a&&a.innerText;UI.pickTeam(0);const b2=!!document.querySelector('.tpvplan');UI.pickTeam(9);return {t,strong:b2};});
    /재건 3년 계약/.test(r.t||'')&&!r.strong?ok(`새 게임 구단 칸 「${r.t}」 · 강팀 칸엔 없음`):bad('새 게임 '+JSON.stringify(r));}
  // 2. 피닉스로 시작: 계획(예상 10위 · 3년) · 1년차 목표 · 부임 창 문구
  {const r=await p.evaluate(()=>{UI.setSeed(24680);UI.newGame();const S=SL.state();const P=S.mgr.plan;const g=S.mgr.cur.goal;const tut=(document.querySelector('.tut')||{}).innerText||'';return {P,g,tut:/재건 3년 계약/.test(tut)&&/2028 판정/.test(tut)&&/1 · 2년차 해임 없음/.test(tut),T:SL.trustOf()};});
    r.P&&r.P.er>=9&&r.P.yrs===3&&r.g.kind==='plan'&&r.g.y===1&&/재건 1\/3년/.test(r.g.text)&&r.tut&&r.T.safe?ok(`계획: 예상 ${r.P.er}위 · 1년차 「${r.g.text}」 · 부임 창 문구 · 해임 없음`):bad('계획 '+JSON.stringify(r).slice(0,400));}
  // 3. 해임 판정: 1 · 2년차 꼴찌여도 해임 · 경고 없음 → 3년차 끝 꼴찌 + 목표 미달이면 해임 / 계획이 없으면 예전 규칙(2년 연속 꼴찌 → 해임)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const P=S.mgr.plan;const keep=JSON.stringify(S.mgr);const row=(s,rank)=>({s,team:ut.id,goalMet:false,rank});
      S.mgr.seasons=[row(P.s0,10)];SL.sackCheck(P.s0);const a={sk:!!S.mgr.sacked,warn:!!S.mgr.warn};S.mgr.seasons.push(row(P.s0+1,10));SL.sackCheck(P.s0+1);const b2={sk:!!S.mgr.sacked,warn:!!S.mgr.warn};
      S.mgr.seasons.push(row(P.s0+2,10));SL.sackCheck(P.s0+2);const c3x={sk:!!S.mgr.sacked,warn:S.mgr.warn&&S.mgr.warn.text,yrs:P.yrs};S.mgr.seasons.push(row(P.s0+3,10));SL.sackCheck(P.s0+3);const c3={sk:!!S.mgr.sacked,why:S.mgr.sacked&&S.mgr.sacked.why,x:c3x};   /* v215: 3년차 미달 = 한 번 1년 연장 → 4년차 끝 해임 */
      Object.assign(S.mgr,JSON.parse(keep));S.mgr.sacked=null;const pl=S.mgr.plan;S.mgr.plan=null;S.mgr.seasons=[row(1,10),row(2,10)];SL.sackCheck(2);const d={sk:!!S.mgr.sacked};Object.assign(S.mgr,JSON.parse(keep));S.mgr.sacked=null;S.mgr.plan=pl;S.jobOffers=[];return {a,b2,c3,d};});
    !r.a.sk&&!r.a.warn&&!r.b2.sk&&!r.b2.warn&&!r.c3.x.sk&&/재건 1년 연장/.test(r.c3.x.warn||'')&&r.c3.x.yrs===4&&r.c3.sk&&/재건 4년 끝/.test(r.c3.why||'')&&r.d.sk?ok(`해임: 1년차 · 2년차 꼴찌 = 해임 · 경고 없음 → 3년차 끝 「${r.c3.x.warn}」 → 4년차 끝 「${r.c3.why}」 · 계획 없으면 예전대로 2년 꼴찌 해임`):bad('해임 판정 '+JSON.stringify(r));}
  // 4. 목표 달성 → 다음 시즌 연봉 한도 +1묶음(예산 계산에 실제로 들어감) · 소식
  {const r=await p.evaluate(()=>{const S=SL.state();const P=S.mgr.plan;const B0=SL.makeBudget().wage;P.res=[];SL.planSeasonEnd(P.s0,true,4);const bon=P.bonus;const ph=S.phase;S.phase='offseason';const B1=SL.makeBudget().wage;S.phase=ph;const B2=SL.makeBudget().wage;P.res=[];P.bonus=null;const nw=S.news.find(n=>/\[구단주\] 재건 1\/3년 · 목표 달성/.test(n.text));return {bon,B0,B1,B2,U:SL.bsUnit().w,nw:nw&&nw.text};});
    r.bon&&r.bon.w===r.U&&r.B1-r.B2>=r.U*0.9&&r.nw?ok(`달성 보너스: 다음 시즌 연봉 한도 +${r.U} 반영(겨울 예산 ${r.B1} vs 이번 시즌 ${r.B2}) · 「${r.nw}」`):bad('보너스 '+JSON.stringify(r));}
  // 5. 1년차 목표: 시즌 중엔 지금까지 몫(지금 기준) · 위쪽 절반 순위면 달성
  {const r=await p.evaluate(()=>{const S=SL.state();UI.autoDays(14);UI.closeModal();const gp=SL.goalProgress();return {t:gp&&gp.parts[0].text,met:gp&&gp.met};});
    /주전 평균 리그 차 .+ → .+ · 지금 기준 .+ · 목표/.test(r.t||'')?ok(`1년차 진행: 「${r.t}」 → ${r.met?'목표 안':'목표 밖'}`):bad('1년차 진행 '+JSON.stringify(r));}
  // 6. 화면: 감독실(휴대폰) 계획 줄 · 내 팀 첫 쪽 계획 + 3칸 · 신뢰 막대 = trustOf
  {const r=await p.evaluate(()=>{UI.closeModal();UI.setTab('home');UI.render();const d=document.querySelector('.dstr,.ggx.dash');   /* v265 (R238): 감독실 목표 = 게이지 */const dt=d&&d.innerText.replace(/\s+/g,' ');const on=d?d.querySelectorAll('.tru i.on').length:-1;UI.go('club','mgr');const pl=document.querySelector('.plnl');const tl=document.querySelectorAll('.pltl>div').length;return {dt,on,T:SL.trustOf().n,pl:pl&&pl.innerText.replace(/\s+/g,' '),tl};});
    await p.screenshot({path:'/tmp/v209_mgr.png'});
    /재건 1\/3년/.test(r.dt||'')&&r.on===r.T&&/구단주 신뢰/.test(r.pl||'')&&r.tl===3?ok(`감독실 「${r.dt}」 · 신뢰 ${r.on}/5 · 내 팀 「${(r.pl||'').slice(0,60)}」 · 3년 칸`):bad('화면 '+JSON.stringify(r));}
  // 7. 시즌 결산 맨 위: 재건 해 결과 · 구단주 신뢰 · 다음 결과 기록(P.res)과 같음
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<8&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.seasonRecap();const m=document.querySelector('#modal .rcpl');const t=m&&m.innerText.replace(/\s+/g,' ');const R=(S.mgr.plan.res||[])[0];UI.closeModal();return {t,R};});
    r.R&&new RegExp(`재건 1/3년 · ${r.R.met?'목표 달성':'목표 미달'}`).test(r.t||'')&&/구단주 신뢰/.test(r.t)?ok(`결산 맨 위 「${r.t}」 = 기록 ${r.R.met?'달성':'미달'} · ${r.R.rank}위`):bad('결산 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v209 실패 ${fails}`:'v209 통과');process.exit(fails?1:0);})();
