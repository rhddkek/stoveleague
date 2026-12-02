// v229 (R202): 언더독 경기로 가는 손잡이 — 숙제를 끝낸 자리 노랑 = 오늘 언더독이면 「언더독 · ○○ vs ○○ · 직접 보기」(아니면 이어 가던 진행) · 감독실 경기 카드 대결 한 줄 · 직접 본 언더독 기회 경기 결산 줄 · 장비 숙제 = 2주 안 언더독 상대 주전 먼저
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
const YF=`const yb=b=>{if(!b.offsetParent)return false;const r=b.getBoundingClientRect();if(r.height<=0)return false;const m=getComputedStyle(b).backgroundColor.match(/[\\d.]+/g);if(!(m&&+m[0]>200&&+m[1]>150&&+m[2]<120&&(m[3]==null||+m[3]>0.5)))return false;const top=document.elementFromPoint(r.left+r.width/2,Math.min(r.top+r.height/2,843));return !!(top&&(top===b||b.contains(top)));};`;
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<3;i++){UI.autoDays(7);UI.closeModal();}});await p.waitForTimeout(400);await p.evaluate(()=>{UI.closeModal();UI.setTab('home');});
  const yl=()=>p.evaluate(YF+`[...document.querySelectorAll('button')].filter(yb).map(b=>b.innerText.replace(/\\s+/g,' ').trim())`);
  // 언더독 기회 만들기: 오늘 경기 상대 선발을 S급으로 · 우리 주전 한 명에게 장비
  const setup=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();for(let k=0;k<5&&!SL.userGameToday();k++)UI.autoDays(1),UI.closeModal();const gi=S.schedule.findIndex(g=>!g.res&&g.day>=S.day&&(g.home===ut.id||g.away===ut.id));const M=SL.preMatch(gi);const sp=S.players[M.op.sp.pid];for(const k in sp.attrs)sp.attrs[k]=Math.min(99,sp.attrs[k]+25);
      const B=ut.lineup.map(id=>S.players[id]).filter(Boolean).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b))[0];B.eq=B.eq||[];if(!B.eq.length)B.eq.push(Object.keys(SL.EQUIP).find(k=>!['stuff','control','movement'].includes(SL.EQUIP[k].k))||Object.keys(SL.EQUIP)[0]);UI.render();const U=UI.udChance();return {today:SL.userGameToday(),U:U&&{s:U.s,b:U.b},B:B.name,sp:sp.name};});
  if(!setup.U||!setup.U.b){bad('언더독 기회 만들기 실패 '+JSON.stringify(setup));}else{
    // 1. 감독실 경기 카드 대결 한 줄
    await p.waitForTimeout(200);const ud=await p.evaluate(()=>{const e=document.querySelector('.gx .gxud');return e&&e.offsetParent?e.innerText:'';});
    /언더독/.test(ud)&&ud.includes(setup.B)?ok(`감독실 경기 카드 「${ud.trim()}」`):bad('경기 카드 '+JSON.stringify({ud,setup}));
    // 2. 숙제를 끝낸 자리: 노랑 = 언더독 직접 보기
    const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const RL=UI.hwCands().find(x=>x.kind==='train');const H=S.hw;H.cur=Object.assign({},RL||{key:'train:x',kind:'train',t:'훈련',b:'추천대로',on:'UI.trainRecAll()',n0:99},{wk:Math.floor(S.day/7),t:'이번 주 숙제 · 훈련 · 테스트'});H.cur.n0=99;UI.trainRecAll();const m=document.querySelector('#modal');return {open:!!(m&&m.offsetParent),hw:!!(m&&m.querySelector('.hwdone')),txt:m?m.innerText.replace(/\s+/g,' '):''};});
    await p.waitForTimeout(200);const y=await yl();
    r.hw&&y.length===1&&/^언더독 · .+ vs .+ · 직접 보기 ▶$/.test(y[0])&&/숙제 완료/.test(r.txt)?ok(`숙제 완료 창 → 노랑 「${y[0]}」`):bad('숙제 완료 창 '+JSON.stringify({r,y}));
    // 3. 노랑을 누르면 그 경기 · 끝나면 결산 줄 숫자(직접 본 n번)
    const r3=await p.evaluate(()=>{const bs=[...document.querySelectorAll('#modal button')];const bt=bs.find(x=>/언더독 ·/.test(x.innerText));bt&&bt.click();const S=SL.state();const live=!!S.liveGame;if(live){UI.set('stepMode','game');UI.step('game');UI.endGame();UI.closeModal();}const W=S.udw;return {live,W:W&&{n:W.n,w:W.w,ud:W.ud,s:W.s}};});
    r3.live&&r3.W&&r3.W.n===1?ok(`노랑 → 경기 직접 보기 · 기록 「기회 경기 직접 ${r3.W.n}번 · 이김 ${r3.W.w}」`):bad('직접 보기 '+JSON.stringify(r3));}
  // 4. 언더독이 아니면 숙제 완료 창 노랑 = 이어 가던 진행(직접 보기 아님)
  {await p.evaluate(()=>{UI.closeModal();UI.setTab('home');});const r=await p.evaluate(()=>{const S=SL.state();const U=UI.udChance();if(U&&U.b)return {skip:1};const H=S.hw;H.cur={key:'train:y',kind:'train',t:'이번 주 숙제 · 훈련 · 둘째',b:'추천대로',on:'',n0:99,wk:Math.floor(S.day/7)};UI.trainRecAll();const m=document.querySelector('#modal');return {hw:!!(m&&m.querySelector('.hwdone'))};});
    await p.waitForTimeout(200);const y=await yl();r.skip?ok('다음 경기도 언더독 — 건너뜀'):(r.hw&&y.length===1&&!/언더독/.test(y[0])?ok(`언더독 없는 날 숙제 완료 창 노랑 「${y[0]}」`):bad('언더독 없음 '+JSON.stringify({r,y})));}
  // 5. 장비 숙제: 2주 안 언더독 상대 주전이면 먼저 · 문구 「2주 안 언더독 상대」
  {const r=await p.evaluate(()=>{UI.closeModal();const L=UI.hwCands().filter(x=>x.kind==='eq');return L.map(x=>x.s);});
    const i=r.findIndex(s=>/2주 안 언더독 상대/.test(s));(i<0||r.slice(0,i).every(s=>/2주 안 언더독 상대/.test(s)))?ok(`장비 숙제 ${r.length}개 · 언더독 상대 ${r.filter(s=>/2주 안/.test(s)).length}개가 앞`):bad('장비 숙제 순서 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v229 실패 ${fails}`:'v229 통과');process.exit(fails?1:0);})();
