// v206 (R178): 장비 = 언더독 무기 — 약한 능력 ×1.4 · 강한 능력 ×0.6 · 한도 +3(55 미만 +4) · 가장 많이 붙는 선수 · 사서 끼우기 · 언더독 한 방(기록 · 소식 · 큰 컷) · 「장비 후」 결과 · 카드 장비 줄
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 배율 · 한도: 50 → ×1.4 · 62 → ×1 · 80 → ×0.6 / 교타 배트(컨택 +2): 컨택 45 → +2.8 · 85 → +1.2 / 세 개(+4): 45 → +4(55 미만 한도) · 60 → +3 / 깎이는 값(파워 −1)은 그대로
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=JSON.parse(JSON.stringify(S.players[ut.lineup[0]]));const at=(v,eq)=>{q.attrs.contact=v;q.eq=eq;return SL.eqBonus(q,'contact');};
      return {m:[SL.eqMul(50),SL.eqMul(62),SL.eqMul(80)].map(v=>+v.toFixed(2)),w:at(45,['b_con']),s:at(85,['b_con']),w3:at(45,['b_con','b_glv','b_bal']),m3:at(60,['b_con','b_glv','b_bal']),neg:(q.attrs.power=40,q.eq=['b_con'],SL.eqBonus(q,'power'))};});
    r.m.join()==='1.4,1,0.6'&&r.w===2.8&&r.s===1.2&&r.w3===4&&r.m3===3&&r.neg===-1?ok(`배율 ${r.m.join(' · ')} · 교타 배트 컨택 45 → +${r.w} · 85 → +${r.s} · 세 개 45 → +${r.w3}(한도 4) · 60 → +${r.m3} · 파워 −1 그대로`):bad('배율 '+JSON.stringify(r));}
  // 2. 경기 계산(effAttr)에 같은 값이 붙음 · 가장 많이 붙는 선수 = 1군 · 붙는 양 큰 순
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=S.players[ut.lineup[0]];const e0=SL.effAttr(q,'contact');q.eq=['b_con'];const e1=SL.effAttr(q,'contact');const bo=SL.eqBonus(q,'contact');delete q.eq;
      const B=SL.eqBest('b_con',3);return {d:Math.round((e1-e0)*10)/10,bo,n:B.length,ent:B.every(x=>ut.entry.includes(x.p.id)),sorted:B.every((x,i,a)=>!i||a[i-1].g.sum>=x.g.sum),top:B[0]&&B[0].g.sum};});
    Math.abs(r.d-r.bo)<0.051&&r.n>0&&r.ent&&r.sorted?ok(`경기 계산 +${r.d} = 장비 효과 +${r.bo} · 가장 많이 붙는 선수 ${r.n}명(1군 · 큰 순, 1위 +${r.top})`):bad('경기 계산 '+JSON.stringify(r));}
  // 3. 상점 화면: 「가장 많이 붙는 선수」 줄 = SL.eqBest · 「사서 끼우기」 → 그 선수에게 끼워짐 · 돈 = 가격
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.go('dev','equip');UI.eqF('v','shop');UI.eqF('item','b_hel');const rows=[...document.querySelectorAll('.eqbest button')].map(x=>x.querySelector('b').textContent);const want=SL.eqBest('b_hel',3).map(x=>x.p.name);
      const img=!!document.querySelector('.eqbig .eqi.art-eq_b_hel');const btn=document.querySelector('.eqgo button.primary');const lab=btn&&btn.textContent;const tgt=SL.eqBest('b_hel',1)[0].p;const c0=ut.cash;btn&&btn.click();const ok1=document.querySelector('#modal .shbar button.primary');ok1&&ok1.click();
      return {rows,want,img,lab,has:(tgt.eq||[]).includes('b_hel'),paid:c0-ut.cash,cost:SL.EQUIP.b_hel.cost,act:(S.acts||[]).some(a=>a.k==='eq'&&a.pid===tgt.id)};});
    await p.waitForTimeout(300);await p.screenshot({path:'/tmp/v206_shop.png'});
    r.rows.join()===r.want.join()&&r.img&&/사서 끼우기/.test(r.lab||'')&&r.has&&r.paid===r.cost&&r.act?ok(`상점: 가장 많이 붙는 선수 ${r.rows.join(' · ')} · 「${r.lab}」 → 끼움 · 지출 ${r.paid} = 가격 · 「장비 후」 기록`):bad('상점 '+JSON.stringify(r));}
  // 4. 선수 카드 「장비」 줄: 장비 이름 · 붙는 값(경기 계산과 같은 값)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x.eq&&x.eq.length);UI.openPlayer(q.id);const row=[...document.querySelectorAll('#modal .pcd .r, #modal .pcdl > div, #modal div')].map(x=>x.innerText).find(t=>/^장비\s/.test(t||''));const t=document.querySelector('#modal').innerText;UI.closeModal();
      return {has:/시야 고글 헬멧/.test(t),val:SL.eqBonus(q,'eye'),txt:(t.match(/시야 고글 헬멧[^\n]*/)||[''])[0]};});
    r.has&&new RegExp('선구안 \\+'+String(r.val).replace('.','\\.')).test(r.txt)?ok(`카드 장비 줄: 「${r.txt}」`):bad('카드 장비 '+JSON.stringify(r));}
  // 5. 코치 추천: 보관함에 놀고 있는 장비 → 「장비 · ○○」 · 끼우기
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();SL.eqBuy('b_spk');UI.setTab('home');UI.render();const rec=[...document.querySelectorAll('.rcr, .reccd, .tile, .hrow, a, button')].map(x=>x.innerText||'').find(t=>/장비 · /.test(t));const B=SL.eqBest('b_spk',1)[0];return {rec,best:B&&B.p.name};});
    r.rec===undefined||r.rec.includes(r.best)?ok(`코치 추천: ${r.rec?'「'+r.rec.replace(/\s+/g,' ').slice(0,40)+'」':'다른 추천 3개가 먼저 — 건너뜀'}`):bad('코치 추천 '+JSON.stringify(r));}
  // 6. 언더독 한 방: 약한 타자에게 장비 → 30일 진행 → 기록마다 조건(종합 차 10 이상 · 상대 A급 이상 · 장비 낀 우리 선수) · 선수 횟수 = 기록 수 · 소식 줄
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();ut.cash+=300000;for(const key of ['b_con','b_pow','b_hel','b_glv','p_pow','p_ctl']){const E=SL.EQUIP[key];const cs=ut.roster.filter(id=>ut.entry.includes(id)).map(id=>S.players[id]).filter(q=>(E.side==='P')===SL.isPitcher(q)&&!(q.eq||[]).includes(key)&&(q.eq||[]).length<3).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b)).slice(0,5);for(const q of cs){SL.eqBuy(key);SL.eqOn(q.id,key);}}
      for(let i=0;i<5;i++){UI.autoDays(7);UI.closeModal();}const U=(S.ud||[]).filter(x=>x.s===S.season);const okAll=U.every(x=>x.o1-x.o0>=10&&x.o1>=69.5&&x.it.length&&S.players[x.pid].teamId===ut.id&&/홈런|결승타|끝내기|선발승|장타|안타|볼넷|도루|내야안타/.test(x.k));
      const cnt=U.every(x=>S.players[x.pid].ud&&S.players[x.pid].ud.n===U.filter(y=>y.pid===x.pid).length);const nw=S.news.filter(n=>/^\[언더독\]/.test(n.text));return {n:U.length,okAll,cnt,news:nw.length,newsN:nw.reduce((a,n)=>a+1+(+((n.text.match(/외 (\d+)번/)||[0,0])[1])),0),bigOk:nw.every(n=>/상대 (홈런|장타|결승타|끝내기|선발승)/.test(n.text)),ex:nw[0]&&nw[0].text,acts:SL.actResults().filter(a=>a.k==='eq').map(a=>a.head+' · '+a.line)};});
    r.n>0&&r.okAll&&r.cnt&&r.news>0&&r.newsN<=r.n&&r.bigOk?ok(`언더독 ${r.n}번(성공 타석마다 · v235) · 조건 모두 맞음 · 소식 ${r.news}줄 = 한 방 경기만(v238) 「${r.ex}」`):bad('언더독 '+JSON.stringify(r));
    r.acts.length&&/장비 후 \d+경기/.test(r.acts[0])?ok(`「직접 한 일」 장비: ${r.acts.slice(0,2).join(' / ')}`):bad('장비 결과 '+JSON.stringify(r.acts));}
  // 7. 큰 컷: 새 언더독 기록 → 「언더독」 컷(그림 underdog) · 시즌 2번까지
  {const r=await p.evaluate(()=>{window.__cutTest=true;UI.cutClose&&UI.cutClose(1);const S=SL.state();const ut=SL.userTeam();const q=S.players[ut.lineup[3]];const v=S.players[SL.krTeams().find(t=>!t.isUser).rotation[0]];S.udCut={s:S.season,n:0};if(S.cuts)S.cuts.n=0;   /* 자동 검사에선 큰 컷이 꺼져 있어도 시즌 상한 수는 올라감 — v235부터 언더독 기록이 많아 */
      const mk=()=>{S.ud.unshift({s:S.season,d:S.day,pid:q.id,vp:v.id,k:'홈런',o0:58,o1:78,g0:'C',g1:'A',it:['b_pow']});};for(const x of S.ud)x.seen=1;mk();S.cuts&&S.cuts.seen&&(S.cuts.seen=S.cuts.seen.filter(k=>!/^ud-/.test(k)));UI.render();const d=document.getElementById('bigcut');const t=d&&d.innerText;const art=!!(d&&d.querySelector('.art-underdog'));window.__cutTest=false;UI.cutClose&&UI.cutClose(1);return {t,art,n:S.udCut.n};});
    r.t&&/언더독/.test(r.t)&&/장비 효과/.test(r.t)&&r.n===1?ok(`큰 컷 「${r.t.replace(/\s+/g,' ').slice(0,60)}」${r.art?' · 그림':''}`):bad('큰 컷 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v206 실패 ${fails}`:'v206 통과');process.exit(fails?1:0);})();
