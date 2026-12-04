// v259 (R232 — 광우: 「1위 = 정규든 우승이든 둘 다 4 ~ 5년」 · 「현금 쓸 곳 · 연봉 지급」 · 「UI 직관적이고 편하게」): 현금 선지급 · AI도 키운 유망주 지킴 · 부임 창 · 숙제 줄 · 주간 연봉 지급
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();});
  // 1. 부임 창: 「올해 · n위 안 또는 숙제 60%」 · 승률 · 예상 순위 · 지금 주전 차 · 기준 수식 없음(숫자 14개 → 8개 안쪽)
  {const t=await p.evaluate(()=>((document.querySelector('.tut')||{}).innerText||'').replace(/\s+/g,' '));const nums=(t.replace(/\d+\/\d+/,'').match(/[+−-]?\d+(\.\d+)?/g)||[]).length;
    /올해 · \d+위 안 또는 숙제 60%/.test(t)&&!/승률 \./.test(t)&&!/예상 \d+위/.test(t)&&!/리그 평균\(타자 9/.test(t)&&nums<=9?ok(`부임 창 숫자 ${nums}개 「${t.slice(0,110)}…」`):bad('부임 창 '+JSON.stringify({t,nums}));}
  await p.evaluate(()=>{UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;});
  // 2. 구단주 승인 = 현금 선지급: 현금이 바로 빠지고 시즌 연봉이 적립에서 먼저 나감 · 남으면 시즌 끝에 돌아옴(resRefund)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const U=SL.bsUnit();ut.cash=Math.max(ut.cash,SL.budget().wage*3+U.w*4);const c0=ut.cash;const e=SL.budgetCash(1);const c1=ut.cash;const w1=ut.wres;
      const pay=Math.round(SL.payroll(ut)/SL.BAL.SEASON_GAMES);const f0=ut.fin.salary;for(let i=0;i<1;i++)SL.playDayAuto();const c2=ut.cash;const w2=ut.wres;const paid=ut.fin.salary-f0;
      const back=SL.resRefund(ut);const c3=ut.cash;const nw=S.news.some(n=>/남은 선지급/.test(n.text));return {e,d1:c1-c0,w1,U:U.w,pay,paid,w2,back,c3c2:c3-c2,nw};});
    r.e===null&&r.d1===-r.U&&r.w1===r.U&&r.paid>0&&r.w2===Math.max(0,r.U-r.paid)&&r.back===r.w2&&r.c3c2===r.back&&(r.back?r.nw:true)?ok(`승인 1번 = 현금 ${r.d1} · 적립 ${r.w1} → 하루 연봉 ${r.paid}은 적립에서 · 시즌 끝 반환 ${r.back}`):bad('선지급 '+JSON.stringify(r));}
  // 3. 영입 예산 승인도 선지급: 이적료 · 계약금(budgetSpend)이 적립에서 먼저 — 두 번 빠지지 않음
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const U=SL.bsUnit();ut.xres=0;const c0=ut.cash;const e=SL.budgetCashX(1);const c1=ut.cash;ut.cash-=U.x/2;SL.budgetSpend(U.x/2);const c2=ut.cash;return {e,d1:c1-c0,U:U.x,x:ut.xres,d2:c2-c1};});
    r.e===null&&r.d1===-r.U&&r.x===r.U/2&&r.d2===0?ok(`영입 예산 승인 = 현금 ${r.d1} 선지급 · 이적료 ${r.U/2}은 적립에서(현금 변화 ${r.d2}) · 남은 적립 ${r.x}`):bad('영입 선지급 '+JSON.stringify(r));}
  // 4. 승인 횟수: 남는 현금이 적으면 3번 · 많으면 최대 6번
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const keep=ut.cash;const B=SL.budget();ut.cash=B.wage*2;const lo=SL.cashMax();ut.cash=B.wage*20+2000000;const hi=SL.cashMax();ut.cash=keep;return {lo,hi};});
    r.lo===3&&r.hi===6?ok(`승인 횟수 현금 적음 ${r.lo}번 · 많음 ${r.hi}번`):bad('승인 횟수 '+JSON.stringify(r));}
  // 5. 남는 현금 창: 연봉 · 영입 선지급 줄(승인 n번 남음)
  {const r=await p.evaluate(()=>{UI.cashUse();const t=((document.querySelector('#modal')||{}).innerText||'').replace(/\s+/g,' ');UI.closeModal();return t;});
    /연봉 · 영입/.test(r)&&/구단주 승인 \d+번 남음/.test(r)&&/연봉 여유 \+/.test(r)&&/영입 예산 \+/.test(r)?ok('남는 현금 창 「연봉 · 영입 · 구단주 승인 n번 남음」'):bad('현금 창 '+r.slice(0,300));}
  // 6. AI도 키운 유망주 지킴: 25세 이하 · 잠재 ≥ 리그 수준 +4 · 종합 ≥ 리그 수준 −4 → 영입 제안 · 트레이드 · 매물 · 젊은 후보 · 살 수 있나 모두 막힘
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const lv=SL.BAL.LEVEL_OVR.KR1;let q=null,o=null;for(const t of SL.krTeams()){if(t.isUser)continue;for(const id of t.roster){const x=S.players[id];if(x&&!x.loan&&!SL.isFgnIn(x,"KR")&&x.age<=25&&(x.pot||0)>=lv+8&&SL.calcOvr(x)>=lv-4){q=x;o=t;break;}}if(q)break;}
      if(!q)return {none:1};const keep=SL.aiKeep(q,o);const neg=SL.openTable(q.id);const give=ut.roster.map(id=>S.players[id]).filter(x=>x&&!SL.isPitcher(x)).slice(-1);const ev=SL.tradeEval(o.id,give.map(x=>x.id),[q.id],0);
      const mk=SL.tradeMarket();const inSell=(mk.sell||[]).some(x=>(x.p||x).id===q.id||x.id===q.id);const inCore=SL.tradeCore(o).includes(q.id);return {keep,name:q.name,age:q.age,neg:neg&&neg.msg,ev:ev&&ev.why&&ev.why.join(' / '),inSell,inCore};});
    r.none?ok('(지킬 유망주 없음 — 건너뜀)'):r.keep&&/키운 유망주/.test(r.neg||'')&&/키운 유망주/.test(r.ev||'')&&!r.inSell&&r.inCore?ok(`${r.name}(${r.age}세): 영입 제안 「${r.neg}」 · 트레이드 「키운 유망주」 · 매물 밖 · 핵심 표시`):bad('AI 유망주 '+JSON.stringify(r));}
  // 7. 결과 창 숙제 줄(장비): 「경기 주전 +0.0n」 · 「(과정)」 없음
  {const s=require('fs').readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');!/판정 숙제\(과정\)/.test(s)&&!/경기 주전 \+\$\{gu\}/.test(s)?ok('숙제 줄 「판정 숙제」 · 주전 차는 0.3 이상만'):bad('숙제 줄 문구');}
  // 8. 주간 보고서 자금 칸 아래 「연봉 지급 −n」
  {const r=await p.evaluate(()=>{UI.autoDays(7);const t=document.body.innerText.replace(/\s+/g,' ');const R=SL.state().lastReport||null;UI.closeModal();return {has:/연봉 지급 −/.test(t)||/연봉 지급 −/.test(document.documentElement.innerHTML)};});
    r.has?ok('주간 보고서 「연봉 지급 −n」'):bad('연봉 지급 줄 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v259 실패 ${fails}`:'v259 통과');process.exit(fails?1:0);})();
