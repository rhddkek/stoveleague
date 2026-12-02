// v200 (R172): 플레이봇 v199 보고서 「높음 · 보통」 고침 — 창 주 단추 화면 안 · 묶음 창 나중에 · 파견 기준대로 · 보강 진행 = 1순위 후보 · 노랑 하나(알약 · 고른 칸) · 작은 글자
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.pickTeam(0);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();UI.autoDays(20);UI.closeModal();});
  const yel=e=>{const m=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);return !!m&&+m[0]>200&&+m[1]>150&&+m[2]<120&&(m[3]===undefined||+m[3]>.5);};
  // 1. 전력 진단: 주 단추가 화면 안 · 「보강 진행」 = 1순위 후보 카드
  {await p.evaluate(()=>{UI.closeModal();UI.diagView();});await p.waitForTimeout(500);const r=await p.evaluate(()=>{const m=document.querySelector('#modal .modal');const bt=[...m.querySelectorAll('.gobar button.primary')].pop();const q=bt.getBoundingClientRect();const t=bt.textContent.trim();bt.click();const card=!!document.querySelector('#modal .pck');const tab=ui.tab+'/'+(ui.sub&&ui.sub.market);UI.closeModal();return {bottom:Math.round(q.bottom),vh:innerHeight,over:m.scrollHeight>m.clientHeight,t,card,tab};});
    r.bottom<=r.vh&&(/^보강 진행 · /.test(r.t)?r.card:r.tab==='market/fa')?ok(`전력 진단: 「${r.t}」 아래 ${r.bottom} ≤ 화면 ${r.vh}(긴 창 ${r.over}) → ${r.card?'후보 카드':'FA 목록'}`):bad('전력 진단 '+JSON.stringify(r));}
  // 2. 알약 · 고른 칸은 노랑 채움 아님 · 작은 글자 12px
  {const r=await p.evaluate(yelS=>{const yel=new Function('e','return ('+yelS+')(e)');UI.closeModal();UI.go('market','scout');const on=document.querySelector('.sclv button.on');const sc=on?yel(on):null;
      UI.set('chain',true);UI.go('roster','lineup');const pill=document.querySelector('.chainpill');const pc=pill?yel(pill):null;UI.chainEnd();
      const fsz=sel=>{const d=document.createElement('div');d.innerHTML=sel;document.body.appendChild(d);const e=d.querySelector('small,em');const v=parseFloat(getComputedStyle(e).fontSize);d.remove();return v;};
      const sizes={rsa:fsz('<div class="rsa"><small>(6위)</small></div>'),chk3:fsz('<div class="chk3"><div><small>(요구)</small></div></div>'),phd2:fsz('<div class="phd2"><div class="tm"><small>구단</small></div></div>'),wgrid:fsz('<div class="wgrid"><div><small>1 → 2</small></div></div>'),myt:fsz('<div class="cmsb"><span class="tm"><em>MY</em></span></div>')};
      return {sc,pill:!!pill,pc,sizes};},yel.toString());
    const sz=Object.values(r.sizes);r.sc===false&&r.pill&&r.pc===false&&sz.every(v=>v>=11)?ok(`스카우트 고른 수준 · 할 일 알약 = 테두리(채움 아님) · 작은 글자 ${JSON.stringify(r.sizes)}`):bad('노랑 · 글자 '+JSON.stringify(r));}
  // 3. 시즌 결산: 「스토브리그 시작」 화면 안
  {await p.evaluate(()=>{UI.closeModal();const S=SL.state();let n=0;while(S.phase==='season'&&n++<400){SL.playDayAuto();if(SL.halfSeen)SL.halfSeen();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}if(SL.finishPost)SL.finishPost();UI.closeModal();UI.seasonRecap();});await p.waitForTimeout(500);{const r=await p.evaluate(()=>{const m=document.querySelector('#modal .modal');const bt=[...m.querySelectorAll('button.primary')].pop();const q=bt.getBoundingClientRect();const x=q.left+q.width/2,y=q.top+q.height/2;const h=document.elementFromPoint(x,y);return {t:bt.textContent.trim(),bottom:Math.round(q.bottom),vh:innerHeight,hit:!!h&&(h===bt||bt.contains(h)),over:m.scrollHeight>m.clientHeight};});
    r.bottom<=r.vh&&r.hit?ok(`시즌 결산: 「${r.t}」 아래 ${r.bottom} ≤ ${r.vh} · 가운데 누르면 그 단추(긴 창 ${r.over})`):bad('결산 '+JSON.stringify(r));}}
  // 4. 하나씩 처리 중 묶음 창: 「나중에」 = 그 묶음 건너뛰고 다음 일 · 파견은 「기준대로 처리」(맡김 규칙과 같은 결과)
  {const r=await p.evaluate(()=>{UI.closeModal();UI.go('home');const S=SL.state();const out={};
      const D=S.dispatch;out.disp=D&&D.phase==='open'?D.reqs.length:0;
      if(out.disp){const ut=SL.userTeam();const exp=D.reqs.filter(r=>{const q=S.players[r.pid];return q&&q.age<=SL.BAL.AUTO.dispAge&&!ut.lineup.includes(q.id)&&!ut.rotation.includes(q.id);}).map(r=>r.pid);
        UI.set('chain',true);UI.todoGrp('disp');const m=document.querySelector('#modal .modal');const B=[...m.querySelectorAll('.shbar button')].map(e=>({t:e.textContent.trim(),y:e.classList.contains('primary')}));out.B=B;
        [...m.querySelectorAll('.shbar button.primary')][0].click();out.left=S.dispatch.reqs.length;out.sent=(S.dispatch.sent||[]).map(x=>x.pid).filter(id=>exp.includes(id)).length;out.exp=exp.length;UI.closeModal();UI.chainEnd();}
      // 이적 제안 묶음(있으면): 나중에 → 하나씩 처리 다음 일이 바뀜
      const T=UI.chk200.chainItems();const offer=T.find(x=>/이적 제안/.test(x.title));if(offer){UI.set('chain',true);UI.set('chainSkip',[]);let g=0;while(g++<12&&UI.chk200.chainItems()[0]&&UI.chk200.chainItems()[0].title!==offer.title)UI.set('chainSkip',UI.chk200.skip().concat(UI.chk200.chainItems()[0].title));UI.todoGrp(UI.chk200.grpOf(offer));const later=[...document.querySelectorAll('#modal .shbar button')].find(e=>e.textContent.trim()==='나중에');out.later=!!later;if(later)later.click();const n0=UI.chk200.chainItems()[0];out.next=n0?n0.title:'(끝)';out.offer=offer.title;UI.closeModal();UI.chainEnd();}
      return out;});
    const dOk=!r.disp||(r.B&&r.B.some(x=>x.y&&/^기준대로 처리/.test(x.t))&&r.B.some(x=>x.t==='나중에')&&r.left===0);const oOk=!r.offer||(r.later&&r.next!==r.offer);
    dOk&&oOk?ok(`묶음 창: 파견 ${r.disp}건 → 「기준대로 처리」 한 번에 남은 요청 ${r.left ?? '-'} · 이적 제안 「나중에」 → 다음 일 「${r.next||'-'}」`):bad('묶음 창 '+JSON.stringify(r));}
  // 5. 소스: 회신 뒤 「수정한 금액으로 제안」은 테두리 · 협상 결렬 상대 말은 「」
  {const u=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8'),k=fs.readFileSync(path.resolve(__dirname,'../src/core_c.js'),'utf8');
    /\$\{rep(\|\|pcC\.length)?\?'ghost':'primary'\} big" onclick="UI\.tableSubmit\(\)"/.test(u)&&/협상 결렬`,last\?`「\$\{last\.text\}」`/.test(k)?ok('이적료 회신 뒤 노랑 하나(「요구대로」) · 결렬 줄 상대 말 「」'):bad('소스');}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' / ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`실패 ${fails}`:'v200 검사 통과');process.exit(fails?1:0);})();
