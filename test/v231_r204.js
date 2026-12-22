// v231 (R204): 첫 겨울 = 개막 때 한 칸 위 — 제안서 아래 단추가 말풍선에 안 가려짐 · 재입찰 「연봉 여유」에 자기 예약 이중 차감 없음 · 마지막 주 후보 없으면 개막 노랑 · 단기 보강이면 30세 이하 후보 노랑 · 현금 승인 뒤 후보(「승인 1번 + ○○」) · 4주차 트레이드 1순위 카드
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();UI.autoDays(7);UI.closeModal();});await p.waitForTimeout(400);
  // 1. 제안서 아래 단추 = 말풍선 위(9초 뒤에도)
  await p.evaluate(()=>{UI.closeModal();const S=SL.state();const u=SL.userTeam();const pid=u.closer!=null?u.closer:u.lineup[2];const t=SL.krTeams().find(x=>!x.isUser);const o={id:S.nextOfferId++,type:'trade',pid,team:t.id,fee:Math.round(SL.calcValue(S.players[pid])*0.93),max:0,expires:S.clock+14,counters:0,status:'open',pw:0.7,reasons:[],willing:true};S.market.offers.push(o);UI.openOffer(o.id);});
  await p.waitForTimeout(1500);
  {const r=await p.evaluate(()=>[...document.querySelectorAll('.offerform .btns button')].map(b=>{const R=b.getBoundingClientRect();const top=document.elementFromPoint(R.left+R.width/2,R.top+R.height/2);return {t:b.innerText,cov:!(top===b||b.contains(top))};}));
    r.length===3&&!r.some(x=>x.cov)?ok(`제안서 단추 ${r.map(x=>x.t).join(' · ')} 가려짐 없음`):bad('제안서 가림 '+JSON.stringify(r));}
  await p.evaluate(()=>{UI.back&&UI.back();UI.closeModal();const S=SL.state();S.market.offers=[];for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.setTab('home');});await p.waitForTimeout(400);await p.evaluate(()=>UI.closeModal());
  // 2. 재입찰: 「연봉 여유 a → b」의 a = 자기 예약을 뺀 여유(budgetInfo(pid)) — 억 단위로 비교
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const id=Object.keys((S.faM&&S.faM.m)||{}).map(Number).find(id=>S.players[id]&&S.players[id].teamId==null&&!SL.isFgn(S.players[id])&&!SL.faGate(S.players[id],ut));   /* v268: 협상 안 하는 FA(faGate — 표 대신 이유 한 장)는 빼고 */if(!id)return {skip:1};const F=S.faM.m[id];F.mine={team:ut.id,sal:F.ask.sal,yrs:F.ask.yrs,bonus:F.ask.bonus};const all=SL.budgetInfo().wageLeft,own=SL.budgetInfo(id).wageLeft;UI.openTable(id);const t=(document.querySelector('.pv')||{}).innerText||'';const m=t.match(/연봉 여유 (-?[\d.]+)억 →/);UI.leaveTable&&UI.leaveTable();UI.closeModal();F.mine=null;return {t:m&&+m[1],all:all*0.0005,own:own*0.0005};});
    r.skip?ok('겨울 FA 없음 — 건너뜀'):(r.t!=null&&Math.abs(r.t-r.own)<0.06&&Math.abs(r.own-r.all)>0.1?ok(`재입찰 화면 연봉 여유 ${r.t}억 = 자기 예약 뺀 여유 ${r.own.toFixed(2)}억(전체 ${r.all.toFixed(2)}억)`):bad('재입찰 여유 '+JSON.stringify(r)));}
  // 3. 소스: 마지막 주 후보 없으면 개막 노랑 · 단기 보강이면 30세 이하 노랑 · 현금 승인 뒤 후보 · 4주차 트레이드 1순위 · 보강 순위 해외 30세 이하
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/mkgo\$\{wd&&!wdN\?' sub':''\}/.test(html),b2=/단기 · \$\{esc\(r1\[1\]\.name\)\}<\/button><button class="primary" onclick="UI\.closeModal\(\);UI\.openPlayer\(\$\{alt\.id\}\)"/.test(html),c2=/UI\.cashGo\(\$\{cx\.p\.id\},\$\{cx\.nw\|\|0\},\$\{cx\.nx\|\|0\}\)">승인 /.test(html),d2=/k:'trd1',ic:'🔁',tag:'트레이드 1순위 · 개막 전까지'/.test(html),e2=/x\.src==='os'&&x\.p\.age<=30/.test(html);a&&b2&&c2&&d2&&e2?ok('마지막 주 개막 노랑 · 단기 보강이면 젊은 후보 노랑 · 「승인 1번 + ○○」 · 트레이드 1순위 카드 · 보강 순위 해외 30세 이하'):bad('소스 '+JSON.stringify({a,b2,c2,d2,e2}));}
  // 4. 진단 단추 줄은 단추 둘(반폭 겹침 없음)
  {const r=await p.evaluate(()=>{UI.diagView();const bs=[...document.querySelectorAll('#modal .grgo button')];const R=bs.map(b=>b.getBoundingClientRect());let ov=false;for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){if(R[i].left<R[j].right-1&&R[j].left<R[i].right-1&&R[i].top<R[j].bottom-1&&R[j].top<R[i].bottom-1)ov=true;}const t=bs.map(b=>b.innerText);UI.closeModal();return {n:bs.length,ov,t};});
    r.n===2&&!r.ov?ok(`진단 단추 줄 「${r.t.join(' │ ')}」 겹침 없음`):bad('진단 단추 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v231 실패 ${fails}`:'v231 통과');process.exit(fails?1:0);})();
