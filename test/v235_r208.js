// v235 (R208): 언더독 = 한 기준 · 짧게 — 성공 = SL.udPaOk(장비 능력별: 컨택 안타 · 홈런, 파워 장타 · 홈런, 선구 볼넷, 주력 도루 · 내야안타) · 판정(eqUnderGame)이 성공 타석마다 기록(알림 수 = 판정 수) · 진행 방식 칸은 노랑 밖 · 언더독 기회가 끝나면 노랑 「결과만 ▶」 · 빈 꼬리 알림 없음
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});await p.waitForTimeout(300);
  // 1. udPaOk 표: 장비 능력별 성공 결과
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const B=S.players[ut.lineup[0]];const sv=B.eq;const kOf=fx=>Object.keys(SL.EQUIP).find(k=>SL.EQUIP[k].fx[fx]>0&&Object.keys(SL.EQUIP[k].fx).filter(a=>SL.EQUIP[k].fx[a]>0).length===1)||Object.keys(SL.EQUIP).find(k=>SL.EQUIP[k].fx[fx]>0);
      const T=(fx,type,text)=>{B.eq=[kOf(fx)];return SL.udPaOk(B,{pid:B.id,type,text:text||''});};
      const out={c1b:T('contact','1b'),chr:T('contact','hr'),cwalk:T('contact','walk'),pw1b:T('power','1b'),pw2b:T('power','2b'),eye:T('eye','walk'),eyeHit:T('eye','1b'),sb:T('speed','sb'),inf:T('speed','1b','강타 내야안타'),sp1b:T('speed','1b','좌전 안타'),so:T('contact','so')};B.eq=sv;return out;});
    const want={c1b:'안타',chr:'홈런',cwalk:null,pw1b:null,pw2b:'장타',eye:'볼넷',eyeHit:null,sb:'도루',inf:'내야안타',sp1b:null,so:null};const wrong=Object.keys(want).filter(k=>r[k]!==want[k]);
    !wrong.length?ok(`성공 표 = 장비 능력 · ${Object.entries(r).filter(x=>x[1]).map(x=>x[0]+' '+x[1]).join(' · ')}`):bad('udPaOk '+JSON.stringify({r,wrong}));}
  // 2. 판정 = 성공 타석마다: 가짜 경기 기록(언더독 타석 2번 성공 · 1번 막힘) → S.ud 2건 · 소식 한 줄 「외 1번」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const opp=SL.krTeams().find(t=>!t.isUser);const P=S.players[opp.rotation[0]];const B=S.players[ut.lineup[1]];for(const k in P.attrs)P.attrs[k]=Math.max(P.attrs[k],88);for(const k in B.attrs)B.attrs[k]=Math.min(B.attrs[k],52);
      const ck=Object.keys(SL.EQUIP).find(k=>SL.EQUIP[k].fx.contact>0);B.eq=[ck];const n0=(S.ud||[]).length;const nw0=S.news.length;
      const lg={done:true,home:ut.id,away:opp.id,score:[2,1],box:{},log:[{half:1,inn:2,pid:B.id,pit:P.id,sc0:[0,0],type:'1b',text:`${B.name}, 좌전 안타`},{half:1,inn:4,pid:B.id,pit:P.id,sc0:[0,0],type:'so',text:`${B.name}, 삼진`},{half:1,inn:6,pid:B.id,pit:P.id,sc0:[1,0],type:'2b',text:`${B.name}, 2루타`}],lineup:[opp.lineup,ut.lineup],pitcher:[P.id,P.id]};
      let rec=null,er=null;try{rec=SL.eqUnderGame(lg);}catch(e){er=String(e).slice(0,80);}
      const n1=(S.ud||[]).length;return {er,n:n1-n0,k:rec&&rec.k,rn:rec&&rec.n,news:S.news.slice(0,3).map(x=>x.text||x.t).filter(t=>/언더독/.test(t))[0]||null};});
    r.er?bad('판정 '+r.er):(r.n===2&&r.rn===2&&/외 1번/.test(r.news||'')?ok(`판정 2건(성공 타석마다) · 대표 「${r.k}」 · 소식 「${r.news}」`):bad('판정 '+JSON.stringify(r)));}
  // 3. 경기 화면: 진행 방식 칸은 노랑 아님 · 언더독 기회가 끝나면 노랑 「결과만 ▶」
  {const r=await p.evaluate(()=>{const S=SL.state();UI.closeModal();UI.startGame();const lg=S.liveGame;if(!lg)return {none:1};S.udw={s:S.season,n:1,w:0,ud:0,last:S.day,pend:1};const ut=SL.userTeam();const my=lg.home===ut.id?1:0;const P=S.players[lg.pitcher[1-my]];for(const k in P.attrs)P.attrs[k]=30;UI.set('stepMode','ud');const g0=(document.querySelector('.cmgo .gold')||{}).innerText||'';lg.udSeen=1;UI.render();const g=document.querySelector('.cmgo .gold');const md=document.querySelector('.cmgo .cmmd');const bg=md?getComputedStyle(md).backgroundColor:'';return {g0:g0.replace(/\s+/g,' ').trim(),gold:g&&g.innerText.replace(/\s+/g,' ').trim(),md:bg};});
    const yel=/rgb\(242, 193, 78\)/.test(r.md||'');r.none?bad('경기 시작 안 됨'):(!yel&&/결과만 ▶/.test(r.gold)&&!/결과만/.test(r.g0)?ok(`언더독 타석 전 「${r.g0}」 · 본 뒤 기회 끝 「${r.gold}」 · 진행 방식 칸 바탕 ${r.md}`):bad('경기 단추 '+JSON.stringify(r)));}
  // 5. 하나씩 처리: 연 일을 하지 않고 돌아와 다시 누르면 다음 일부터(같은 일 되풀이 없음 · 플레이봇)
  {const r=await p.evaluate(()=>{const S=SL.state();UI.closeModal();if(S.liveGame){UI.step('game');UI.endGame&&UI.endGame();}UI.closeModal();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();UI.setTab('home');const C=UI.chk200;const L0=C.chainItems().map(x=>x.title);if(L0.length<2)return {skip:1,n:L0.length};UI.taskNext();UI.taskDo();UI.closeModal();UI.setTab('home');UI.taskNext();const m=document.querySelector('#modal');const t=m?m.innerText.replace(/\s+/g,' '):'';UI.closeModal();return {first:L0[0],second:L0[1],sheet:t.slice(0,120),hasSecond:t.includes(L0[1].slice(0,10)),hasFirst:t.includes(L0[0].slice(0,10))};});
    r.skip?ok(`할 일 ${r.n}개 — 건너뜀`):(r.hasSecond&&!r.hasFirst?ok(`「${r.first}」 열고 돌아옴 → 다시 하나씩 처리 = 「${r.second}」`):bad('하나씩 처리 되풀이 '+JSON.stringify(r)));}
  // 4. 소스: 알림 성공 = SL.udPaOk · 빈 꼬리 없음 · 결과만 단추
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/const k=SL\.udPaOk\(un0\.b,e\);/.test(html)&&/if\(k\|\|good\)toast\(/.test(html)   /* v241 (R214): 막힘은 타석 알림 없이 경기 끝 한 줄 */,b2=/udEnd\?'결과만 ▶'/.test(html),c2=/S\.ud=S\.ud\.slice\(0,80\)/.test(html);
    a&&b2&&c2?ok('알림 = udPaOk · 빈 꼬리 없음 · 결과만 ▶ · 판정 80건 보관'):bad('소스 '+JSON.stringify({a,b2,c2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v235 실패 ${fails}`:'v235 통과');process.exit(fails?1:0);})();
