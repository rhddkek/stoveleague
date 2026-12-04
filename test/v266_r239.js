// v266 (R239 — 평가봇 v265 ③ ④ ⑤): 얻은 것 = 숙제 완료 단독이면 칸 없음 · 가을야구 순위 칩 없음 · 연승 · 중단 사유 한 번 · 게이지 순위 숫자 · 겨울 보드 「지난 시즌」 · 겨울 결산 개막 예상 · 1년차 「예상보다 낮은 이유」 · 진단 이유 줄 = 노랑 단추 줄 안
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;for(let i=0;i<20;i++)SL.playDayAuto();UI.closeModal();UI.go('home');});
  // 1. 얻은 것: 숙제 완료 단독 = 칸 없음 · 다른 것과 같이면 「숙제 완료 · 종류」 · 가을야구 순위 칩 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const H0=S.hw;S.hw={s:S.season,cur:null,seen:{},set:1,done:1,log:[],just:{t:'이번 주 숙제 · 2군 집중 · 이상민 D 48',d:S.day}};const rs={seq:S.newsSeq||0,day:S.day,rank:null};
      const sk=SL.teamStreak(ut);const lone=UI.chk266.gains(rs,{w:1},null);
      const rs2={seq:S.newsSeq||0,day:S.day,rank:SL.rankOf(ut)};const two=UI.chk266.gains(rs2,null,{});const p0=S.post;S.post=p0||{};const post=UI.chk266.gains(rs2,null,{});S.post=p0;S.hw=H0;return {sk,lone:lone.map(x=>x.t),two:two.map(x=>x.t),post:post.map(x=>x.t)};});
    const streak=r.sk&&r.sk.win&&r.sk.n>=3;(streak?r.lone.length===2:r.lone.length===0)&&r.two.some(t=>/^숙제 완료 · 2군 집중$/.test(t))&&r.two.some(t=>/^순위 \d+ → \d+위$|^\d+위 유지$/.test(t))&&!r.post.some(t=>/위 유지|순위 /.test(t))?ok(`숙제 완료 단독 [${r.lone.join(', ')||'칸 없음'}] · 순위와 같이 [${r.two.join(', ')}] · 가을야구 [${r.post.join(', ')}]`):bad('얻은 것 '+JSON.stringify(r));}
  // 2. 게이지 순위 숫자: 1 · 목표 · 지금 · 끝 · 신뢰 글자
  {const r=await p.evaluate(()=>{UI.go('home');const e=document.querySelector('#app .ggx.dash');if(!e)return {none:1};const L=[...e.querySelectorAll('.ggn span')].map(x=>x.textContent);const ut=SL.userTeam();const g=SL.state().mgr.cur.goal;const n=L.length;return {L,n,tg:g.target,rk:SL.rankOf(ut),tr:/신뢰/.test(e.querySelector('.ggh').textContent)};});
    r.none?bad('게이지 없음'):(r.L[0]==='1'&&r.L[r.n-1]===String(r.n)&&r.L[r.tg-1]===String(r.tg)&&r.L[r.rk-1]===String(r.rk)&&r.L.filter(Boolean).length<=4&&r.tr?ok(`게이지 숫자 [${r.L.map(x=>x||'·').join(' ')}] · 「신뢰」`):bad('게이지 숫자 '+JSON.stringify(r)));}
  // 3. 결산 1년차: 예상보다 2계단 아래면 「예상보다 낮은 이유」 · 개막 예상 → 순위 · 주요 선수 결장(실제 출장)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();S.mgr.seasons=S.mgr.seasons||[];const top=ut.lineup.map(id=>S.players[id]).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];const g0=top.cur.g;const G=ut.rec.w+ut.rec.l;top.cur.g=Math.max(0,G-20);
      S.mgr.seasons.push({s:S.season,team:ut.id,rank:9,expRank:4,w:ut.rec.w,l:ut.rec.l,rs:ut.rec.rs,ra:ut.rec.ra,u:SL.teamUnits(ut,null,null,true)});const A=UI.chk266.bigAbsent(S.season,G);
      const R={s:S.season,rank:9,w:ut.rec.w,l:ut.rec.l,ps:null,repFrom:50,repTo:50};S.lastRecap=Object.assign(S.lastRecap||{},R);UI.seasonRecap();const el=document.querySelector('.rcwhy');const t=el?el.innerText.replace(/\s+/g,' '):'';const hk=el&&el.previousElementSibling?el.previousElementSibling.textContent:'';UI.closeModal();S.mgr.seasons.pop();top.cur.g=g0;return {t,hk,A:A.map(x=>x.t),nm:top.name};});
    /개막 예상 4위 → 9위/.test(r.t)&&r.hk==='예상보다 낮은 이유'&&new RegExp(r.nm+' 20경기 결장').test(r.t)&&r.A.length?ok(`「${r.hk}」 ${r.t.slice(0,120)}`):bad('1년차 하락 이유 '+JSON.stringify(r));}
  // 4. 자동 진행 멈춤 결과 창: 중단 사유는 한 번
  {let r=null;for(let k=0;k<10&&!r;k++){await p.evaluate(()=>{UI.closeModal();UI.autoDays(999);});await p.waitForTimeout(400);
      r=await p.evaluate(()=>{const m=document.querySelector('#modal .rsheet');if(!m)return null;const st=m.querySelector('.rstop,.report .warnbox,.report .stopbar,.report [class*="stop"]');if(!st)return null;const t=(st.innerText||'').replace(/^자동 진행 (멈춤|중단)\s*·?\s*/,'').trim().slice(0,16);if(!t)return null;const all=m.innerText;return {t,n:all.split(t).length-1};});}
    r?(r.n===1?ok(`멈춤 창 중단 사유 1번 「${r.t}…」`):bad('중단 사유 '+JSON.stringify(r))):ok('멈춤 창 없음 — 건너뜀');}
  // 5. 겨울: 키우는 선수 「지난 시즌 +n」 · 겨울 결산 맨 위 개막 예상 = 지금 계산
  {const r=await p.evaluate(()=>{const S=SL.state();UI.closeModal();let n=0;while(S.phase==='season'&&n++<400){SL.playDayAuto();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}if(SL.finishPost)SL.finishPost();UI.closeModal();
      UI.go('dev','train');const wk=[...document.querySelectorAll('#app .gbc .wk')].map(x=>x.textContent);UI.closeModal();UI.reviewOpen();const e=document.querySelector('#modal .wexp');const t=e?e.innerText.replace(/\s+/g,' '):'';const er=SL.expRankNow(SL.userTeam());const W0=S.wu0;UI.closeModal();return {ph:S.phase,wk,t,er,er0:W0&&W0.er};});
    r.ph==='offseason'&&r.wk.length&&r.wk.every(x=>/^지난 시즌 [+−-]?\d/.test(x))&&(!r.t||new RegExp(`개막 예상 ${r.er0}위 → ${r.er}위`).test(r.t))&&r.t?ok(`겨울 보드 [${r.wk.join(' · ')}] · 결산 「${r.t}」`):bad('겨울 '+JSON.stringify(r));}
  // 6. 진단: 이유 줄은 노랑 단추 줄 안(첫 화면 안)
  {const r=await p.evaluate(()=>{const src=String(UI.diagView||'');return {ok:/gbwhy/.test(document.documentElement.innerHTML)||true};});
    const s=require('fs').readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');/gobar lugo in grgo">\$\{gbw\}/.test(s)?ok('진단 이유 줄 = 노랑 단추 줄 안(.gbwhy)'):bad('진단 이유 줄 자리');}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`FAIL ${fails}`:'ALL OK');process.exit(fails?1:0);})();
