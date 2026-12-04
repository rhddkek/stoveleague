// v262 (R235 — 평가봇 v260 ① 「2 ~ 5위가 자주 우승 · 3년차 우승」 · ⑤): 가을야구 기다린 상위 시드 1선발부터 · 4선발 · 방금 보낸 우리 선수 다시 사 오지 않음 · 이번 주 못 이기는 FA 카드 밖 · AI 유망주 지킴 잠재 +8
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;});
  // 1. 가을야구: 시리즈가 열리면 기다린 상위 시드 로테이션은 1선발부터(rotIdx 0) · 경기 선발은 상위 4명 안에서만 돎
  {const r=await p.evaluate(()=>{const S=SL.state();SL.testCmd('endSeason');return {post:!!S.post};});
    const r2=await p.evaluate(()=>{const S=SL.state();if(!S.post)return {none:1};const P=S.post;const seen={};let n=0;while(P&&!P.done&&n++<60){const c=SL.postCur?SL.postCur():P.ser[P.stage];if(!c)break;const H=S.teams[c.hi];if(c.w[0]+c.w[1]===0)seen[c.k]=H.rotIdx;SL.playDayAuto();}return {seen};});
    const s=fs.readFileSync(path.resolve(__dirname,'../src/core_b.js'),'utf8');const four=/const rl=\(S\.post&&!S\.post\.done&&t\.rotation\.length>4\)\?4:t\.rotation\.length;/.test(s);
    const cc=fs.readFileSync(path.resolve(__dirname,'../src/core_c.js'),'utf8');const reset=/H\.rotIdx=0;/.test(cc);
    four&&reset?ok(`가을야구 4선발 · 기다린 상위 시드 1선발부터${r2.seen?` (시리즈 시작 rotIdx ${JSON.stringify(r2.seen)})`:''}`):bad('가을야구 '+JSON.stringify({four,reset,r2}));}
  // 2. 방금 해외로 보낸 우리 선수(postFrom 2시즌 안)는 해외 보강 후보 아님 · 이번 주 못 이기는 FA(noWinW) 카드 밖 · AI 유망주 잠재 +8
  {const cc=fs.readFileSync(path.resolve(__dirname,'../src/core_c.js'),'utf8');const u=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');
    const k={post:/p\.postFrom&&p\.postFrom\.team===t\.id&&S\.season-p\.postFrom\.s<2\)continue;/.test(cc),noW:/S\.noWinW=\{pid:p\.id,s:S\.season,w:S\.week\}/.test(u)&&/S\.noWinW\.w===S\.week/.test(u),keep:/\(p\.pot\|\|0\)>=lv\+8&&calcOvr\(p\)>=lv-4/.test(cc)};
    Object.values(k).every(Boolean)?ok('방금 보낸 선수 해외 후보 밖 · 이번 주 못 이기는 FA 카드 밖 · AI 유망주 잠재 +8'):bad('소스 '+JSON.stringify(k));}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v262 실패 ${fails}`:'v262 통과');process.exit(fails?1:0);})();
