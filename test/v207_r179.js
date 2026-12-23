// v207 (R179): 성적 → 스폰서 → 돈 → 재투자 — 스폰서 단계(지역 · 전국 · 대기업) · 지금 순위로 끝나면 위상 · 반짝 광고(시즌 한 번씩) · 장비 후원 · 결산 「성적이 번 돈」 · 단계 오름 큰 컷
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 단계: 위상 30 지역(다음 전국 10) · 45 전국(장비 1) · 85 대기업(장비 2 · 다음 없음) = sponTier 경계
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const p0=ut.pres;const a=SL.sponLadder(ut);ut.pres=45;const b=SL.sponLadder(ut);ut.pres=85;const c=SL.sponLadder(ut);ut.pres=p0;return {a:[a.name,a.next&&a.next.gap,a.gift],b:[b.name,b.gift],c:[c.name,c.gift,c.next]};});
    r.a[0]==='지역'&&r.a[1]===10&&r.a[2]===0&&r.b.join()==='전국,1'&&r.c[0]==='대기업'&&r.c[1]===2&&r.c[2]===null?ok(`단계: 위상 30 ${r.a[0]}(전국까지 ${r.a[1]}) · 45 ${r.b[0]}(장비 ${r.b[1]}) · 85 ${r.c[0]}(장비 ${r.c[1]})`):bad('단계 '+JSON.stringify(r));}
  // 2. 스폰서 화면 머리 「스폰서 단계」: 세 칸 · 지금 칸 강조 · 「전국까지 위상 10」 · 지금 순위로 끝나면 = SL.presProj
  {const r=await p.evaluate(()=>{UI.go('club','spon');const c=document.querySelector('.spld');const on=c&&c.querySelector('.spl3 .on b');const P=SL.presProj(SL.userTeam());return {n:c?c.querySelectorAll('.spl3>div').length:0,on:on&&on.textContent,t:c&&c.innerText.replace(/\s+/g,' '),P};});
    await p.screenshot({path:'/tmp/v207_spon.png'});
    r.n===3&&r.on==='지역'&&/전국까지 위상 10/.test(r.t||'')&&r.P&&new RegExp(`${Math.round(r.P.from)} → ${Math.round(r.P.to)}`).test(r.t)?ok(`스폰서 단계 칸: 「${r.t.slice(0,90)}」`):bad('단계 칸 '+JSON.stringify(r));}
  // 3. 반짝 광고: 기준 스폰서 8% · 현금 · 소식 · 같은 종류 시즌 한 번
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const c0=ut.cash;const want=Math.round(SL.sponBase(ut)*0.08/10)*10;const x=SL.sponFlash('streak','6연승');const y=SL.sponFlash('streak','7연승');const nw=S.news.find(n=>/^\[스폰서\].*연승 광고/.test(n.text));return {amt:x&&x.amt,want,cash:ut.cash-c0,y,nw:nw&&nw.text};});
    r.amt===r.want&&r.cash===r.want&&r.y===null&&r.nw?ok(`반짝 광고 +${r.amt}(기준 8%) · 「${r.nw}」 · 두 번째 없음`):bad('반짝 광고 '+JSON.stringify(r));}
  // 4. 장비 후원: 전국이면 1개 보관함으로 · 시즌 한 번 · 소식
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const p0=ut.pres;ut.pres=45;S.sgift=null;const I=SL.eqState();const n0=Object.values(I).reduce((a,b)=>a+b,0);const g=SL.sponGift(ut);const g2=SL.sponGift(ut);const n1=Object.values(SL.eqState()).reduce((a,b)=>a+b,0);ut.pres=p0;const nw=S.news.find(n=>/장비 후원/.test(n.text));return {n:g&&g.items.length,d:n1-n0,g2,nw:nw&&nw.text};});
    r.n===1&&r.d===1&&r.g2===null&&r.nw?ok(`장비 후원 ${r.n}개 → 보관함 +${r.d} · 「${r.nw}」 · 같은 시즌 다시 없음`):bad('장비 후원 '+JSON.stringify(r));}
  // 5. 지금 순위로 끝나면: 마지막 날 presProj = 시즌 끝 실제 위상(가을야구 못 가거나 첫 시리즈 탈락일 때)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const G=SL.lgGames(ut.league);let g=0;while(S.phase==='season'&&S.day<G&&g++<400){SL.playDayAuto();for(const o of [...(S.market.offers||[])])try{SL.respondOffer(o.id,'reject');}catch(e){}}const P=SL.presProj(ut);
      for(let i=0;i<8&&S.phase==='season';i++)SL.testCmd('endSeason');const L=S.lastSummary&&S.lastSummary.pres;const R=S.lastRecap;return {P,L,M:R&&R.money,k:R&&R.ps};});
    const fair=r.P&&r.L&&(!r.P.ps||!/ks|champ|po/.test(String(r.k)));
    !fair?ok('지금 순위로 끝나면: 가을야구 깊이 가서 비교 건너뜀 '+JSON.stringify(r.k)):(Math.abs(r.P.to-r.L.to)<0.11?ok(`지금 순위(${r.P.r}위)로 끝나면 ${r.P.to} = 실제 ${r.L.to}`):bad('위상 예상 '+JSON.stringify({P:r.P,L:r.L,k:r.k})));
    r.M&&r.M.earned===r.M.div+r.M.perf+r.M.flash?ok(`결산 돈: 성적이 번 돈 ${r.M.earned} = 배당 ${r.M.div} + 보너스 ${r.M.perf} + 반짝 ${r.M.flash}`):bad('결산 돈 '+JSON.stringify(r.M));}
  // 6. 결산 창 「성적이 번 돈」 칸 + 재투자 길(시설 · 장비 · 스폰서)
  {const r=await p.evaluate(()=>{const S=SL.state();UI.closeModal();UI.seasonRecap();const m=document.querySelector('#modal');const t=m?m.innerText:'';const bt=m?[...m.querySelectorAll('.rcmob button')].map(x=>x.textContent):[];UI.closeModal();return {has:/성적이 번 돈/.test(t),bt,line:(t.match(/스폰서 단계[^\n]*/)||[''])[0]};});
    r.has&&r.bt.join()==='시설 투자 ›,장비 ›,스폰서 ›'?ok(`결산 「성적이 번 돈」 · 「${r.line}」 · ${r.bt.join(' ')}`):bad('결산 칸 '+JSON.stringify(r));}
  // 7. 단계 오름: 개막 단계보다 오르면 결산 up · 큰 컷 「전국 스폰서」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();for(const x of (S.gup||[]))x.seen=1;for(const x of (S.ud||[]))x.seen=1;window.__cutTest=true;UI.cutClose&&UI.cutClose(1);const p0=ut.pres;S.sl0={s:S.lastRecap.s,i:0,v:30};ut.pres=41;S.lastRecap.money=SL.moneyRecap(S.lastRecap.s);ut.pres=p0;S.cuts&&S.cuts.seen&&(S.cuts.seen=S.cuts.seen.filter(k=>!/^sp-/.test(k)));UI.render();const d=document.getElementById('bigcut');const t=d&&d.innerText;window.__cutTest=false;UI.cutClose&&UI.cutClose(1);return {up:S.lastRecap.money.up,t};});
    r.up&&/전국 스폰서/.test(r.t||'')?ok(`단계 오름 큰 컷 「${(r.t||'').replace(/\s+/g,' ').slice(0,50)}」`):bad('단계 오름 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v207 실패 ${fails}`:'v207 통과');process.exit(fails?1:0);})();
