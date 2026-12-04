// 평가 자료 — 엔진만으로 여러 시즌을 돌려 리그 수치 · 우리 구단 흐름을 잰다(화면 없이 · 맡김 자동).
// 쓰임: node tools/playbot/stats.js [--lg KR] [--seasons 5] [--seed 7] [--team -1] [--out out/playbot/stats_KR.json]
// 재는 것: 리그 타율 · 출루 · 장타 · 평균자책 · 경기당 득점 · 팀당 홈런 · 도루 · 개인 1위(홈런 · 타율 · 평균자책 · 다승 · 세이브) · 승률 폭(1위 · 꼴찌 · 표준편차) · 우승 구단 바뀜 · 우리 구단(맡김) 성적 · 자금 · 주전 평균 · 나이 · 소식 종류 수
const path=require('path');const fs=require('fs');const SL=require(path.resolve(__dirname,'../../test/run.js'));
const A=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d;};
const LG=A('lg','KR'),N=+A('seasons',5),SEED=+A('seed',7),TEAM=+A('team',-1);const OUT=path.resolve(A('out',`out/playbot/stats_${LG}.json`));
SL.newGame(SEED,2,LG==='KR'?{}:{league:LG,team:TEAM>=0?TEAM:undefined});let S=SL.state();S.auto={};for(const k of Object.keys(SL.AUTO_KEYS||{}))S.auto[k]=true;
const P=id=>S.players[id];const r3=x=>Math.round(x*1000)/1000,r2=x=>Math.round(x*100)/100,r1=x=>Math.round(x*10)/10;
const out={lg:LG,seed:SEED,seasons:[],ver:SL.GAME_VER};
function season(){let n=0;const step=()=>{SL.playDayAuto();if(SL.halfSeen)SL.halfSeen();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');};while(S.phase==='season'&&!S.post&&n++<600)step();const m=measure();while(S.phase==='season'&&n++<800)step();if(SL.finishPost)SL.finishPost();const h=(S.history||[]).slice(-1)[0];const ser=h&&h.post&&h.post.ser;const fin=ser&&ser[ser.length-1];m.champ=LG==='KR'&&fin&&fin.winner!=null&&S.teams[fin.winner]?S.teams[fin.winner].name:null;m.userNow=SL.userTeam().name;   /* 해외 리그 우승은 이 기록에 없음 · 해임 · 이직은 userNow로 봄 */return m;}   // 개인 기록은 정규 시즌 끝(가을야구 전)에 잼
function measure(){const ut=SL.userTeam();const comp=SL.compOf(ut);const ts=SL.compTeams(comp);const ids=new Set(ts.map(t=>t.id));
  const ps=Object.values(S.players).filter(p=>p.cur&&ids.has(p.teamId));const sum=k=>ps.reduce((a,p)=>a+(p.cur[k]||0),0);
  const AB=sum('ab'),H=sum('h'),BB=sum('bb'),HR=sum('hr'),D2=sum('d2'),D3=sum('d3'),PA=sum('pa'),R=sum('r'),SB=sum('sb'),CS=sum('cs');const OUTS=sum('pOuts'),ER=sum('pER'),PR=sum('pR');
  const TB=H+D2+2*D3+3*HR;const games=ts.reduce((a,t)=>a+(t.rec.w+t.rec.l+(t.rec.d||0)),0)/2;
  const G=games*2/ts.length;const bat=ps.filter(p=>!SL.isPitcher(p)&&(p.cur.pa||0)>=3.1*G);const pit=ps.filter(p=>SL.isPitcher(p)&&(p.cur.pOuts||0)>=3*G);   /* v260 (R233): 게임 시상과 같은 규정(타석 3.1 × 경기 · 이닝 1 × 경기) — 예전엔 팀 경기 수의 절반 기준이라 72이닝 투수가 평균자책 1위(일본 0.86) */
  const top=(arr,f,desc=true)=>{const a=arr.slice().sort((x,y)=>desc?f(y)-f(x):f(x)-f(y))[0];return a?{name:a.name,v:f(a)}:null;};
  const w=ts.map(t=>t.rec.w/Math.max(1,t.rec.w+t.rec.l));const avgW=w.reduce((a,b)=>a+b,0)/w.length;const sd=Math.sqrt(w.reduce((a,b)=>a+(b-avgW)**2,0)/w.length);
  const st=SL.standings(comp);const starters=ut.lineup.concat(ut.rotation).map(P).filter(Boolean);
  const kinds={};for(const n of S.news.filter(n=>n.s===S.season))kinds[n.kind]=(kinds[n.kind]||0)+1;
  const h=(S.history||[]).slice(-1)[0];const ser=h&&h.post&&h.post.ser;const fin=ser&&ser[ser.length-1];const champId=fin&&fin.winner;
  return {season:S.season,teams:ts.length,games:Math.round(games),
    lgAVG:r3(H/AB),lgOBP:r3((H+BB)/Math.max(1,PA)),lgSLG:r3(TB/AB),lgERA:r2(ER*27/Math.max(1,OUTS)),rpg:r2(PR/Math.max(1,games)/2),hrPerTeam:Math.round(HR/ts.length),sbPerTeam:Math.round(SB/ts.length),sbPct:r2(SB/Math.max(1,SB+CS)),
    hrLeader:top(bat,p=>p.cur.hr||0),avgLeader:(o=>o&&{name:o.name,v:r3(o.v)})(top(bat,p=>p.cur.h/Math.max(1,p.cur.ab))),eraLeader:(o=>o&&{name:o.name,v:r2(o.v)})(top(pit,p=>p.cur.pER*27/Math.max(1,p.cur.pOuts),false)),winLeader:top(pit,p=>p.cur.pW||0),svLeader:top(ps.filter(SL.isPitcher),p=>p.cur.pSV||0),
    wpTop:r3(Math.max(...w)),wpLow:r3(Math.min(...w)),wpSD:r3(sd),
    user:{name:ut.name,w:ut.rec.w,l:ut.rec.l,rank:st.findIndex(t=>t.id===ut.id)+1,cash:ut.cash,starterOvr:r1(starters.reduce((a,p)=>a+SL.calcOvr(p),0)/Math.max(1,starters.length)),age:r1(starters.reduce((a,p)=>a+p.age,0)/Math.max(1,starters.length)),roster:ut.roster.length},
    lgStarterOvr:r1(ts.filter(t=>!t.isUser).map(t=>t.lineup.concat(t.rotation).map(P).filter(Boolean)).map(a=>a.reduce((s,p)=>s+SL.calcOvr(p),0)/Math.max(1,a.length)).reduce((a,b)=>a+b,0)/Math.max(1,ts.length-1)),
    champ:champId!=null&&S.teams[champId]?S.teams[champId].name:null,newsKinds:kinds};}
function winter(){let g=0;while(S.phase==='offseason'&&g++<12){if(SL.autoRun)SL.autoRun();if(S.week<=2&&S.pendingFA.length&&SL.renewAll){const k=S.pendingFA.filter(id=>S.players[id]&&SL.keyReason(S.players[id]));if(k.length)SL.renewAll(k);}   /* v256: 맡김 = 진행 전 확인 「코치에게 위임」과 같이 핵심 선수 재계약(예전엔 아무도 재계약 안 해 일본 맡김 1위 → 꼴찌) */if(SL.draftTurn&&SL.draftTurn())SL.draftAuto();if(S.week>=SL.BAL.OFFSEASON_WEEKS)break;SL.advanceWeek();}let r=SL.startNewSeason();if(!r.ok){SL.autoFillUser();r=SL.startNewSeason();}S=SL.state();}
const t0=Date.now();
for(let y=0;y<N;y++){const m=season();out.seasons.push(m);process.stdout.write(`  ${m.season}시즌 · 타율 ${m.lgAVG} · ERA ${m.lgERA} · 경기당 ${m.rpg}점 · 홈런왕 ${m.hrLeader&&m.hrLeader.v} · 승률 ${m.wpLow}~${m.wpTop} · 우리 ${m.user.w}-${m.user.l} ${m.user.rank}위\n`);if(y<N-1)winter();}
out.sec=Math.round((Date.now()-t0)/1000);fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(out,null,1));console.log(`끝 · ${LG} ${N}시즌 · ${out.sec}초 · ${OUT}`);
