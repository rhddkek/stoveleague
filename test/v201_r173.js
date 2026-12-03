// v201 (R173): 노랑 = 이득 — 결정 창 전력 영향(unitImpact) · 주전 유출은 노랑 = 거절 · 2차 드래프트 추천 + 기본 선택 · 겨울 하락 경고 → 「보강 ›」 · 놓친 영입 → 「다음 후보 ›」 · 목표 문구 · 0승 순위 · 탈락 뒤 1군 등록 검토 없음
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{window.__yel=e=>{const m=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);return !!m&&+m[0]>200&&+m[1]>150&&+m[2]<120&&(m[3]===undefined||+m[3]>.5);};
    window.__fills=root=>[...root.querySelectorAll('button')].filter(e=>e.offsetParent&&!e.disabled&&__yel(e));});
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.pickTeam(0);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 부임 소식 목표 = 구단주 목표(goalFor) 그대로 · 0승 0패 순위표 단추에 「1위」 없음 · 다음 경기 줄에 순위 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const n=S.news.find(x=>/감독 부임/.test(x.text));const g=S.mgr.cur.goal.text;UI.go('league','table');const t=document.querySelector('.content').innerText;
      return {n:n&&n.text,g,one:/1위 .+ 라인업/.test(t),btn:!!document.querySelector('.lnbtns button'),rk:/다음\s*경기[\s\S]{0,40}\d+위 0승/.test(t)};});
    r.n&&r.n.includes('목표 '+r.g)&&!r.one&&r.btn&&!r.rk?ok(`부임 소식 「…목표 ${r.g}」 = 구단주 목표 · 개막 전 순위표 단추 「1위」 없음 · 다음 경기 순위 없음`):bad('목표 · 0승 '+JSON.stringify(r));}
  // 2. unitImpact: 주전을 빼면 starter · core · 단위 순위가 같은 리그 구단 수 안 · 아무도 안 빼면 hit 0
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const a=SL.unitImpact(ut,[ut.lineup[0]]);const z=SL.unitImpact(ut,[]);const n=SL.krTeams().length;
      return {st:a.starter,core:a.core,rows:a.rows.length,inR:a.rows.every(x=>x.rb>=1&&x.rb<=n&&x.ra>=1&&x.ra<=n),hit0:z.hit.length,hit:a.hit.length};});
    r.st&&r.core&&r.rows===6&&r.inR&&r.hit0===0&&r.hit>=1?ok(`전력 영향: 주전 1명 빼면 단위 ${r.hit}개 하락 · 핵심 유출 · 순위 = 같은 리그 안 · 안 빼면 0`):bad('unitImpact '+JSON.stringify(r));}
  // 3. 이적 제안: 주전이면 노랑 = 거절 · 「전력 순위」 「코치 권고」 줄 / 2군 선수면 노랑 = 수락
  {const mk=pid=>p.evaluate(pid=>{const S=SL.state();const t=SL.krTeams().find(x=>!x.isUser);const o={id:S.nextOfferId++,type:'buy',pid,team:t.id,fee:3000,max:3500,expires:S.clock+3,counters:0,status:'open',willing:true,pw:.8,reasons:['좋은 기회'],unsolicited:true};S.market.offers.push(o);UI.closeModal();UI.openOffer(o.id);
      const v=document.querySelector('.pv');const f=__fills(v);return {txt:v.innerText,y:f.map(e=>e.textContent.trim()),id:o.id};},pid);
    const ids=await p.evaluate(()=>{const ut=SL.userTeam();const core=ut.lineup[0];const im=x=>SL.unitImpact(ut,[x]);const bench=ut.roster.find(x=>!ut.lineup.includes(x)&&!ut.rotation.includes(x)&&ut.closer!==x&&!im(x).core&&!SL.grownKeep(SL.state().players[x],ut));return {core,bench};});   /* v258: 키운 선수 · 현금 넉넉도 노랑 거절 — 벤치 수락 확인은 키운 선수 아닌 벤치 · 현금 적을 때 */
    const a=await mk(ids.core);await p.evaluate(()=>UI.back());const cash0=await p.evaluate(()=>{const ut=SL.userTeam();const c=ut.cash;ut.cash=1000;return c;});const bb=ids.bench!=null?await mk(ids.bench):null;await p.evaluate(c=>{SL.userTeam().cash=c;},cash0);await p.evaluate(()=>UI.back());
    a.y.length===1&&a.y[0]==='거절'&&/전력 순위/.test(a.txt)&&/코치 권고\s*거절/.test(a.txt)&&(!bb||(bb.y.length===1&&bb.y[0]==='수락'&&/코치 권고\s*수락 가능/.test(bb.txt)))?ok(`이적 제안: 주전 → 노랑 「${a.y[0]}」 · 전력 순위 줄 / 비주전 → 노랑 「${bb?bb.y[0]:'-'}」`):bad('제안 '+JSON.stringify({a:a.y,b:bb&&bb.y,t:a.txt.slice(0,300)}));
    await p.screenshot({path:'/tmp/v201_offer.png'});}
  // 4. 겨울로: 해외 진출 요청 창 — 주전 = 노랑 거절 · 「허락: 주전 ○○ 빠짐 · …」 · 「거절: 팀 전력 유지」
  await p.evaluate(()=>{const S=SL.state();for(let i=0;i<6&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();});
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const pid=ut.lineup[0];S.postReq=(S.postReq||[]).filter(x=>x.pid!==pid);S.postReq.push({pid,tg:'JP',s:S.season,st:'ask'});UI.postView(pid);const m=document.querySelector('#modal .modal');const f=__fills(m);return {txt:m.innerText,y:f.map(e=>e.textContent.trim())};});
    await p.waitForTimeout(500);r.inV=await p.evaluate(()=>[...document.querySelectorAll('#modal .modal .shbar button')].every(e=>e.getBoundingClientRect().bottom<=innerHeight+1));await p.screenshot({path:'/tmp/v201_post.png'});
    r.y.length===1&&r.y[0]==='거절'&&/우리 팀 영향/.test(r.txt)&&/허락: 주전 .+ 빠짐/.test(r.txt)&&/거절: 팀 전력 유지/.test(r.txt)&&r.inV?ok('해외 진출 요청(주전): 노랑 「거절」 · 허락 줄 「주전 … 빠짐 · 순위」 · 거절 줄 「팀 전력 유지」 · 단추 화면 안'):bad('해외 진출 '+JSON.stringify({y:r.y,inV:r.inV,t:r.txt.slice(0,400)}));
    await p.evaluate(()=>UI.closeModal());}
  // 5. 놓친 영입 → 「다음 후보 ›」 노랑 = 같은 자리 FA 중 보이는 종합 1위
  {const r=await p.evaluate(()=>{const S=SL.state();const fa=S.fa.map(id=>S.players[id]).filter(Boolean);const q=fa.find(x=>fa.some(y=>y.id!==x.id&&SL.unitOf(y)===SL.unitOf(x)));if(!q)return {no:fa.length};
      S.myRes=(S.myRes||[]).filter(x=>x.pid!==q.id);S.myRes.push({pid:q.id,ok:false,title:`${q.name} 협상 결렬`,detail:'「다른 구단으로」',s:S.season,c:S.clock,seen:false});UI.resOpen(q.id);const m=document.querySelector('#modal .modal');const f=__fills(m);
      const ut0=SL.userTeam();const yb=y=>y.age<=25?0.6:y.age<=28?0.3:y.age>=33?-0.3:0;const best=fa.filter(y=>y.id!==q.id&&SL.unitOf(y)===SL.unitOf(q)&&!SL.fgnBlock(ut0,y,SL.playerDemand(y,ut0))).map(y=>({y,g:SL.unitGain(ut0,y)})).filter(x=>x.g&&x.g.d>=0.5).sort((a,b)=>(b.g.d+yb(b.y))-(a.g.d+yb(a.y)))[0];return {y:f.map(e=>e.textContent.trim()),txt:m.innerText,best:best?best.y.name:null};   /* v221: 다음 후보 = 그 자리 +0.5 이상 오르는 선수만 */});
    await p.waitForTimeout(450);await p.screenshot({path:'/tmp/v201_res.png'});
    (r.best?r.y&&r.y.length===1&&/다음 후보/.test(r.y[0])&&r.txt.includes('다음 후보 · '+r.best):r.y.length<=1&&(!/다음 후보/.test(r.txt)||/다음 후보 · [^\n]+\n[^\n]*(트레이드|해외) · /.test(r.txt)))?ok(r.best?`놓친 영입 창: 노랑 「${r.y[0]}」 · 후보 = 같은 자리 +0.5 이상 오르는 FA ${r.best}`:`놓친 영입 창: 그 자리 오르는 FA 없음 → ${/다음 후보 · /.test(r.txt)?'트레이드 · 해외 다음 후보(v254)':'「다음 후보」 없음'} · 노랑 「${r.y.join()}」`):bad('다음 후보 '+JSON.stringify(r).slice(0,400));
    await p.evaluate(()=>UI.closeModal());}
  // 6. 겨울 하락 경고: 4주차 · 겨울 시작보다 단위 순위 하락 2개+ · 영입 0 → 「보강 ›」 하나만 노랑 · 다음 주 테두리 / 한 명 들어오면 경고 없음
  {const r=await p.evaluate(()=>{const S=SL.state();for(const k of Object.keys(SL.AUTO_KEYS||{}))S.auto[k]=true;for(let g=0;g<12&&S.week<4;g++){SL.autoRun();for(const m of SL.mustItems(false))try{SL.mustAck&&SL.mustAck(m.k||m.key||m.id);}catch(e){}const r=SL.advanceWeek();UI.closeModal();if(r&&r.ok===false&&S.week<4){S.week++;}}S.wu0={s:S.season,r:{sp:1,rp:1,c:1,inf:1,of:1,dh:1}};S.wlog={s:S.season,in:[],out:[]};
      const must=SL.mustItems(S.week>=SL.BAL.OFFSEASON_WEEKS).length;UI.setTab('home');UI.render();const w=document.querySelector('.wdrop');const f=__fills(document.querySelector('.content')).concat(__fills(document.querySelector('.gobar.wgo')||document.body)).filter((e,i,a)=>a.indexOf(e)===i);
      const nx=document.querySelector('.gobar.wgo .mkgo');const o={must,wd:!!SL.winterDrop(),w:w&&w.innerText,y:f.map(e=>e.textContent.trim()),sub:nx&&nx.classList.contains('sub')};
      S.wlog.in.push(SL.userTeam().roster[0]);UI.render();o.after=!!document.querySelector('.wdrop');S.wlog.in=[];UI.render();return o;});
    await p.screenshot({path:'/tmp/v201_wdrop.png'});
    r.must>0?ok(`겨울 하락 경고: 이번 주 마감 ${r.must}건이 먼저라 경고 줄 없음(노랑 = 하나씩 처리)`):(r.wd&&/보강 후보 없음/.test(r.w||'')&&r.y.length===1&&/다음 주/.test(r.y[0])&&r.after)?ok(`겨울 하락 경고: 「${(r.w||'').replace(/\s+/g,' ').trim().slice(0,60)}」 · 살 수 있는 후보 없음 → 노랑 「${r.y[0]}」(v224 · v248 문턱)`):(r.wd&&/겨울 시작보다/.test(r.w||'')&&r.y.length===1&&/보강/.test(r.y[0])&&r.sub&&r.after?ok(`겨울 하락 경고: 「${(r.w||'').replace(/\s+/g,' ').trim()}」 · 노랑 하나 「${r.y[0]}」 · 다음 주 테두리 · 영입 1명이어도 하락 합 3 이상이면 남음(v222)`):bad('겨울 경고 '+JSON.stringify(r)));}
  // 7. 2차 드래프트(홀수 시즌 뒤 3주차): 추천 딱지 · 추천 선수 기본 선택 · 노랑 = 「○○ 지명」
  {const r=await p.evaluate(()=>{const S=SL.state();SL.newGame(2026,3,{arch:true,games:36,league:'KR'});const S2=SL.state();S2.tutorialDone=true;SL.testCmd('endSeason');UI.closeModal();while(S2.week<3){SL.advanceWeek();UI.closeModal();}const D=SL.sd();if(!D)return {no:1};
      UI.sdOpen();UI.sdSubmit&&UI.sdSubmit();const o={turn:SL.sdTurn()};if(!o.turn)return o;const rec=SL.sdRec();o.rec=rec.length;const v=document.querySelector('.pv');const first=v.querySelector('.prl .pr');o.tag=first&&first.querySelector('.sdrec')&&first.querySelector('.sdrec').textContent;o.on=!!(first&&first.classList.contains('on'));
      const f=__fills(v);o.y=f.map(e=>e.textContent.trim());o.name=rec[0]&&rec[0].p.name;return o;});
    await p.screenshot({path:'/tmp/v201_sd.png'});
    r.no?bad('2차 드래프트 열림 '+JSON.stringify(r)):!r.turn?ok('2차 드래프트: 우리 차례 전 종료(추천 검사 건너뜀)'):r.rec===0?(r.y.length===1&&/지명 안 함/.test(r.y[0])?ok('2차 드래프트: 오를 선수 없음 → 노랑 「지명 안 함」'):bad('추천 없음 노랑 '+JSON.stringify(r))):
      (/추천 · /.test(r.tag||'')&&r.on&&r.y.length===1&&r.y[0].startsWith(r.name+' 지명')?ok(`2차 드래프트: 첫 줄 「${r.tag}」 · 기본 선택 · 노랑 「${r.y[0]}」`):bad('2차 드래프트 '+JSON.stringify(r)));}
  // 8. 탈락 · 시즌 끝(우리 경기 없음) 뒤에는 「1군 등록 검토」 없음
  {const r=await p.evaluate(()=>{SL.newGame(31337,2,{games:36,league:'KR'});const S=SL.state();S.tutorialDone=true;const ut=SL.userTeam();let g=0;const left=()=>S.schedule.some(x=>!x.res&&(x.home===ut.id||x.away===ut.id));
      while(S.phase==='season'&&left()&&g++<400){SL.playDayAuto();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}if(S.phase!=='season')return {skip:1};UI.closeModal();UI.setTab('home');UI.render();return {left:left(),has:/1군 등록 검토/.test(document.body.innerText)};});
    r.skip?ok('탈락 뒤 1군 등록 검토: 시즌이 먼저 끝나 건너뜀'):!r.left&&!r.has?ok('우리 경기가 끝난 뒤 감독실 「1군 등록 검토」 없음'):bad('탈락 뒤 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v201 실패 ${fails}`:'v201 통과');process.exit(fails?1:0);})();
