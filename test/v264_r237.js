// v264 (R237 — 평가봇 v262 · v263): 드래프트 세 번째 지명 뒤 노랑 = 남은 지명 추천대로 · 잠재 범위 이웃한 두 등급 · 플레이봇 판정(연봉 여유 음수 · 숙제 숫자 두 값 · 같은 선수 막다른 노랑)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const G2=(t,g)=>{const G=['D','C','B','A','S','SS','SSS'];const lo=t.split('~')[0];return G.indexOf(lo)>=G.indexOf(g);};
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;});
  // 1. 잠재 표시: 범위는 이웃한 두 등급까지
  {const r=await p.evaluate(()=>{const S=SL.state();const ps=Object.values(S.players).filter(x=>x.scout&&x.age<30);const G=['D','C','B','A','S','SS','SSS'];let worst=0,ex='';for(const q of ps){const t=SL.potText(q);const m=t.split('~');if(m.length===2){const d=G.indexOf(m[1])-G.indexOf(m[0]);if(d>worst){worst=d;ex=t;}}}
      const y=ps[0];const keep=JSON.stringify(y.scout);y.scout.lo=60;y.scout.hi=99;y.scout.est=84;const t2=SL.potText(y);y.scout=JSON.parse(keep);return {worst,ex,t2,n:ps.length};});
    r.worst<=1&&r.t2==='S~SS'?ok(`잠재 범위 최대 한 칸(${r.ex||'범위 없음'}) · 60 ~ 99 · 평가 84 → 「${r.t2}」`):bad('잠재 범위 '+JSON.stringify(r));}
  // 2. 드래프트: 우리 지명 3명 뒤 노랑 = 「남은 지명 n명 · 추천대로」
  {const r=await p.evaluate(()=>{const S=SL.state();let g=0;while(S.phase==='season'&&g++<600){SL.playDayAuto();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}if(SL.finishPost)SL.finishPost();UI.closeModal();
      const D=S.draft;if(!D)return {none:'draft'};const ut=SL.userTeam();S.auto=S.auto||{};S.auto.rook=true;let my=0,guard=0,lastY=[],firstY=[];
      while(D&&!D.done&&guard++<400){if(SL.draftTurn()){const av=SL.draftAvail();if(!av.length)break;const pk=av[0];UI.draftPick(pk.id);{const cb=[...document.querySelectorAll('#modal button.primary')].find(x=>/계약·훈련 확정/.test(x.textContent));if(cb)cb.click();}my=D.picks.filter(x=>x.team===ut.id&&x.pid!=null).length;const ys=[...document.querySelectorAll('#modal button.primary')].map(x=>x.textContent.trim());if(my===1)firstY=ys;if(my===3){lastY=ys;break;}UI.closeModal();}else{SL.draftStep?SL.draftStep():SL.draftAuto();}}
      UI.closeModal();return {my,firstY,lastY,left:SL.draftMyLeft()};});
    r.none?ok('(드래프트 없음 — 건너뜀)'):r.my<3||r.left<=1?ok(`(우리 지명 ${r.my}명 · 남은 ${r.left} — 건너뜀)`):r.lastY.some(t=>/남은 지명 \d+명 · 추천대로/.test(t))&&!r.firstY.some(t=>/남은 지명/.test(t))?ok(`첫 지명 노랑 「${r.firstY[0]}」 → 세 번째 지명 뒤 노랑 「${r.lastY[0]}」`):bad('드래프트 노랑 '+JSON.stringify(r));}
  // 3. 선수 거부 제안: 노랑 = 거절(「선수 거부」) · 우리 선수 거부 제안은 안 만듦(소스) · 트레이드 선수 게임 전 경력 = 시작 구단
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.closeModal();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&x.age>=30&&!ut.lineup.includes(x.id)&&!ut.rotation.includes(x.id)&&ut.closer!==x.id);if(!q)return {none:1};const ai=SL.lrLgTeams(ut.league).find(t=>!t.isUser);
      const run=w=>{const o={id:S.nextOfferId++,type:'buy',pid:q.id,team:ai.id,fee:5000,max:6000,expires:S.clock+3,counters:0,status:'open',willing:w,pw:w?0.8:0.2,reasons:[],unsolicited:true};S.market.offers.push(o);UI.closeModal();UI.openOffer(o.id);const ys=[...document.querySelectorAll('#app button.primary')].filter(x=>x.offsetParent).map(x=>x.textContent.trim());const t=document.body.innerText;S.market.offers=S.market.offers.filter(x=>x.id!==o.id);UI.back&&UI.back();return {ys,why:/선수 거부/.test(t)};};
      const c0=ut.cash;ut.cash=1000;const a=run(true),b=run(false);ut.cash=c0;return {a,b,name:q.name};});
    r.none?ok('(대상 없음)'):r.a.ys.includes('수락')&&r.b.ys.includes('거절')&&r.b.why?ok(`${r.name}: 선수 의향 있음 → 노랑 수락 · 선수 거부 → 노랑 거절 「선수 거부」`):bad('선수 거부 노랑 '+JSON.stringify(r));}
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=Object.values(S.players).find(x=>x.teamId!=null&&!S.teams[x.teamId].isUser&&S.teams[x.teamId].league==='KR'&&x.age>=29&&!x.pre&&!SL.isFgnIn(x,'KR'));if(!q)return {none:1};
      const T0=S.teams[q.teamId];const keep={tid:q.teamId,tr:q.transfers};q.transfers=(q.transfers||[]).concat([{s:S.season,from:T0.name,to:ut.name,fee:0,kind:'트레이드'}]);T0.roster=T0.roster.filter(x=>x!==q.id);q.teamId=ut.id;ut.roster.push(q.id);
      const P=SL.preCareer(q);const R=SL.careerRows(q).filter(x=>x.pre);const last=R.length?R[R.length-1].team:null;const hg=SL.homegrown(q,ut);const t0=T0.id;
      ut.roster=ut.roster.filter(x=>x!==q.id);q.teamId=keep.tid;T0.roster.push(q.id);q.transfers=keep.tr;delete q.pre;return {last,t0,hg,name:q.name};});
    r.none?ok('(대상 없음)'):!r.hg&&r.last===r.t0?ok(`트레이드로 온 ${r.name}: 게임 전 경력 마지막 구단 = 보낸 구단 · 우리가 키운 선수 아님`):bad('게임 전 경력 '+JSON.stringify(r));}
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&x.scout&&x.age<30);const keep=JSON.stringify(q.scout);const o=SL.calcOvr(q);q.scout.lo=Math.max(20,o-30);q.scout.hi=o+2;q.scout.est=o-10;const t=SL.potText(q);q.scout=JSON.parse(keep);const G=['D','C','B','A','S','SS','SSS'];return {t,g:SL.gradeOf?SL.gradeOf(o):null,o};});
    r.g&&G2(r.t,r.g)?ok(`잠재 아래 끝 ≥ 지금 등급: 종합 ${r.o}(${r.g}) → 「${r.t}」`):bad('잠재 아래 끝 '+JSON.stringify(r));}
  {const c2=fs.readFileSync(path.resolve(__dirname,'../src/core_c.js'),'utf8'),u2=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');
    const k={off:/if\(p\.teamId===S\.userTeamId&&!o\.willing\)return null;/.test(c2),lg:/for\(const t of \(ut\?lrLgTeams\(ut\.league\):krTeams\(\)\)\)/.test(c2)&&/const buyers=lrLgTeams\(ut\.league\)/.test(c2),hw:/\$\{h\.set<3\?'':hok\?' ◯':' ✗'\}/.test(c2),jp:/boostL:\{JP:2\}/.test(c2)&&/function boostN\(ut\)/.test(u2),fill:/canBuy\(x\)\)\|\|null;/.test(u2)};
    Object.values(k).every(Boolean)?ok('거부 제안 안 만듦 · 매물 · 겨울 제안 = 맡은 리그 구단 · 숙제 3번 전 ◯ ✗ 없음 · 일본 보강 둘 · 빈자리 = 살 수 있는 후보'):bad('소스 '+JSON.stringify(k));}
  // 4. 소스: 플레이봇 판정 추가 · 드래프트 단추
  {const bt=fs.readFileSync(path.resolve(__dirname,'../tools/playbot/bot.js'),'utf8');const u=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');
    const k={wage:/연봉 여유 음수/.test(bt),hw:/숙제 숫자 두 값/.test(bt),dead:/같은 선수 막다른 노랑 2번/.test(bt)&&/const deadSeen=\{\}/.test(bt),draft:/남은 지명 \$\{SL\.draftMyLeft\(\)\}명 · 추천대로 ▶/.test(u)};
    Object.values(k).every(Boolean)?ok('플레이봇 판정 연봉 여유 음수 · 숙제 숫자 두 값 · 같은 선수 막다른 노랑 · 드래프트 노랑'):bad('소스 '+JSON.stringify(k));}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v264 실패 ${fails}`:'v264 통과');process.exit(fails?1:0);})();
