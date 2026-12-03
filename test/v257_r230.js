// v257 (R230 — pace 대만 v256: 꼴찌가 한 겨울에 국내 FA 둘(A73 · A75)을 사서 2년차 1위): 한국 구단이 놓은 대만 · 일본 선수 = 친정(원래 구단) 복귀 · 재계약 화면 만료 달력
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 친정 복귀: 대만 구단 → 한국 구단(외국인 영입) → 재계약 포기 때 원래 대만 구단으로(자유계약 FA로 안 나옴)
  {const r=await p.evaluate(()=>{const S=SL.state();const tw=Object.values(S.teams).filter(t=>t.league==='TW'&&!t.isUser&&t.roster.length);const kr=SL.krTeams().filter(t=>!t.isUser);const org=tw[0];const q=org.roster.map(id=>S.players[id]).filter(x=>x&&x.nat==='TW'&&x.age<=30).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];if(!q)return {none:1};
      const k=kr[0];for(const a of ['roster','dev','lineup','rotation','bullpen','entry'])if(Array.isArray(org[a]))org[a]=org[a].filter(x=>x!==q.id);if(org.closer===q.id)org.closer=null;k.roster.push(q.id);q.teamId=k.id;q.contract={salary:10000,years:1};q.transfers=(q.transfers||[]).concat({s:S.season,from:org.name,to:k.name,fee:0,kind:'외국인 영입'});const back=SL.homeReturn(q,k,S.season);const last=(q.transfers||[]).slice(-1)[0];
      return {back,team:S.teams[q.teamId]&&S.teams[q.teamId].name,org:org.name,kind:last&&last.kind,fa:S.fa.includes(q.id),name:q.name,yrs:q.contract&&q.contract.years};});
    r.none?ok('(대만 선수 없음 — 건너뜀 '+r.none+')'):r.back&&r.team===r.org&&r.kind==='친정 복귀'&&!r.fa&&r.yrs>=1&&r.yrs<=3?ok(`${r.name}: 한국 구단 재계약 포기 → ${r.org} 친정 복귀 ${r.yrs}년(FA 아님)`):bad('친정 복귀 '+JSON.stringify(r));}
  // 2. 온 곳이 그 나라 리그 구단이 아니면(한국 구단에서 간 선수 등) 친정 복귀 없음 — FA 길 그대로
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const kr=SL.krTeams().filter(t=>!t.isUser);const q=Object.values(S.players).find(x=>x.nat==='TW'&&x.teamId!=null&&S.teams[x.teamId].league==='TW'&&x.age<=30);if(!q)return {none:1};
      const k=kr[1];q.transfers=(q.transfers||[]).concat({s:S.season,from:ut.name,to:k.name,fee:0,kind:'외국인 영입'});return {back:SL.homeReturn(q,k,S.season)};});
    r.none?ok('(건너뜀)'):r.back===false?ok('그 나라 리그 밖에서 온 선수 = 친정 복귀 없음(FA 길)'):bad('우리 출신 '+JSON.stringify(r));}
  // 3. 재계약 화면: 만료 달력 줄(내년 · 2년 뒤) · 수락 연수
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<14&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const ut=SL.userTeam();if(!S.pendingFA.length)for(const id of ut.roster.slice(0,6))S.pendingFA.push(id);UI.go('market','renew');const t=(document.querySelector('.stvsub')||{}).innerText||'';return {t};});
    /만료 달력 · 내년 \d+명.*2년 뒤 \d+명/.test(r.t)&&/27세 이하 3년/.test(r.t)?ok('재계약 화면 「'+r.t.replace(/\s+/g,' ').slice(0,90)+'」'):bad('만료 달력 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v257 실패 ${fails}`:'v257 통과');process.exit(fails?1:0);})();
