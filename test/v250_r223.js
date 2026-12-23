// v250 (R223 — 평가봇 v248 ①: 「2년차 점프 → 출렁임」 · 광우 「1위까지 4 ~ 5년」): 우승 원함 문턱 두 단계 · 돈 상한 · 순위 사다리 줄
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();});
  // 1. 문턱 두 단계: 1군 수준 +8 이상 = 3위 이내 · +4 이상 = 5위 이내(한국 10구단)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const lv=SL.BAL.LEVEL_OVR.KR1;const keep=ut.lastRank;const ws=Object.values(S.players).filter(x=>!x.retired&&x.nat==='KR'&&SL.faPref(x)==='win'&&!SL.faHomeTeam(x,ut)&&x.teamId!==ut.id);
      const hi=ws.find(x=>SL.calcOvr(x)>=lv+8),mid=ws.find(x=>SL.calcOvr(x)>=lv+4&&SL.calcOvr(x)<lv+8);const at=(q,rk)=>{ut.lastRank=rk;return !!SL.faGate(q,ut);};
      const o={hi:hi?[at(hi,3),at(hi,4)]:null,mid:mid?[at(mid,5),at(mid,6)]:null,tops:[hi&&SL.faGateTop(hi,ut),mid&&SL.faGateTop(mid,ut)]};ut.lastRank=keep;return o;});
    (!r.hi||(!r.hi[0]&&r.hi[1]))&&(!r.mid||(!r.mid[0]&&r.mid[1]))&&(r.hi||r.mid)?ok(`+8 스타 3위 열림 · 4위 막힘 ${JSON.stringify(r.hi)} · +4 스타 5위 열림 · 6위 막힘 ${JSON.stringify(r.mid)} · 문턱 ${r.tops.join(' · ')}위`):bad('문턱 두 단계 '+JSON.stringify(r));}
  // 2. 돈 상한: 우승 원함 FA는 요구 ×1.15를 넘는 돈을 평가에 안 넣음(조건 우선은 그대로 오름)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const ps=Object.values(S.players).filter(x=>!x.retired&&x.nat==='KR');const W=ps.find(x=>SL.faPref(x)==='win'),M=ps.find(x=>SL.faPref(x)==='money');S.faM=S.faM||{s:S.season,m:{}};const ask={sal:10000,yrs:3,bonus:10000,tot:40000};
      const put=q=>{S.faM.m[q.id]={ask,bids:[],dec:3,mine:null};};put(W);put(M);const o1={team:ut.id,sal:10000,yrs:3,bonus:10000},o3={team:ut.id,sal:30000,yrs:3,bonus:30000};
      const w=[SL.faScore(W,o1),SL.faScore(W,o3)],m=[SL.faScore(M,o1),SL.faScore(M,o3)];delete S.faM.m[W.id];delete S.faM.m[M.id];return {w,m};});
    (r.w[1]/r.w[0]<1.2&&r.m[1]/r.m[0]>2.5)?ok(`우승 원함: 돈 3배 → 평가 ×${(r.w[1]/r.w[0]).toFixed(2)}(상한 1.15) · 조건 우선: ×${(r.m[1]/r.m[0]).toFixed(2)}`):bad('돈 상한 '+JSON.stringify(r));}
  // 3. 순위 사다리 줄 · 못 넘는 조건이면 표 노랑 = 다음 후보(소스)
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');/function faLadderLine\(\)/.test(html)&&/우승 원함 · 돈을 더 얹어도 평가 그대로/.test(html)&&/돈으로 못 넘는 우승 원함 FA는 보강 후보 아님/.test(html)?ok('주요 FA 머리 「우승 원함 FA n명 협상 안 함 · 열림: 5위 이내 n명 · 3위 이내 n명」 · 못 넘는 조건 → 다음 후보 · 보강 후보에서 빠짐'):bad('사다리 줄 · 다음 후보');}
  // 4. 시즌 후반 다음 목표 「5위 안 · 우승 원함 FA 열림」(지금 7위) · 3위 안이면 줄 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const T=SL.faTierTops(ut);const sd=SL.compTeams(SL.compOf(ut));const keep=sd.map(t=>({t,w:t.rec.w,l:t.rec.l}));
      const set=rk=>{const o=sd.filter(t=>t!==ut);o.forEach((t,i)=>{t.rec.w=90-i*6;t.rec.l=54+i*6;});const w=90-(rk-1)*6+3;ut.rec.w=w;ut.rec.l=144-w-70;};
      set(7);const h7=UI.hooksOf().map(x=>x.t).find(t=>/우승 원함 FA/.test(t))||null;const rk7=SL.rankOf(ut);set(1);const h1=UI.hooksOf().map(x=>x.t).find(t=>/우승 원함 FA/.test(t))||null;const rk1=SL.rankOf(ut);
      keep.forEach(x=>{x.t.rec.w=x.w;x.t.rec.l=x.l;});return {T,h7,rk7,h1,rk1};});
    r.h7&&/5위 안/.test(r.h7)&&!r.h1?ok(`사다리 ${r.T.map(x=>x.top+'위').join(' · ')} · ${r.rk7}위 「${r.h7}」 · ${r.rk1}위 줄 없음`):bad('사다리 줄 '+JSON.stringify(r));}
  // 5. 결산 「왜 떨어졌나」 — 지난 시즌보다 순위가 낮으면 순위 · 나간 주전 · 단위 전력 · 득실
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();S.mgr.seasons=S.mgr.seasons||[];const u=SL.teamUnits(ut,null,null,true);const u0=Object.assign({},u,{sp:u.sp+2,of:u.of+1});
      S.mgr.seasons.push({s:S.season-1,team:ut.id,rank:3,w:85,l:59,rs:700,ra:600,u:u0});S.mgr.seasons.push({s:S.season,team:ut.id,rank:7,w:70,l:74,rs:640,ra:610,u});
      const R={s:S.season,rank:7,w:70,l:74,ps:null,repFrom:50,repTo:50};S.lastRecap=Object.assign(S.lastRecap||{},R);UI.seasonRecap();const el=document.querySelector('.rcwhy');const t=el?el.innerText.replace(/\s+/g,' '):'';
      UI.closeModal();S.mgr.seasons.splice(-2,2);return {t};});
    /3위 → 7위/.test(r.t)&&/선발진 −2/.test(r.t)&&/득점 700 → 640/.test(r.t)?ok('결산 「왜 떨어졌나」 '+r.t.slice(0,140)):bad('왜 떨어졌나 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v250 실패 ${fails}`:'v250 통과');process.exit(fails?1:0);})();
