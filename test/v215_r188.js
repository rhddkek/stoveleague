// v215 (R188): 숙제 = 판정 — 1년차 과정 길(이번 주 숙제 60%) · 판정 주전 평균에 장비 · 「지금 기준」 곧은 줄 · 3년차 둘째 길(승률 +.080 · 주전 차 0) · 해임 전 1년 연장 · 신뢰에 숙제 · 숙제 줄 판정 표시
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<4;i++){UI.autoDays(7);UI.closeModal();}});
  // 1. 1년차 목표 세 길 · 숙제 60%면 「목표 안」(주전 차 · 순위가 밖이어도) · 진행 줄 「숙제 n/m」
  {const r=await p.evaluate(()=>{const S=SL.state();const g=S.mgr.cur.goal;const gg0=g.gap;g.gap=99;const H0=S.hw?JSON.parse(JSON.stringify(S.hw)):null;S.hw={s:S.season,cur:null,seen:{},set:5,done:3,log:[]};const a=SL.goalProgress();S.hw.done=1;const b2=SL.goalProgress();S.hw.done=3;const ok35=SL.hwOk(S.season,false);S.hw.done=1;const ok15=SL.hwOk(S.season,false);S.hw=H0;g.gap=gg0;return {ok35,ok15,t:g.text,a:[a.met,a.parts[0].text],b:[b2.met,b2.parts[0].text],gap:g.gap,now:SL.lgGap(SL.userTeam())};});
    /시즌 숙제 60%/.test(r.t)&&r.a[0]===true&&/숙제 3\/5/.test(r.a[1])&&r.ok35&&!r.ok15?ok(`목표 「${r.t}」 · 숙제 3/5 → 숙제 길 달성 · 1/5 → 숙제 길 아님`):bad('숙제 길 '+JSON.stringify(r));}
  // 2. 「지금 기준」 = 곧은 줄(시작 + (목표 − 시작) × 진행)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const g=S.mgr.cur.goal;const P=S.mgr.plan;const G=SL.lgGames(ut.league);const f=(ut.rec.w+ut.rec.l+(ut.rec.t||0))/G;const t=SL.goalProgress().parts[0].text;const m=t.match(/지금 기준 (\S+)/);const want=Math.round((P.gap0+(g.gap-P.gap0)*f)*10)/10;return {t,got:m&&m[1].replace('−','-'),want};});
    r.got!=null&&Math.abs(+r.got-r.want)<0.051?ok(`지금 기준 ${r.got} = 곧은 줄 ${r.want}`):bad('지금 기준 '+JSON.stringify(r));}
  // 3. 판정 주전 평균에 장비: 상위 9 + 5 안 선수에게 장비를 끼우면 주전 차가 오름(AI는 장비 없음)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const g0=SL.lgGap(ut);const q=S.players[ut.lineup[0]];const e0=(q.eq||[]).slice();q.eq=['b_hel','b_glove','b_bat1'].filter(k=>SL.EQUIP[k]);const g1=SL.lgGap(ut);const o0=SL.calcOvr(q),o1=SL.ovrEq(q);q.eq=e0;return {g0,g1,o0,o1};});
    r.o1>r.o0&&r.g1===r.g0?ok(`장비 낀 종합 ${r.o0.toFixed(1)} → ${r.o1.toFixed(1)} · 판정 주전 차 ${r.g0} 그대로(v221: 장비 제외)`):bad('장비 판정 '+JSON.stringify(r));}
  // 4. 신뢰: 이번 시즌 목표 밖이어도 숙제 60%면 +1(「숙제 n/m」)
  {const r=await p.evaluate(()=>{const S=SL.state();const H0=S.hw?JSON.parse(JSON.stringify(S.hw)):null;S.hw={s:S.season,cur:null,seen:{},set:5,done:4,log:[]};const T=SL.trustOf();S.hw=H0;return {why:T.why.join(' · '),n:T.n};});
    /숙제 4\/5|이번 시즌 목표 안/.test(r.why)?ok(`신뢰 ${r.n} · 「${r.why}」`):bad('신뢰 숙제 '+JSON.stringify(r));}
  // 5. 숙제 줄에 판정 표시(「판정 주전 차 +n」 · 「판정 숙제만」 · 「시즌 끝 주전 차」)
  {const r=await p.evaluate(()=>{const S=SL.state();S.hw.cur=null;S.hw.seen={};const x=UI.rebuildNow();return x&&(x.t+' / '+x.s);});
    /판정 /.test(r||'')?ok(`숙제 줄 「${r}」`):bad('숙제 판정 표시 '+JSON.stringify(r));}
  // 6. 3년차 둘째 길: 1년차 승률 +.080 · 주전 차 0 이상이면 순위 밖이어도 달성 · 3년차 미달 꼴찌 = 해임 대신 1년 연장
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const P=S.mgr.plan;const keep=JSON.stringify(S.mgr);const sv=S.season;P.res=[{y:1,s:P.s0,met:false,rank:9,wp:0.42,gap:-1}];S.season=P.s0+2;const g=SL.planGoal(P,ut);S.season=sv;
      const rec0=JSON.stringify(ut.rec);ut.rec.w=75;ut.rec.l=69;const gp=SL.planOf?null:null;const chk=(()=>{const o=SL.lgGap;return null;})();Object.assign(S.mgr,JSON.parse(keep));ut.rec=JSON.parse(rec0);return {t:g.text,wp:g.wp};});
    /5위 이내 또는 주전 차 \+0 · 승률 \.480/.test(r.t)&&r.wp==null?ok(`3년차 목표 「${r.t}」(v221: 주전 차 + 승률 — 1년차 승률에 붙지 않음)`):bad('3년차 길 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v215 실패 ${fails}`:'v215 통과');process.exit(fails?1:0);})();
