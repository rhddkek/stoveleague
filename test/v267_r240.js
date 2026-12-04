// v267 (R240 — pace 24판 · 평가봇 v265 ②): 진단 FA 후보 = 「경쟁에서 밀림」 빼기(noWinOut) · 겨울 결산 「편성 점검」 = 개막 예상 바로 아래 · 키우는 선수 보드 = 게임 중 뽑고 데려온 선수 먼저
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(13579);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;const S=SL.state();let n=0;while(S.phase==='season'&&n++<400){SL.playDayAuto();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}if(SL.finishPost)SL.finishPost();UI.closeModal();UI.go('home');});
  // 1. 진단: 「경쟁에서 밀림」(S.noWin) FA는 후보에서 빠짐
  {const r=await p.evaluate(()=>{const S=SL.state();const ids=[...new Set((S.fa||[]).concat(Object.keys((S.faM&&S.faM.m)||{}).map(Number)))].filter(id=>S.players[id]&&S.players[id].teamId==null);const nm=ids.map(id=>S.players[id].name);
      const seen=()=>{UI.closeModal();UI.diagView();const m=document.querySelector('#modal');const t=m?m.innerText:'';UI.closeModal();return nm.filter(x=>t.includes(x));};const before=seen();const N0=S.noWin;S.noWin=Object.assign({},N0||{});for(const id of ids)S.noWin[id]=S.season;const after=seen();S.noWin=N0;return {ph:S.phase,n:ids.length,before,after};});
    r.ph!=='offseason'?bad('겨울 아님 '+r.ph):r.after.length?bad('밀린 FA가 진단에 '+JSON.stringify(r)):ok(`진단 FA 후보 · 밀림 표시 전 [${r.before.join(', ')||'없음'}] → 뒤 [없음] (FA ${r.n}명)`);}
  // 2. 겨울 결산: 「편성 점검 · 자동 편성」이 개막 예상 바로 아래 · 휴대폰 첫 화면 안
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const P=id=>S.players[id];const inLu=new Set(ut.lineup);const bn=ut.roster.map(P).filter(q=>q&&!q.inj&&!SL.isPitcher(q)&&!inLu.has(q.id))[0];if(!bn)return {none:1};const a0=Object.assign({},bn.attrs);for(const k in bn.attrs)bn.attrs[k]=Math.min(99,bn.attrs[k]+25);
      UI.closeModal();UI.reviewOpen();const m=document.querySelector('#modal .wrev');let res={none:2};if(m){const g=m.querySelector('#lgaps');const wpk=[...m.querySelectorAll('.wpk')].map(x=>x.textContent);const btn=g&&g.querySelector('button');res={wpk,gi:wpk.indexOf('편성 점검'),ii:wpk.indexOf('들어온 선수'),y:btn?Math.round(btn.getBoundingClientRect().bottom):null,vh:innerHeight};}UI.closeModal();bn.attrs=a0;return res;});
    r.none?bad('겨울 결산 준비 실패 '+r.none):(r.gi>=0&&r.gi<r.ii&&r.y!=null&&r.y<=r.vh?ok(`겨울 결산 순서 [${r.wpk.join(' → ')}] · 자동 편성 단추 y ${r.y} ≤ ${r.vh}`):bad('겨울 결산 '+JSON.stringify(r)));}
  // 3. 키우는 선수 보드: 숙제 대상 다음은 게임 중 뽑고 데려온 선수(fd) 먼저
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const est=q=>q.scout&&q.scout.est!=null?q.scout.est:q.pot;const el=ut.roster.concat(ut.dev||[]).map(id=>S.players[id]).filter(q=>q&&!q.retired&&q.age<=25&&est(q)>=SL.calcOvr(q)+3);
      const fd=q=>(S.pid0&&q.id>=S.pid0)||!!q.joinClock;const old=el.filter(q=>!fd(q)).sort((a,b)=>(est(a)-SL.calcOvr(a))-(est(b)-SL.calcOvr(b)))[0];if(!old)return {none:1};const j0=old.joinClock;old.joinClock=S.clock||1;
      const L=UI.chk265.growBoardPicks(ut);old.joinClock=j0;const hp=S.hw&&S.hw.s===S.season&&S.hw.cur&&!S.hw.cur.done?S.hw.cur.pid:null;const seq=L.filter(x=>x.p.id!==hp).map(x=>x.fd);const sorted=seq.every((v,i)=>i===0||seq[i-1]>=v);return {n:el.length,inL:L.some(x=>x.p.id===old.id),seq,sorted,nm:old.name};});
    r.none?ok('보드 후보 모두 게임 중 선수 — 건너뜀'):(r.inL&&r.sorted?ok(`보드 순서 fd [${r.seq.join(' ')}] · 데려온 선수로 바꾼 ${r.nm} 보드에 들어옴 (후보 ${r.n})`):bad('보드 순서 '+JSON.stringify(r)));}
  // 4. 같은 구단 두 번째 판: 선수단 고르기가 셋째 걸음에 펼쳐짐(기본 고정) · 처음이면 고급 설정 안
  {const c2=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message.slice(0,160)));await q.goto(F);await q.waitForTimeout(600);
    const r=await q.evaluate(()=>{UI.pickLg('KR');UI.ngStep(3);const nm=(document.querySelector('.ngsum b')||{}).textContent;const a={opt:!!document.querySelector('.ngopt .rosel'),adv:!!document.querySelector('details.adv .rosel')};
      localStorage.setItem('sl_played',JSON.stringify([nm]));UI.ngStep(3);const on=document.querySelector('.ngopt .rosel button.on');const b2={opt:!!document.querySelector('.ngopt .rosel'),adv:!!document.querySelector('details.adv .rosel'),on:on&&on.textContent,why:(document.querySelector('.ngopt .rosel+.dfwhy')||{}).textContent};
      UI.newGame();UI.closeModal();const L=JSON.parse(localStorage.getItem('sl_played')||'[]');return {nm,a,b:b2,L};});
    !r.a.opt&&r.a.adv&&r.b.opt&&!r.b.adv&&r.b.on==='고정'&&/두 번째 판/.test(r.b.why||'')&&r.L.includes(r.nm)?ok(`${r.nm} 처음 = 고급 설정 안 · 두 번째 = 셋째 걸음 「${r.b.why}」 기본 ${r.b.on} · 새 게임 기록`):bad('두 번째 판 '+JSON.stringify(r));await c2.close();}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`FAIL ${fails}`:'ALL OK');process.exit(fails?1:0);})();
