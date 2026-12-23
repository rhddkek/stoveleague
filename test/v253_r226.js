// v253 (R226 — 평가봇 v252 ① ② ⑤: 해외 리그 노랑 = 해마다 지명 신인 대학행 · 미국 겨울 보강 0): 계약 자리 = 지명 수 · 개막 전 확인 노랑 = 지명 신인 계약 · 맡은 리그 트레이드 시장 · 해외 결산 시리즈 이름 · pace 요약
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(19);UI.pickLg('US');UI.pickTeam(0);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();for(let i=0;i<14&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();});
  // 1. 해외 구단 하부 · 육성 자리(미국 40인 밖) · 계약 자리 수
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();return {cap:SL.devCap(ut),dev:ut.dev.length,slots:SL.draftSlots(ut),rm:SL.rosterMax(ut),r:ut.roster.length};});
    r.cap>=28&&r.slots===r.cap-r.dev+Math.max(0,r.rm-r.r)-0?ok(`미국 육성 자리 ${r.dev}/${r.cap} · 계약 자리 ${r.slots}`):bad('육성 자리 '+JSON.stringify(r));}
  // 2. 맡은 리그 트레이드 시장(미국 구단 · 한국 구단 아님) · 운영 목표
  {const r=await p.evaluate(()=>{const M=SL.tradeMarket();const S=SL.state();return {lgs:[...new Set(M.teams.map(t=>S.teams[t.id].league))],n:M.teams.length,aims:[...new Set(M.teams.map(t=>t.aim))],sell:M.sell.map(x=>S.teams[x.tid].league)};});
    r.lgs.length===1&&r.lgs[0]==='US'&&r.n===29&&r.aims.every(a=>a)&&r.sell.every(l=>l==='US')?ok(`트레이드 시장 미국 ${r.n}구단 · 목표 ${r.aims.join('·')} · 매물 ${r.sell.length}`):bad('트레이드 시장 '+JSON.stringify(r));}
  // 3. 계약 자리가 없으면 노랑 = 「지명 안 함」 · 맡김 지명도 지명 안 함 · 우리 차례가 아니면 지명 단추는 테두리
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();let g=0;while(S.draft&&!S.draft.done&&!SL.draftTurn()&&g++<400)SL.draftStep();if(!SL.draftTurn())return {none:1};for(let i=0;i<2&&SL.draftTurn();i++)SL.draftPick(null);if(!SL.draftTurn())return {none:1};   /* v254: 1 ~ 2라운드는 방출 · 계약 길이 있으면 지명이 노랑 — 3라운드에서 잼 */
      const fill=Object.values(S.players).filter(q=>q.teamId==null&&!q.retired&&!q.drafted&&!(S.draft.pool||[]).includes(q.id));let k=0;const put=[];while(SL.draftSlots(ut)>0&&k<fill.length){const q=fill[k++];q.teamId=ut.id;const A=SL.devCap(ut)>ut.dev.length?ut.dev:ut.roster;A.push(q.id);put.push([A,q.id]);}   /* v256: 1군 40인이 빈 판(39명)도 자리 0까지 */
      UI.closeModal();UI.go('dev','draft');const y=[...document.querySelectorAll('#app button.primary')].map(x=>x.textContent.trim());const n0=S.draft.picks.length;SL.draftAutoOne();const pk=S.draft.picks[n0];
      for(const [A,id] of put){const i=A.indexOf(id);if(i>=0)A.splice(i,1);if(S.players[id])S.players[id].teamId=null;}return {y,slots:SL.draftSlots(ut),pass:pk&&pk.pid==null};});
    r.none?bad('우리 지명 차례 없음'):r.y.length===1&&/자리 없음 · (남은 \d+번 )?지명 안 함|보류 \d+명 정리/.test(r.y[0])&&r.pass?ok(`자리 0 → 노랑 「${r.y[0]}」 · 맡김 지명도 안 함`):bad('자리 없는 지명 '+JSON.stringify(r));}
  {const s=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');/class="\$\{noRoom\|\|!myTurn\?'ghost':'primary'\}" \$\{myTurn\?'':'disabled'\}/.test(s)?ok('우리 차례 아닐 때 지명 단추 테두리(꺼진 노랑 없음)'):bad('지명 단추 꺼진 노랑');}
  // 4. 개막 전 확인: 계약 안 한 지명 신인 + 자리 가득 → 노랑 「지명 신인 n명 계약 ▶」(방출 · 계약) · 「그대로 진행」 테두리
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();let g=0;while(S.draft&&!S.draft.done&&g++<600){if(SL.draftTurn()){const a=SL.draftAvail();if(SL.draftPending().length<2&&a.length)SL.draftPick(a[0].id,'dev');else SL.draftPick(null);}else SL.draftStep();}
      if(S.auto)S.auto.rook=false;while(S.week<=SL.BAL.OFFSEASON_WEEKS)SL.advanceWeek();const pd=SL.draftPending();if(!pd.length)return {none:1};const fill=Object.values(S.players).filter(q=>q.teamId==null&&!q.retired&&!q.drafted&&q.age>=26).sort((x,y)=>SL.calcOvr(x)-SL.calcOvr(y));let k=0;const add=A=>{const q=fill[k++];q.teamId=ut.id;q.contract={salary:SL.BAL.SALARY_MIN,years:1};A.push(q.id);};while(ut.dev.length<SL.devCap(ut)&&k<fill.length)add(ut.dev);while(ut.roster.length<SL.rosterMax(ut)&&k<fill.length)add(ut.roster);   /* v256: 1군 · 육성군 둘 다 가득(1군 39명 판) */
      const blk=SL.draftSignBlock(pd[0].id);UI.guard(1);const m=document.querySelector('.modal');const y=[...m.querySelectorAll('button.primary')].map(x=>x.textContent.trim());const go=[...m.querySelectorAll('button')].find(x=>/그대로 진행/.test(x.textContent));
      const dev0=ut.dev.length;const yb=[...m.querySelectorAll('button.primary')].find(x=>/지명 신인 \d+명 계약/.test(x.textContent));if(yb)yb.click();const signed=pd.filter(q=>S.players[q.id].teamId===ut.id).length;
      return {blk,y,go:go&&go.className,signed,n:pd.length,left:SL.draftPending().length};});
    r.none?bad('지명 대기 신인 없음'):/가득/.test(r.blk||'')&&r.y.length===1&&/지명 신인 \d+명 계약 ▶/.test(r.y[0])&&/ghost/.test(r.go||'')&&r.signed>=1&&r.signed===+((r.y[0].match(/(\d+)명/)||[])[1])&&r.left===r.n-r.signed?ok(`자리 가득(${r.blk}) → 노랑 「${r.y[0]}」 · 「그대로 진행」 테두리 · ${r.signed}명 방출 · 계약`):bad('개막 전 확인 '+JSON.stringify(r));}
  // 5. 해외 구단 결산 · 포스트시즌 문구 = 그 리그 시리즈 이름
  {const r=await p.evaluate(()=>({us:SL.postTx('ks','US'),jp:SL.postTx('champ','JP'),kr:SL.postTx('ks','KR')}));
    /월드시리즈 준우승/.test(r.us)&&/일본시리즈 우승/.test(r.jp)&&/한국시리즈 준우승/.test(r.kr)?ok(`시리즈 이름 ${r.us} · ${r.jp} · ${r.kr}`):bad('시리즈 이름 '+JSON.stringify(r));}
  {const s=fs.readFileSync(path.resolve(__dirname,'../src/ui.js'),'utf8');/function recapHeadline[^\n]*serKo/.test(s)?ok('결산 머리줄 serKo'):bad('결산 머리줄');}
  // 6. pace 요약 줄: 잃은 지명 신인 · 영입 · 같은 카드 3번+
  {const s=fs.readFileSync(path.resolve(__dirname,'../tools/playbot/pace.js'),'utf8');/잃은 지명 신인/.test(s)&&/같은 카드 3번\+/.test(s)?ok('pace 요약 줄'):bad('pace 요약');}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v253 실패 ${fails}`:'v253 통과');process.exit(fails?1:0);})();
