// v212 (R185): 첫 판정 바로잡기 — 1년차 목표 = 맡김 예상 + 0.2(리그별) · 주전 평균 = 타자 9 + 선발 5(부상에 안 흔들림) · 기준 설명 · 신뢰에 순위 · 전반기 결산 같은 잣대 · 「직접」 = 선수별로 고른 일 + 몫 +1 · 등급 오름 큰 컷 꺾은선
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();});await p.waitForTimeout(300);
  // 1. 1년차 목표 = 시작 차 + 1.3(한국) · 맡김 예상 = + 1.1 · 부임 창에 기준 설명
  {const r=await p.evaluate(()=>{const S=SL.state();const P=S.mgr.plan;const g=S.mgr.cur.goal;const m=document.querySelector('.tut');const t=m?m.innerText:'';const r1=v=>Math.round(v*10)/10;return {g0:P.gap0,gap:g.gap,auto:g.auto,want:r1(P.gap0+SL.PLAN_FX.gapUp.KR),wantA:r1(P.gap0+SL.PLAN_FX.autoUp.KR),ex:/주전 차 = 우리 주전 − 리그 평균\(타자 9 · 선발 5\) · 목표 /.test(UI.planExplain?UI.planExplain(g):'')&&/올해 · \d+위 안/.test(t)};});
    r.gap===r.want&&r.auto===r.wantA&&r.ex?ok(`1년차 목표 ${r.g0} → ${r.gap}(맡김 예상 ${r.auto}) · 부임 창 기준 설명`):bad('1년차 목표 '+JSON.stringify(r));}
  // 2. 주전 평균은 부상에 안 흔들림(라인업에서 빠져도 같음) · 내 팀 화면 설명 줄
  {const r=await p.evaluate(()=>{UI.tutSkip&&UI.tutSkip();UI.closeModal();const ut=SL.userTeam();const S=SL.state();const g0=SL.lgGap(ut);const id=ut.lineup[0];const L0=ut.lineup.slice();ut.lineup=ut.lineup.filter(x=>x!==id);const g1=SL.lgGap(ut);ut.lineup=L0;UI.go('club','mgr');const e=document.querySelector('.plnl .r4');return {g0,g1,r4:e&&e.innerText};});
    r.g0===r.g1&&/맡김 예상/.test(r.r4||'')?ok(`라인업에서 한 명 빼도 ${r.g0} = ${r.g1} · 내 팀 「${r.r4}」`):bad('주전 평균 '+JSON.stringify(r));}
  // 3. 신뢰: 목표 미달이어도 예상보다 2계단 위면 +1(7위 3 · 10위 2)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const sv=JSON.stringify(S.mgr.seasons);const ph=S.phase;S.phase='offseason';const mk=rank=>{S.mgr.seasons=[{s:S.season,team:ut.id,goalMet:false,expRank:10,rank}];return SL.trustOf();};const a=mk(7),b=mk(10);S.mgr.seasons=JSON.parse(sv);S.phase=ph;return {a:[a.n,a.why.join(' · ')],b:[b.n,b.why.join(' · ')]};});
    r.a[0]===3&&r.b[0]===2&&/예상 10위 → 7위/.test(r.a[1])?ok(`신뢰: 7위 ${r.a[0]}(${r.a[1]}) · 10위 ${r.b[0]}(${r.b[1]})`):bad('신뢰 '+JSON.stringify(r));}
  // 4. 「직접」: 선수별로 고른 집중 훈련 + 몫 1 이상만 · 일괄 추천은 「일괄」 · 몫 0.5는 직접 아님 · 카드 표시
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=S.players[ut.lineup[1]];const L0=q.ledger;const f0=q.focus,b0=q.focusBy;q.focus='contact';
      q.ledger=[{s:S.season,d:2,f:['컨택 집중 훈련 (주 2회)']}];q.focusBy=0;const a=SL.growWhy(q)[0];UI.openPlayer(q.id);const ta=(document.querySelector('#modal .gwhy')||{}).innerText;UI.closeModal();
      q.focusBy='rec';const b=SL.growWhy(q)[0];UI.openPlayer(q.id);const tb=(document.querySelector('#modal .gwhy')||{}).innerText;UI.closeModal();
      q.focusBy=0;q.ledger=[{s:S.season,d:0.5,f:['컨택 집중 훈련 (주 2회)']}];const c=SL.growWhy(q)[0];q.ledger=L0;q.focus=f0;q.focusBy=b0;return {a,b,c,ta,tb};});
    r.a.direct&&!r.b.direct&&r.b.bulk&&!r.c.direct&&/직접 \+2/.test(r.ta||'')&&/일괄/.test(r.tb||'')?ok(`직접: 고른 훈련 몫 2 「${r.ta}」 · 일괄 「${r.tb}」 · 몫 0.5는 직접 아님`):bad('직접 '+JSON.stringify(r));}
  // 5. 「추천대로」 = 일괄(focusBy rec) · 하나씩 바꾸면 직접
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.trainRecAll();const L=ut.roster.concat(ut.dev).map(id=>S.players[id]).filter(q=>q&&q.focusBy==='rec');const q=L[0];UI.setFocus(q.id,'power');return {n:L.length,one:q.focusBy};});
    r.n>0&&r.one===0?ok(`추천대로 ${r.n}명 = 일괄 · 한 명 따로 고르면 직접`):bad('일괄 표시 '+JSON.stringify(r));}
  // 6. 시즌 중 진행: 결과 창 재건 줄과 전반기 결산이 같은 잣대(주전 평균 리그 차)
  {const r=await p.evaluate(()=>{const S=SL.state();let g=0;while(S.phase==='season'&&!S.half&&g++<30){UI.autoDays(7);UI.closeModal();}UI.closeModal();UI.halfView();const t=(document.querySelector('#modal .hfg')||{}).innerText||'';UI.closeModal();const gp=SL.goalProgress();return {t,p:gp&&gp.parts[0].text};});
    /^재건 1\/3년 · (목표|과정) (안|밖) · 주전 차 \S+ · 기준 \S+ · 목표 \S+$/.test(r.t)&&r.t.endsWith(r.p.replace(/^주전 평균 리그 차 \S+ → /,'주전 차 ').replace('지금 기준','기준'))?ok(`전반기 결산 「${r.t}」`):bad('전반기 목표 줄 '+JSON.stringify(r));}
  // 7. 등급 오름 큰 컷: 꺾은선 + 이유 칸
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=S.players[ut.lineup[0]];window.__cutTest=true;S.cuts=null;S.gup=(S.gup||[]).concat([{pid:q.id,from:'B',to:'A',s:S.season,d:S.day,w:'',ovr:70,hg:0,gem:0}]);UI.render();const d=document.getElementById('bigcut');const o={svg:!!(d&&d.querySelector('.bcg svg'))};window.__cutTest=false;UI.cutClose&&UI.cutClose(1);return o;});
    r.svg?ok('등급 오름 큰 컷 꺾은선 칸'):bad('큰 컷 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v212 실패 ${fails}`:'v212 통과');process.exit(fails?1:0);})();
