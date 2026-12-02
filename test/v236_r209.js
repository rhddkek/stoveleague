// v236 (R209): 겨울 이적 구멍 — 올겨울 들어온 선수는 어떤 길이든 2차 드래프트 · FA 보상 대상 밖(규정 문구와 같게) · 보호 명단 기본값 = 그 순간 다시 추천 · 명단 밖 주전 · B급 이상이면 노랑 「○○ 보호 · △△ 빼기」 · FA 결정 주에 새로 들어온 더 높은 입찰은 한 주 미룸 · 시즌 끝 부상자는 겨울 회복 때 원래 자리로
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();UI.autoDays(7);UI.closeModal();});await p.waitForTimeout(300);
  // 1. 시즌 끝에 다친 에이스 → 겨울 회복 때 로테이션 복귀
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const ace=ut.rotation.map(id=>S.players[id]).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];ace.inj={type:'x',left:60,total:60,games:60,s:S.season,d:S.day,role:'rot',pos:null,ent:true};ut.rotation=ut.rotation.filter(x=>x!==ace.id);ut.entry=ut.entry.filter(x=>x!==ace.id);SL.fixLineup(ut);const r0=ut.rotation.includes(ace.id);
      for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();return {name:ace.name,before:r0,inj:!!ace.inj,rot:ut.rotation.includes(ace.id),ent:ut.entry.includes(ace.id),ph:S.phase,news:((S.news.find(n=>/겨울 재활로 회복/.test(n.text||n.t||''))||{}).text||'')};});
    !r.before&&!r.inj&&r.rot&&r.ent&&r.ph==='offseason'?ok(`시즌 끝 부상 ${r.name} → 겨울 회복 · 로테이션 복귀 · 소식 「${r.news.slice(0,60)}」`):bad('겨울 회복 '+JSON.stringify(r));}
  // 2. 올겨울 이적료로 데려온 선수 = 2차 드래프트 · FA 보상 대상 아님 · 시즌 중 영입은 그대로 대상
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const t=SL.krTeams().find(x=>!x.isUser);const q=t.roster.map(id=>S.players[id]).filter(x=>x&&!SL.isFgn(x)&&x.age>=24&&!t.lineup.includes(x.id))[0];const e0=SL.sdElig(q);SL.transferPlayer(q.id,ut.id,10000,{salary:5000,years:2},'영입');const e1=SL.sdElig(q);return {name:q.name,e0,e1,join:q.join};});
    r.e0&&!r.e1&&r.join&&r.join.ph==='offseason'?ok(`${r.name} 겨울 이적료 영입 → 2차 드래프트 대상 ${r.e0} → ${r.e1}`):bad('겨울 영입 보호 '+JSON.stringify(r));}
  // 3. 2차 드래프트 보호: 열 때 다시 추천 · 마감 넘김 자동도 다시 추천 · 명단 밖 주전이면 노랑 바꾸기
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();SL.sdOpen();const D=S.sdraft;D.prot[ut.id]=[];const a=SL.sdAutoProt();UI.sdOpen();const prim=[...document.querySelectorAll('#app button.primary')].filter(b=>b.offsetParent).map(b=>b.innerText.replace(/\s+/g,' '));
      // 주전 하나를 보호 명단에서 빼 보기
      const st=ut.lineup.map(id=>S.players[id]).find(q=>q&&SL.sdElig(q)&&a.includes(q.id));let swap=null;if(st&&UI.sdSwapP){UI.sdSwapP(-1,st.id);UI.render();swap=[...document.querySelectorAll('#app button.primary')].filter(b=>b.offsetParent).map(b=>b.innerText.replace(/\s+/g,' '));}
      D.prot[ut.id]=[];SL.sdAuto();return {n:a.length,prim,swap,st:st&&st.name,after:(D.prot[ut.id]||[]).length};});
    r.n>0&&r.after===r.n&&r.swap&&r.swap.some(x=>x.includes(r.st+' 보호'))?ok(`자동 보호 ${r.n}명(열 때 · 자동 진행 모두 다시) · 주전 ${r.st} 빼면 노랑 「${r.swap[0]}」`):bad('보호 명단 '+JSON.stringify(r));}
  // 4. FA 결정 주: 그 주에 들어온 더 높은 입찰 → 한 주 미룸 · 역전 할 일
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();S.sdraft=null;const id=Object.keys((S.faM&&S.faM.m)||{}).map(Number).find(i=>S.players[i]&&S.players[i].teamId==null&&!SL.isFgn(S.players[i]));if(!id)return {skip:1};const F=S.faM.m[id];const q=S.players[id];const t=SL.krTeams().find(x=>!x.isUser);
      F.mine={team:ut.id,sal:F.ask.sal,yrs:F.ask.yrs,bonus:F.ask.bonus};F.bids=[{team:t.id,sal:Math.round(F.ask.sal*1.3),yrs:F.ask.yrs,bonus:F.ask.bonus*2,w:S.week}];F.dec=S.week;F.late=null;SL.faDecideWeek();const still=q.teamId==null&&!!S.faM.m[id];const late=!!(F.late);const dec=F.dec;
      S.week++;const items=UI.todoItems().filter(x=>/^bidl/.test(x.k)).map(x=>x.title);S.week--;return {name:q.name,still,late,dec,w:S.week,items};});
    r.skip?ok('겨울 FA 없음 — 건너뜀'):(r.still&&r.late&&r.dec===r.w+1&&r.items.length?ok(`${r.name} 새 제시가 앞섬 → 결정 한 주 미룸 · 할 일 「${r.items[0]}」`):bad('FA 결정 미룸 '+JSON.stringify(r)));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v236 실패 ${fails}`:'v236 통과');process.exit(fails?1:0);})();
