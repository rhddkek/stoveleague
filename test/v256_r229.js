// v256 (R229 — 평가봇 v255 ① ② ⑤ · pace 일본 시드 31 멈춤): 노랑 보강 한 겨울 둘 · 진행 전 확인 단추 줄 · 지명 차례 노랑 하나 · 면담 창 영향 · 권고 · 외국인 FA 자리 검사
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();for(let i=0;i<14&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.setTab('home');});
  // 5. 지명 화면: 우리 지명 차례엔 「계약」 단추 테두리(노랑 = 지명 하나)
  {const r=await p.evaluate(()=>{const S=SL.state();if(!S.draft||S.draft.done||!SL.draftTurn())return {none:1};SL.draftAutoOne();if(!SL.draftTurn())return {none:2};const pend=SL.draftPending().length;UI.closeModal();UI.go('market','draft');const bs=[...document.querySelectorAll('#app button')].filter(x=>x.offsetParent&&/^계약$/.test(x.textContent.trim()));return {pend,pr:bs.filter(x=>x.classList.contains('primary')).length,all:bs.length};});
    r.none?ok('(지명 차례 없음 — 건너뜀 '+r.none+')'):r.pr===0&&r.all>=1?ok(`지명 차례 · 지명한 ${r.pend}명 「계약」 ${r.all}개 모두 테두리(노랑 = 지명)`):bad('지명 화면 '+JSON.stringify(r));}
  // 1. 진행 전 확인(재계약 미정 + 2주차 마감): 단추 줄은 창 아래에 붙음(.shbar) · 노랑 하나 · 화면 안
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();while(S.week<2)SL.advanceWeek();UI.closeModal();if(S.pendingFA.length<12)for(const id of ut.roster.slice(0,14))if(!S.pendingFA.includes(id))S.pendingFA.push(id);   /* 일본 31번처럼 재계약 몰림(12명+) */S.wdAsk=S.season;UI.guard(0);const m=document.querySelector('#modal .modal');if(!m||!/진행 전 확인/.test(m.innerText))return {noGuard:1,t:m&&m.innerText.slice(0,80)};
      const bar=m.querySelector('.shbar');const ys=[...m.querySelectorAll('button')].filter(x=>{const c=getComputedStyle(x).backgroundColor.match(/[\d.]+/g);return x.offsetParent&&c&&+c[0]>200&&+c[1]>150&&+c[2]<120;});const pr=bar&&bar.querySelector('button.primary');const rc=pr&&pr.getBoundingClientRect();
      return {bar:!!bar,ys:ys.map(x=>x.textContent.trim()),bot:rc&&Math.round(rc.bottom),vh:innerHeight,pend:S.pendingFA.length};});
    r.none?ok('(재계약 대상 없음 — 건너뜀)'):r.bar&&r.ys.length===1&&r.bot<=r.vh?ok(`진행 전 확인 · 재계약 ${r.pend}명 · 노랑 「${r.ys[0]}」 하나 · 단추 아래 끝 ${r.bot}px ≤ ${r.vh}`):bad('진행 전 확인 '+JSON.stringify(r));
    {const q=await p.evaluate(()=>{UI.closeModal();UI.taskNext();UI.closeModal();UI.go('market','renew');const S=SL.state();const pill=document.querySelector('.chainpill');const bar=[...document.querySelectorAll('#app button')].find(x=>x.offsetParent&&/선택 적용|추천 선택/.test(x.textContent));return {pend:S.pendingFA.length,pill:!!pill&&!!pill.offsetParent,bar:!!bar};});
      q.pend&&!q.pill&&q.bar?ok(`재계약 표(미정 ${q.pend}명): 할 일 알약 없음 · 아래 「추천 선택 · 선택 적용」 줄 그대로`):bad('재계약 표 알약 '+JSON.stringify(q));}
    await p.evaluate(()=>{UI.closeModal();const S=SL.state();if(S.pendingFA.length)UI.guardGo(0);UI.closeModal();});}
  // 2. 노랑 보강 상한: 올겨울 외국인 빼고 둘 영입하면 보강 카드 = 선택 업무(노랑 흐름 밖) · 하락 경고 「보강 ›」 테두리
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const H=UI.chk200;const before=H.items().filter(x=>/^boost/.test(x.k)).map(x=>({k:x.k,g:x.grp||'',hot:!!x.hot}));
      const dom=Object.values(S.players).filter(q=>q.teamId!=null&&q.teamId!==ut.id&&!SL.isFgnIn(q,ut.league)&&!q.retired&&S.teams[q.teamId].league==='KR').slice(0,2);S.wlog={s:S.season,in:[],out:[]};for(const q of dom){const t=S.teams[q.teamId];t.roster=t.roster.filter(x=>x!==q.id);t.lineup=t.lineup.filter(x=>x!==q.id);t.rotation=t.rotation.filter(x=>x!==q.id);t.bullpen=(t.bullpen||[]).filter(x=>x!==q.id);if(t.closer===q.id)t.closer=null;q.teamId=ut.id;ut.roster.push(q.id);S.wlog.in.push(q.id);}
      const cap=H.boostCapped();const after=H.items().filter(x=>/^boost/.test(x.k)).map(x=>({k:x.k,g:x.grp||'',hot:!!x.hot,tag:x.tag}));const chain=H.chainItems().filter(x=>/보강 \d순위/.test(x.tag||x.title||'')).length;return {fx:SL.PLAN_FX.boostW,before,after,cap,chain};});
    r.fx>=1&&r.cap>=r.fx&&r.after.every(x=>x.g==='later'&&!x.hot)&&r.chain===0?ok(`올겨울 2명 영입 → 보강 카드 ${r.after.length}장 모두 선택 업무 · 노랑 아님(전 ${r.before.filter(x=>x.hot).length}장 노랑) · 하나씩 처리 0`):bad('보강 상한 '+JSON.stringify(r));}
  // 3. 외국인 FA는 자리가 없으면 살 수 있는 후보 아님(canBuy = fgnBlock)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const H=UI.chk200;const fa=S.fa.map(id=>S.players[id]).filter(q=>q&&SL.isFgn(q)&&!q.retired);if(!fa.length)return {none:1};const q=fa[0];
      // 외국인 자리 꽉 채우기
      const have=ut.roster.map(id=>S.players[id]).filter(x=>x&&SL.isFgn(x)).length;let n=0;for(const x of fa.slice(1)){if(have+n>=3)break;S.fa=S.fa.filter(id=>id!==x.id);x.teamId=ut.id;ut.roster.push(x.id);x.contract=x.contract||{salary:10000,years:1};n++;}
      const blk=SL.fgnBlock(ut,q,10000);return {blk,can:H.canBuy({p:q,src:'fa'}),name:q.name};});
    r.none?ok('(외국인 FA 없음 — 건너뜀)'):r.blk&&r.can===false?ok(`외국인 자리 꽉 참 → ${r.name} 보강 후보 아님 · 「${r.blk.slice(0,24)}」`):bad('외국인 FA '+JSON.stringify(r));}
  // 4. 면담(이적 요청) 창: 우리 팀 영향 · 코치 권고 · 노랑 = 주전이면 잔류 설득 · 벤치면 트레이드 수락
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.closeModal();const star=S.players[ut.lineup[0]];const bench=ut.roster.map(id=>S.players[id]).find(q=>q&&!ut.lineup.includes(q.id)&&!ut.rotation.includes(q.id)&&!SL.isPitcher(q)&&ut.closer!==q.id);
      const one=q=>{S.grievances=[{pid:q.id,kind:'out',exp:S.clock+3,n:10,on:3}];UI.closeModal();UI.grievance(q.id);const m=[...document.querySelectorAll('#modal .modal')].pop();const rec=[...m.querySelectorAll('.gopt.rec b')].map(x=>x.textContent);return {imp:/우리 팀 영향/.test(m.innerText),adv:/코치 권고/.test(m.innerText),rec};};
      const a=one(star),b2=bench?one(bench):null;S.grievances=[];UI.closeModal();return {a,b:b2};});
    r.a.imp&&r.a.adv&&r.a.rec.join()==='잔류 설득'&&(!r.b||r.b.rec.join()==='트레이드 요청 수락')?ok(`면담 창: 영향 · 권고 줄 · 주전 노랑 「${r.a.rec}」 · 벤치 노랑 「${r.b?r.b.rec:'-'}」`):bad('면담 '+JSON.stringify(r));}
  // 6. 설정: 미국 · 일본 AI도 시즌 중 성장(대만과 같이) · 닻 미국 0 · 일본 0.5 · 요구대로 재계약 연수 = 나이별
  {const r=await p.evaluate(()=>{const F=SL.LONG_FX;const S=SL.state();const mk=(age,fgn)=>({age,nat:fgn?'US':'KR',natv:false});const ps=Object.values(S.players).filter(q=>!q.retired);const pick=f=>ps.find(f);
      const a=pick(q=>!SL.isFgn(q)&&q.age<=27),b=pick(q=>!SL.isFgn(q)&&q.age>=28&&q.age<=31),c=pick(q=>!SL.isFgn(q)&&q.age>=32),d=pick(q=>SL.isFgn(q)&&q.age<=27);
      return {pg:F.plGrow,np:F.nudgePl,y:[a,b,c,d].map(q=>q?SL.renewYears(q):null)};});
    r.pg.US===1&&r.pg.JP===1&&r.pg.TW===1&&r.np.US===0&&r.np.JP===0.5&&r.np.TW===0&&r.y.join()==='3,2,1,1'?ok(`맡은 리그 AI 시즌 중 성장 미국 · 일본 · 대만 · 닻 미국 0 · 일본 0.5 · 재계약 연수 27세 이하 3 · 28 ~ 31세 2 · 32세+ 1 · 외국인 1`):bad('설정 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v256 실패 ${fails}`:'v256 통과');process.exit(fails?1:0);})();
