// v203 (R175): 돈과 리듬 — 현금 → 연봉 한도(구단주 승인) · 막힐 때 길 · 겨울 돈 칸 둘 · 새 소식 수 = 우리 이야기 · 주간 성장 0.1 단위 · 인터뷰 같은 시즌 반복 없음
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.pickTeam(0);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 구단주 승인: 조건(선지급 + 연봉 한도 2시즌치 현금) · 한 번에 연봉 한도 +묶음 · v259: 현금은 바로 선지급(적립) · 횟수 = SL.cashMax()(3 ~ 6) · 현금이 모자라면 「구단주 반대」
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const U=SL.bsUnit();const I0=SL.budgetInfo();const c0=ut.cash;const w0=ut.wres||0;const o={};const mx=SL.cashMax();o.mx=mx;
      o.e1=SL.budgetCash(2);const I1=SL.budgetInfo();o.add=I1.wage-I0.wage;o.cash=ut.cash-c0;o.wres=(ut.wres||0)-w0;const left=SL.cashLeft();o.e2=SL.budgetCash(left+1);o.e3=SL.budgetCash(left);o.e4=SL.budgetCash(1);
      const B=SL.budget();B.cash=0;const keep=ut.cash;ut.cash=Math.round(B.wage*1.5);o.e5=SL.budgetCash(1);ut.cash=keep;B.cash=3;o.U=U.w;o.news=SL.state().news.some(n=>/구단주 승인/.test(n.text));return o;});
    r.e1===null&&r.add===r.U*2&&r.cash===-r.U*2&&r.wres===r.U*2&&r.mx>=3&&r.mx<=6&&/번 남음/.test(r.e2||'')&&r.e3===null&&/번 다 씀/.test(r.e4||'')&&/구단주 반대/.test(r.e5||'')&&r.news?ok(`구단주 승인: 연봉 한도 +${r.add}(묶음 2) · 현금 ${r.cash} 선지급 · 시즌 ${r.mx}번 · 현금 모자라면 「${r.e5}」`):bad('구단주 승인 '+JSON.stringify(r));}
  // 2. 재정 화면 예산 조정 「현금으로 연봉 한도」 칸: 조건 · 바뀐 뒤 한도 · 단추 = 실제 처리
  {const r=await p.evaluate(()=>{const B=SL.budget();B.cash=0;UI.go('club','fin');UI.bsSet('bsDir',2);const box=document.querySelector('.bbox');const t=box&&box.innerText;const btn=box&&box.querySelector('.stvact button');const w0=SL.budgetInfo().wage;const lab=btn&&btn.textContent;btn&&btn.click();return {t,lab,add:SL.budgetInfo().wage-w0,U:SL.bsUnit().w};});
    /현금으로 연봉 여유/.test(r.t||'')&&/승인 조건/.test(r.t||'')&&/구단주 승인/.test(r.lab||'')&&r.add===r.U?ok(`재정 → 예산 조정 「현금으로 연봉 한도」 · 「${r.lab}」 누르면 연봉 한도 +${r.add}`):bad('예산 칸 '+JSON.stringify(r).slice(0,400));
    await p.screenshot({path:'/tmp/v203_budget.png'});}
  // 3. 막힐 때 길: 연봉 여유가 모자라고 예산 돌리기로 안 되면 선수 카드 「지금 가능 · 구단주 승인 n번 필요」(연봉 정리로 바꾸지 않음)
  {const r=await p.evaluate(()=>{const B=SL.budget();B.cash=0;B.used=B.xfer;const I=SL.budgetInfo();const W=UI.chk203.wageNeed(I.wageLeft+SL.bsUnit().w*1.5);B.used=0;return {W,I:{left:I.wageLeft,xl:I.xferLeft}};});
    r.W&&r.W.shift===0&&r.W.cash===2?ok(`연봉 여유 부족 · 돌리기 불가 → 「구단주 승인 ${r.W.cash}번」 길`):bad('막힐 때 길 '+JSON.stringify(r));}
  // 4. 새 소식 수 = 우리 이야기만: 다른 구단끼리 소식은 세지 않음 · 우리 선수 이름이 있으면 셈
  {const r=await p.evaluate(()=>{const S=SL.state();S.inboxSeen=S.newsSeq||0;const ut=SL.userTeam();const o=SL.krTeams().filter(t=>!t.isUser);const n0=SL.unreadN();
      S.newsSeq++;S.news.unshift({i:S.newsSeq,s:S.season,d:S.day,text:`${o[0].name} · ${o[1].name} 트레이드`,kind:'league'});const n1=SL.unreadN();const pl=S.players[ut.lineup[0]];S.newsSeq++;S.news.unshift({i:S.newsSeq,s:S.season,d:S.day,text:`[부상] ${pl.name} 어깨 염증`,kind:'injury'});const n2=SL.unreadN();return {n0,n1,n2};});
    r.n0===0&&r.n1===0&&r.n2===1?ok('새 소식 수: 다른 구단끼리 소식 0 · 우리 선수 소식 1'):bad('새 소식 '+JSON.stringify(r));}
  // 5. 주간 보고서 성장: 0.1 단위 · 오른 순 · 보고서 카드 「이번 주 성장」
  {const r=await p.evaluate(()=>{const S=SL.state();const r0=SL.reportStart();const ut=SL.userTeam();const q=S.players[ut.lineup[1]];for(const k of ['contact','power','eye'])if(q.attrs[k]!=null)q.attrs[k]+=0.4;for(let i=0;i<3;i++)SL.playDayAuto();const rep=SL.reportEnd(r0);
      return {g:rep&&rep.grow.map(x=>x.d),has:rep&&rep.grow.some(x=>x.p.id===q.id&&x.d>=0.1&&x.d<0.5),sorted:rep&&rep.grow.every((x,i,a)=>!i||a[i-1].d>=x.d)};});
    r.has&&r.sorted?ok(`주간 성장: 0.5 미만(${r.g.slice(0,3).join(', ')})도 보임 · 오른 순`):bad('주간 성장 '+JSON.stringify(r));}
  // 6. 인터뷰: 같은 경기는 같은 줄 · 같은 시즌 다른 경기 5번 = 다섯 줄 모두 다름
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=S.players[ut.lineup[2]];const lg={score:[5,3],log:[]};const m={p:q,b:{hr:1,h:1},kind:'b'};const d0=S.day;const L=[];for(let i=0;i<5;i++){S.day=d0+i*2;L.push(UI.chk203.mvp(lg,m));}const again=UI.chk203.mvp(lg,m);S.day=d0;return {n:new Set(L).size,same:again===L[4]};});
    r.n===5&&r.same?ok('인터뷰: 같은 시즌 홈런 수훈 5경기 = 다섯 줄 모두 다름 · 같은 경기는 같은 줄'):bad('인터뷰 '+JSON.stringify(r));}
  // 7. 겨울 감독실 돈 칸 둘(영입 예산 · 연봉 여유) + 현금 작은 글자
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<6&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.setTab('home');UI.render();const w=document.querySelector('.wmoney.box');const I=SL.budgetInfo();
      return {n:w?w.querySelectorAll(':scope>div').length:0,b:w?[...w.querySelectorAll('b')].map(x=>x.textContent):[],exp:[Math.max(0,I.xferLeft),I.wageLeft].map(v=>SL.money(v).replace('원','')),em:w?w.innerText:''};});
    await p.screenshot({path:'/tmp/v203_winter.png'});
    r.n===2&&r.b.join()===r.exp.join()&&/현금/.test(r.em)?ok(`겨울 돈 칸 둘: 영입 예산 ${r.b[0]} · 연봉 여유 ${r.b[1]} (현금은 작은 글자)`):bad('겨울 돈 칸 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v203 실패 ${fails}`:'v203 통과');process.exit(fails?1:0);})();
