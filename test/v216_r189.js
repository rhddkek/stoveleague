// v216 (R189): 버그 · 숫자 한 벌 — 숙제 「사서 끼우기」 오류 · 「장비 후 −n경기」 음수 · 결산 「직접」 = 성장 이유 직접만 · 전환 이름 · 횟수 한 함수 · 언더독 상대 구단 · 「미션왕」 · 관찰하면 오차가 줄어듦 · FA 자격 줄
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔 */UI.tutSkip&&UI.tutSkip();UI.closeModal();UI.autoDays(7);UI.closeModal();});
  // 1. 장비 화면을 안 연 채 숙제 「사서 끼우기」 → 오류 없이 끼워짐
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const k=Object.keys(SL.EQUIP).find(k=>SL.eqBest(k,1)[0]);const b0=SL.eqBest(k,1)[0];UI.eqBuyOnAsk(k,b0.p.id);const bt=[...document.querySelectorAll('#modal button.primary')].find(x=>/사서 끼우기/.test(x.textContent));bt&&bt.click();return {k,on:(b0.p.eq||[]).includes(k)};});
    await p.waitForTimeout(200);r.on&&!errs.length?ok(`숙제 사서 끼우기 → ${r.k} 장착 · 페이지 오류 0`):bad('사서 끼우기 '+JSON.stringify({r,errs}));}
  // 2. 결산 「직접 한 일」에 음수 없음(시즌 끝 기록이 지워져도)
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const L=SL.actResults?SL.actResults():[];const A=(S.lastRecap&&S.lastRecap.acts)||[];return {lines:A.map(x=>x.head+' · '+x.line),neg:A.some(x=>/[−-]\d+(경기|타수|안타|이닝|홈런|자책|타석)/.test(x.head+x.line)),L:L.length};});
    !r.neg?ok(`결산 직접 한 일 ${r.lines.length}줄 · 음수 0${r.lines[0]?' · 「'+r.lines[0]+'」':''}`):bad('음수 '+JSON.stringify(r));}
  // 3. 결산 「등급 오름 · 직접」 = 성장 이유 직접만(장비만 끼운 선수는 아님)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const R=S.lastRecap;const q=S.players[ut.lineup[2]];const g0=S.gup,a0=S.acts,l0=q.ledger;S.gup=[{pid:q.id,from:'B',to:'A',s:R.s,d:100,w:'',ovr:70,hg:0,gem:0}];S.acts=[{pid:q.id,k:'eq',s:R.s,d:10,c:{}}];q.ledger=[];UI.seasonRecap();const t=(document.querySelector('#modal')||{}).innerText||'';UI.closeModal();S.gup=g0;S.acts=a0;q.ledger=l0;return {line:(t.match(/등급 오름 \d+명[^\n]*/)||[''])[0]};});
    /등급 오름 1명/.test(r.line)&&!/직접/.test(r.line)?ok(`장비만 끼운 선수 「${r.line}」(직접 아님)`):bad('결산 직접 '+JSON.stringify(r));}
  // 4. 도전과제 이름 「오늘의 미션」 · 「미션왕」(숙제와 헷갈리던 것)
  {const r=await p.evaluate(()=>{const A=SL.ACH.filter(x=>/^mis(1|10)$/.test(x[0])).map(x=>x[1]);return A;});
    r.join()==='오늘의 미션,미션왕'?ok(`도전과제 ${r.join(' · ')}`):bad('미션 이름 '+JSON.stringify(r));}
  // 5. 관찰할수록 평가 오차가 확신만큼 줄어듦(처음 +10 → 확신 0.85면 ±3 안)
  {const r=await p.evaluate(()=>{const S=SL.state();const ps=Object.values(S.players).filter(q=>q.scout&&q.teamId==null&&!q.retired).slice(0,10);const out=[];for(const q of ps){const sv=JSON.stringify(q.scout);q.scout={est:Math.round(q.pot+10),lo:0,hi:0,conf:0.3};for(let i=0;i<9;i++)SL.improveScout(q,0.07);out.push(Math.round((q.scout.est-q.pot)*10)/10);q.scout=JSON.parse(sv);}return out;});
    r.length&&r.every(x=>Math.abs(x)<=3.5)?ok(`처음 +10 → 관찰 9주 뒤 오차 ${r.join(' · ')}`):bad('관찰 오차 '+JSON.stringify(r));}
  // 6. 카드 「지금 가능」 · 단추 = 같은 dealFix(예산 전환 n번 / 구단주 승인 n번 — 「예산 돌리기」 없음)
  {const r=await p.evaluate(()=>{const S=SL.state();const B=S.budget;const I0=SL.budgetInfo();const w0=B.wage;B.wage=I0.pay+1000;const ids=Object.keys((S.faM&&S.faM.m)||{}).map(Number).filter(id=>S.players[id]&&!SL.isFgn(S.players[id]));const id=ids.find(i=>SL.faM(i).ask.sal>2000&&!SL.faGate(S.players[i],SL.userTeam()));if(id==null){B.wage=w0;return {skip:1};}UI.openPlayer(id);const t=document.querySelector('#modal').innerText;const row=(t.match(/지금 가능\s*\n?\s*[^\n]+/)||[''])[0];const bt=[...document.querySelectorAll('#modal button.primary')].map(x=>x.textContent);UI.closeModal();B.wage=w0;return {row:row.replace(/\s+/g,' '),bt};});
    r.skip?ok('겨울 FA 없음 — 건너뜀'):(!/돌리기/.test(r.row)&&((r.row.match(/(예산 전환|구단주 승인) (\d)번/)||[])[0]||'x')===((r.bt.join().match(/(예산 전환|구단주 승인) (\d)번/)||[])[0]||'y')?ok(`카드 「${r.row}」 = 단추 「${r.bt[0]}」`):bad('전환 이름 '+JSON.stringify(r)));}
  // 7. 언더독 큰 컷: 상대 이름 앞에 구단
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const o=SL.krTeams().find(t=>!t.isUser);const v=S.players[o.lineup[0]];const q=S.players[ut.lineup[0]];window.__cutTest=true;S.cuts=null;for(const x of (S.gup||[]))x.seen=1;S.gup=[];UI.cutClose&&UI.cutClose(1);for(const u of (S.ud||[]))u.seen=1;S.udCut=null;S.ud=(S.ud||[]).concat([{s:S.season,pid:q.id,vp:v.id,g0:'B',o0:62,g1:'A',o1:76,k:'홈런',it:[Object.keys(SL.EQUIP)[0]]}]);UI.render();const d=document.getElementById('bigcut');const t=d?d.innerText:'';window.__cutTest=false;UI.cutClose&&UI.cutClose(1);return {t:t.replace(/\s+/g,' ').slice(0,120),nm:v.name,tm:o.name};});
    r.t&&new RegExp(`\\S+ ${r.nm}\\(`).test(r.t)&&!new RegExp(`· ${r.nm}\\(`).test(r.t)?ok(`언더독 컷 「${r.t.slice(0,70)}」`):bad('언더독 상대 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v216 실패 ${fails}`:'v216 통과');process.exit(fails?1:0);})();
