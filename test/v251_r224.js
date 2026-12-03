// v251 (R224 — 광우: 「압도적인 돈엔 장사 없음 · 충성심 높은 선수는 어느 정도 돈 차이면 남음」 · 「트레이드에 신인 지명권」)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 원소속 충성: 프랜차이즈 9시즌 선수 — 원소속 제시에 +f · 다른 구단이 (1+f)배 넘게 주면 떠남
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const o=SL.krTeams().find(t=>!t.isUser);const q=o.roster.map(id=>S.players[id]).filter(x=>!SL.isFgn(x)).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];
      const keep={team:q.teamId,hist:q.hist,fr:q.fr,org:q.faOrg};q.hist=(q.hist||[]).concat([1,2,3,4,5,6,7,8,9].map(i=>({s:-i,team:o.id,st:{}})));q.fr={s:0,team:o.id,n:9};SL.removeFromTeam?0:0;o.roster=o.roster.filter(id=>id!==q.id);q.teamId=null;q.faOrg=o.id;
      S.faM=S.faM||{s:S.season,m:{}};S.faM.m[q.id]={ask:{sal:10000,yrs:3,bonus:10000,tot:40000},bids:[],dec:3,mine:null};
      const L=SL.faLoyal(q);const other=SL.krTeams().find(t=>!t.isUser&&t.id!==o.id);const base={sal:10000,yrs:3,bonus:10000};
      const so=SL.faScore(q,Object.assign({team:o.id},base));const s1=SL.faScore(q,Object.assign({team:other.id},base));const big=1+L.f+0.1;const s2=SL.faScore(q,{team:other.id,sal:Math.round(10000*big),yrs:3,bonus:Math.round(10000*big)});
      const gate=(()=>{const k=o.lastRank;o.lastRank=10;const g=SL.faGate(q,o);o.lastRank=k;return g;})();const line=UI.faPrefOf?UI.faPrefOf(q):null;
      delete S.faM.m[q.id];q.teamId=keep.team;o.roster.push(q.id);q.hist=keep.hist;q.fr=keep.fr;q.faOrg=keep.org;return {L,so,s1,s2,gate,pref:SL.faPref(q)};});
    const win=r.pref==='win';r.L&&r.L.fr&&r.L.n>=9&&Math.abs(r.so/r.s1-(1+r.L.f))<0.01&&(win||r.s2>r.so)&&!r.gate?ok(`충성 ${r.L.kind} · ${r.L.n}시즌 · 프랜차이즈 · +${Math.round(r.L.f*100)}% · 원소속 ${Math.round(r.so)} vs 같은 돈 ${Math.round(r.s1)} · (1+f+0.1)배 제시 ${Math.round(r.s2)}${win?'(우승 원함 상한)':' → 떠남'} · 원소속 문턱 없음`):bad('충성 '+JSON.stringify(r));}
  // 2. 압도적인 돈: 부자 구단 거액 제시(요구 ×1.3 ~ 1.5 · 계약금 ×1.6) — 원소속은 거액 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const ps=Object.values(S.players).filter(q=>!q.retired&&q.teamId!=null&&!SL.isFgn(q)&&SL.faStar(q));const rich=SL.krTeams().filter(t=>!t.isUser&&SL.wealthOf(t)===3);const F={ask:{sal:20000,yrs:4,bonus:20000}};let hit=null,n=0;
      for(const q of ps.slice(0,40)){const tid=q.teamId;q.teamId=null;for(const t of rich){const keep=t.cash;t.cash=1e9;const bg=SL.faBigOf(q,t,F);t.cash=keep;n++;if(bg&&!hit)hit={q:q.name,t:t.name,k:bg.sal/20000,b:bg.bonus/20000};}q.teamId=tid;}return {hit,n,rich:rich.length};});
    r.hit&&r.hit.k>=1.3&&r.hit.k<=1.5&&Math.abs(r.hit.b-1.6)<0.01?ok(`거액 제시 · ${r.hit.t} → ${r.hit.q} 연봉 ×${r.hit.k.toFixed(2)} · 계약금 ×1.6 (부자 ${r.rich}구단 · ${r.n}쌍 중)`):bad('거액 '+JSON.stringify(r));}
  // 3. 소식 · 화면 문구(소스)
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');/시즌 떠남 → /.test(html)&&/두고 남음/.test(html)&&/FA 선언 · /.test(html)&&/넘게 더 주면 떠남/.test(html)?ok('소식 「○○ · 대구 9시즌 떠남 → 인천 · 거액 · 원소속 제시」 · 「잔류 · ○○ n억 두고 남음 · 프랜차이즈」 · 「FA 선언」 · 카드 「n% 넘게 더 주면 떠남」'):bad('문구');}
  // 4. 지명권: 우리 6장(2드래프트 × 1 ~ 3라운드) · 1라운드 > 2라운드 · 트레이드에 넣으면 가치에 더해짐 · 성사 뒤 소유 이동
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const L=SL.pickList(ut.id);const t=SL.krTeams().find(x=>!x.isUser);const tl=SL.pickList(t.id);
      const v1=SL.pickVal(L.find(k=>SL.pickParse(k).r===1),t),v2=SL.pickVal(L.find(k=>SL.pickParse(k).r===2),t);
      const give=[ut.roster.map(id=>S.players[id]).filter(q=>!ut.lineup.includes(q.id)&&!ut.rotation.includes(q.id)&&!SL.isFgn(q)).sort((a,b)=>SL.calcValue(a)-SL.calcValue(b))[3].id];
      const get=[t.roster.map(id=>S.players[id]).filter(q=>!SL.isFgn(q)).sort((a,b)=>SL.calcValue(a)-SL.calcValue(b))[2].id];
      const e0=SL.tradeEval(t.id,give,get,0);const k1=L.find(k=>SL.pickParse(k).r===1);const e1=SL.tradeEval(t.id,give,get,0,{give:[k1],get:[]});
      const kT=tl.find(k=>SL.pickParse(k).r===2);const e2=SL.tradeEval(t.id,give,[],0,{give:[],get:[kT]});
      let moved=null;if(e1.ok){S.market.attempts={};const res=SL.tradePropose(t.id,give,get,0,{give:[k1],get:[]});moved={ok:res.ok,owner:SL.pickOwner(k1)===t.id,mine:SL.pickList(ut.id).length,theirs:SL.pickList(t.id).length,msg:res.msg};}
      return {n:L.length,tn:tl.length,v1,v2,g0:Math.round(e0.vGet),g1:Math.round(e1.vGet),ok1:e1.ok,e2:Math.round(e2.vGive),moved};});
    r.n===6&&r.tn===6&&r.v1>r.v2&&r.g1-r.g0===r.v1&&r.e2>0&&(!r.moved||(r.moved.ok&&r.moved.owner&&r.moved.mine===5&&r.moved.theirs===7))?ok(`지명권 우리 ${r.n} · 상대 ${r.tn} · 1R ${r.v1} > 2R ${r.v2} · 넣으면 받는 가치 ${r.g0} → ${r.g1}${r.moved?` · 성사 「${r.moved.msg}」 · 우리 ${r.moved.mine}장 · 상대 ${r.moved.theirs}장`:''}`):bad('지명권 '+JSON.stringify(r));}
  // 5. 드래프트 순서: 받은 1라운드 지명권은 우리가 지명 · 보드 「○○에서 받은 지명권」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const t=SL.krTeams().find(x=>!x.isUser&&SL.pickOwner(SL.pickKey(SL.pickYear0(),1,x.id))===x.id);const k=SL.pickKey(SL.pickYear0(),1,t.id);S.pk=S.pk||{};S.pk[k]=ut.id;const y=SL.pickYear0();const exp=SL.pickList(ut.id).filter(x=>SL.pickParse(x).y===y&&SL.pickParse(x).r===1).length;
      for(let i=0;i<12&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const D=S.draftKR||S.draft;const n=D.n;const r1=D.order.slice(0,n).filter(id=>id===ut.id).length;const o=D.orig?D.orig.slice(0,n).filter(id=>id===t.id).length:0;const at=D.orig?D.orig.slice(0,n).indexOf(t.id):-1;return {y,s:D.s,r1,exp,o,slotMine:at>=0&&D.order[at]===ut.id,left:Object.keys(S.pk).filter(x=>SL.pickParse(x).y<=D.s).length};});
    r.r1===r.exp&&r.exp>=1&&r.o===1&&r.slotMine&&r.left===0?ok(`${2025+r.s} 드래프트 1라운드 우리 ${r.r1}번 지명(가진 지명권 ${r.exp}장 · 받은 자리에서 우리가 지명) · 원래 구단 기록 · 지난 지명권 기록 정리`):bad('드래프트 순서 '+JSON.stringify(r));}
  // 6. 트레이드 화면: 「＋ 지명권」 → 고르기 창 → 칸에 「2027 드래프트 1라운드」
  {await p.evaluate(()=>{UI.go('market','trade');});await p.waitForTimeout(200);const r=await p.evaluate(()=>{const has=[...document.querySelectorAll('.sl.e')].map(x=>x.textContent.trim());const b=[...document.querySelectorAll('.sl.e')].find(x=>/지명권/.test(x.textContent));if(b)b.click();const m=document.querySelector('#modal');const rows=m?[...m.querySelectorAll('.prow')].map(x=>x.innerText.replace(/\s+/g,' ').slice(0,60)):[];const first=m&&m.querySelector('.prow');if(first)first.click();const slot=[...document.querySelectorAll('.sl.pk')].map(x=>x.innerText.replace(/\s+/g,' '));return {has,rows:rows.slice(0,3),slot};});
    r.has.some(x=>/지명권/.test(x))&&r.rows.length&&r.slot.length&&/드래프트 \dR?라운드|드래프트 \d라운드/.test(r.slot[0])?ok(`트레이드 「＋ 지명권」 → ${r.rows[0]} → 칸 「${r.slot[0]}」`):bad('트레이드 화면 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v251 실패 ${fails}`:'v251 통과');process.exit(fails?1:0);})();
