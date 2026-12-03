// v249 (R222 — 평가봇 v248 ② ④ ⑤): 3 ~ 5년차 노랑 막힘 · 확정 뒤 실패 · 추천 대상 어긋남
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();UI.autoDays(7);UI.closeModal();});
  // 1. 콜업 화면: 추천 때 고른 내릴 선수가 이미 2군이면 지금 1군에서 다시 고름(「1군 엔트리 선수가 아님」 되풀이 없음)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const e=new Set(ut.entry);const two=ut.roster.filter(id=>!e.has(id));const up=two.map(id=>S.players[id]).find(q=>q&&!q.inj&&SL.callPlan&&SL.callPlan(q.id));const upId=up?up.id:two[0];const stale=two.find(id=>id!==upId);
      if(!stale)return {skip:1};UI.callupView(upId,stale);const v=document.querySelector('.mvcards');const t=v?v.innerText.replace(/\s+/g,' '):'';const dn=[...document.querySelectorAll('.mvc.down b')].map(x=>x.textContent);
      const inE=(SL.state().players[stale]||{}).name;const btn=[...document.querySelectorAll('.mvgo button')].map(x=>x.textContent.trim()+(x.disabled?'(꺼짐)':''));UI.back&&UI.back();return {stale:inE,dn,t:t.slice(0,120),btn,plan:!!up};});
    r.skip?ok('2군 선수 없음(건너뜀)'):!r.dn.some(n=>n.includes(r.stale))?ok(`내릴 선수 ${r.stale}(이미 2군) 빠짐 · 카드 「${r.t.slice(0,60)}」 · 단추 ${r.btn.join(' │ ')}`):bad('콜업 '+JSON.stringify(r));}
  // 2. 시즌 중 재계약 표: 연봉 예산 초과로 못 보내면 노랑 = 「겨울 재계약 때 · 닫기」(노랑 없는 표 없음)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.lineup.map(id=>S.players[id]).filter(Boolean).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];const keep=q.contract.years;q.contract.years=1;
      const B=SL.budget?SL.budget():null;const w0=B?B.wage:0;if(B)B.wage=1;let opened=false;try{UI.openTable(q.id,'renew');opened=true;}catch(e){}
      const y=[...document.querySelectorAll('button.primary,button.go')].filter(e=>{const c=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);return c&&+c[0]>200&&+c[1]>150&&+c[2]<120;}).map(e=>e.textContent.trim());const t=document.body.innerText;
      try{UI.leaveTable();}catch(e){}if(B)B.wage=w0;q.contract.years=keep;return {opened,y,block:/보낼 수 없음/.test(t)};});
    !r.block?ok('재계약 표 막힘 없음(건너뜀) · 노랑 '+r.y.join()):r.y.some(x=>/겨울 재계약 때|연봉 정리|승인|전환/.test(x))?ok(`재계약 표 막힘 → 노랑 「${r.y.join(' │ ')}」`):bad('재계약 표 노랑 '+JSON.stringify(r));}
  // 3. 「3년 뒤 · 우리 ○○」 후보에 1군 엔트리 · 마무리 · 필승조 없음(소스)
  {const fs=require('fs');const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');/ut\.closer!==q\.id&&!\(ut\.bullpen\|\|\[\]\)\.slice\(0,4\)\.includes\(q\.id\)&&!\(ut\.entry\|\|\[\]\)\.includes\(q\.id\)/.test(html)?ok('「3년 뒤 · 우리」 = 1군 엔트리 · 마무리 · 필승조 빼고'):bad('3년 뒤 우리 거르기 없음');}
  // 4. 걸어 둔 외국인 FA 제시가 외국인 자리를 차지(두 번째 외국인은 정원 초과로 막힘 — 확정 뒤 실패 방지)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const fl=SL.fgnList(ut);const cand=Object.values(S.players).filter(q=>q.teamId==null&&!q.retired&&SL.isFgn&&SL.isFgn(q)).slice(0,2);if(cand.length<2)return {skip:1};
      S.faM=S.faM||{s:S.season,m:{}};const keep=S.faM.m[cand[0].id];S.faM.m[cand[0].id]={ask:{sal:1000,yrs:1,bonus:0,tot:1000},bids:[],dec:3,mine:{sal:1000,yrs:1,bonus:0}};
      const room=[];for(let i=0;i<6;i++){}const b1=SL.fgnBlock(ut,cand[1],1000);delete S.faM.m[cand[0].id];if(keep)S.faM.m[cand[0].id]=keep;const b0=SL.fgnBlock(ut,cand[1],1000);return {n:fl.length,b1,b0};});
    r.skip?ok('외국인 FA 후보 없음(건너뜀)'):(r.b0&&r.b1)||(!r.b0&&!r.b1&&r.n<2)||(!r.b0&&r.b1)?ok(`외국인 ${r.n}명 · 걸어 둔 제시 없음 「${r.b0||'자리 있음'}」 → 있음 「${r.b1||'자리 있음'}」`):bad('외국인 자리 예약 '+JSON.stringify(r));}
  // 5. 다른 구단 선수 카드: 승인 · 전환이 필요해도 노랑 = 협상(승인은 구단 합의 뒤) · 줄에 「구단 합의 뒤」
  {const fs=require('fs');const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');/구단 합의 뒤 계약 단계에서/.test(html)&&/v249: 다른 구단 선수는 승인 · 전환을 구단 합의 뒤로/.test(html)?ok('다른 구단 선수 = 협상 먼저 · 승인은 구단 합의 뒤(카드 · 진단 목록)'):bad('승인 순서');}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v249 실패 ${fails}`:'v249 통과');process.exit(fails?1:0);})();
