// v218 (R191): 노랑끼리 안 부딪히게 · 판정 = 결과 — 입찰 연봉 예약 · 수락 날 자동 전환 · 1년차 숙제 길 = 과정 달성(보너스 절반 · 신뢰 +0) · 3년차 둘째 길 = 부임 때 고정한 주전 차 +0 · 결산 「숙제가 바꾼 것」
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 부임 창: 3년차 기준(주전 차 +0) · 과정 보너스 절반이 숫자로
  {const r=await p.evaluate(()=>{UI.tutRestart&&UI.tutRestart();const P=SL.planOf();UI.hireIntro&&UI.hireIntro();const t=(document.querySelector('#modal')||{}).innerText||'';UI.closeModal();return {t:t.replace(/\s+/g,' '),P:P&&{gap0:P.gap0,gap3:P.gap3}};});
    r.P&&r.P.gap3===0?ok(`재건 계획 3년차 기준 고정 gap3 ${r.P.gap3} · 시작 ${r.P.gap0}`):bad('gap3 '+JSON.stringify(r));}
  // 2. 1년차 과정 길: 숙제로만 넘으면 proc · 결과 길이면 proc 아님 · 신뢰 +0
  {const r=await p.evaluate(()=>{for(let i=0;i<4;i++){UI.autoDays(7);UI.closeModal();}const S=SL.state();const H0=S.hw?JSON.parse(JSON.stringify(S.hw)):null;const g=S.mgr.cur.goal;const g0=g.gap;
      g.gap=99;const tg0=g.target;g.target=0;S.hw={s:S.season,cur:null,seen:{},set:5,done:4,log:[]};const a=SL.goalProgress();const T1=SL.trustOf();
      S.hw.done=0;const b2=SL.goalProgress();const T2=SL.trustOf();g.target=99;const c2=SL.goalProgress();const T3=SL.trustOf();g.gap=g0;g.target=tg0;S.hw=H0;   /* v225: 결과 길 = 순위 */
      return {a:[a.met,a.proc,a.parts[0].text],b:[b2.met,b2.proc],c:[c2.met,c2.proc],t:[T1.n,T1.why.join(' · '),T2.n,T3.n]};});
    const rk=r.a[2];r.a[0]&&r.a[1]&&!r.b[0]&&r.c[0]&&!r.c[1]&&/과정만 안/.test(r.t[1])&&r.t[0]-r.t[2]<=1&&r.t[3]>r.t[0]?ok(`숙제만 = 과정(신뢰 ${r.t[0]}) · 결과 길 = 목표 안(신뢰 ${r.t[3]}) · 둘 다 밖(신뢰 ${r.t[2]})`):bad('과정 길 '+JSON.stringify(r));}
  // 3. 시즌 끝: 과정 달성 = 보너스 절반 · 결산 「과정 달성(숙제)」 · 「숙제가 바꾼 것」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const g=S.mgr.cur.goal;g.gap=99;g.target=0;S.hw={s:S.season,cur:null,seen:{},set:10,done:9,log:[{kind:'eq',t:'x',d:3,pid:ut.lineup[0]},{kind:'train',t:'y',d:10}]};
      for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');const P=SL.planOf();const R0=P.res[0];UI.closeModal();UI.seasonRecap&&UI.seasonRecap();const t=(document.querySelector('#modal')||{}).innerText||'';UI.closeModal();
      return {res:R0,bonus:P.bonus,unit:SL.bsUnit().w,t:t.replace(/\s+/g,' ').slice(0,900),last:(S.mgr.seasons.slice(-1)[0]||{}).goalProc,T:SL.trustOf()};});
    const half=r.bonus&&Math.abs(r.bonus.w-r.unit*0.5)<=1000;
    r.res&&r.res.met&&r.res.proc&&half&&/과정 달성/.test(r.t)&&/숙제가 바꾼 것/.test(r.t)&&/주전 평균 리그 차/.test(r.t)&&/지난 목표 과정 달성/.test(r.T.why.join())?ok(`1년차 과정 달성 · 보너스 ${r.bonus.w} = 묶음 절반 · 결산 「숙제가 바꾼 것」 · 신뢰 ${r.T.n} 「${r.T.why.join(' · ')}」`):bad('시즌 끝 과정 '+JSON.stringify({res:r.res,bonus:r.bonus,unit:r.unit,last:r.last,T:r.T,t:r.t.slice(0,300)}));}
  // 4. 3년차 목표 = 순위 또는 주전 차 +0(1년차 승률에 붙지 않음)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const P=SL.planOf();const sv=S.season;S.season=P.s0+2;const g=SL.planGoal(P,ut);S.season=sv;return {t:g.text,wp:g.wp,g3:g.gap3};});
    /5위 이내 또는 주전 차 \+0 · 승률 \.480/.test(r.t)&&r.wp==null&&r.g3===0?ok(`3년차 목표 「${r.t}」`):bad('3년차 '+JSON.stringify(r));}
  // 5. 입찰 예약: 걸어 둔 FA 제시 연봉은 다른 계약 · 2차 드래프트 여유에서 빠짐 · 그 선수 자신은 빼지 않음 · 돈 칸 「입찰 예약」
  {const r=await p.evaluate(()=>{const S=SL.state();const M=S.faM;const ids=Object.keys((M&&M.m)||{}).map(Number).filter(id=>S.players[id]&&S.players[id].teamId==null);if(ids.length<2)return {skip:1};const a=S.players[ids[0]],b2=S.players[ids[1]];const F=M.m[a.id];
      const I0=SL.budgetInfo();F.mine={team:S.userTeamId,sal:F.ask.sal,yrs:F.ask.yrs,bonus:F.ask.bonus};const I1=SL.budgetInfo();const Iown=SL.budgetInfo(a.id);
      const over=I1.wageLeft+1;const e1=SL.budgetCheck(b2,Math.max(10,I1.wageLeft+10),0);const e2=SL.budgetCheck(a,F.ask.sal,F.ask.bonus);
      UI.setTab('home');const html=document.querySelector('.content')?document.querySelector('.content').innerText:'';F.mine=null;return {d:I0.wageLeft-I1.wageLeft,sal:F.ask.sal,own:Iown.wageLeft===I0.wageLeft,e1,e2,rsvTxt:/입찰 .*예약/.test(html)};});
    r.skip?ok('겨울 FA 없음 — 건너뜀'):(r.d===r.sal&&r.own&&/입찰 예약/.test(r.e1||'')&&r.rsvTxt?ok(`입찰 연봉 ${r.sal} 예약 → 여유 −${r.d} · 다른 선수 「${(r.e1||'').slice(0,40)}…」 · 감독실 「입찰 예약」`):bad('입찰 예약 '+JSON.stringify(r)));}
  // 6. 수락 날 여유가 모자라면 실패 대신 예산 전환 · 승인으로 계약
  {const r=await p.evaluate(()=>{const S=SL.state();const M=S.faM;const ids=Object.keys((M&&M.m)||{}).map(Number).filter(id=>S.players[id]&&S.players[id].teamId==null&&!SL.isFgn(S.players[id]));if(!ids.length)return {skip:1};const a=S.players[ids[0]];const F=M.m[a.id];const B=S.budget;const I=SL.budgetInfo(a.id);const w0=B.wage;
      B.wage=I.pay+Math.round(F.ask.sal*0.7);const sv=JSON.stringify({s:B.shift,x:B.xfer,c:B.cash});const e0=SL.budgetCheck(a,F.ask.sal,0);const fx=SL.wageAutoFix(a,F.ask.sal,0);const e1=SL.budgetCheck(a,F.ask.sal,0);const after={shift:B.shift,cash:B.cash};const o=JSON.parse(sv);B.wage=w0;B.shift=o.s;B.xfer=o.x;B.cash=o.c;return {e0:!!e0,fx,e1,after};});
    r.skip?ok('겨울 FA 없음 — 건너뜀'):(r.e0&&r.fx&&!r.e1?ok(`수락 날 여유 모자람 → 「${r.fx}」 자동 · 계약 가능`):bad('자동 전환 '+JSON.stringify(r)));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v218 실패 ${fails}`:'v218 통과');process.exit(fails?1:0);})();
