// v237 (R210): 숙제 = 남는 전력 — 감독이 정한 훈련 +20% · 2군 집중 +20% · 멘토 리더십 1당 +0.3%(우리 구단만) · 결산 「숙제가 바꾼 것」 = 둘째 칸 · 「다음 시즌 몫 +n승」 · 2 · 3년차 「재건 누적」
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});await p.waitForTimeout(300);
  // 1. 성장 덤 수치 · 숙제 문구
  {const r=await p.evaluate(()=>{const G=SL.GROW_FX;const T=UI.hwCands().map(x=>x.s).join(' | ');return {G,farm:/성장 \+20% · 판정 숙제/.test(T)||!/2군 집중/.test(T),T:T.slice(0,200)};});
    r.G.plan===0.1&&r.G.farm===0.1&&r.G.men===0.0015&&r.farm?ok(`감독 훈련 +${r.G.plan*100}% · 2군 집중 +${r.G.farm*100}% · 멘토 리더십 1당 +${r.G.men*100}%`):bad('성장 덤 '+JSON.stringify(r));}
  // 2. 추천 훈련 25세 이하 몇 주 → 숙제 몫(h) / 성장(g) ≥ 15%
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.trainRecAll();UI.closeModal();for(let i=0;i<4;i++){UI.autoDays(7);UI.closeModal();}let h=0,g=0;for(const id of ut.roster.concat(ut.dev)){const q=S.players[id];if(!q||q.focusBy!=='rec')continue;for(const e of (q.ledger||[]))if(e.s===S.season&&e.g){h+=e.h||0;g+=e.g;}}return {h:Math.round(h*100)/100,g:Math.round(g*100)/100,share:g?Math.round(h/g*100):0};});
    r.g>0&&r.share>=15?ok(`추천 훈련 4주 · 성장 +${r.g} 중 숙제 몫 +${r.h} (${r.share}%)`):bad('숙제 몫 비율 '+JSON.stringify(r));}
  // 3. 결산: 「숙제가 바꾼 것」이 재건 줄 바로 다음 · 「다음 시즌 몫」
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const i1=html.indexOf('b+=recapPlanHtml(R);');const i2=html.indexOf('{const E=hwEffect(R.s);if(E)b+=`<div class="hkh">숙제가 바꾼 것');const i3=html.indexOf('if(R.money)b+=moneyRecapHtml(R.money);');
    const a=i1>0&&i2>i1&&i2<i3&&html.slice(i1,i2).split('\n').length<=2,b2=/다음 시즌 몫 \+\$\{W\.w\}승/.test(html)&&/성장 덤 누적(?:\(계산\))? 주전 평균 \+\$\{W3\.gap\}/.test(html);a&&b2?ok('결산 둘째 칸 「숙제가 바꾼 것」 · 「다음 시즌 몫 · 성장 덤 누적(v241)」'):bad('결산 '+JSON.stringify({a,b2,i1,i2,i3}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v237 실패 ${fails}`:'v237 통과');process.exit(fails?1:0);})();
