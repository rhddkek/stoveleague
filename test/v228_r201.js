// v228 (R201): 겨울 노랑 = 마감까지 이기는 길 — 역전 입찰 = 이번 주 마감(노랑 「하나씩 처리」 · 첫 장) · 「경쟁 넘는 조건」이 전환 · 승인까지 한 번에 · 노랑이 조건을 낮추지 않음(「이 조건」) · 보낼 수 없으면 경쟁 판정 안 함 · 진단 후보 없음 = 그 주 미리 잼 · 현금 → 영입 예산 · 나이 가산(재건 32세 이상 −2) · 제안서 뒤 하나씩 처리 이어 감
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
const YF=`const yb=b=>{if(!b.offsetParent)return false;const r=b.getBoundingClientRect();if(r.height<=0)return false;const m=getComputedStyle(b).backgroundColor.match(/[\\d.]+/g);if(!(m&&+m[0]>200&&+m[1]>150&&+m[2]<120&&(m[3]==null||+m[3]>0.5)))return false;const top=document.elementFromPoint(r.left+r.width/2,Math.min(r.top+r.height/2,843));return !!(top&&(top===b||b.contains(top)));};`;
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.setTab('home');});await p.waitForTimeout(500);await p.evaluate(()=>UI.closeModal());
  const yl=()=>p.evaluate(YF+`[...document.querySelectorAll('button')].filter(yb).map(b=>b.innerText.replace(/\\s+/g,' ').trim())`);
  // 0. 나이 가산
  {const r=await p.evaluate(()=>({a33:SL.ageBias({age:33}),a30:SL.ageBias({age:30}),a24:SL.ageBias({age:24}),plan:!!SL.planOf(),st:SL.shortTerm({age:33,teamId:null})}));
    r.plan&&r.a33===-2&&r.a30===-0.6&&r.a24===0.6&&r.st?ok(`재건 계약 중 나이 가산 33세 ${r.a33} · 30세 ${r.a30} · 24세 +${r.a24} · 33세 FA 「단기 보강」`):bad('나이 가산 '+JSON.stringify(r));}
  // 1. 역전 입찰 = 이번 주 마감 → 노랑 「하나씩 처리」 · 하나씩 처리 첫 장
  const fid=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();ut.lastRank=Math.min(ut.lastRank||9,3);   /* v255: 시드에 따라 꼴찌면 FA 대부분이 문턱(우승 원함)에 걸림 — 검사는 문턱 밖 FA로 */const ids=Object.keys((S.faM&&S.faM.m)||{}).map(Number).filter(id=>S.players[id]&&S.players[id].teamId==null&&!SL.fgnBlock(ut,S.players[id],SL.playerDemand(S.players[id],ut))&&SL.faPref(S.players[id])!=='win'&&!SL.faGate(S.players[id],ut));ids.sort((a,b)=>SL.isFgn(S.players[a])-SL.isFgn(S.players[b]));if(!ids.length){const q=Object.keys(S.faM.m).map(Number).map(id=>S.players[id]).find(x=>x&&x.teamId==null&&SL.faPref(x)==='money');if(q){q.nat='KR';q.hist=[];return q.id;}}return ids[0]||null;});   /* v255: 시드에 따라 조건 우선 한국 FA가 없으면 조건 우선 외국 FA를 한국 선수로 바꿔 씀(검사용) */   /* v255: 우승 원함 · 문턱에 걸린 선수는 돈으로 못 넘음(다음 후보가 노랑) — 시드에 따라 첫 FA가 그런 선수면 검사 대상이 아님 */
  if(!fid)bad('겨울 FA 없음');else{
    const r=await p.evaluate(id=>{const S=SL.state();const ut=SL.userTeam();const F=S.faM.m[id];const o=SL.krTeams().find(t=>!t.isUser);F.mine={team:ut.id,sal:F.ask.sal,yrs:F.ask.yrs,bonus:F.ask.bonus};F.bids=[{team:o.id,sal:Math.round(F.ask.sal*1.3/10)*10,yrs:F.ask.yrs,bonus:Math.round(F.ask.bonus*1.3/100)*100,w:S.week}];F.dec=S.week;
        const n=UI.bidLostN(),m=UI.wMustN();const first=UI.todoItems()[0];UI.setTab('home');return {n,m,k:first&&first.k,tag:first&&first.tag,t:first&&first.title};},fid);
    await p.waitForTimeout(300);const y=await yl();
    r.n===1&&r.m>=1&&r.k==='bidl'+fid&&y.some(t=>/하나씩/.test(t))&&!y.some(t=>/^다음 주/.test(t))?ok(`역전 입찰 → 이번 주 마감 ${r.m} · 첫 장 「${r.t}」(${r.tag}) · 노랑 「${y.join(' | ')}」`):bad('역전 입찰 '+JSON.stringify({r,y}));
    // 2. 「경쟁 넘는 조건」 + 연봉 여유 부족 → 한 단추로 전환 · 승인까지 · 누르면 102 : 100 · 노랑이 조건을 낮추지 않음
    const r2=await p.evaluate(id=>{const S=SL.state();const F=S.faM.m[id];F.mine=null;const B=S.budget;const I=SL.budgetInfo(id);B.wage=I.pay+Math.round(F.ask.sal*1.02/10)*10;S.userTeam=S.userTeam;UI.openTable(id);return {wl:SL.budgetInfo(id).wageLeft,ask:F.ask.sal};},fid);
    await p.waitForTimeout(300);
    const y1=await yl();const t1=await p.evaluate(()=>document.querySelector('.pv')?document.querySelector('.pv').innerText:'');
    const cmp=y1.find(t=>/경쟁 넘는 조건/.test(t));
    if(!cmp)bad('경쟁 넘는 조건 노랑 없음 '+JSON.stringify(y1));else{
      const one=/^(예산 전환|구단주 승인) \d+번 · 경쟁 넘는 조건 · (예상 )?10[0-9] : 100$/.test(cmp)||/^경쟁 넘는 조건 · 연봉/.test(cmp);
      await p.evaluate(YF+`(()=>{const bs=[...document.querySelectorAll('button')].filter(yb);bs[bs.length-1].click();})()`);await p.waitForTimeout(300);
      const y2=await yl();const t2=await p.evaluate(()=>document.querySelector('.pv').innerText);
      const lead=/경쟁보다 앞섬 \(10[0-9]:100\)/.test(t2);const lower=y2.some(t=>/요구대로/.test(t));
      one&&lead&&!lower&&!/보낼 수 없음/.test(t2)?ok(`「${cmp}」 한 번 → 「② 경쟁보다 앞섬」 · 노랑 「${y2.join(' | ')}」(요구대로로 낮추지 않음)`):bad('경쟁 넘는 조건 '+JSON.stringify({cmp,y2,lead,lower,t2:t2.slice(0,500)}));}
    // 3. 제안이 요구 이상인데 연봉 여유만 모자라면 노랑 = 「… · 이 조건」 · 경쟁 판정 줄은 「보낼 수 없어 판정 안 함」
    const r3=await p.evaluate(id=>{const S=SL.state();const F=S.faM.m[id];F.bids=[];const I=SL.budgetInfo(id);S.budget.wage=I.pay+Math.round(F.ask.sal*0.9/10)*10;UI.setF('years',F.ask.yrs);UI.setF('bonus',F.ask.bonus);UI.setF('salary',Math.round(F.ask.sal*1.05/10)*10);return 1;},fid);
    await p.waitForTimeout(250);const y3=await yl();const t3=await p.evaluate(()=>document.querySelector('.pv').innerText);
    y3.some(t=>/· 이 조건$/.test(t))&&!y3.some(t=>/요구대로/.test(t))?ok(`요구 이상 제안 + 여유 부족 → 노랑 「${y3.find(t=>/이 조건/.test(t))}」`):bad('이 조건 '+JSON.stringify({y3}));
    const r4=await p.evaluate(id=>{const S=SL.state();const F=S.faM.m[id];const o=SL.krTeams().find(t=>!t.isUser);F.bids=[{team:o.id,sal:Math.round(F.ask.sal*0.8/10)*10,yrs:F.ask.yrs,bonus:0,w:S.week}];UI.setF('salary',Math.round(F.ask.sal*1.06/10)*10);return document.querySelector('.pv').innerText;},fid);
    await p.waitForTimeout(250);const t4=await p.evaluate(()=>document.querySelector('.pv').innerText);
    /보낼 수 없어 판정 안 함/.test(t4)&&!/경쟁보다 앞섬/.test(t4)?ok('보낼 수 없는 조건 → 「② 보낼 수 없어 판정 안 함」(✓ 앞섬과 같이 뜨지 않음)'):bad('판정 안 함 '+t4.slice(0,400));
    await p.evaluate(()=>{UI.leaveTable&&UI.leaveTable();UI.closeModal();UI.setTab('home');});}
  // 4. 진단 후보 없음 = 그 주 미리 잼 · 진단 창 노랑과 같음
  {const r=await p.evaluate(()=>{const n=UI.diagNone();UI.diagView();const m=document.querySelector('#modal');const txt=m?m.innerText:'';UI.closeModal();return {n,none:/살 수 있는 보강 없음|젊은 후보 없음 · 닫기/.test(txt)};});   /* v240 (R213): 재건 중 「젊은 후보 없음 · 닫기」도 후보 없음 */
    r.n===r.none?ok(`진단 미리 잼 「후보 없음 ${r.n}」 = 진단 창 「${r.none?'살 수 있는 보강 없음':'후보 있음'}」`):bad('진단 '+JSON.stringify(r));}
  // 5. 현금 → 영입 예산(구단주 승인)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const B=S.budget;const sv={c:ut.cash,x:B.xfer,u:B.used,k:B.cash};ut.cash=Math.max(ut.cash,B.wage*4+SL.bsUnit().x*4);B.xfer=B.used||0;const I0=SL.budgetInfo();UI.diagView();const m=document.querySelector('#modal');const has=m&&/현금 → 영입 예산/.test(m.innerText);UI.cashX();const I1=SL.budgetInfo();UI.closeModal();const d=I1.xferLeft-I0.xferLeft;ut.cash=sv.c;B.xfer=sv.x;B.used=sv.u;B.cash=sv.k;return {has,d,u:SL.bsUnit().x};});
    r.has&&r.d===r.u?ok(`진단 「현금 → 영입 예산」 → 승인 1번 · 영입 예산 +${r.d}`):bad('현금 → 영입 '+JSON.stringify(r));}
  // 6. 제안서에 답한 뒤 하나씩 처리 이어 감 · 노랑 보강 후보 「단기 보강」
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/UI\.back\(\);UI\.taskNext\(\)">다음 할 일 ▶/.test(html),b2=/\$\{st\?' · 단기 보강':''\}/.test(html);a&&b2?ok('제안서 뒤 「다음 할 일 ▶」 · 보강 줄 「단기 보강」'):bad('소스 '+JSON.stringify({a,b2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v228 실패 ${fails}`:'v228 통과');process.exit(fails?1:0);})();
