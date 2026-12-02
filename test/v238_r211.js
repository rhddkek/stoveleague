// v238 (R211): 언더독 두 단계(한 방 = 소식 · 큰 컷 / 출루 = 알림 · 결산 숫자) · 장비 능력 밖 안타 = 「장비 효과 밖」(막힘 아님) · 언더독 타석 한 번에 단추 하나 · 재건 중 단기 보강은 노랑 아님(보강 카드 「젊은 후보 없음 · 넘기기」 · 진단 · 트레이드 카드 「다른 후보 ›」) · 이적 제안 「영입 예산 n시즌치」 · 남는 현금 할 일
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});await p.waitForTimeout(300);
  // 1. 두 단계: 볼넷 · 안타만인 경기 = 기록만(소식 없음 · 큰 컷 대상 아님) / 장타가 있으면 소식
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const opp=SL.krTeams().find(t=>!t.isUser);const P=S.players[opp.rotation[0]];const B=S.players[ut.lineup[1]];for(const k in P.attrs)P.attrs[k]=Math.max(P.attrs[k],88);for(const k in B.attrs)B.attrs[k]=Math.min(B.attrs[k],52);
      const ck=Object.keys(SL.EQUIP).find(k=>SL.EQUIP[k].fx.contact>0),ek=Object.keys(SL.EQUIP).find(k=>SL.EQUIP[k].fx.eye>0);B.eq=[ck,ek];const nw0=S.news.length;const n0=(S.ud||[]).length;
      const mk=log=>({done:true,home:ut.id,away:opp.id,score:[2,1],box:{},log,lineup:[opp.lineup,ut.lineup],pitcher:[P.id,P.id]});
      const r1=SL.eqUnderGame(mk([{half:1,inn:2,pid:B.id,pit:P.id,sc0:[0,0],type:'walk',text:`${B.name}, 볼넷`},{half:1,inn:4,pid:B.id,pit:P.id,sc0:[0,0],type:'1b',text:`${B.name}, 좌전 안타`}]));const nw1=S.news.length;const U1=(S.ud||[]).slice(0,2);
      const r2=SL.eqUnderGame(mk([{half:1,inn:5,pid:B.id,pit:P.id,sc0:[0,0],type:'2b',text:`${B.name}, 2루타`}]));const nw2=S.news.length;
      return {n1:(S.ud||[]).length-n0,big1:r1&&r1.big,seen1:U1.every(x=>x.seen),news1:nw1-nw0,big2:r2&&r2.big,news2:nw2-nw1,k2:r2&&r2.k};});
    r.n1===3&&!r.big1&&r.seen1&&r.news1===0&&r.big2&&r.news2===1?ok(`출루 2번 = 기록만(소식 0 · 큰 컷 대상 아님) · 「${r.k2}」 = 한 방(소식 1)`):bad('두 단계 '+JSON.stringify(r));}
  // 2. 소스: 장비 효과 밖 · 한 번에 단추 하나 · 재건 단기 보강 규칙 · 이적 제안 시즌치 · 남는 현금
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');
    const a=/· 장비 효과 밖`/.test(html)&&/언더독 한 방':'언더독 출루'/.test(html),b2=/let un0=udNow\(lg,my\);if\(!un0\)\{let guard=0;/.test(html),c2=/function stReb\(p\)/.test(html)&&/:r1&&stReb\(r1\[1\]\)\?/.test(html)&&/:trb&&stReb\(trb\.p\)\?/.test(html)&&/go\('primary','다른 후보 ›',`UI\.diagView\(\)`\)/.test(html)&&/sbtn:st\?'젊은 후보 없음 · 넘기기'/.test(html),d2=/우리 영입 예산 \$\{\(o\.fee\/B\.xfer\)\.toFixed\(1\)\}시즌치/.test(html),e2=/k:'cash',ic:'💰',tag:'남는 현금 · 개막 전까지'/.test(html);
    a&&b2&&c2&&d2&&e2?ok('장비 효과 밖 · 한 방/출루 알림 · 언더독 타석 단추 하나 · 재건 단기 보강 규칙 · 이적료 시즌치 · 남는 현금 할 일'):bad('소스 '+JSON.stringify({a,b2,c2,d2,e2}));}
  // 3. 재건 중 겨울: 다른 구단 33세 선수 카드 노랑 = 「다른 후보 ›」
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const t=SL.krTeams().find(x=>!x.isUser);const q=t.roster.map(id=>S.players[id]).find(x=>x&&!SL.isFgn(x));const a0=q.age,y0=q.contract&&q.contract.years;q.age=33;if(q.contract)q.contract.years=1;UI.openPlayer(q.id);const prim=[...document.querySelectorAll('#modal button.primary')].map(x=>x.innerText.trim());UI.closeModal();q.age=a0;if(q.contract)q.contract.years=y0;return {plan:!!SL.planOf(),prim};});
    !r.plan?ok('재건 계약 없음 — 건너뜀'):(r.prim.includes('다른 후보 ›')?ok(`재건 겨울 · 33세 1년 계약 다른 구단 선수 카드 노랑 「다른 후보 ›」`):bad('카드 노랑 '+JSON.stringify(r)));}
  // 4. 남는 현금: 현금이 많으면 겨울 할 일 「현금 n억 · 쓸 곳」 → 투자 화면 보면 사라짐
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const c0=ut.cash;ut.cash=5000000;S.invSeen=null;const has=UI.todoItems().some(x=>x.k==='cash');UI.go('club','inv');const after=UI.todoItems().some(x=>x.k==='cash');ut.cash=c0;UI.go('home');return {has,after,wk:S.week};});
    r.has&&!r.after?ok('남는 현금 할 일 → 투자 화면을 보면 그 겨울엔 사라짐'):bad('남는 현금 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v238 실패 ${fails}`:'v238 통과');process.exit(fails?1:0);})();
