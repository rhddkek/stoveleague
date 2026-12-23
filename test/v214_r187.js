// v214 (R187): 이번 주 숙제(한 번 보인 대상 4주 쉼 · 해내면 「숙제 완료 n/m」 · 결산 「숙제 n/m」) · FA 자격 줄(지금 FA · 재자격) · 보상 문구 · 협상 자리 줄 = 단위 전력 숫자 · 「마지막 기록」(겨울) · 소수 영수증 · 소속 없는 선수 모자 색
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 이번 주 숙제: 12주 동안 주마다 하나 · 같은 대상은 4주 안에 다시 안 나옴 · 제목 「이번 주 숙제 · 」
  {const r=await p.evaluate(()=>{const S=SL.state();const seen=[];for(let w=0;w<12&&S.phase==='season';w++){UI.autoDays(7);UI.closeModal();const x=UI.rebuildNow();if(x&&!seen.some(y=>y.wk===x.wk))seen.push({wk:x.wk,key:x.key,t:x.t});}
      let rep=0;for(let i=0;i<seen.length;i++)for(let j=i+1;j<seen.length;j++)if(seen[i].key===seen[j].key&&seen[j].wk-seen[i].wk<4)rep++;const tx=[...new Set(seen.map(x=>x.t))];return {n:seen.length,rep,kinds:[...new Set(seen.map(x=>x.key.split(':')[0]))],tx:tx.length,title:seen.every(x=>/^이번 주 숙제 · /.test(x.t))};});
    r.n>=6&&r.rep===0&&r.title&&r.tx>=Math.min(6,r.n)?ok(`숙제 ${r.n}주 · 서로 다른 문장 ${r.tx} · 4주 안 같은 대상 0 · 종류 ${r.kinds.join(' · ')}`):bad('숙제 순환 '+JSON.stringify(r));}
  // 2. 해내면: 훈련 숙제 → 「추천대로」 → 「숙제 완료 n/m」 줄 · 같은 주엔 숙제 줄 사라짐
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();for(const id of ut.roster.concat(ut.dev)){const q=S.players[id];if(q&&q.age<=25){q.focus='balance';q.focusBy=0;}}const H=S.hw;H.seen={};H.cur=null;S.eqInv={};
      const wk=Math.floor(S.day/7);let x=UI.rebuildNow();let g=0;while(x&&x.kind!=='train'&&g++<8){H.cur=null;H.seen[x.key]=wk;x=UI.rebuildNow();}if(!x||x.kind!=='train')return {skip:1};const d0=H.done;UI.trainRecAll();const y=UI.rebuildNow();UI.closeModal();const hk=UI.hooksOf().map(h=>h.t).join('\n');return {done:H.done-d0,y:y&&y.t,hk:(hk.match(/숙제 완료 \d+\/\d+[^\n]*/)||[''])[0]};});
    r.skip?ok('훈련 숙제가 안 나옴 — 건너뜀'):(r.done===1&&!r.y&&r.hk?ok(`추천대로 → 숙제 완료 · 다음 목표 줄 「${r.hk}」`):bad('숙제 완료 '+JSON.stringify(r)));}
  // 3. 시즌 결산 「직접 한 일 · 숙제 n/m」
  {const r=await p.evaluate(()=>{const S=SL.state();const H=JSON.parse(JSON.stringify(S.hw));for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();if(!S.hw||S.hw.s!==S.lastRecap.s)S.hw=H;UI.seasonRecap();const t=(document.querySelector('#modal')||{}).innerText||'';UI.closeModal();return {t:(t.match(/숙제가 바꾼 것[^\n]*/)||t.match(/직접 한 일[^\n]*/)||[''])[0],set:S.hw.set,done:S.hw.done};   /* v218: 숙제 n/m은 「숙제가 바꾼 것」 머리로 */});
    new RegExp(`숙제 ${r.done}/${r.set}`).test(r.t)?ok(`결산 「${r.t}」`):bad('결산 숙제 '+JSON.stringify(r));}
  // 4. 겨울: 주간 성장 머리 「마지막 기록」
  {const r=await p.evaluate(()=>{UI.go('dev','grow');const t=(document.querySelector('.content .pgh')||{}).textContent||'';return {t,ph:SL.state().phase};});
    r.ph!=='offseason'||/주간 성장/.test(r.t)&&/마지막 기록/.test(r.t)||!/주간 성장/.test(r.t)?ok(`겨울 성장 머리 「${r.t.trim()||'(주간 기록 없음)'}」`):bad('마지막 기록 '+JSON.stringify(r));}
  // 5. FA 카드 계약 탭: 지금 FA는 「지금 FA」(「n시즌 남음(8시즌 필요)」 아님) · 1군 경력 「게임 전 추정 포함」
  {const r=await p.evaluate(()=>{const S=SL.state();const ids=Object.keys((S.faM&&S.faM.m)||{}).map(Number).filter(id=>S.players[id]&&!SL.isFgn(S.players[id]));if(!ids.length)return {skip:1};const id=ids[0];UI.openPlayer(id);const tab=[...document.querySelectorAll('#modal button')].find(x=>x.textContent.trim()==='계약');tab&&tab.click();const t=document.querySelector('#modal').innerText;UI.closeModal();return {fa:(t.match(/FA 자격\s*\n?\s*[^\n]+/)||[''])[0],car:(t.match(/1군 경력\s*\n?\s*[^\n]+/)||[''])[0]};});
    r.skip?ok('겨울 FA 없음 — 건너뜀'):(/지금 FA/.test(r.fa)&&!/시즌 필요\)/.test(r.fa)&&/게임 전 추정 포함/.test(r.car)?ok(`FA 카드 「${r.fa.replace(/\s+/g,' ')}」 · 「${r.car.replace(/\s+/g,' ')}」`):bad('FA 자격 줄 '+JSON.stringify(r)));}
  // 6. 협상 자리 줄: 단위 전력이 오르는 FA면 「외야 +n」 먼저 · 자리 값은 괄호
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const ids=Object.keys((S.faM&&S.faM.m)||{}).map(Number);const q=ids.map(id=>S.players[id]).filter(x=>x&&!SL.isPitcher(x)&&!SL.isFgn(x)).map(x=>({x,g:SL.unitGain(ut,x)})).filter(o=>o.g&&o.g.d>=0.5)[0];if(!q)return {skip:1};UI.openTable(q.x.id);const t=document.querySelector('.content').innerText;UI.leaveTable&&UI.leaveTable();return {line:(t.split('\n').find(l=>l.includes(`${q.g.ko} +${q.g.d}`))||''),ko:q.g.ko,d:q.g.d};});
    r.skip?ok('단위가 오르는 타자 FA 없음 — 건너뜀'):(r.line.includes(`${r.ko} +${r.d}`)?ok(`협상 자리 줄 「${r.line}」`):bad('자리 줄 '+JSON.stringify(r)));}
  // 7. 영수증: 반올림에 묻히는 지출은 소수 한 자리 · 소속 없는 선수 모자 색이 여러 가지
  {const r=await p.evaluate(()=>{const W=SL.BAL.WON;const u=10000/W;const a=UI.msPair(479*u,478.6*u),b=UI.msPair(479*u,300*u);const S=SL.state();const ps=Object.values(S.players).filter(q=>q.teamId==null&&!q.retired).slice(0,40);const div=document.createElement('div');div.innerHTML=ps.map(q=>UI.faceHtml?UI.faceHtml(q):'').join('');const bgs=[...new Set([...div.querySelectorAll('img')].map(i=>i.style.background))];return {a,b,bgs:bgs.length};});
    /^479\.0억 → 478\.6억$/.test(r.a)&&r.b==='479억 → 300억'&&(r.bgs===0||r.bgs>=3)?ok(`영수증 「${r.a}」 · 「${r.b}」 · 소속 없는 선수 모자 색 ${r.bgs||'(얼굴 함수 밖)'}가지`):bad('소수 · 모자 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v214 실패 ${fails}`:'v214 통과');process.exit(fails?1:0);})();
