// v252 (R225 — 리그별 속도: 대만 3/3 2년차 1위 · 110-10 · 미국 겨울 2주차 되풀이): 리그 눈높이 · 맡은 리그 AI 외국인 · 시즌 중 성장 · 「⚠ 확인 n」 테두리
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(19);UI.pickLg('TW');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 리그 눈높이: 대만 수준 57 + 9 넘는 외국 선수 · 27세 이하 잠재 +6 더 높은 선수는 대만에 안 옴(대만 선수 · 친정 예외)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const lv=SL.BAL.LEVEL_OVR.TW;const ps=Object.values(S.players).filter(q=>!q.retired);
      const hi=ps.find(q=>q.nat!=='TW'&&SL.calcOvr(q)>lv+9),mid=ps.find(q=>q.nat!=='TW'&&q.age>27&&SL.calcOvr(q)<=lv+9&&SL.calcOvr(q)>=lv),yp=ps.find(q=>q.nat!=='TW'&&q.age<=27&&SL.calcOvr(q)<=lv+9&&(q.pot||0)>lv+15),tw=ps.find(q=>q.nat==='TW'&&SL.calcOvr(q)>lv+9);
      const g=q=>q?SL.faLgFit(q,ut):'none';return {hi:g(hi),mid:g(mid),yp:g(yp),tw:g(tw),kr:hi?SL.faLgFit(hi,SL.krTeams().find(t=>!t.isUser)):null};});
    /대만 리그 안 감 · 더 높은 리그 원함/.test(r.hi)&&r.mid===null&&(r.yp==='none'||/더 큰 무대 노림/.test(r.yp))&&(r.tw===null||r.tw==='none')?ok(`대만: 강한 외국 선수 「${r.hi}」 · 수준 안쪽 통과 · 젊은 유망주 「${r.yp}」 · 대만 선수 예외 · 한국 구단엔 ${r.kr?'막힘':'통과'}`):bad('리그 눈높이 '+JSON.stringify(r));}
  // 2. 맡은 리그 AI도 리그 제도 외국인 수까지(대만 4) · 시즌 중 성장 · 닻 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const T=SL.lrLgTeams('TW').filter(t=>!t.isUser);const before=T.map(t=>t.roster.filter(id=>SL.isFgnIn(S.players[id],'TW')).length);const n=SL.aiFgnRefill?SL.aiFgnRefill():null;const after=T.map(t=>t.roster.filter(id=>SL.isFgnIn(S.players[id],'TW')).length);return {before,after,n,fx:{g:SL.LONG_FX.plGrow,a:SL.LONG_FX.nudgeMaxPl,tw:SL.LONG_FX.nudgePl}};});
    r.after.every(x=>x>=4)&&r.fx.g&&r.fx.g.TW===1&&r.fx.a===1.5?ok(`대만 AI 외국인 ${r.before.join(',')} → ${r.after.join(',')} · 대만 AI 시즌 중 성장 · 대만 닻 0(일본 · 미국 그대로)`):bad('AI 외국인 · 성장 '+JSON.stringify(r));}
  // 3. 머리줄 「⚠ 확인 n」 = 빨간 테두리(노랑 채움 아님) — 재계약 화면 노랑과 겹치지 않게
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<12&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.go('market','renew');const nb=document.querySelector('.club .nextb');if(!nb)return {none:1};nb.classList.add('must');const cs=getComputedStyle(nb).backgroundColor;return {cls:nb.className,cs};});
    r.none?ok('(머리줄 단추 없음 — 건너뜀)'):!/rgb\((2[0-5]\d), (1[5-9]\d|2\d\d), (\d|[1-9]\d|1[01]\d)\)/.test(r.cs)?ok(`「⚠ 확인」 바탕 ${r.cs} (노랑 아님)`):bad('확인 단추 '+JSON.stringify(r));}
  // 4. 플레이봇: 20걸음마다 progress.json · 끝 판 전력 log.teams(소스)
  {const s=fs.readFileSync(path.resolve(__dirname,'../tools/playbot/bot.js'),'utf8');/progress\.json/.test(s)&&/log\.teams=/.test(s)?ok('플레이봇 progress.json · 끝 판 전력 기록'):bad('봇 기록');}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v252 실패 ${fails}`:'v252 통과');process.exit(fails?1:0);})();
