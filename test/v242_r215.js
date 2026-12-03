// v242 (R215): 겨울 막다른 노랑 없애기 · 해외 보강 — 보강 후보는 살 수 있는 선수만(canBuy) · 못 사는 선수 카드 노랑 = 다음 후보 / 넘기기(「연봉 정리 ›」 테두리) · 연봉 정리 화면 = 필요 금액만큼 미리 고름 · 꺼진 노랑 없음 · 일본 · 대만 · 미국 구단도 보강 n순위(planCands 맡은 리그) · 일본 · 대만 외국인 빈자리 후보 · 플레이봇 「꺼진 노랑」
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  const Y=()=>p.evaluate(()=>{const m=document.querySelector('#modal');const r=m&&m.offsetParent?m:document.querySelector('#app');return [...r.querySelectorAll('button.primary,button.go')].filter(b=>b.offsetParent).map(b=>({t:b.innerText.replace(/\s+/g,' ').trim(),d:b.disabled}));});
  // 1. 해외 구단 겨울: 보강 n순위 · 외국인 빈자리 후보
  for(const lg of ['TW','JP','US']){const r=await p.evaluate(lg=>{UI.setSeed(24680);UI.pickLg(lg);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();let k=0;while(S.phase!=='offseason'&&k++<20)SL.testCmd('endSeason');UI.closeModal();UI.go('home');
      const it=()=>UI.todoItems().filter(x=>/^boost|^fgn1/.test(x.k||''));const w1=it().map(x=>x.title);const cn=Object.keys(SL.UNIT_KO).reduce((a,k)=>a+SL.planCands(k,3).length,0);
      S.auto=S.auto||{};for(const a of Object.keys(SL.AUTO_KEYS))S.auto[a]=true;SL.autoRun&&SL.autoRun();if(SL.draftTurn&&SL.draftTurn())SL.draftAuto();SL.advanceWeek();UI.closeModal();const w2=it();const st=SL.fgnStatus(SL.userTeam());const free=st.genFree+(st.quotaFree?1:0);const fb=w2.some(x=>{const id=+((x.on||'').match(/openPlayer\((\d+)/)||[])[1];return id&&SL.isFgnIn(S.players[id],SL.userTeam().league);});return {w1,cn,w2:w2.map(x=>x.k+' '+x.title),free,fb};},lg);   /* v252: 외국인 후보가 이미 「보강」 줄에 있으면 그 줄이 빈자리 길 */
    r.cn>0&&r.w1.length>=1&&(lg==='US'||!r.free||r.fb||r.w2.some(x=>/^fgn1/.test(x)))?ok(`${lg} 겨울 · 후보 ${r.cn}명 · 1주 「${r.w1.join(' / ')}」${r.free?` · 2주 외국인 「${(r.w2.find(x=>/^fgn1/.test(x))||'-').slice(5)}」`:''}`):bad(lg+' '+JSON.stringify(r));}
  // 1-2. 대만 구단도 확정 전 예산 검사(preCheck) — 「제안하기」 노랑 → 「연봉 예산 초과」 되풀이 막음
  {const r=await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('TW');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();let k=0;while(S.phase!=='offseason'&&k++<20)SL.testCmd('endSeason');UI.closeModal();const id=Object.keys((S.faM&&S.faM.m)||{}).map(Number).find(i=>S.players[i]&&S.players[i].teamId==null);if(!id)return {skip:1};const o=SL.openTable(id);if(!o.ok)return {skip:o.msg};const I=SL.budgetInfo();const L=SL.preCheck(id,{salary:I.wageLeft+50000,years:1,bonus:0});return {ks:L.map(x=>x.k)};});
    r.skip?ok('대만 FA 없음 — 건너뜀 '+r.skip):(r.ks.includes('wage')?ok('대만 구단 확정 전 검사: 연봉 여유 넘으면 「wage」'):bad('대만 preCheck '+JSON.stringify(r)));}
  // 2. 한국 겨울: 보강 할 일 후보 카드 노랑 ≠ 연봉 정리
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();let k=0;while(S.phase!=='offseason'&&k++<20)SL.testCmd('endSeason');UI.closeModal();UI.go('home');});
  {const r=await p.evaluate(()=>{const L=UI.todoItems().filter(x=>/^boost|^fgn1/.test(x.k||''));const out=[];for(const x of L){const id=+(x.on.match(/openPlayer\((\d+)/)||[])[1];if(!id)continue;UI.openPlayer(id);const y=[...document.querySelectorAll('#modal button.primary')].map(b=>b.innerText.trim());out.push({t:x.title,y});UI.closeModal();}return out;});
    r.every(x=>!x.y.some(t=>/연봉 정리/.test(t)))?ok(`한국 보강 카드 ${r.length}장 · 노랑 ${r.map(x=>x.y.join('|')).join(' / ')||'-'}`):bad('보강 카드 '+JSON.stringify(r));}
  // 3. 못 사는 FA 카드: 노랑 = 다음 후보 / 넘기기 · 연봉 정리 테두리
  {const r=await p.evaluate(()=>{const S=SL.state();const ids=Object.keys((S.faM&&S.faM.m)||{}).map(Number).filter(id=>S.players[id]&&S.players[id].teamId==null);const id=ids[0];if(!id)return {skip:1};const F=SL.faM(id);const a0=F.ask.sal;F.ask.sal=a0*40;UI.openPlayer(id);const m=document.querySelector('#modal');const y=[...m.querySelectorAll('button.primary')].map(b=>b.innerText.trim());const g=[...m.querySelectorAll('button.ghost')].map(b=>b.innerText.trim());UI.closeModal();F.ask.sal=a0;return {y,g};});
    r.skip?ok('FA 없음 — 건너뜀'):(r.y.length===1&&/^(다음 후보 · .+ ›|넘기기)$/.test(r.y[0])&&r.g.includes('연봉 정리 ›')?ok(`못 사는 FA 카드 노랑 「${r.y[0]}」 · 테두리 「연봉 정리 ›」`):bad('못 사는 카드 '+JSON.stringify(r)));}
  // 4. 연봉 정리 화면: 필요 금액만큼 미리 고름 · 꺼진 노랑 없음
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const any=Object.keys(SL.state().players)[0];UI.wageFix(+ut.roster[0],8000);const y=[...document.querySelectorAll('#app button.primary,#app button.go')].filter(b=>b.offsetParent);const dz=y.filter(b=>b.disabled).map(b=>b.innerText.trim());const en=y.filter(b=>!b.disabled).map(b=>b.innerText.replace(/\s+/g,' ').trim());UI.go('home');return {en,dz};});
    r.dz.length===0&&r.en.some(t=>/^추천 \d+명 판매 등록 · 연봉 −/.test(t))?ok(`연봉 정리 화면 노랑 「${r.en.find(t=>/추천/.test(t))}」 · 꺼진 노랑 0`):bad('연봉 정리 '+JSON.stringify(r));}
  // 4-2. 상한 막힘 외국인 = 후보에서 뺌(signCapBlock)
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const q=SL.state().players[ut.roster[0]];return {f:typeof SL.signCapBlock,own:SL.signCapBlock(q)};});r.f==='function'&&r.own===null?ok('signCapBlock — 우리 선수 null'):bad('signCapBlock '+JSON.stringify(r));}
  // 5. 플레이봇 판정 「꺼진 노랑」 = 높음
  {const j=fs.readFileSync(path.resolve(__dirname,'../tools/playbot/judge.js'),'utf8'),bo=fs.readFileSync(path.resolve(__dirname,'../tools/playbot/bot.js'),'utf8');/'꺼진 노랑':3/.test(j)&&/k:'꺼진 노랑'/.test(bo)?ok('플레이봇 「꺼진 노랑」 = 높음'):bad('플레이봇 규칙');}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v242 실패 ${fails}`:'v242 통과');process.exit(fails?1:0);})();
