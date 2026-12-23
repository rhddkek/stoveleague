// v211 (R184): 시즌 길에 재건 과제 — 훈련 추천(약한 능력 집중 · 추천대로) · 성장 이유(「직접」 먼저 · 나쁜 이유 빠짐) · 다음 목표 줄 재건 과제(관찰 · 장비 · 원석 · 훈련) · 시즌 중 드래프트 후보 카드 · 배치하면 할 일에서 빠짐 · 주간 성장 「마지막 기록」
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 훈련 화면: 「추천 훈련 n명」 카드 n = 25세 이하 균형 선수 · 줄마다 「추천 ○○」 = 가장 약한 능력 · 성장 배율 = 집중 몫 0.4 ÷ 균형 몫
  {const r=await p.evaluate(()=>{UI.go('dev','train');const S=SL.state();const ut=SL.userTeam();const box=document.querySelector('.trrecb');const n=ut.roster.concat(ut.dev).map(id=>S.players[id]).filter(q=>q&&q.age<=25&&(q.focus||'balance')==='balance'&&SL.focusBest(q)).length;
      const tags=document.querySelectorAll('small.trrec').length;const ex=ut.roster.map(id=>S.players[id]).find(q=>q&&q.age<=25&&SL.isPitcher(q));const R=UI.recFocusOf(ex.id);const ks=Object.keys(SL.FOCUS_PIT).filter(k=>k!=='balance');const low=ks.reduce((a,k)=>SL.focusE(ex,k,ut,null)>SL.focusE(ex,a,ut,null)?k:a,ks[0]);const fb=SL.focusBest(ex);
      return {t:box&&box.innerText.replace(/\s+/g,' '),n,tags,k:R&&R.k,low:fb?low:null,mult:R&&R.mult,want:fb?Math.round(fb.r*(1+SL.GROW_FX.plan)*100)/100:null};});
    new RegExp(`추천 훈련 ${r.n}명`).test(r.t||'')&&r.tags>0&&r.k===r.low&&r.mult===r.want&&/종합 성장 ×[\d.]+/.test(r.t)?ok(`「${r.t}」 · 줄 ${r.tags}개 · 투수 추천 = 종합 가장 많이 오르는 능력(${r.k}) · ×${r.mult} (v233)`):bad('훈련 추천 '+JSON.stringify(r));}
  // 2. 「추천대로」 → 추천 대상 모두 그 능력 집중 · 카드 사라짐
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const L=ut.roster.concat(ut.dev).map(id=>S.players[id]).filter(q=>q&&q.age<=25&&(q.focus||'balance')==='balance').map(q=>({id:q.id,k:UI.recFocusOf(q.id)&&UI.recFocusOf(q.id).k})).filter(x=>x.k);
      UI.trainRecAll();const all=L.every(x=>S.players[x.id].focus===x.k);return {n:L.length,all,box:!!document.querySelector('.trrecb')};});
    r.n>0&&r.all&&!r.box?ok(`추천대로 ${r.n}명 → 모두 약한 능력 집중 · 추천 카드 사라짐`):bad('추천대로 '+JSON.stringify(r));}
  // 3. 성장 이유: 8주 뒤 집중 훈련한 선수 「○○ 집중 훈련」(직접) · 나쁜 이유(피로 · 부족 · 과도 · 벤치) 없음 · 카드에 「직접」이 맨 앞
  {const r=await p.evaluate(()=>{for(let i=0;i<8;i++){UI.autoDays(7);UI.closeModal();}const S=SL.state();const ut=SL.userTeam();const ps=ut.roster.concat(ut.dev).map(id=>S.players[id]).filter(Boolean);
      const W=ps.map(q=>({q,w:SL.growWhy(q,S.season)}));const badW=W.flatMap(x=>x.w).filter(x=>/피로|부족|과도|벤치|감소/.test(x.t)||x.v<0.1).map(x=>x.t);const d=W.filter(x=>x.w.some(y=>y.bulk&&/집중 훈련/.test(y.t)));   /* v212: 일괄 「추천대로」는 「직접」이 아니라 「일괄」 */
      const q=d.sort((a,b)=>SL.calcOvr(b.q)-SL.calcOvr(a.q))[0];if(!q)return {n:0,badW};UI.openPlayer(q.q.id);const g=document.querySelector('#modal .gwhy');const t=g&&g.innerText;UI.closeModal();return {n:d.length,badW,t,name:q.q.name};});
    r.n>0&&!r.badW.length&&/집중 훈련\s*일괄/.test(r.t||'')&&!/직접/.test(r.t||'')?ok(`집중 훈련 성장 ${r.n}명 · 나쁜 이유 0 · ${r.name} 카드 「${r.t}」`):bad('성장 이유 '+JSON.stringify(r));}
  // 4. 다음 목표 줄: 재건 과제 하나(관찰 · 장비 · 원석 · 훈련 중) · 단추 = 테두리 · 한 경기 결과 창에도
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();for(const id of ut.roster){const q=S.players[id];if(q&&q.age<=25)q.focus='balance';}const H=UI.hooksOf();const x=H.find(h=>/^(이번 주 숙제 · )?(드래프트 후보 · 관찰|장비 · |원석 · |훈련 · |멘토 · |2군 집중 · |콜업 · )/.test(h.t));   /* v263: 숙제 종류 첫 순서가 시즌마다 달라짐 — 어느 종류든 하나 */
      UI.autoDays(1);const m=document.querySelector('#modal .hooks');const bt=m?[...m.querySelectorAll('button')].map(e=>({t:e.textContent,p:e.classList.contains('primary')})):[];UI.closeModal();return {x,n:H.length,bt,in:!!m&&!!x&&m.innerText.includes(x.t.split(' · ')[0])};});
    r.x&&r.x.b&&r.n<=3&&r.bt.every(e=>!e.p)?ok(`다음 목표 「${r.x.t}」 [${r.x.b}] · 결과 창 단추 ${r.bt.map(e=>e.t).join(' ')} (노랑 없음)`):bad('재건 과제 '+JSON.stringify(r));}
  // 5. 시즌 중 드래프트 후보: 카드 「지명 예상 · 평가」 + 관찰 단추(지명 단추 없음) · 관찰 누르면 관찰 목록에 · 「보석?」 누르면 뜻
  {const r=await p.evaluate(()=>{const S=SL.state();let g=0;while(S.phase==='season'&&!(S.dclass&&S.dclass.s===S.season)&&g++<40){UI.autoDays(7);UI.closeModal();}if(!S.dclass||S.dclass.s!==S.season)return {skip:true};
      const q=S.players[S.dclass.ids[0]];UI.openPlayer(q.id);const m=document.querySelector('#modal');const t=m.innerText;const bt=[...m.querySelectorAll('button')].map(e=>e.textContent.trim());const w=bt.find(x=>/관찰/.test(x));
      const wb=[...m.querySelectorAll('button')].find(e=>/☆ 관찰/.test(e.textContent));wb&&wb.click();const W=(S.draftWatch||[]).includes(q.id);UI.closeModal();
      const h=S.dclass.ids.map(id=>S.players[id]).find(z=>z.scout&&z.scout.conf<SL.GEM_FX.conf);let tip='';if(h){const c0=SL.consOf(h);const sv=JSON.stringify(h.scout);h.scout.est=c0+SL.GEM_FX.gap+3;UI.gemWhy(h.id);tip=(document.getElementById('toast')||{}).textContent||'';h.scout=JSON.parse(sv);}
      return {pred:/지명 예상/.test(t),eval:/평가/.test(t),w,pick:bt.some(x=>/^지명/.test(x)),W,tip};});
    r.skip?ok('드래프트 후보 공개 전 — 건너뜀'):(r.pred&&r.eval&&r.w&&!r.pick&&r.W&&/우리 \S+ · 남 \S+ · 확신 \d+%/.test(r.tip)?ok(`시즌 중 후보 카드: 지명 예상 · 평가 · [${r.w}] → 관찰 목록 · 「보석?」 → 「${r.tip}」`):bad('후보 카드 '+JSON.stringify(r)));}
  // 6. 배치: 영입 완료 할 일 → 고른 역할(벤치)로 배치하면 할 일에서 빠짐(다음 주에 같은 「배치」 없음)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const id=ut.roster.find(x=>{const q=S.players[x];if(!q||ut.lineup.includes(x)||ut.rotation.includes(x)||ut.bullpen.includes(x))return false;const pl=SL.placePlan(x);return pl&&!pl.none&&!pl.done;});if(id==null)return {skip:true};
      S.signQ=(S.signQ||[]).filter(x=>x.pid!==id);S.signQ.push({pid:id,c:S.clock,sal:0,yrs:1,cash1:ut.cash});const a=UI.placeTodoIds().includes(id);UI.placeRole(id,SL.isPitcher(S.players[id])?'pen':'bench');const b2=UI.placeTodoIds().includes(id);UI.closeModal();return {a,b:b2};});
    r.skip?ok('배치 제안 있는 벤치 선수 없음 — 건너뜀'):(r.a&&!r.b?ok('영입 완료 할 일 → 벤치 배치 → 할 일에서 빠짐'):bad('배치 '+JSON.stringify(r)));}
  // 7. 주간 성장 머리: 마지막 기록이 일주일 넘게 지났으면 「마지막 기록」
  {const r=await p.evaluate(()=>{const S=SL.state();UI.go('dev','grow');const t0=(document.querySelector('.content .pgh')||{}).textContent||'';const d0=S.day;S.day+=12;UI.render();const t1=(document.querySelector('.content .pgh')||{}).textContent||'';S.day=d0;UI.render();return {t0,t1};});
    /주간 성장/.test(r.t0)&&!/마지막 기록/.test(r.t0)&&/마지막 기록/.test(r.t1)?ok(`주간 성장 「${r.t0.trim()}」 → 12일 뒤 「${r.t1.trim()}」`):bad('주간 성장 머리 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v211 실패 ${fails}`:'v211 통과');process.exit(fails?1:0);})();
