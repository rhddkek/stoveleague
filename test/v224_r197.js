// v224 (R197): 겨울 노랑 = 이기는 입찰 — 경쟁 넘는 조건 = 102 · 입찰 뒤 역전 알림 · 다음 후보에서 입찰 중 선수 빼기 · 연봉 정리 판매 목록 = 연봉 큰 비주전 먼저 · 하락 경고 「보강 ›」은 후보 있을 때만 노랑 · 해외 첫 이적료 = 요구 · 배치 기본 = 추천 역할
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();});
  // 1. 경쟁 넘는 조건 → 평가 102 이상 · 단추에 「예상 102 : 100」
  {const r=await p.evaluate(()=>{const S=SL.state();const ids=Object.keys(S.faM.m).map(Number).filter(id=>!SL.isFgn(S.players[id]));const q=S.players[ids.sort((a,b)=>SL.faM(a).ask.sal-SL.faM(b).ask.sal)[0]];const F=SL.faM(q.id);const B=S.budget;const w0=B.wage;B.wage+=F.ask.sal*3;const other=SL.krTeams().find(t=>!t.isUser);const b0=F.bids;F.bids=[{team:other.id,sal:Math.round(F.ask.sal*1.25),yrs:F.ask.yrs,bonus:F.ask.bonus,w:S.week}];
      UI.openTable(q.id);UI.setF('years',F.ask.yrs);UI.setF('bonus',F.ask.bonus);UI.setF('salary',F.ask.sal);const y=[...document.querySelectorAll('.content button.primary')].map(x=>x.textContent.trim());const bt=[...document.querySelectorAll('.content button.primary')].find(x=>/경쟁 넘는/.test(x.textContent));bt&&bt.click();const chk=[...document.querySelectorAll('.content .chk1 span')].map(e=>e.textContent).join(' ');
      // 입찰 → 역전 알림
      F.mine={team:S.userTeamId,sal:F.ask.sal,yrs:F.ask.yrs,bonus:F.ask.bonus};const it=UI.todoItems().filter(x=>/앞섬/.test(x.title)).map(x=>x.tag+' · '+x.title);F.mine=null;UI.leaveTable&&UI.leaveTable();F.bids=b0;B.wage=w0;return {y,chk,it};});
    /예상 102 : 100/.test(r.y.join())&&/✓ ② 경쟁보다 앞섬/.test(r.chk)&&r.it.length?ok(`「${r.y[0]}」 → ${r.chk.replace(/\s+/g,' ').slice(0,40)} · 역전 알림 「${r.it[0]}」`):bad('경쟁 넘기 '+JSON.stringify(r));}
  // 2. 연봉 정리 판매 목록 = 연봉 큰 비주전 먼저 · 노랑 하나
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=S.players[Object.keys(S.faM.m).map(Number)[0]];UI.wageFix(q.id,5000);const rows=[...document.querySelectorAll('.content .mlr')].slice(0,3).map(e=>e.innerText.replace(/\s+/g,' ').slice(0,40));const first=[...document.querySelectorAll('.content .mlr')].map(e=>+((e.getAttribute('onclick')||'').match(/\d+/)||[])[0])[0];const P=S.players[first];const core=P&&(ut.lineup.includes(P.id)||ut.rotation.includes(P.id)||P.age<=25);const y=[...document.querySelectorAll('.content button.primary:not([disabled])')].length;const hd=(document.querySelector('.content')||{}).innerText||'';return {rows,core,y,hd:/연봉 큰 비주전 먼저/.test(hd)};});
    r.hd&&!r.core&&r.y<=1?ok(`연봉 정리 목록 「${r.rows[0]}」(주전 · 25세 이하 아님) · 노랑 ${r.y}`):bad('연봉 정리 '+JSON.stringify(r));}
  // 3. 소스: 해외 첫 제안 = 요구 · 배치 기본 · 하락 경고 후보 없음 · 다음 후보 입찰 제외
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/fee:ok\?neg\.ask:neg\.os\?/.test(html),b2=/const auto2=\(!pl\|\|pl\.none\)&&p\.age<=25;/.test(html),c2=/wdN\?'ghost':'primary'/.test(html),d2=/S\.faM\.m\[id\]\.mine\)\.map\(Number\)/.test(html);a&&b2&&c2&&d2?ok('해외 첫 이적료 = 요구 · 배치 기본 = 추천 · 후보 없는 주 「보강 ›」 테두리 · 다음 후보에서 입찰 중 제외'):bad('소스 '+JSON.stringify({a,b2,c2,d2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v224 실패 ${fails}`:'v224 통과');process.exit(fails?1:0);})();
