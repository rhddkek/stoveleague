// v258 (R231 — 평가봇 v257 ② ④: 노랑 = 키운 유망주 판매 · 해외 진출 거절 41 : 2 · 「모자람 · 보강 둘 끝」 · 시즌 중 외국인 재계약 2년): 키운 선수 지키기 · 두 번째 해외 진출 요청 허락 · 문구 · 재계약 연수 한 함수
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 키운 선수(우리 지명 · 25세 이하 · 잠재 1군 수준 이상) 영입 제안: 노랑 = 거절 · 코치 권고 「키운 선수」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const lv=SL.levelOf?SL.levelOf(ut):66;const q=ut.roster.map(id=>S.players[id]).filter(x=>x&&x.age<=25&&!ut.lineup.includes(x.id)&&!ut.rotation.includes(x.id)&&ut.closer!==x.id).sort((a,b)=>(b.pot||0)-(a.pot||0))[0];if(!q)return {none:1};
      q.dft={s:S.season-1,team:ut.id,k:'d'};if(q.scout)q.scout.est=Math.max(q.scout.est,(SL.BAL.LEVEL_OVR.KR1||66)+4);else q.pot=Math.max(q.pot||0,(SL.BAL.LEVEL_OVR.KR1||66)+4);ut.cash=1000;
      const ai=SL.krTeams().find(t=>!t.isUser);const o={id:S.nextOfferId++,type:'buy',pid:q.id,team:ai.id,fee:20000,max:24000,expires:S.clock+3,counters:0,status:'open',willing:true,pw:0.8,reasons:[],unsolicited:false};S.market.offers.push(o);
      const keep=SL.grownKeep(q,ut);UI.closeModal();UI.openOffer(o.id);const ys=[...document.querySelectorAll('#app button.primary')].filter(x=>x.offsetParent).map(x=>x.textContent.trim());const adv=document.body.innerText.match(/코치 권고\s*([^\n]+)/);S.market.offers=S.market.offers.filter(x=>x.id!==o.id);return {keep,ys,adv:adv&&adv[1],name:q.name,age:q.age};});
    r.none?ok('(후보 없음 — 건너뜀)'):r.keep&&r.ys.includes('거절')&&!r.ys.includes('수락')?ok(`키운 선수 ${r.name}(${r.age}세) 영입 제안: 노랑 「거절」 · 권고 「${(r.adv||'').trim().slice(0,30)}」`):bad('키운 선수 '+JSON.stringify(r));}
  // 2. 키운 선수 아님 + 현금 넉넉(연봉 총액 2시즌치 넘음): 노랑 = 거절 「현금 넉넉」 · 현금 적으면 수락이 노랑
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.back&&UI.back();const q=ut.roster.map(id=>S.players[id]).filter(x=>x&&x.age>=30&&!ut.lineup.includes(x.id)&&!ut.rotation.includes(x.id)&&ut.closer!==x.id&&!(ut.bullpen||[]).slice(0,4).includes(x.id))[0];if(!q)return {none:1};const ai=SL.krTeams().find(t=>!t.isUser);
      const run=cash=>{ut.cash=cash;const o={id:S.nextOfferId++,type:'buy',pid:q.id,team:ai.id,fee:5000,max:6000,expires:S.clock+3,counters:0,status:'open',willing:true,pw:0.8,reasons:[],unsolicited:false};S.market.offers.push(o);UI.closeModal();UI.openOffer(o.id);const ys=[...document.querySelectorAll('#app button.primary')].filter(x=>x.offsetParent).map(x=>x.textContent.trim());S.market.offers=S.market.offers.filter(x=>x.id!==o.id);UI.back&&UI.back();return ys;};
      const pay=ut.roster.reduce((a,id)=>a+((S.players[id]&&S.players[id].contract&&S.players[id].contract.salary)||0),0);return {rich:run(pay*3),poor:run(1000),name:q.name};});
    r.none?ok('(후보 없음 — 건너뜀)'):r.rich.includes('수락')&&!r.rich.includes('거절')&&r.poor.includes('수락')?ok(`벤치 30세 ${r.name}: 현금 넉넉해도 노랑 수락(v263 — 현금 넉넉 거절은 27세 이하 유망주만) · 현금 적음 → 노랑 수락`):bad('현금 기준 '+JSON.stringify(r));}
  // 3. 해외 진출 요청: 주전이라도 한 번 거절한 선수가 다시 요청 + 지난 시즌 3위 안이면 노랑 = 허락
  {const s=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');/const again=p\.postNo!=null&&\(drop<=1\|\|\(drop<=2&&\(\(ut\.lastRank&&ut\.lastRank<=topN\)\|\|!!p\.fr\)\)\|\|\(p\.postNoN\|\|0\)>=2\);[^\n]*?const keep=im&&im\.core&&!again/   /* v261: 순위 비율 · 대체 */.test(s)?ok('해외 진출 두 번째 요청 · 3위 안 또는 프랜차이즈 = 노랑 허락(postHtml)'):bad('해외 진출 두 번째 요청 규칙');}
  // 4. 시즌 중 재계약 기본 연수 = renewYears(외국인 · 32세+ 1 · 28 ~ 31세 2 · 27세 이하 3)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const f=ut.roster.map(id=>S.players[id]).find(x=>x&&SL.isFgn(x)&&x.age<32);if(!f)return {none:1};const prev=f.contract.years;f.contract.years=1;let y=null;try{const A=SL.negAsk(f.id,{});y=A&&A.yrs;}catch(e){y='err '+e.message;}f.contract.years=prev;return {y,ry:SL.renewYears(f),age:f.age};});
    r.none?ok('(외국인 없음 — 건너뜀)'):r.ry===1&&(r.y==null||r.y===1)?ok(`외국인 ${r.age}세 재계약 기본 ${r.ry}년(요구 ${r.y==null?'-':r.y}년)`):bad('재계약 연수 '+JSON.stringify(r));}
  // 5. 보강 상한 뒤 하락 경고 줄: 「모자람」 없음 · 다음 걸음 한 줄
  {const s=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');/boostCapped\(\)\?`올겨울 영입 \$\{wd\.ins\}명 · 보강 \$\{\['','하나','둘','셋'\]\[SL\.PLAN_FX\.boostW\]\|\|SL\.PLAN_FX\.boostW\} 끝 · 남은 약점은 시즌 콜업 · 숙제로`/.test(s)?ok('보강 상한 뒤 경고 줄 「올겨울 영입 n명 · 보강 둘 끝 · 남은 약점은 시즌 콜업 · 숙제로」'):bad('경고 줄 문구');}
  // 6. 재건 1년차 시즌 중 진행 줄: ◯ · ✗ 세 칸(소수점 없음) — 결과 창 다음 목표 · 감독실 대시보드
  {await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<10;i++)SL.playDayAuto();});
   const r=await p.evaluate(()=>{const gp=SL.goalProgress();const x=gp&&gp.parts&&gp.parts[0];return {short:x&&x.short,text:x&&x.text,g:SL.state().mgr.cur&&SL.state().mgr.cur.goal&&SL.state().mgr.cur.goal.kind};});
    r.short?(/^\d+위 · \d+위 안 [◯✗]( · 숙제 \d+\/\d+ [◯✗])? · 주전 차 [◯✗]$/.test(r.short)&&!/\d\.\d/.test(r.short)?ok(`진행 줄 「${r.short}」(자세히 「${r.text}」)`):bad('진행 줄 '+JSON.stringify(r))):ok('(재건 1년차 아님 — 건너뜀)');}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v258 실패 ${fails}`:'v258 통과');process.exit(fails?1:0);})();
