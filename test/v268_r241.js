// v268 (R241 — 광우 「이어서 ㄱ」 · 평가봇 v265 ⓒ): 한국 개막 예상 최하위 구단의 23세 이하 · 잠재 80+ 출발 핵심 잠재 −6 (coreDamp) — 지금 능력 · 난수 흐름 그대로
const SL=require(require('path').join(__dirname,'run.js'));let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F=SL.CORE_FX;
// 1. 고정 선수단 · 서울 피닉스(처음이면 여기)
{SL.newGame(19,9,{arch:true,games:144});const S=SL.state();const ut=SL.userTeam();const D=S.coreDamp||{};const kr=SL.krTeams();const w=kr.slice().sort((a,b)=>SL.starterAvg(a)-SL.starterAvg(b))[0];
  const ps=(D.ids||[]).map(id=>S.players[id]);const allOk=ps.length>=3&&ps.every(p=>p.age<=F.age&&p.coreD===F.pot&&p.pot+p.coreD>=F.min&&p.pot>=SL.calcOvr(p)+1&&p.scout&&Math.abs(p.scout.est-p.pot)<30);
  const miss=ut.roster.concat(ut.dev||[]).map(id=>S.players[id]).filter(p=>p&&p.age<=F.age&&p.pot+(p.coreD||0)>=F.min&&!(D.ids||[]).includes(p.id));
  const other=Object.values(S.players).filter(p=>p.coreD&&p.teamId!==D.team).length;
  D.team===ut.id&&w.id===ut.id&&allOk&&!miss.length&&!other?ok(`${ut.name}(개막 예상 최하위 · 주전 평균 ${SL.starterAvg(ut).toFixed(1)}) 출발 핵심 ${ps.length}명 잠재 −${F.pot}: ${ps.map(p=>`${p.name} ${Math.round(SL.calcOvr(p))} → ${Math.round(p.pot)}`).join(' · ')}`):bad('고정 '+JSON.stringify({D,w:w.name,allOk,miss:miss.map(p=>p.name),other}));
  // 잠재 상한(capOf) = 새 잠재로 다시 잰 값(예전 잠재로 잰 캐시가 남지 않음)
  {const p=ps[0];const a=JSON.stringify(SL.capOf(p));p._cap=null;const b=JSON.stringify(SL.capOf(p));a===b?ok(`${p.name} 능력 상한 = 새 잠재 기준 ${b}`):bad('상한 캐시 '+a+' vs '+b);}}
// 2. 다른 구단을 맡아도 같은 구단 같은 선수(누가 맡든)
{SL.newGame(19,0,{arch:true,games:144});const S=SL.state();const D=S.coreDamp||{};const t=S.teams[D.team];const ps=(D.ids||[]).map(id=>S.players[id]);
  t&&!t.isUser&&ps.length>=3&&ps.every(p=>p.coreD===F.pot)?ok(`다른 구단(${SL.userTeam().name})을 맡아도 ${t.name} 출발 핵심 ${ps.length}명 같은 조정`):bad('다른 구단 '+JSON.stringify(D));}
// 3. 무작위 선수단 · 그 판의 최하위 구단
{SL.newGame(77,9,{arch:true,games:144,randRoster:true});const S=SL.state();const D=S.coreDamp||{};const kr=SL.krTeams();const w=kr.slice().sort((a,b)=>SL.starterAvg(a)-SL.starterAvg(b))[0];
  D.team===w.id&&(D.ids||[]).every(id=>S.players[id].coreD===F.pot)&&Object.values(S.players).filter(p=>p.coreD).length===(D.ids||[]).length?ok(`무작위 선수단 = 그 판 최하위 ${w.name} · ${(D.ids||[]).map(id=>S.players[id].name).join(' · ')}`):bad('무작위 '+JSON.stringify({D,w:w.name}));}
// 4. 해외 리그를 맡아도 한국 최하위만 (일본 구단 조정 없음)
{SL.newGame(19,0,{arch:true,games:144,league:'JP'});const S=SL.state();const D=S.coreDamp||{};const t=S.teams[D.team];const jp=Object.values(S.players).filter(p=>p.coreD&&S.teams[p.teamId]&&S.teams[p.teamId].league!=='KR').length;
  t&&t.league==='KR'&&!jp?ok(`해외(${SL.userTeam().league}) 맡아도 조정은 한국 ${t.name}만`):bad('해외 '+JSON.stringify({D,jp,ut:SL.userTeam().league}));}
// 5. 이름 겹침(전체 검사 ui_smoke — 대만 「궈 이천」 둘): 해외 구단 채움 뒤 같은 이름 없음 · 게임 난수 그대로
{let dup=0,n=0;for(const lg of ['TW','JP','US'])for(const sd of [1,2,3,4]){SL.newGame(sd,0,{league:lg,games:144});const S=SL.state();const ut=SL.userTeam();const nm=ut.roster.concat(ut.dev||[]).map(id=>S.players[id].name);n++;if(new Set(nm).size<nm.length)dup++;}
  SL.newGame(3,0,{league:'TW',games:144});const S=SL.state();const ut=SL.userTeam();const a=S.players[ut.roster[1]],b=S.players[ut.roster[2]];b.name=a.name;const r0=S.rng;SL.dedupLate(ut);
  !dup&&S.rng===r0&&b.name!==a.name?ok(`해외 구단 ${n}판 같은 이름 0 · 겹친 이름 새로(${b.name}) · 게임 난수 그대로`):bad('이름 겹침 '+JSON.stringify({dup,n,rng:S.rng===r0,a:a.name,b:b.name}));}
// 5 ~ 6. 화면(휴대폰): 단위 보강 = 맨 위 살 수 있는 선수 카드 · 겨울 결산 개막 단추 = 창 아래 붙음 (pace 24판에서 찾은 막다른 화면 · 화면 밖 단추)
(async()=>{const {chromium}=require('playwright');const path=require('path');const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await pg.goto('file://'+path.resolve(__dirname,'../stoveleague.html'));await pg.waitForTimeout(600);
  await pg.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;const S=SL.state();let n=0;while(S.phase==='season'&&n++<400){SL.playDayAuto();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}if(SL.finishPost)SL.finishPost();UI.closeModal();UI.go('home');});
  {const r=await pg.evaluate(()=>{const out=[];for(const k of ['inf','of','sp','rp']){UI.closeModal();UI.buyUnit(k);const m=document.querySelector('#modal');const card=m&&m.querySelector('.pck');const y=[...(m?m.querySelectorAll('button.primary'):[])].filter(b=>b.offsetParent&&!b.disabled).map(b=>b.textContent.trim());const none=m&&/보강 후보 없음/.test(m.textContent);out.push({k,card:!!card,y,none,tab:document.querySelector('.htabs2 .on')&&document.querySelector('.htabs2 .on').textContent});UI.closeModal();}return out;});
    const okAll=r.every(x=>(x.card||x.none)&&x.y.length>=1);okAll?ok('단위 보강 → '+r.map(x=>`${x.k} ${x.card?'카드 · 노랑 「'+x.y[0]+'」':'「보강 후보 없음 · '+x.y[0]+'」'}`).join(' / ')):bad('단위 보강 '+JSON.stringify(r));}
  {const r0=await pg.evaluate(()=>{const S=SL.state();for(let i=0;i<6&&S.phase==='offseason'&&S.week<SL.BAL.OFFSEASON_WEEKS;i++){UI.closeModal();SL.autoRun&&SL.autoRun();if(SL.draftTurn&&SL.draftTurn())SL.draftAuto();SL.advanceWeek();}UI.closeModal();
      UI.startSeason();const m=document.querySelector('#modal');const bar=m&&m.querySelector('.shbar');
      // 결산을 길게(떠난 선수가 많은 겨울 = 화면 밖으로 밀리던 상황) — 단추 줄 앞에 높은 칸을 끼움
      if(bar){const pad=document.createElement('div');pad.style.height='1400px';bar.parentNode.insertBefore(pad,bar);}return 1;});
    await pg.waitForTimeout(600);   // 아래 창이 올라오는 움직임(shUp)이 끝난 뒤 잼
    const r=await pg.evaluate(()=>{const m=document.querySelector('#modal');const bar=m&&m.querySelector('.shbar');const go=bar&&[...bar.querySelectorAll('button')].find(x=>/개막/.test(x.textContent));const r=go?go.getBoundingClientRect():null;const sh=m?m.scrollHeight:0;const ch=m?(m.querySelector('.modal')||m).clientHeight:0;const sh2=m?(m.querySelector('.modal')||m).scrollHeight:0;UI.closeModal();return {go:go&&go.textContent,bottom:r&&Math.round(r.bottom),vh:innerHeight,long:sh2>ch+20,sh:sh2,ch};});
    r.go&&r.bottom<=r.vh?ok(`겨울 결산 개막 단추 「${r.go}」 창 아래 고정 · y ${r.bottom} ≤ ${r.vh} (창 ${r.long?'긴 내용':'짧은 내용'} ${r.sh} / ${r.ch})`):bad('개막 단추 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`FAIL ${fails}`:'ALL OK');process.exit(fails?1:0);})();
