// v210 (R183): 보강 = 주전 · 돈 = 선수 — 전력 진단 · 보강 계획 후보는 들어오면 단위가 +0.5 이상 오르는 선수만(SL.unitGain) · 스폰서 단계 = 연봉 여유 +1묶음 · 반짝 광고 = 연봉 여유도 · 약팀이 닿는 광고(전반기 예상보다 위 · 라이벌전 · 우리 지명 선수 첫 기록) · 돈 이름 「연봉 여유」 하나 · 샐러리캡 줄은 상한 가까울 때만
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(700);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. unitGain: 다른 구단 주전 외야수를 더하면 외야 값이 오르고 「주전」 · 우리 벤치급은 0 · 「벤치」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const o=SL.krTeams().filter(t=>!t.isUser).flatMap(t=>t.lineup.map(id=>S.players[id])).filter(q=>q&&['LF','CF','RF'].includes(q.pos)).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];
      const star=Object.assign(JSON.parse(JSON.stringify(o)),{id:o.id,teamId:null});const g1=SL.unitGain(ut,star);const weak=ut.roster.map(id=>S.players[id]).filter(q=>q&&!SL.isPitcher(q)&&!ut.lineup.includes(q.id)).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b))[0];const g0=weak?SL.unitGain(ut,Object.assign(JSON.parse(JSON.stringify(weak)),{id:900000+weak.id})):null;return {g1,g0};});
    r.g1&&r.g1.d>=0.5&&r.g1.role==='주전'&&r.g0&&r.g0.d===0&&r.g0.role==='벤치'?ok(`unitGain: 상대 주전 외야수 → ${r.g1.ko} ${r.g1.from} → ${r.g1.to} (+${r.g1.d}) · ${r.g1.role} ${r.g1.pos} / 벤치급 → +0 · 벤치`):bad('unitGain '+JSON.stringify(r).slice(0,300));}
  // 2. 겨울 전력 진단 · 보강 계획: 후보 줄은 모두 +0.5 이상(화면 수치 = unitGain) · 없으면 「FA로 오르는 선수 없음」
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<8&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();let k=0;while(S.week<2&&k++<3){SL.advanceWeek();}const ut=SL.userTeam();
      UI.diagView();const m=document.querySelector('#modal');const rows=[...m.querySelectorAll('.dg1 .r.c')].map(x=>x.innerText.replace(/\s+/g,' '));const gains=rows.map(t=>{const mm=t.match(/\(\+([\d.]+)\)/);return mm?+mm[1]:null;});const none=rows.filter(t=>/FA로 오르는 선수 없음/.test(t)).length;UI.closeModal();
      const W=SL.winterPlan();const C=W?W.weak.flatMap(k=>SL.planCands(k,3)).filter(x=>x.src==='fa'):[];return {rows:rows.length,gains:gains.filter(x=>x!=null),none,cand:C.map(x=>x.g&&x.g.d)};});
    await p.screenshot({path:'/tmp/v210_diag.png'});
    r.rows>0&&r.gains.every(x=>x>=0.5)&&r.cand.every(x=>x>=0.5)?ok(`전력 진단 후보 ${r.gains.length}명 모두 +0.5 이상(${r.gains.join(', ')||'-'}) · 없음 줄 ${r.none} · 보강 계획 FA 후보 ${r.cand.length}명 모두 +0.5 이상`):bad('진단 후보 '+JSON.stringify(r));}
  // 3. 스폰서 단계 = 연봉 여유: 전국이면 예산 +1묶음(실제 makeBudget) · 단계 칸 「연봉 여유 +」
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const p0=ut.pres;ut.pres=30;const a=SL.makeBudget().wage;ut.pres=45;const b2=SL.makeBudget().wage;ut.pres=p0;SL.makeBudget();UI.go('club','spon');const t=(document.querySelector('.spld')||{}).innerText||'';return {d:b2-a,U:SL.bsUnit().w,t:/연봉 여유 \+/.test(t)};});
    r.d===r.U&&r.t?ok(`스폰서 전국 → 연봉 여유 +${r.U}(예산 계산 그대로) · 단계 칸에 표시`):bad('스폰서 연봉 '+JSON.stringify(r));}
  // 4. 우리가 뽑은 선수 첫 1군 홈런 → 소식 「[첫 기록]」 · 반짝 광고(현금 + 연봉 여유)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&!SL.isPitcher(x));const keep={pid0:S.pid0,dft:q.dft,hist:q.hist,cur:JSON.stringify(q.cur),phase:S.phase,sf:S.sflash};
      S.phase='season';S.sflash=null;S.pid0=1;q.dft={team:ut.id,s:S.season,r:1,no:3};q.hist=[];q.cur=Object.assign(q.cur||{},{hr:1});const B=SL.budget();B.s=S.season;const w0=B.wage,c0=ut.cash;const x=SL.firstsGame({box:{[q.id]:{hr:1}}});
      const nw=S.news.find(n=>/^\[첫 기록\]/.test(n.text));const fl=(S.sflash&&S.sflash.got||[]).find(f=>f.k==='first');const out={x,nw:nw&&nw.text,amt:fl&&fl.amt,dw:B.wage-w0,dc:ut.cash-c0};
      S.pid0=keep.pid0;q.dft=keep.dft;q.hist=keep.hist;q.cur=JSON.parse(keep.cur);S.phase=keep.phase;S.sflash=keep.sf;return out;});
    r.x&&r.nw&&r.amt>0&&r.dw===r.amt&&r.dc===r.amt?ok(`첫 기록: 「${r.nw}」 · 반짝 광고 +${r.amt} = 현금 +${r.dc} · 연봉 여유 +${r.dw}`):bad('첫 기록 '+JSON.stringify(r));}
  // 5. 돈 이름: 이적 · 재정 · 장비 · 재계약 화면에 「연봉 한도」 「추가 연봉 한도」 없음
  {const r=await p.evaluate(()=>{const out=[];for(const [a,b2] of [['market','fa'],['market','renew'],['club','fin'],['dev','equip'],['home',null]]){b2?UI.go(a,b2):(UI.setTab(a),UI.render());const t=document.body.innerText;if(/추가 연봉 한도|연봉 한도/.test(t))out.push(a+'/'+b2);}return out;});
    r.length===0?ok('「연봉 한도」 · 「추가 연봉 한도」 0곳(이적 · 재계약 · 재정 · 장비 · 감독실) — 「연봉 여유」 하나'):bad('돈 이름 '+JSON.stringify(r));}
  // 6. 협상: 샐러리캡이 상한에서 멀면 접힌 한 줄(펼치면 수치)
  {const r=await p.evaluate(()=>{const S=SL.state();const fa=S.fa.map(id=>S.players[id]).filter(Boolean).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b))[0];if(!fa)return {skip:1};UI.openTable(fa.id);const d=document.querySelector('details.capd');const o={d:!!d,sum:d&&d.querySelector('summary').innerText,open:d&&d.open};UI.leaveTable&&UI.leaveTable();UI.closeModal();return o;});
    r.skip?ok('FA 없음 — 건너뜀'):(r.d&&/상한 안/.test(r.sum||'')&&!r.open?ok(`협상 샐러리캡 「${r.sum}」 접힘`):bad('샐러리캡 줄 '+JSON.stringify(r)));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v210 실패 ${fails}`:'v210 통과');process.exit(fails?1:0);})();
