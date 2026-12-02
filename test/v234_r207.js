// v234 (R207): 첫 겨울 = 젊은 한 칸 위(2차) — 보강 n순위 카드 = 진단 규칙(단기 보강은 테두리 · 단추 「젊은 후보 찾기」 · 30세 이하 트레이드 후보) · 트레이드 1순위 단기 보강 뒤로 · FA 보상으로 나갈 선수 미리 보기(faCompPreview — 카드 「보상」 줄) · 진단 승인 뒤 후보 = 연봉 여유 승인도 묶음(「승인 n번 + ○○」) · 진단 후보 없음 = 「트레이드 ›」 줄 없이 닫기 · 창이 뜨면 뒤 화면 노랑 흐림
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});await p.waitForTimeout(300);
  // 1. FA 보상 미리 보기: 다른 구단 A등급 FA → 자동 보호 20명 밖에서 데려갈 선수 · 카드 「보상」 줄 · 보상 줄 문구
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const t=SL.krTeams().find(x=>!x.isUser);const q=S.players[t.lineup[0]];const sv={fa:S.fa.slice(),team:q.teamId};
      q.faFrom={t:t.id,sal:20000,s:S.season,g:'A'};const v=SL.faCompPreview(q);const prot=new Set(UI.compProtTest?[]:[]);
      // 화면: FA로 만들어 카드 보기
      t.roster=t.roster.filter(x=>x!==q.id);t.lineup=t.lineup.filter(x=>x!==q.id);delete t.pos[q.id];t.entry=(t.entry||[]).filter(x=>x!==q.id);q.teamId=null;S.fa.push(q.id);UI.openPlayer(q.id);const m=document.querySelector('#modal');const tx=m?m.innerText.replace(/\s+/g,' '):'';UI.closeModal();
      const line=UI.faCompLineOf?UI.faCompLineOf(q.id):null;return {g:v&&v.g,q:v&&v.q?{n:v.q.name,age:v.q.age,mine:v.q.teamId===ut.id}:null,card:(tx.match(/보상 A등급[^가-힣]*[^ ]* [^ ]* [^ ]* [^ ]*/)||[''])[0]};});
    r.g==='A'&&r.q&&r.q.mine&&/보상 A등급/.test(r.card)?ok(`FA 보상 미리 보기 · ${r.q.n} ${r.q.age}세 · 카드 「${r.card}」`):bad('FA 보상 미리 보기 '+JSON.stringify(r));}
  // 2. 창이 뜨면 뒤 화면 노랑 흐림(필터) · 창 안 노랑은 그대로
  {const r=await p.evaluate(()=>{UI.closeModal();UI.go('home');const yl=e=>{const m=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);return m&&+m[0]>200&&+m[1]>150&&+m[2]<120&&(m[3]==null||+m[3]>0.5);};const gf=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){const f=getComputedStyle(x).filter;if(f&&f!=='none')return f;}return 'none';};const bs=[...document.querySelectorAll('#app button,#app .gxgo,#app .mkgo')].filter(b=>b.offsetParent&&yl(b));const f0=bs.map(gf);UI.diagView();const f1=bs.map(gf);const mi=[...document.querySelectorAll('#modal button.primary')].map(b=>getComputedStyle(b).filter);UI.closeModal();return {n:bs.length,f0:[...new Set(f0)],f1:[...new Set(f1)],mi:[...new Set(mi)]};});
    r.n&&r.f0.every(x=>x==='none')&&r.f1.every(x=>/grayscale/.test(x))&&r.mi.every(x=>x==='none')?ok(`뒤 화면 노랑 ${r.n}개 · 창 뜨면 ${r.f1[0]} · 창 안 노랑 그대로`):bad('뒤 노랑 흐림 '+JSON.stringify(r));}
  // 3. 진단: 살 수 있는 오르는 선수가 없으면 줄마다 「트레이드 ›」 빼고 노랑 = 닫기(트레이드 목록은 막다름 · 플레이봇) · 승인 뒤 후보 = 연봉 여유 승인 묶음 · cashGo(n, nw, nx)
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');
    const a=/<button class="ghost" onclick="UI\.closeModal\(\);UI\.go\('market','buy'\)">선수 맞교환 찾기 ›<\/button><button class="primary" onclick="UI\.closeModal\(\)">살 수 있는 보강 없음 · 닫기<\/button>/.test(html)&&/\$\{noneAll\?'':`<button onclick="UI\.closeModal\(\);UI\.buyUnit/.test(html);
    const b2=/const combos=\[\[0,1\],\[1,0\],\[1,1\],\[2,0\],\[0,2\],\[2,1\]\]/.test(html)&&/UI\.cashGo\(\$\{cx\.p\.id\},\$\{cx\.nw\|\|0\},\$\{cx\.nx\|\|0\}\)">승인 \$\{\(cx\.nw\|\|0\)\+\(cx\.nx\|\|0\)\}번 \+ /.test(html);
    const c2=/sbtn:st\?\(cashRecs\(ut\)\.length&&S\.cashDid!==S\.season\?'젊은 후보 없음 · 돈으로 키우기':'젊은 후보 없음 · 넘기기'\):null/.test(html)   /* v247: 돈으로 키우기 */&&/hot:!st\}\);\}   \/\* v234 \(R207\): 단기 보강\(32세 이상\)은 뒤로/.test(html)&&/src:'tr'\}\)\)\.filter\(x=>x\.g&&x\.g\.d>=0\.5\)/.test(html);
    a&&b2&&c2?ok('진단: 살 수 있는 후보 없으면 줄마다 「트레이드 ›」 없음 · 노랑 = 닫기 · 승인 뒤 후보 = 연봉 여유 · 영입 예산 묶음 · 보강 카드 단기 = 테두리 · 하나씩 처리 노랑 「젊은 후보 없음 · 넘기기」(v238) · 30세 이하 트레이드 후보'):bad('소스 '+JSON.stringify({a,b2,c2}));}
  // 4. cashGo: 연봉 여유 1번 + 영입 예산 1번 → 구단주 승인 2번 · 예산 오름
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();ut.cash=Math.max(ut.cash,3e6);const B=S.budget||SL.budget();const w0=B.wage,x0=B.xfer,c0=B.cash||0;const pid=ut.roster[0];UI.cashGo(pid,1,1);UI.closeModal();const U=SL.bsUnit();return {dw:B.wage-w0,dx:B.xfer-x0,dc:(B.cash||0)-c0,U};});
    r.dw===r.U.w&&r.dx===r.U.x&&r.dc===2?ok(`승인 2번 · 연봉 여유 +${r.dw} · 영입 예산 +${r.dx}`):bad('cashGo '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v234 실패 ${fails}`:'v234 통과');process.exit(fails?1:0);})();
