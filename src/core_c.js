// ===================== 코어 (C: 시즌/육성/경제/이적/해외/저장) =====================
function userTeam(){return S.teams[S.userTeamId];}
function P_(id){return S.players[id];}
function krTeams(){return Object.values(S.teams).filter(t=>t.league==='KR');}
function divTeams(){return krTeams();}   // 한국은 단일 리그 (예전 부별 호출 호환)
// 경쟁 단위: 한국은 1(10개 구단 단일 리그), 해외는 리그 또는 리그/지구('JP/0' = 일본 센트럴리그)
function lgOf(c){return typeof c==='string'?c.split('/')[0]:c;}
function activeT(t){return !(t.since>S.season);}
function compOf(t){if(t.league==='KR')return 1;const L=BAL.LEAGUES[t.league];if(!L||!L.subs||t.sub==null)return t.league;if(S.compLegacy&&S.compLegacy.s===S.season&&S.compLegacy.lg===t.league)return t.league;return t.league+'/'+t.sub;}
function compTeams(c){if(typeof c==='number')return divTeams(c);const [lg,sub]=String(c).split('/');return Object.values(S.teams).filter(t=>t.league===lg&&activeT(t)&&(sub==null||t.sub===+sub));}
function compName(c){if(typeof c==='number')return '한국 프로야구';const [lg,sub]=String(c).split('/');const L=BAL.LEAGUES[lg];if(!L)return String(c);return sub!=null&&L.subs?L.name+' '+L.subs[+sub]:L.name;}
function leagueComps(lg){const L=BAL.LEAGUES[lg];if(!L||!L.subs)return [lg];if(S.compLegacy&&S.compLegacy.s===S.season&&S.compLegacy.lg===lg)return [lg];return L.subs.map((_,i)=>lg+'/'+i);}
/* v155: 해외 리그를 맡으면 2군(미국은 40인 명단)까지 채움 — 그 리그 1군 등록 인원보다 선수단이 커야 2군이 있음 */
/* v202 (R174): 맡은 해외 리그 AI 구단도 우리와 같은 선수단 수(리그 제도 LR.roster)까지 — 예전엔 대만 AI 24명 · 우리 36명(2군 깊이 차이만으로 맡김 독주) */
/* v203: AI 선수단 상한 — 맡은 해외 리그는 리그 제도 선수단 수(일본 · 미국 40), 그 밖은 예전대로 BAL.AI_ROSTER(36) — v202에서 40명으로 채운 뒤 FA · 임대가 막히던 것 */
function aiCap(t){const R=BAL.LR[t.league];return t.league!=='KR'&&R&&t.league===playLg()?Math.max(BAL.AI_ROSTER,R.roster):BAL.AI_ROSTER;}
function lgRosterParity(){const lg=playLg();if(!lg||lg==='KR')return 0;let n=0;for(const t of lrLgTeams(lg)){if(t.isUser)continue;const k=userFarmFill(t);if(k){autoLineup(t);n+=k;}}return n;}
function userFarmFill(t){const R=BAL.LR[t.league];if(!R||t.league==='KR')return 0;const lv=t.league==='US'?BAL.LEVEL_OVR.US2:t.league==='JP'?BAL.LEVEL_OVR.JP2:levelOf(t)-6;let n=0;const tgt=R.roster;let g=0;
  while(t.roster.length<tgt&&g++<60){const need=needOf(t);const p=genPlayer({pos:need.length?need[0]:pick(ROSTER_TEMPLATE),age:ri(20,27),lvl:lv,nat:t.league});registerPlayer(p);addToTeam(p,t,{salary:minSal(),years:ri(1,3)});n++;}applyEntry(t);
  if(t.league==='US'){const e=new Set(t.entry);for(const id of t.roster)if(!e.has(id)){const q=P_(id);if(q&&q.tier==null){q.tier=calcOvr(q)<BAL.LEVEL_OVR.US3+1?3:2;if(q.contract&&q.contract.salary<PAY_MIN.US[1])q.contract.salary=PAY_MIN.US[1];}}   /* v162: 40인 명단 중 메이저 밖 → 챌린저스 · 루키스 */
    t.dev=t.dev||[];let k=0;while(t.dev.length<8&&k++<20){const p=genPlayer({pos:pick(ROSTER_TEMPLATE),age:ri(19,24),lvl:BAL.LEVEL_OVR.US3-ri(0,3),nat:rnd()<0.75?'US':pick(['CB','MX','JP','KR'])});registerPlayer(p);addToTeam(p,t,{salary:PAY_MIN.US[2],years:ri(1,3)},true);p.tier=3;n++;}}   /* 40인 밖 마이너 계약 유망주 8명(루키스) */
  if(n)dedupLate(t);return n;}
// v268 (전체 검사 ui_smoke): 채운 선수 이름이 같은 구단 선수와 같으면(대만 「궈 이천」 둘) 새 이름 — 이름은 선수 id 해시로 골라 게임 난수 흐름은 그대로
function dedupLate(t){const keep=S.rng;try{const seen=new Set();for(const id of t.roster.concat(t.dev||[])){const p=P_(id);if(!p)continue;let k=0;while(seen.has(p.name)&&k++<12){S.rng=Math.floor(idHash(p.id,900+k)*4294967296)|0;p.name=genName(p.nat);}seen.add(p.name);}}finally{S.rng=keep;}}
// v160 (R131): 나중에 넣은 리그(중국)는 새 게임 맨 끝에 따로 만든다 — 다른 구단 · 선수 번호와 시즌 난수 흐름이 예전과 같게(고정 난수로 만들고 되돌림)
const LATE_LG=['CN'];
function addLateLeague(lg){const r0=S.rng;S.rng=((S.seed|0)^0x4c4e)|0;
  for(const [n,c,sub] of TEAM_NAMES[lg]){if(Object.values(S.teams).some(t=>t.league===lg&&t.name===n))continue;if(S.fixR){let h=BAL.ROSTER_SEED|0;const k=n+'/r';for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);S.rng=h|0;}   /* 고정 선수단: 시드 · 맡은 구단이 달라도 같은 선수 */
    const t=genTeam(n,c,lg,0,false);if(sub!=null)t.sub=sub;S.teams[t.id]=t;fillRoster(t);dedupNames(t);autoLineup(t);
    for(const pid of t.roster){const p=S.players[pid];p.snap={s:S.season,ovr:r1(calcOvr(p)),val:calcValue(p)};if(p.age<=25)p.deb=1;}}
  S.rng=r0;}
function playLg(){const t=userTeam();return t&&t.league!=='KR'?t.league:null;}
function liveTeams(){const pl=playLg();return pl?[...new Set(krTeams().concat(Object.values(S.teams).filter(t=>t.league===pl&&(t.isUser||activeT(t)))))]:krTeams();}   /* v190 (R162): 맡은 리그 AI 구단도 연봉 · 입장 수입 · 스폰서 · 유지비 · 시설 투자가 돎(예전: 한국 AI만) */
function econ(t){const e=econ0(t);return gf()===1?e:{...e,ticket:e.ticket/gf()};}
// 리그 경제: 한국 기준값 × 리그 규모(선수 연봉 총액 비율). 우리 리그가 어디든 「연봉 대비 수입」 감각은 같게
const LG_ECON={JP:1.6*ECON_R.JP,TW:0.35*ECON_R.TW,US:4.8*ECON_R.US};   /* v159 (R130): 리그 연봉 수준(PAY_LG)을 실제에 맞추면서 수입도 같은 비율(ECON_R) */   /* v157 (R128): 미국 수준을 올리면서 연봉 총액이 한국의 약 4.9배 → 리그 경제도 같은 비율 */
function econ0(t){if(t.league==='KR')return {ticket:BAL.TICKET[1],sponsor:BAL.SPONSOR[1],overhead:BAL.OVERHEAD[1]*presIncome(t),dividend:BAL.DIVIDEND[1]};const f=LG_ECON[t.league];if(f){const g=(BAL.LEAGUES[t.league]&&BAL.LEAGUES[t.league].games||144)/144;return {ticket:BAL.TICKET[1]*f/g,sponsor:BAL.SPONSOR[1]*f,overhead:BAL.OVERHEAD[1]*f,dividend:BAL.DIVIDEND[1].map(x=>Math.round(x*f))};}return BAL.ECON[t.league]||{ticket:2000,sponsor:50000,overhead:20000,dividend:[20000]};}
function serKo(lg){return ({KR:'한국시리즈',JP:'일본시리즈',TW:'대만시리즈',US:'월드시리즈'})[lg||(S&&S.teams&&S.teams[S.userTeamId]||{}).league]||'우승 시리즈';}   /* v184: 리그마다 마지막 시리즈 이름 */
let NWC=null;function newsOff(text,kind){   /* v184 (R155): 다른 리그끼리의 소식(부상 · 가을야구 · 시상 · 2차 드래프트 …)은 우리 리그 · 우리 선수와 닿을 때만 */
  if(!S||!S.teams||S.userTeamId==null)return false;const ut=S.teams[S.userTeamId];if(!ut)return false;
  let C=NWC;if(!C||C.S!==S||C.s!==S.season||C.u!==S.userTeamId||C.lg!==ut.league){const T=Object.values(S.teams);C=NWC={S,s:S.season,u:S.userTeamId,lg:ut.league,mine:T.filter(t=>t.league===ut.league).map(t=>t.name),other:T.filter(t=>t.league!==ut.league).map(t=>t.name)};}
  if(!C.other.some(n=>text.indexOf(n)>=0)||C.mine.some(n=>text.indexOf(n)>=0))return false;
  for(const id of (ut.roster||[]).concat(ut.farm||[],ut.dev||[])){const p=S.players[id];if(p&&p.name&&text.indexOf(p.name)>=0)return false;}
  for(const id in S.players){const p=S.players[id];if(p&&(p.userLink||p.exUser||p.teamId===ut.id)&&p.name&&text.indexOf(p.name)>=0)return false;}return true;}   /* 우리 선수 · 우리 출신은 어디로 가든 소식 */
function news(text,kind){if(newsOff(text,kind))return;if(S.rival&&S.rival.id!=null&&S.rival.me===S.userTeamId&&S.teams){const R=S.teams[S.rival.id];if(R&&text.indexOf('라이벌')<0){const i=text.indexOf(R.name);if(i>=0&&(kind==='contract'||kind==='overseas'||kind==='offer'||kind==='fin'||/^(\[[^\]]+\]\s*)?$/.test(text.slice(0,i))))text=text.replace(R.name,'라이벌 '+R.name);}}   /* v174: 계약 · 영입 소식과 라이벌이 주어인 소식에만(대진 · 결과 줄마다 붙이지 않음) */   /* v172: 라이벌 구단 소식은 이름 앞에 표시 */S.newsSeq=(S.newsSeq||0)+1;S.news.unshift({i:S.newsSeq,s:S.season,d:S.phase==='season'?S.day:'OFF'+S.week,text,kind:kind||'n'});if(S.news.length>160)S.news.length=160;}
function warn(text){S.warn.push(text);}

// ---------- 새 게임 ----------
function newGame(seed,userIdx,opt){opt=opt||{};const kg=BAL.SEASON_OPTIONS.includes(+opt.games)?+opt.games:144;setGames(kg);const ulg=opt.league&&opt.league!=='KR'&&BAL.LEAGUES[opt.league]&&TEAM_NAMES[opt.league]?opt.league:'KR';
  S={version:VERSION,moneyV:2,lvlV:BAL.LVL_VER,seed:seed|0,rng:seed|0,nextId:1,season:1,day:1,phase:'season',week:0,clock:1,userTeamId:null,teams:{},players:{},schedule:[],liveGame:null,fa:[],
     games:BAL.SEASON_GAMES,kg,market:{listed:[],offers:[],negs:[],attempts:{},scoutResults:null},youth:[],pendingFA:[],news:[],history:[],overseas:{hist:[]},tutorialDone:false,nextOfferId:1,warn:[],lastSummary:null,draft:null,settings:{stopOnOffer:true},pins:[],dispatch:null,mgr:{seasons:[],cur:null},diff:['easy','hard'].includes(opt.diff)?opt.diff:'normal'};
  // 한국 프로야구 10개 구단 (실제 연고 도시 + 가상 애칭). 유저는 그중 하나를 맡는다
  const ui=clamp(userIdx|0,0,TEAM_NAMES.KR.length-1);
  // v96 (R080): 선수단 고정 — 구단마다 이름에서 나온 고정 난수로 선수를 만든다 → 어느 구단을 고르든, 시드가 뭐든 새 게임마다 같은 선수(이름·나이·능력치)가 같은 구단에. 「무작위 선수단」을 고르면 예전처럼 시드대로
  const fixR=!opt.randRoster;S.fixR=fixR?1:0;const tsd=k=>{if(!fixR)return;let h=BAL.ROSTER_SEED|0;for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);S.rng=h|0;};
  TEAM_NAMES.KR.forEach(([n,c],i)=>{tsd(n);const t=genTeam(n,c,'KR',1,false);presInit(t,i);t.rep=clamp(Math.round(30+t.pres*0.55)+ri(-5,5),5,100);S.teams[t.id]=t;});
  for(const lg in BAL.LEAGUES)if(!LATE_LG.includes(lg))TEAM_NAMES[lg].forEach(([n,c,sub])=>{tsd(n);const t=genTeam(n,c,lg,0,false);if(sub!=null)t.sub=sub;S.teams[t.id]=t;});
  const ut=ulg==='KR'?krTeams().find(t=>t.name===TEAM_NAMES.KR[ui][0]):Object.values(S.teams).find(t=>t.league===ulg&&t.name===TEAM_NAMES[ulg][clamp(userIdx|0,0,TEAM_NAMES[ulg].length-1)][0]);ut.isUser=true;S.userTeamId=ut.id;
  for(const t of Object.values(S.teams)){tsd(t.name+'/r');fillRoster(t);dedupNames(t);autoLineup(t);}
  for(const t of overseasTeams()){tsd(t.name+'/f');if(!t.isUser&&osFarmFill(t))autoLineup(t);}S.osv=1;try{lgAnchorInit();fgn0Init();}catch(e){}
  tsd('stars');addStars();
  if(opt.arch){if(fixR&&opt.arch===true)krTeams().forEach((t,i)=>{tsd(t.name+'/a');applyArch(t,BAL.ARCH_OF[i],'roster');});   // 고정 선수단: 구단 유형(유망주·베테랑…)도 그 구단의 선수 구성 → 누가 맡든 같음
    else if(ulg==='KR'){tsd(ut.name+'/a');applyArch(ut,opt.arch===true?BAL.ARCH_OF[ui]:opt.arch,'roster');}}   // v103 (R085): 구단 유형(이름·목표·돈 효과)은 없앰 — 선수 구성만 구단마다 다르게 남김
  if(fixR)S.rng=seed|0;   // 여기부터(FA·일정·시즌 운)는 시드대로
  if(ulg!=='KR'){userFarmFill(ut);lgRosterParity();ut.fin=Object.assign(newFin(),ut.fin||{});ut.dev=ut.dev||[];ut.loan=0;ut.cash=Math.round(BAL.START_CASH[1]*(LG_ECON[ulg]||1));if(!(ut.rep>0))ut.rep=60;S.mgr.career=[{team:ut.id,name:ut.name,comp:compOf(ut),from:1,to:null}];}
  svcAll();S.lrV=1;S.pid0=S.nextId;S.payV=1;S.tierV=1;
  setGames(calDays());S.games=BAL.SEASON_GAMES;   // 유형은 선수 구성을 바꾸고, 전력 수준은 아래에서 실제 순위에 맞춘다
  calibrateKR();
  // v105 (R087): 리그 수준 맞춤 — 구단 유형·간판 스타가 더해져 한국 1군 주전 평균이 정한 수준(66)보다 3쯤 높았음(미국 2군=트리플A보다 위, 일본과 거의 같음).
  //   다른 리그처럼 주전 평균 ≈ 리그 수준 + 0.8이 되게 한국 구단 선수를 같은 만큼 내림. 연봉·몸값은 S.krAdj로 그대로 (보이는 금액·구단 살림 변화 없음)
  {const ts=krTeams();const a=[];for(const t of ts)for(const id of t.lineup.concat(t.rotation)){const q=P_(id);if(q)a.push(calcOvr(q));}const d=r1(BAL.LEVEL_OVR.KR1+BAL.KR_LVL_UP-a.reduce((x,y)=>x+y,0)/Math.max(1,a.length));
    if(d<-0.2){for(const t of ts){for(const id of t.roster.concat(t.dev||[])){const q=P_(id);if(!q)continue;for(const k in q.attrs)q.attrs[k]=clamp(r1(q.attrs[k]+d),20,99);q.pot=clamp(r1((q.pot||0)+d),30,99);}autoLineup(t);}S.krAdj=+Math.pow(BAL.VALUE_STEP,-d/10).toFixed(4);S.krShift=d;}}
  coreDamp();
  for(const id in S.players){const p=S.players[id];p.snap=snapOf(p);if(p.teamId!=null&&p.age<=25)p.deb=1;}   // 시작 선수단은 이미 데뷔한 선수로 본다
  ut.staff=starterStaff(ut,true);refreshStaffPool();
  for(const pid of ut.roster){const p=P_(pid);p.joinSnap={s:1,c:S.clock,ovr:r1(calcOvr(p)),val:calcValue(p),role:rosterRole(ut,pid).text};p.gmax=gIdx(gradeOf(calcOvr(p)));p.userLink=true;if(p.age<=23)p.devStart=r1(calcOvr(p));p.ovrStart=r1(calcOvr(p));if(p.contract.years<2)p.contract.years=2;p.scout=makeScout(p,0.45);p.base=JSON.parse(JSON.stringify(p.attrs));p.valHist.push([1,calcValue(p)]);}
  for(let i=0;i<40;i++){const p=genPlayer({pos:pick(ROSTER_TEMPLATE),lvl:BAL.LEVEL_OVR.FA,nat:ulg==='KR'?(rnd()<0.1?pick(['US','JP']):'KR'):(rnd()<0.75?ulg:pick(['US','KR','JP','MX'].filter(x=>x!==ulg)))});S.players[p.id]=p;S.fa.push(p.id);}
  for(const id in S.players){const p=S.players[id];if(!p.userLink){delete p.snap.attrs;delete p.base;}}
  genSchedule();
  aiAims(true);
  ensureSpon(ut);
  for(const t of krTeams())applySponsor(t);
  for(const lg of LATE_LG)addLateLeague(lg);
  if(opt.diff==='easy'||opt.diff==='hard')ut.cash=Math.round(ut.cash*DIFF_CASH[opt.diff]/100)*100;   /* v180: 난이도 — 시작 자금 ±20% */
  mgrStart();makeBudget();
  {const g=S.mgr&&S.mgr.cur&&S.mgr.cur.goal;news(`${ut.name} 감독 부임 · ${presTier(ut)} 구단 · 목표 ${g&&g.text?g.text:serKo(ut.league)+' 우승'}`,'sys');}   /* v201 (R173): 구단주 목표(goalFor)와 같은 문구 — 「목표 한국시리즈」 vs 「8위 이내」 어긋남 */
  titleCheck();if(opt.scen)scenApply(opt.scen);   // v102
  try{devSave();}catch(e){console.error(e);}   /* v165: 게임 전부터 우리 구단에서 오래 뛴 선수는 처음부터 프랜차이즈 */
  S.inboxSeen=S.newsSeq||0;   // v99: 시작할 때 쌓인 소식은 읽은 것으로 (새 소식은 그다음부터)
  return S;
}
// v96 (R080): 리그 간판 스타 — 실제 리그처럼 리그마다 몇 명은 확 튀는 홈런 타자·에이스가 있다 (2025 실제 홈런왕·평균자책점 1위 수준에 맞춘 리그 단위 값, 특정 선수를 본뜨지 않음)
// 같은 구단 안에 이름이 같은 선수가 없게 (실제 구단도 같은 이름이면 구분이 어려움) — 뒤에 만든 선수의 이름만 다시 짓는다
function dedupNames(t){const seen=new Set();for(const id of t.roster.concat(t.dev||[])){const p=P_(id);if(!p)continue;let k=0;while(seen.has(p.name)&&k++<12)p.name=genName(p.nat);seen.add(p.name);}}
function addStars(){for(const lg in BAL.STARS){const St=BAL.STARS[lg];const ts=shuffle(Object.values(S.teams).filter(t=>t.league===lg&&!t.farm));
    const bats=[];const pits=[];for(const t of ts){const ps=t.roster.map(P_);const b=ps.filter(p=>['1B','LF','RF','DH','3B'].includes(p.pos)).sort((x,y)=>calcOvr(y)-calcOvr(x))[0];const sp=ps.filter(p=>p.pos==='SP').sort((x,y)=>calcOvr(y)-calcOvr(x))[0];if(b)bats.push(b);if(sp)pits.push(sp);}
    bats.slice(0,St.slug).forEach(p=>{p.attrs.power=clamp(p.attrs.power+St.pw,15,99);p.attrs.contact=clamp(p.attrs.contact+2,15,99);p.attrs.eye=clamp(p.attrs.eye+3,15,99);if(p.age<26)p.age=ri(26,31);});
    pits.slice(St.slug,St.slug+St.ace).forEach(p=>{for(const k of ['stuff','control','movement'])if(p.attrs[k]!=null)p.attrs[k]=clamp(p.attrs[k]+St.ap,15,99);if(p.age<25)p.age=ri(25,30);});
    for(const p of bats.slice(0,St.slug).concat(pits.slice(St.slug,St.slug+St.ace))){p.attrs=Object.fromEntries(Object.entries(p.attrs).map(([k,v])=>[k,r1(v)]));p.pot=r1(Math.max(p.pot,calcOvr(p)));}}}
// ---------- v100 (R083 묶음 2): 사람 이야기 — 주장 · 라커룸 · 멘토 · 선수단에 한마디 · 기자 질문 · 경기 준비 훈련 ----------
function teamPs(t){return t.roster.map(P_).filter(p=>p&&!p.retired);}
// 자동 주장(AI 구단·처음): 24세 이상 자국 선수 중 리더십 높은 순, 매일 나오는 야수를 조금 더 (불펜 외국인이 주장이 되지 않게)
function autoCaptain(t){const sc=p=>perOf(p).ld+(isPitcher(p)?(p.pos==='SP'?-3:-8):0);const c=teamPs(t).filter(p=>p.age>=24&&!isFgnIn(p,t.league)).sort((a,b)=>sc(b)-sc(a)||b.age-a.age)[0]||teamPs(t)[0];return c?c.id:null;}
function lockerOf(t){t=t||userTeam();if(t.captain==null||!t.roster.includes(t.captain))t.captain=autoCaptain(t);const ps=teamPs(t);const cap=P_(t.captain);
  const leaders=ps.filter(p=>p.id!==t.captain&&perOf(p).ld>=65).sort((a,b)=>perOf(b).ld-perOf(a).ld).slice(0,3);const avg=ps.length?ps.reduce((a,p)=>a+(p.morale||60),0)/ps.length:60;
  const sad=ps.filter(p=>(p.morale||60)<35);const base=lockerBase(t,cap,leaders);
  t.mentors=(t.mentors||[]).filter(x=>{const m=P_(x.m),y=P_(x.y);return m&&y&&m.teamId===t.id&&y.teamId===t.id;});
  return {cap:t.captain,leaders:leaders.map(p=>p.id),avg:r1(avg),sad:sad.map(p=>p.id),base:r1(base),mentors:t.mentors.slice(),promises:ps.filter(p=>p.promise&&p.promise.s===S.season).map(p=>({pid:p.id,n:p.promise.n||0,on:p.promise.on||0}))};}
// 라커룸 기준 사기: 60 + (주장 리더십−55)×0.25, 주장이 불만(사기<40)이면 −4, 불만인 리더(사기<35)마다 −2
function lockerBase(t,cap,leaders){let b=60;if(cap){b+=(perOf(cap).ld-55)*0.25;if((cap.morale||60)<40)b-=4;}for(const l of leaders)if((l.morale||60)<35)b-=2;return b;}
// 매주(시즌 중 7일마다) 모든 구단: 선수 사기가 기준 쪽으로 8% 다가감 — 큰 사건(약속·면담)은 천천히 아묾
function lockerWeek(t){const L=lockerOf(t);const hurt=new Set((S.grievances||[]).map(g=>g.pid));for(const p of teamPs(t)){const m=p.morale==null?60:p.morale;if(m<L.base&&(hurt.has(p.id)||p.grudge===S.season||(p.promise&&p.promise.s===S.season)))continue;/* 면담 대기·서운함·약속 진행 중인 선수는 라커룸이 끌어올리지 않음 */p.morale=r1(clamp(m+(L.base-m)*0.08,0,100));}
  if(t.isUser){const cap=P_(L.cap);if(cap&&(cap.morale||60)<40&&S.capWarn!==S.season+':'+cap.id){S.capWarn=S.season+':'+cap.id;news(`[라커룸] 주장 ${cap.name}의 사기가 낮음 (${Math.round(cap.morale)}) — 선수단 분위기가 함께 가라앉음`,'n');}}}
function captainCands(){const ut=userTeam();return teamPs(ut).sort((a,b)=>perOf(b).ld-perOf(a).ld).map(p=>({pid:p.id,ld:perOf(p).ld,mo:Math.round(p.morale||60),age:p.age}));}
function setCaptain(pid){const ut=userTeam();const p=P_(pid);if(!p||!ut.roster.includes(pid))return '1군 명단의 선수만 주장이 될 수 있음';if(ut.captain===pid)return '이미 주장';
  const old=P_(ut.captain);if(old){old.morale=clamp((old.morale||60)-6,0,100);}p.morale=clamp((p.morale||60)+5,0,100);ut.captain=pid;
  news(`[라커룸] 새 주장 ${p.name} (리더십 ${perOf(p).ld})${old?` — 전 주장 ${old.name} 사기 −6`:''}`,'n');return null;}
// 멘토: 28세↑·리더십 55↑ 선배 → 24세↓ 후배(투수는 투수, 타자는 타자), 최대 3짝. 후배 성장 +(리더십−50)×0.2% (최대 +9%)
function mentorCands(){const ut=userTeam();const ps=ut.roster.concat(ut.dev||[]).map(P_).filter(Boolean);const used=new Set((ut.mentors||[]).flatMap(x=>[x.m,x.y]));
  return {m:ps.filter(p=>p.age>=28&&perOf(p).ld>=55&&ut.roster.includes(p.id)&&!used.has(p.id)).sort((a,b)=>perOf(b).ld-perOf(a).ld).map(p=>p.id),y:ps.filter(p=>p.age<=24&&!used.has(p.id)).sort((a,b)=>a.age-b.age).map(p=>p.id)};}
function setMentor(m,y){const ut=userTeam();ut.mentors=ut.mentors||[];const M=P_(m),Y=P_(y);if(!M||!Y)return '선수를 찾을 수 없음';if(ut.mentors.length>=3)return '멘토 짝은 3개까지';
  const C=mentorCands();if(!C.m.includes(m))return '멘토는 1군 28세 이상·리더십 55 이상 선수만 됨';if(!C.y.includes(y))return '후배는 24세 이하 선수만 됨';if(isPitcher(M)!==isPitcher(Y))return '투수는 투수끼리, 타자는 타자끼리 짝을 지음';
  ut.mentors.push({m,y,s:S.phase==='offseason'?S.season+1:S.season});news(`[라커룸] 멘토 짝: ${M.name} → ${Y.name} (성장 +${Math.round(Math.max(0,perOf(M).ld-50)*GROW_FX.men*100)}%)`,'n');return null;}
function delMentor(y){const ut=userTeam();ut.mentors=(ut.mentors||[]).filter(x=>x.y!==y);}
// 우리 경기 끝: 한마디·기자 질문용 기록, 경기 준비 훈련 한 경기 소모(대가 포함)
function ugAfter(lg){try{oreqGame(lg);}catch(e){}const ut=userTeam();const my=lg.home===ut.id?1:0;const a=lg.score[my],b=lg.score[1-my];const ps=Object.keys(lg.box).map(Number).filter(id=>{const p=P_(id);const x=lg.box[id];return p&&p.teamId===ut.id&&(x.g||x.pG);});
  const res=S.schedule.filter(g=>g.res&&!g.post&&isUserGame(g)).sort((x,y)=>y.day-x.day);let st=0,w0=null;for(const g of res){const m=g.home===ut.id?g.res.hs:g.res.as,o=g.home===ut.id?g.res.as:g.res.hs;const w=m>o;if(m===o)break;if(w0===null)w0=w;if(w!==w0)break;st++;}
  const km=keyMoment(lg);let q=null;
  if(km&&km.ours&&/끝내기|노히트|사이클/.test(km.k))q={k:'hero',t:`「${km.k} 장면, 어떻게 보셨습니까?」`};else if(st>=3&&w0)q={k:'win',t:`「${st}연승입니다. 비결이 뭡니까?」`};else if(st>=3&&!w0)q={k:'lose',t:`「${st}연패입니다. 해법이 있습니까?」`};
  S.lastUG={d:S.day,win:a>b,tie:a===b,margin:Math.abs(a-b),ps,talked:false,press:q,pressed:false};
  if(S.prep&&S.prep.left>0){const k=S.prep.k;if(k==='bat'||k==='pit'){for(const id of ps){const p=P_(id);if(k==='bat'?!isPitcher(p):isPitcher(p))p.fatigue=Math.min(100,(p.fatigue||0)+3);}}else if(k==='rest'){for(const p of teamPs(ut))p.fatigue=Math.max(0,(p.fatigue||0)-6);}S.prep.left--;if(S.prep.left<=0){news(`[훈련] 경기 준비 훈련(${PREP_KO[k]}) 3경기가 끝남`,'n');S.prep=null;}}}
function lastUG(){return S.lastUG||null;}
// 선수단에 한마디 (경기 뒤 한 번): 칭찬·분발·차분히 — 결과와 선수 성실성에 따라 그날 뛴 선수 사기가 오르내림
function teamTalk(kind){const L=S.lastUG;if(!L||L.talked)return {ok:false,msg:'이번 경기는 이미 한마디 함'};if(!['praise','push','calm'].includes(kind))return {ok:false};let up=0,dn=0;
  for(const id of L.ps){const p=P_(id);if(!p)continue;const wk=perOf(p).wk;let d;
    if(L.win)d=kind==='praise'?3:kind==='push'?(wk>=65?1:-1):1;else if(L.tie)d=kind==='calm'?2:1;else d=kind==='praise'?1:kind==='push'?(wk>=60?3:-2):(L.margin>=5?2:1);
    p.morale=clamp((p.morale||60)+d,0,100);if(d>0)up++;else if(d<0)dn++;}
  L.talked=kind;const KO={praise:'칭찬',push:'분발 촉구',calm:'차분히'};news(`[라커룸] 경기 뒤 한마디(${KO[kind]}): 사기 오름 ${up}명${dn?` · 내림 ${dn}명`:''}`,'n');return {ok:true,up,dn,kind};}
// 기자 질문 (연승·연패 3+ 또는 끝내기·노히트·사이클 뒤 한 번)
function pressAnswer(kind){const L=S.lastUG;if(!L||!L.press||L.pressed)return {ok:false};const ut=userTeam();let up=0,dn=0,rep=0;
  if(kind==='trust'){for(const p of teamPs(ut)){p.morale=clamp((p.morale||60)+2,0,100);up++;}}
  else if(kind==='demand'){for(const p of teamPs(ut)){const d=perOf(p).wk>=60?2:-2;p.morale=clamp((p.morale||60)+d,0,100);if(d>0)up++;else dn++;}}
  else if(kind==='fans'){rep=1;ut.rep=clamp((ut.rep||50)+1,5,100);}else return {ok:false};
  L.pressed=kind;const KO={trust:'「선수들을 믿습니다」',demand:'「더 잘해야 합니다」',fans:'「팬들 덕분입니다」'};news(`[기자] ${L.press.t} → ${KO[kind]}${up||dn?` — 사기 오름 ${up}명${dn?` · 내림 ${dn}명`:''}`:''}${rep?' — 구단 인기 +1':''}`,'n');return {ok:true,up,dn,rep};}
// 경기 준비 훈련: 다음 우리 3경기 — 타격(타자 컨택·파워·선구 +1.5, 뛴 타자 피로 +3) · 투구(투수 구위·제구·무브 +1.5, 던진 투수 피로 +3) · 회복(능력 그대로, 경기마다 전원 피로 −6)
const PREP_KO={bat:'타격',pit:'투구',rest:'회복'};const PREP_FX={bat:{contact:1.5,power:1.5,eye:1.5},pit:{stuff:1.5,control:1.5,movement:1.5},rest:{}};
function setPrep(k){if(k==='none'){S.prep=null;return null;}if(!PREP_KO[k])return '없는 훈련';if(S.phase!=='season')return '시즌 중에만 고를 수 있음';S.prep={k,left:3};news(`[훈련] 경기 준비 훈련: ${PREP_KO[k]} (다음 우리 3경기)`,'n');return null;}
// ---------- v99 (R083 묶음 1): 한눈에 ----------
// 받은 소식 안 읽음: 소식마다 일련번호(i). 수신함을 열면 그때까지 읽은 것으로. 예전 저장의 번호 없는 소식은 읽은 것으로 봄
function unreadN(){const seen=S.inboxSeen||0;const L=(S.news||[]).filter(n=>n.i&&n.i>seen);return L.filter(newsMine).length;}
/* v203 (R175): 「새 소식 n」은 우리 이야기만 — 다른 구단끼리 소식(리그 · 해외)은 소식함에만 */
function newsMine(n){if(!n)return false;if(['sys','fin','team','growth','grow','scout','offer','alumni'].includes(n.kind))return true;const ut=userTeam();if(!ut)return true;const t=String(n.text||'');if(t.includes(ut.name))return true;for(const id of ut.roster.concat(ut.dev||[])){const p=P_(id);if(p&&t.includes(p.name))return true;}return false;}
function markRead(){S.inboxSeen=S.newsSeq||0;}
// 앞으로 n일: 우리 경기(상대·홈/원정) + 큰 날(임대 마감·올스타·트레이드 마감·정규 시즌 마지막 경기) — 모두 실제 일정·규칙 값
function keyDays(n){const ut=userTeam();n=n||14;const out=[];if(S.phase!=='season')return out;const last=Math.max(...S.schedule.filter(g=>!g.post&&isUserGame(g)).map(g=>g.day));
  const big={};const add=(d,t)=>{(big[d]=big[d]||[]).push(t);};if(ut.league==='KR'){add(loanDeadline(),'임대 마감');add(tradeDeadline(),'트레이드 마감');}add(asDay(),'올스타전');add(last,'정규 시즌 마지막');
  for(let d=S.day;d<S.day+n;d++){const gi=S.schedule.findIndex(g=>g.day===d&&isUserGame(g));const g=gi>=0?S.schedule[gi]:null;if(d>last&&!g)break;
    out.push({d,gi,opp:g?(g.home===ut.id?g.away:g.home):null,home:g?g.home===ut.id:null,post:!!(g&&g.post),res:g&&g.res?{my:g.home===ut.id?g.res.hs:g.res.as,op:g.home===ut.id?g.res.as:g.res.hs}:null,big:big[d]||[]});}
  return out;}
// 구단 지표: 지금 선수단의 이번 시즌 기록 합(타율·평균자책)과 구단 경기 기록(경기당 득점·실점), 같은 리그 순위
function teamAgg(t){const o={ab:0,h:0,hr:0,outs:0,er:0};for(const id of t.roster){const p=P_(id);if(!p||!p.cur)continue;o.ab+=p.cur.ab||0;o.h+=p.cur.h||0;o.hr+=p.cur.hr||0;o.outs+=p.cur.pOuts||0;o.er+=p.cur.pER||0;}const g=Math.max(1,t.rec.w+t.rec.l+(t.rec.tie||0));
  return {avg:o.ab?o.h/o.ab:0,era:o.outs?o.er*27/o.outs:0,hr:o.hr,rs:(t.rec.rs||0)/g,ra:(t.rec.ra||0)/g,g:t.rec.w+t.rec.l+(t.rec.tie||0)};}
// 경기 전 준비: 상대 순위·최근 흐름·지표(리그 순위) · 예상 선발 · 상대 핵심 타자 · 맞대결 · 우리 쪽 피로·부상
function preMatch(gi){const ut=userTeam();const g=S.schedule[gi];if(!g||!isUserGame(g))return null;const home=g.home===ut.id;const opp=S.teams[home?g.away:g.home];const cp=compOf(ut);let ts=compTeams(cp);let st=standings(cp);
  if(!ts.some(t=>t.id===opp.id)){const pc=t=>(t.rec.w+t.rec.l)?t.rec.w/(t.rec.w+t.rec.l):0;ts=Object.values(S.teams).filter(t=>t.league===ut.league&&t.roster&&t.roster.length);st=ts.slice().sort((a,b)=>pc(b)-pc(a)||a.id-b.id);}   /* v169 (R140): 다른 지구 · 리그 상대(미국 교류전)면 리그 전체로 견줌 — 예전엔 일정 화면에서 오류 */
  const A={};for(const t of ts)A[t.id]=teamAgg(t);const rk=(id,k,asc)=>{const v=ts.map(t=>A[t.id][k]).sort((a,b)=>asc?a-b:b-a);return v.indexOf(A[id][k])+1;};
  const res=(t,x)=>{const my=x.home===t.id?x.res.hs:x.res.as,op=x.home===t.id?x.res.as:x.res.hs;return my>op?'W':my<op?'L':'D';};
  const last5=t=>S.schedule.filter(x=>x.res&&!x.post&&(x.home===t.id||x.away===t.id)).sort((a,b)=>b.day-a.day).slice(0,5).map(x=>res(t,x));
  const h2h=S.schedule.filter(x=>x.res&&!x.post&&((x.home===ut.id&&x.away===opp.id)||(x.home===opp.id&&x.away===ut.id)));const hw=h2h.filter(x=>res(ut,x)==='W').length,hl=h2h.filter(x=>res(ut,x)==='L').length;
  const spOf=t=>{if(!t.rotation.length)return null;const k=S.schedule.filter(x=>!x.res&&x.day>=S.day&&x.day<g.day&&(x.home===t.id||x.away===t.id)).length;const id=t.rotation[(t.rotIdx+k)%t.rotation.length];const p=P_(id);return p&&!p.inj?{pid:id,sure:k===0}:null;};
  const kb=opp.lineup.map(P_).filter(p=>p&&p.cur).map(p=>{const c=p.cur;const ops=c.ab?((c.h+c.bb)/Math.max(1,c.ab+c.bb)+(c.h+c.d2+2*c.d3+3*c.hr)/c.ab):0;return {pid:p.id,pa:c.pa||0,ops,avg:c.ab?c.h/c.ab:0,hr:c.hr||0,ovr:calcOvr(p)};});
  const enough=kb.filter(x=>x.pa>=20);const key=(enough.length>=3?enough.sort((a,b)=>b.ops-a.ops):kb.sort((a,b)=>b.ovr-a.ovr)).slice(0,3);
  const tired=ut.lineup.map(P_).filter(p=>p&&(p.fatigue||0)>=60).map(p=>({pid:p.id,f:Math.round(p.fatigue)}));const inj=ut.roster.map(P_).filter(p=>p&&p.inj).map(p=>({pid:p.id,days:p.inj.left||0,type:p.inj.type}));
  const side=t=>({id:t.id,rank:st.findIndex(x=>x.id===t.id)+1,w:t.rec.w,l:t.rec.l,last5:last5(t),agg:A[t.id],rk:{avg:rk(t.id,'avg'),era:rk(t.id,'era',true),rs:rk(t.id,'rs'),ra:rk(t.id,'ra',true)},sp:spOf(t)});
  return {gi,day:g.day,home,n:ts.length,me:side(ut),op:side(opp),h2h:{w:hw,l:hl,g:h2h.length},key,tired,inj,park:parkOf(home?ut:opp).name,post:!!g.post};}
// 스쿼드 플래너: 자리별 올해·내년·2년 뒤 주전·백업 (예상 = 지금 종합 + 나이·잠재력·성장형으로 어림, 계약이 끝나는 해부터는 빠짐)
const PLAN_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH','SP','RP'];
function projOvr(p,y){let o=calcOvr(p);for(let k=0;k<y;k++){const a=p.age+k;if(a<(p.peakAge||28))o+=Math.min(3,Math.max(0,(p.pot-o))*0.35);else if(a>=33)o-=2.5;else if(a>=31)o-=1;}return r1(o);}
function squadPlan(){const ut=userTeam();const ps=ut.roster.concat(ut.dev||[]).map(P_).filter(p=>p&&!p.retired&&!(p.loan&&p.loan.from!==ut.id));const lvl=levelOf(ut);
  const fits=(p,pos)=>pos==='DH'?!isPitcher(p):pos==='SP'?p.pos==='SP':pos==='RP'?p.pos==='RP':p.pos===pos;const need={SP:5,RP:3};
  const used=[new Set(),new Set(),new Set()];   // 지명타자는 다른 자리 주전을 뺀 타자 중에서 (같은 선수가 두 자리에 안 나오게)
  const rows=['C','1B','2B','3B','SS','LF','CF','RF','SP','RP','DH'].map(pos=>{const ys=[0,1,2].map(y=>{const c=ps.filter(p=>fits(p,pos)&&!(pos==='DH'&&used[y].has(p.id))&&(y===0||(p.contract&&p.contract.years>y))&&!(y===0&&S.pendingFA.includes(p.id))).map(p=>({pid:p.id,o:projOvr(p,y),last:p.contract&&p.contract.years===y+1,age:p.age+y})).sort((a,b)=>b.o-a.o);
      const k=need[pos]||1;const top=c.slice(0,k);const back=c[k]||null;const weak=top.length<k||top[top.length-1].o<lvl-5;if(!['SP','RP','DH'].includes(pos))for(const t of top)used[y].add(t.pid);return {top,back,weak};});return {pos,ys};}).sort((a,b)=>PLAN_POS.indexOf(a.pos)-PLAN_POS.indexOf(b.pos));
  return {rows,lvl:r1(lvl),season:S.season};}
// ---------- v96 (R080): 보고서 「따라갈 것」 ----------
// 결정적 장면 한 장 (경기 결과): 대기록 > 끝내기 > 결승타. 모두 그 경기 기록(lg.box·lg.log)에서 — 지어내지 않음
function keyMoment(lg){if(!lg||!lg.done)return null;const ut=userTeam();const my=lg.home===ut.id?1:0;const tn=side=>S.teams[side===1?lg.home:lg.away].name;const nm=id=>S.players[id]?S.players[id].name:'';
  const sideOfP=id=>{const p=S.players[id];return p&&p.teamId===lg.home?1:p&&p.teamId===lg.away?0:null;};const L=[];
  for(const id in lg.box){const b=lg.box[id];const sd=sideOfP(+id);if(sd==null)continue;
    if(b.pOuts>=27&&b.pH===0)L.push({k:'노히트',pr:100,pid:+id,side:sd,t:`${nm(id)}, 9이닝 노히트 노런 — 안타 0 · 삼진 ${b.pSO}`});
    else if(b.pOuts>=27&&b.pR===0)L.push({k:'완봉',pr:60,pid:+id,side:sd,t:`${nm(id)}, 9이닝 완봉 — ${b.pH}피안타 ${b.pSO}삼진`});
    if(b.h&&b.d2>=1&&b.d3>=1&&b.hr>=1&&b.h-b.d2-b.d3-b.hr>=1)L.push({k:'사이클링 히트',pr:95,pid:+id,side:sd,t:`${nm(id)}, 단타·2루타·3루타·홈런 — 사이클링 히트 (${b.ab}타수 ${b.h}안타)`});
    if(b.hr>=3)L.push({k:'한 경기 '+b.hr+'홈런',pr:80,pid:+id,side:sd,t:`${nm(id)}, 한 경기 홈런 ${b.hr}개 · ${b.rbi}타점`});
    if(b.pSO>=12)L.push({k:b.pSO+'탈삼진',pr:50,pid:+id,side:sd,t:`${nm(id)}, 삼진 ${b.pSO}개 (${Math.floor(b.pOuts/3)}이닝)`});
    if(b.h>=4&&b.hr<3)L.push({k:b.h+'안타',pr:35,pid:+id,side:sd,t:`${nm(id)}, ${b.ab}타수 ${b.h}안타 ${b.rbi}타점`});}
  const pa=lg.log.filter(e=>e.sc1&&e.pid!=null&&e.sc0);const end=lg.log.find(e=>e.type==='end');const w=lg.score[1]>lg.score[0]?1:0;
  if(end&&/끝내기/.test(end.text)&&pa.length){const e=pa[pa.length-1];L.push({k:'끝내기',pr:90,pid:e.pid,side:1,t:`${e.inn}회말 ${e.text}`,sc:`${e.sc1[0]} : ${e.sc1[1]}`});}
  // 결승타: 이긴 팀이 마지막으로 앞서 나간(동점·열세 → 리드) 타석 — 그 뒤로 다시 동점·역전이 없었던 것
  if(lg.score[0]!==lg.score[1]){let gw=null;for(const e of pa){const d0=(e.sc0[w]-e.sc0[1-w]),d1=(e.sc1[w]-e.sc1[1-w]);if(e.half===w&&d0<=0&&d1>0)gw={e,rev:d0<0};else if(d1<=0)gw=null;}
    if(gw&&!L.some(x=>x.k==='끝내기')){const e=gw.e;L.push({k:gw.rev?'역전 결승타':'결승타',pr:gw.rev?45:30,pid:e.pid,side:w,t:`${e.inn}회${e.half?'말':'초'} ${e.text}`,sc:`${e.sc1[0]} : ${e.sc1[1]}`});}}
  if(!L.length)return null;L.sort((a,b)=>(b.pr+(b.side===my?5:0))-(a.pr+(a.side===my?5:0)));const x=L[0];return Object.assign({ours:x.side===my,team:tn(x.side)},x);}
/* v210 (R183): 우리가 게임 중에 뽑은 선수의 1군 첫 홈런 · 첫 승 → 반짝 광고(시즌 한 번) · 소식 — 그 경기 기록(lg.box)에서만 */
function firstsGame(lg){const ut=userTeam();if(!ut||!lg||!lg.box||!S.pid0)return null;for(const id in lg.box){const p=P_(+id);const b=lg.box[id];if(!p||p.teamId!==ut.id||+id<S.pid0||!homegrown(p,ut))continue;
    const h1=(p.hist||[]).filter(h=>h.lg===ut.league&&h.st);const hr0=h1.reduce((a,h)=>a+(h.st.hr||0),0)+((p.cur&&p.cur.hr)||0)-(b.hr||0);const w0=h1.reduce((a,h)=>a+(h.st.pW||h.st.w||0),0)+((p.cur&&p.cur.pW)||0)-(b.pW||0);
    let k=null;if(b.hr>0&&hr0===0)k='홈런';else if(b.pW&&w0===0)k='승';if(!k)continue;const d=dftOf(p);news(`[첫 기록] ${p.name} · 1군 첫 ${k}${d&&d.s?` · ${yr(d.s)} 드래프트`:''}`,'growth');sponFlash('first',`${p.name} 1군 첫 ${k}`);return {pid:p.id,k};}return null;}
/* v206 (R178): 언더독 한 방 — 장비 낀 우리 타자가 종합 10 이상 높은 A급 이상 투수에게 홈런 · 결승타 · 끝내기, 장비 낀 우리 선발이 종합 10 이상 높은 상대 선발을 이기고 6이닝 3자책 이하.
   그 경기 기록(lg.log · lg.box)에서만 · 한 경기 한 줄 · 난수 없음 */
/* v235 (R208): 언더독 성공 = 한 함수(udPaOk) — 알림 · 판정 · 소식 · 결산이 같음. 장비 능력별: 배트(컨택) 안타 · 홈런, 파워 장타 · 홈런, 헬멧(선구) 볼넷, 스파이크(주력) 도루 · 내야안타 */
function udFx(q){return new Set((q&&q.eq||[]).map(e=>typeof e==='string'?e:e&&e.k).flatMap(k=>EQUIP[k]?Object.keys(EQUIP[k].fx).filter(a=>EQUIP[k].fx[a]>0):[]));}
function udPaOk(B,e){if(!B||!e||e.pid!==B.id)return null;const F=udFx(B);const t=e.type;const hit=t==='1b'||t==='2b'||t==='3b'||t==='hr';
  if(t==='hr'&&(F.has('power')||F.has('contact')))return '홈런';if(hit&&t!=='1b'&&(F.has('power')||F.has('contact')))return '장타';if(t==='1b'&&F.has('contact'))return '안타';
  if((t==='walk'||t==='ibb')&&F.has('eye'))return '볼넷';if(t==='sb'&&F.has('speed'))return '도루';if(t==='1b'&&F.has('speed')&&/내야안타/.test(e.text||''))return '내야안타';return null;}
const UD_PR={'결승타':5,'끝내기':5,'홈런':4,'선발승':3,'장타':2,'안타':1,'내야안타':1,'도루':1,'볼넷':1};
function udBig(k){return (UD_PR[k]||0)>=2;}   /* v238 (R211): 언더독 「한 방」(홈런 · 장타 · 결승타 · 끝내기 · 선발승) — 소식 · 큰 컷 · 하이라이트 / 그 밖은 「출루」(알림 · 결산 숫자만) */
function eqUnderGame(lg){if(!lg||!lg.done)return null;const ut=userTeam();const my=lg.home===ut.id?1:0;const km=keyMoment(lg);const L=[];const gap=(o0,o1)=>o1-o0>=EQ_FX.udGap&&o1>=EQ_FX.udMin;
  for(const e of lg.log){if(e.half!==my||e.pid==null||e.pit==null||!e.sc0)continue;const B=P_(e.pid),P=P_(e.pit);if(!B||!P||B.teamId!==ut.id||!(B.eq&&B.eq.length))continue;
    const o0=r1(calcOvr(B)),o1=r1(calcOvr(P));if(!gap(o0,o1))continue;let k=udPaOk(B,e);if(!k)continue;
    if(km&&km.ours&&km.pid===B.id&&/결승타|끝내기/.test(km.k)&&km.t===`${e.inn}회${e.half?'말':'초'} ${e.text}`)k=km.k.match(/결승타|끝내기/)[0];L.push({k,pr:UD_PR[k]||1,B,P,o0,o1});}
  if(lg.score[my]>lg.score[1-my]){let sp=null,osp=null;for(const id in lg.box){const b=lg.box[id];if(!b.pGS)continue;const q=P_(+id);if(!q)continue;if(q.teamId===ut.id)sp=q;else osp=q;}
    if(sp&&osp&&sp.eq&&sp.eq.length){const b=lg.box[sp.id];const o0=r1(calcOvr(sp)),o1=r1(calcOvr(osp));if(b.pOuts>=18&&b.pER<=3&&gap(o0,o1))L.push({k:'선발승',pr:3,B:sp,P:osp,o0,o1});}}
  if(!L.length)return null;S.ud=S.ud||[];const recs=[];
  for(const x of L){const B=x.B;const rec={s:S.season,d:S.day,pid:B.id,vp:x.P.id,k:x.k,o0:x.o0,o1:x.o1,g0:gradeOf(x.o0),g1:gradeOf(x.o1),it:B.eq.slice(),big:udBig(x.k)?1:0};if(!rec.big)rec.seen=1;recs.push(rec);if(!B.ud||B.ud.s!==S.season)B.ud={s:S.season,n:0};B.ud.n++;}
  const top=recs.map((r,i)=>[r,L[i]]).sort((a,b)=>b[1].pr-a[1].pr||(b[1].o1-b[1].o0)-(a[1].o1-a[1].o0))[0];for(const r of recs.slice().reverse())if(r!==top[0])S.ud.unshift(r);S.ud.unshift(top[0]);S.ud=S.ud.slice(0,80);
  const rec=top[0],x=top[1];rec.n=recs.length;if(!rec.big)return rec;news(`[언더독] ${x.B.name}(${rec.g0} ${Math.round(x.o0)}) · ${rec.it.map(k=>EQUIP[k]?EQUIP[k].name:'').filter(Boolean).join(' · ')} · ${x.P.teamId!=null&&S.teams[x.P.teamId]?S.teams[x.P.teamId].name+' ':''}${x.P.name}(${rec.g1} ${Math.round(x.o1)}) 상대 ${x.k}${recs.length>1?` 외 ${recs.length-1}번`:''}`,'growth');return rec;}   /* v216: 상대 구단 — 우리 선수와 동명이인 */
// 트레이드 시장 한눈에: 구단별 사정(운영 목표·원하는 자리) · 리빌딩/재정 구단의 매물 · 우리 판매 등록 선수를 원할 만한 구단 (계산은 tradeEval·tradeWants와 같은 기준)
function tradeMarket(){const ut=userTeam();const teams=lrLgTeams(ut.league).filter(t=>!t.isUser);const wp=t=>{const g=t.rec.w+t.rec.l;return g?t.rec.w/g:0.5;};const st=ut.league==='KR'?standings(1):lrLgTeams(ut.league).slice().sort((a,b)=>wp(b)-wp(a));   /* v253: 맡은 리그 구단끼리(미국 구단인데 한국 구단 매물이던 것) */if(ut.league!=='KR'&&teams.some(t=>!t.aim))aiAimsLg(true,ut.league);
  const T=teams.map(t=>({id:t.id,name:t.name,aim:aimOf(t),aimKo:AIM_KO[aimOf(t)]||'',rank:st.findIndex(x=>x.id===t.id)+1,wants:tradeWants(t)})).sort((a,b)=>a.rank-b.rank);
  const sell=[];for(const t of teams){const a=aimOf(t);if(a!=='rebuild'&&a!=='money')continue;const core=tradeCore(t);for(const id of t.roster){const p=P_(id);if(!p||p.loan||core.includes(id)||negBurnt(id))continue;if(a==='rebuild'?p.age>=29:(p.contract&&p.contract.salary>=salaryFor(p,t.league)*1.1))sell.push({pid:id,tid:t.id,why:a==='rebuild'?'리빌딩 · 베테랑 저평가':'재정 회복 · 연봉 감축'});}}
  sell.sort((a,b)=>calcOvr(P_(b.pid))-calcOvr(P_(a.pid)));
  const ours=S.market.listed.map(P_).filter(p=>p&&p.teamId===ut.id).map(p=>({pid:p.id,fits:T.filter(x=>x.wants.includes(p.pos)||(isPitcher(p)&&x.wants.some(w=>w==='SP'||w==='RP'))).map(x=>x.id)}));
  return {teams:T,sell:sell.slice(0,8),ours,open:tradeOpen()};}
// 코치에게 맡김: 고른 일만 코치가 대신 (기본은 모두 직접)
const DLG_KO={lineup:'라인업 · 타순 · 코치가 짬 · 육성 계획 유지',renew:'겨울 재계약 · 코치가 고른 선수만 · 요구액대로'};
function dlgOn(k){return !!(S&&S.settings&&S.settings.dlg&&S.settings.dlg[k]);}
function setDlg(k,v){if(!DLG_KO[k])return;S.settings=S.settings||{};S.settings.dlg=S.settings.dlg||{};S.settings.dlg[k]=!!v;}
function coachKeeps(){const ut=userTeam();const ps=ut.roster.map(P_).filter(Boolean);const ovs=ps.map(calcOvr).sort((a,b)=>b-a);const cut=ovs[Math.min(ovs.length-1,17)]||0;   // 1군 상위 18명 안 = 주전급
  return S.pendingFA.filter(id=>{const p=P_(id);if(!p||p.teamId!==ut.id||p.grudge)return false;const o=calcOvr(p);return (o>=cut&&p.age<=33)||(p.age<=25&&p.pot-o>=8);});}
// 선수 이름 바꾸기 (우리 선수만) — 2~10자, 한글·영문·공백·가운뎃점
function renamePlayer(pid,name){const p=P_(pid);const ut=userTeam();if(!p||(p.teamId!==ut.id&&!(ut.dev||[]).includes(pid)))return '우리 선수만 이름을 바꿀 수 있음';name=String(name||'').trim().replace(/\s+/g,' ');
  if(name.length<2||name.length>10)return '이름은 2~10자로 쓰기';if(!/^[가-힣A-Za-z ·]+$/.test(name))return '이름은 한글·영문만 쓸 수 있음';if(name===p.name)return '지금 이름과 같음';
  const old=p.name;p.name=name;p.akaOld=p.akaOld||old;news(`${old} 선수의 이름을 「${name}」${josa(name,'으로','로').slice(name.length)} 바꿈`,'sys');return null;}
// 최근 30일 가장 많이 오른 우리 선수 (성장 기록 p.log의 같은 시즌·30일 안 변화 합)
function risers(n){const ut=userTeam();const out=[];for(const id of ut.roster.concat(ut.dev||[])){const p=P_(id);if(!p)continue;const L=(p.log||[]).filter(x=>x.s===S.season&&x.dd!=null&&x.dd>S.day-30);const d=r1(L.reduce((a,x)=>a+(x.d||0),0));if(d>0)out.push({pid:id,d,ovr:r1(calcOvr(p))});}return out.sort((a,b)=>b.d-a.d).slice(0,n||5);}
// 구단 라인업 한 장: 타순(포지션·종합·올 시즌 기록) + 선발 로테이션 + 마무리 — 지금 그 구단의 실제 편성
function teamSheet(tid){const t=S.teams[tid];if(!t)return null;if(!t.lineup||!t.lineup.length)autoLineup(t);const bat=t.lineup.map((id,i)=>{const p=P_(id);return p?{pid:id,n:i+1,pos:(t.pos&&t.pos[id])||p.pos,ovr:r1(calcOvr(p)),avg:p.cur.ab?(p.cur.h/p.cur.ab).toFixed(3).replace(/^0/,''):'-',hr:p.cur.hr||0}:null;}).filter(Boolean);
  const rot=(t.rotation||[]).map(id=>{const p=P_(id);return p?{pid:id,ovr:r1(calcOvr(p)),era:p.cur.pOuts?(p.cur.pER*27/p.cur.pOuts).toFixed(2):'-',w:p.cur.pW||0,l:p.cur.pL||0}:null;}).filter(Boolean);
  const cl=t.closer!=null&&P_(t.closer)?{pid:t.closer,ovr:r1(calcOvr(P_(t.closer))),sv:P_(t.closer).cur.pSV||0}:null;return {tid,name:t.name,bat,rot,cl,aim:AIM_KO[aimOf(t)]||''};}
function registerPlayer(p){S.players[p.id]=p;return p;}
// 시작 전력: 기본 위상에 맞춰 주전 전력을 조금씩 벌린다 (리그 평균은 그대로). 실제 성적은 쓰지 않는다
function calibrateKR(){const ts=krTeams();
  for(let pass=0;pass<3;pass++){const pw=ts.map(t=>teamPower(t).power);const mean=pw.reduce((a,b)=>a+b,0)/pw.length;
    ts.forEach((t,k)=>{const tgt=mean+(presOf(t)-BAL.PRES_NORM[1])*BAL.KR_STR_K;const d=tgt-pw[k];if(Math.abs(d)<0.05)return;
      for(const pid of t.roster){const p=P_(pid);for(const x in p.attrs)p.attrs[x]=clamp(p.attrs[x]+d,20,99);}});}
  for(const t of ts)autoLineup(t);}
// 시즌 길이: 36(빠르게)·72(보통)·144(프로, 실제 한국 프로야구). 일정·수입·성장은 경기 수에 맞춰 환산해 시즌 전체 총량은 같게 유지
function setGames(g){BAL.SEASON_GAMES=g;}
function gf(){return ((S&&S.kg)||BAL.SEASON_GAMES)/28;}
// 리그마다 실제 경기 수 (한국 144 · 일본 143 · 대만 120 · 미국 162). 테스트용 짧은 시즌이면 같은 비율로 줄인다
function lgGames(lg){const kg=(S&&S.kg)||BAL.SEASON_GAMES;if(!lg||lg==='KR'||lg===1)return kg;const L=BAL.LEAGUES[lg];return L?Math.max(6,Math.round(L.games*kg/144)):kg;}
// 달력(시즌 일수) = 한국 경기 수와 우리 리그 경기 수 중 큰 쪽. 경기 수가 적은 리그는 그만큼 쉬는 날이 고르게 끼어든다
function calDays(){const pl=playLg();return Math.max((S&&S.kg)||BAL.SEASON_GAMES,pl?lgGames(pl):0);}
function spreadDays(n,D){const out=[];for(let k=0;k<n;k++)out.push(1+Math.floor(k*D/n));return out;}
function userGames(t){t=t||userTeam();return lgGames(t.league);}
function dayAt(fr){return Math.max(1,Math.round(BAL.SEASON_GAMES*fr));}
function loanDeadline(){return dayAt(0.5);}
function setNextGames(g){g=+g;if(!BAL.SEASON_OPTIONS.includes(g))return BAL.SEASON_OPTIONS.join('·')+'경기 중에서 고르기';if(S.phase==='offseason'&&g!==S.games){S.nextGames=g;return null;}if(S.phase==='season'){S.nextGames=g===S.games?null:g;return null;}S.nextGames=null;return null;}
function genSchedule(){
  S.schedule=[];
  // 10개 구단 풀리그: 9라운드 × (경기 수 ÷ 9) 사이클. 하루에 5경기, 모든 구단이 매일 1경기. 사이클마다 홈·원정을 바꾼다
  const ids=krTeams().map(t=>t.id);const rounds=rrRounds(ids);const R=rounds.length;
  const C=Math.max(1,Math.round(lgGames('KR')/R));const days=spreadDays(C*R,BAL.SEASON_GAMES);let k=0;for(let c=0;c<C;c++)for(let r=0;r<R;r++){const day=days[k++];for(const [h,a] of rounds[r]){const flip=c%2===1;S.schedule.push({day,div:1,home:flip?a:h,away:flip?h:a,res:null});}}
  const pl=playLg();if(pl)genLeagueSchedule(pl);
  S.schedule.sort((a,b)=>a.day-b.day||String(a.div).localeCompare(String(b.div)));
  futInit();
}
function rrRounds(ids){const arr=ids.slice();if(arr.length%2)arr.push(null);const n=arr.length,R=n-1,half=n/2,rounds=[];
  for(let r=0;r<R;r++){const pairs=[];for(let i=0;i<half;i++){const a=arr[i],b=arr[n-1-i];if(a!=null&&b!=null)pairs.push(((r+i)%2===0)?[a,b]:[b,a]);}rounds.push(pairs);arr.splice(1,0,arr.pop());}return rounds;}
// 우리 리그가 해외일 때의 정규 시즌 일정 — 실제 경기 수와 구조를 따른다
//  일본: 같은 리그 5팀과 25경기씩(125) + 교류전(상대 리그 6팀과 3경기씩, 18) = 143
//  미국: 30개 구단 162경기 (전 구단 맞대결 반복) · 대만: 6개 구단 120경기, 앞 60경기 전반기 / 뒤 60경기 후반기
function genLeagueSchedule(pl){const D=BAL.SEASON_GAMES;const G=lgGames(pl);const comps=leagueComps(pl);const groups=comps.map(c=>compTeams(c).map(t=>t.id));const all=[].concat(...groups);const seq=[];
  const rrSeq=(ids,n)=>{const rr=rrRounds(ids);const R=rr.length;const out=[];for(let k=0;k<n;k++){const c=Math.floor(k/R),r=k%R;out.push(rr[r].map(([h,a])=>c%2?[a,h]:[h,a]));}return out;};
  if(pl==='JP'&&groups.length===2&&groups[0].length===groups[1].length){const inter=Math.round(18*G/143);const intra=G-inter;const rr=groups.map(g=>rrRounds(g));const R=rr[0].length;
    const intraSeq=[];for(let k=0;k<intra;k++){const c=Math.floor(k/R),r=k%R;const day=[];for(const rs of rr)for(const [h,a] of rs[r])day.push(c%2?[a,h]:[h,a]);intraSeq.push(day);}
    const [A,B]=groups;const m=A.length;const interSeq=[];for(let k=0;k<inter;k++){const r=k%m;const day=[];for(let i=0;i<m;i++){const a=A[i],b=B[(i+r)%m];day.push((i+r+Math.floor(k/m))%2?[a,b]:[b,a]);}interSeq.push(day);}
    const cut=Math.floor(intra*0.42);seq.push(...intraSeq.slice(0,cut),...interSeq.map(d=>d.map(x=>x.concat(['inter']))),...intraSeq.slice(cut));}
  else seq.push(...rrSeq(all,G));
  const days=spreadDays(seq.length,D);seq.forEach((pairs,k)=>{for(const x of pairs){const g={day:days[k],div:pl,home:x[0],away:x[1],res:null};if(x[2])g.inter=1;if(pl==='TW')g.half=k<seq.length/2?1:2;S.schedule.push(g);}});
  balanceHome(S.schedule.filter(g=>g.div===pl));}
function genOverseasSchedule(pl){const G=BAL.SEASON_GAMES;const comps=leagueComps(pl);const groups=comps.map(c=>compTeams(c).map(t=>t.id));
  const push=(day,h,a)=>S.schedule.push({day,div:pl,home:h,away:a,res:null});
  const inter=groups.length===2&&groups[0].length===groups[1].length?groups[0].length:0;const interStart=Math.floor((G-inter)/2)+1;
  const intraDays=[];for(let d=1;d<=G;d++)if(!(inter&&d>=interStart&&d<interStart+inter))intraDays.push(d);
  for(const g of groups){const rounds=rrRounds(g);const R=rounds.length;intraDays.forEach((d,k)=>{const c=Math.floor(k/R),r=k%R;for(const [h,a] of rounds[r]){const flip=c%2===1;push(d,flip?a:h,flip?h:a);}});}
  if(inter){const [A,B]=groups,m=A.length;for(let r=0;r<m;r++){const d=interStart+r;for(let i=0;i<m;i++){const a=A[i],b=B[(i+r)%m];if((i+r)%2)push(d,a,b);else push(d,b,a);}}}
  balanceHome(S.schedule.filter(g=>g.div===pl));}
// 홈·원정 균형: 사이클 수가 홀수로 끝나 생기는 치우침을 홈·원정 맞바꾸기로 줄인다 (난수 없음)
function balanceHome(gs){const h={},n={};for(const g of gs){h[g.home]=(h[g.home]||0)+1;n[g.home]=(n[g.home]||0)+1;n[g.away]=(n[g.away]||0)+1;}const ex=id=>(h[id]||0)-n[id]/2;
  for(let pass=0;pass<6;pass++){let ch=0;for(const g of gs){if(ex(g.home)>=1&&ex(g.away)<=-1){h[g.home]--;h[g.away]=(h[g.away]||0)+1;const t=g.home;g.home=g.away;g.away=t;ch++;}}if(!ch)break;}}
function h2h(a,b){let w=0;for(const g of S.schedule){if(!g.res||g.post)continue;if(g.home===a&&g.away===b){if(g.res.hs>g.res.as)w++;}else if(g.home===b&&g.away===a){if(g.res.as>g.res.hs)w++;}}return w;}
function standings(div){const ts=compTeams(div);ts.sort((a,b)=>b.rec.w-a.rec.w||h2h(b.id,a.id)-h2h(a.id,b.id)||(b.rec.rs-b.rec.ra)-(a.rec.rs-a.rec.ra)||b.rec.rs-a.rec.rs||a.id-b.id);return ts;}
function rankOf(t){return standings(compOf(t)).findIndex(x=>x.id===t.id)+1;}
function isUserGame(g){return g.home===S.userTeamId||g.away===S.userTeamId;}
function userGameToday(){return S.schedule.find(g=>g.day===S.day&&isUserGame(g))||null;}
function payroll(t){let s=0;for(const pid of t.roster.concat(t.dev||[])){const p=P_(pid);if(p&&p.contract)s+=p.contract.salary*(p.loan&&p.loan.to===t.id?p.loan.pay:1);}
  for(const pid of (t.loaned||[])){const p=P_(pid);if(p&&p.contract&&p.loan&&p.loan.from===t.id)s+=p.contract.salary*(1-p.loan.pay);}return Math.round(s);}

// ---------- 구단 꾸미기: 애칭·색·엠블럼 (연고 도시는 그대로) ----------
// 실존 구단 애칭(한국·일본·미국·대만, 옛 구단 포함)과 같은 말은 쓸 수 없다
const REAL_NICK=['라이온즈','타이거즈','타이거스','베어스','트윈스','자이언츠','이글스','히어로즈','다이노스','위즈','랜더스','와이번스','유니콘스','돌핀스','레이더스','핀토스','슈퍼스타즈','청룡','해태','빙그레','키움','넥센',
  '드래곤즈','스왈로즈','스왈로스','카프','베이스타즈','호크스','파이터즈','마린즈','버펄로즈','버팔로즈','골든이글스','블루웨이브',
  '양키스','레드삭스','블루제이스','레이스','오리올스','가디언스','화이트삭스','로열스','애스트로스','레인저스','매리너스','에인절스','애슬레틱스','브레이브스','메츠','필리스','말린스','내셔널스','컵스','카디널스','브루어스','레즈','파이리츠','다저스','파드리스','로키스','다이아몬드백스','디백스','엑스포스',
  '몽키스','브라더스','엘리펀츠','유니라이온스','라미고','퉁이','중신','웨이취안','푸방',
  'lions','tigers','bears','twins','giants','eagles','heroes','dinos','wiz','landers','wyverns','dragons','swallows','carp','baystars','hawks','fighters','marines','buffaloes','yankees','redsox','bluejays','rays','orioles','guardians','whitesox','royals','astros','rangers','mariners','angels','athletics','braves','mets','phillies','marlins','nationals','cubs','cardinals','brewers','reds','pirates','dodgers','padres','rockies','diamondbacks','monkeys','brothers','elephants'];
const EMB_SHAPES=['cap','shield','circle','diamond'];
function nickCheck(nick,t){nick=String(nick||'').trim().replace(/\s+/g,' ');if(!nick)return '애칭을 입력';if(nick.length>10)return '애칭은 10자 이내로 정하기';
  if(!/^[가-힣A-Za-z0-9 ]+$/.test(nick))return '애칭은 한글·영문·숫자만 쓸 수 있음';const flat=nick.replace(/\s/g,'').toLowerCase();
  const hit=REAL_NICK.find(w=>flat.includes(w.toLowerCase()));if(hit)return `「${hit}」${josa(hit,'은','는').slice(hit.length)} 실존 구단 이름이라 쓸 수 없음`;
  const city=t.name.split(' ')[0];const full=city+' '+nick;if(Object.values(S.teams).some(x=>x.id!==t.id&&(x.name===full||(x.name.split(' ').slice(1).join(' ')===nick))))return '다른 구단이 쓰는 애칭';return null;}
function customizeTeam(o){const t=userTeam();o=o||{};const city=t.name.split(' ')[0];const ch=[];
  if(o.nick!=null){const nick=String(o.nick).trim().replace(/\s+/g,' ');const cur=t.name.split(' ').slice(1).join(' ');if(nick!==cur){const e=nickCheck(nick,t);if(e)return e;t.orig=t.orig||t.name;const old=t.name;t.name=city+' '+nick;ch.push(`구단 이름 ${old} → ${t.name}`);}}
  if(o.color!=null&&/^#[0-9a-fA-F]{6}$/.test(o.color)&&o.color!==t.color){t.color=o.color;t.cc=true;ch.push('구단 색 변경');}
  if(o.emb!==undefined){if(o.emb===null){if(t.emb){delete t.emb;ch.push('원래 엠블럼으로');}}else if(EMB_SHAPES.includes(o.emb.shape)){const L=String(o.emb.letter||'').trim().slice(0,2)||t.name.split(' ')[1][0];t.emb={shape:o.emb.shape,letter:L};ch.push('엠블럼 변경');}}
  if(o.reset){const d=(TEAM_NAMES[t.league]||[]).find(x=>x[0]===(t.orig||t.name));if(t.orig){t.name=t.orig;delete t.orig;}delete t.emb;delete t.cc;if(d)t.color=d[1];ch.push('처음 모습으로 되돌림');}
  if(ch.length)news(`[구단] ${ch.join(' · ')}`,'sys');return null;}
// ---------- 기용 방침 (선수마다): 승리 우선(자동) · 육성 우선(선발 고정) · 분담 출장(3경기 중 2경기) ----------
// 감독이 「키우려고 쓰는 선수」를 정하면 자동 편성·코치 조언이 그 뜻을 존중하고, 점검마다 결과를 따로 보여 준다
function planPosOf(p,t){return isPitcher(p)?'SP':(t.pos[p.id]&&t.lineup.includes(p.id)?t.pos[p.id]:p.pos==='DH'?'DH':p.pos);}
function setPlan(pid,k){const t=userTeam();const p=P_(pid);if(!p||!t.roster.includes(pid))return '1군 선수만 정할 수 있음';if(k&&isPitcher(p)&&(k==='split'||p.pos!=='SP'))return '투수는 선발 투수의 「육성 우선」(로테이션 고정)만 정할 수 있음';
  t.locks=t.locks||{};if(!k){if(p.plan&&!isPitcher(p))delete t.locks[pid];delete p.plan;return null;}
  if(!inEntry(t,pid)){const r=entryEnsure(t,pid);if(!r.ok)return '1군 엔트리에 자리가 없음 · 먼저 한 명을 2군으로 내리기';if(r.down)news(`[1군 등록] ${p.name} (${r.down.name} 2군으로)`,'contract');}
  const pos=planPosOf(p,t);p.plan={k,pos,s:S.season,d:S.day,n:0,ovr:r1(calcOvr(p)),attrs:{...p.attrs},ab:p.cur.ab||0,h:p.cur.h||0,hr:p.cur.hr||0,o:p.cur.pOuts||0,er:p.cur.pER||0};
  if(!isPitcher(p))t.locks[pid]=pos;planPut(p,t,true);return null;}
// 오늘 경기에 방침대로 넣거나(분담 출장은 세 경기에 한 번 쉼) 뺀다
function planPut(p,t,force){if(p.inj)return;const P=p.plan;if(!P)return;
  if(isPitcher(p)){if(!t.rotation.includes(p.id)){const w=t.rotation.map(P_).filter(Boolean).sort((a,b)=>calcOvr(a)-calcOvr(b))[0];t.bullpen=t.bullpen.filter(x=>x!==p.id);if(t.closer===p.id)t.closer=null;if(t.rotation.length<5)t.rotation.push(p.id);else if(w){t.rotation[t.rotation.indexOf(w.id)]=p.id;t.bullpen.push(w.id);}}return;}
  const rest=P.k==='split'&&!force&&P.n%3===2;
  if(rest){if(t.lineup.includes(p.id)){delete t.locks[p.id];const alt=(t.entry||t.roster).map(P_).filter(q=>q&&!q.inj&&!isPitcher(q)&&!t.lineup.includes(q.id)).sort((a,b)=>fitScore(b,P.pos)-fitScore(a,P.pos))[0];if(alt){t.lineup[t.lineup.indexOf(p.id)]=alt.id;delete t.pos[p.id];t.pos[alt.id]=P.pos;}}return;}
  t.locks[p.id]=P.pos;if(!t.lineup.includes(p.id)){const cur=t.lineup.find(id=>t.pos[id]===P.pos);if(cur!=null){t.lineup[t.lineup.indexOf(cur)]=p.id;delete t.pos[cur];}else if(t.lineup.length<9)t.lineup.push(p.id);t.pos[p.id]=P.pos;}}
function applyPlans(t){for(const id of t.roster){const p=P_(id);if(p&&p.plan){planPut(p,t,false);p.plan.n++;}}}
// 방침을 정한 뒤 결과: 능력 변화 · 그동안 성적 · 같은 자리 대안과의 차이
function planEval(p){const P=p.plan;if(!P)return null;const t=userTeam();const ch=[];for(const k in p.attrs){const d=Math.round(p.attrs[k]-(P.attrs[k]!=null?P.attrs[k]:p.attrs[k]));if(d)ch.push({k,d});}ch.sort((a,b)=>b.d-a.d);
  const f=p.focus&&p.focus!=='balance'?p.focus:null;const fd=f&&p.attrs[f]!=null?{k:f,from:Math.round(P.attrs[f]),to:Math.round(p.attrs[f])}:null;
  const pit=isPitcher(p);const ab=(p.cur.ab||0)-(P.s===S.season?P.ab:0),h=(p.cur.h||0)-(P.s===S.season?P.h:0),o=(p.cur.pOuts||0)-(P.s===S.season?P.o:0),er=(p.cur.pER||0)-(P.s===S.season?P.er:0);
  const line=pit?(o?`1군 평균자책 ${(er*27/o).toFixed(2)} (${Math.floor(o/3)}이닝)`:'1군 등판 없음'):(ab?`1군 타율 ${(h/ab).toFixed(3).replace(/^0/,'')} (${ab}타수 ${h}안타)`:'1군 타석 없음');
  const alt=pit?null:t.roster.map(P_).filter(q=>q&&q.id!==p.id&&!q.inj&&!isPitcher(q)&&posPenalty(q,P.pos)<12).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];
  return {k:P.k,games:P.n,since:P.d,ovrFrom:Math.round(P.ovr),ovrTo:Math.round(calcOvr(p)),ch:ch.slice(0,3),fd,line,alt:alt?{name:alt.name,ovr:Math.round(calcOvr(alt)),gap:Math.round(calcOvr(alt)-calcOvr(p))}:null};}
const PLAN_KO={dev:'육성 우선',split:'분담 출장'};
// 이번 시즌 앞선 점검에서 이 능력의 보이는 숫자가 오른 적이 있는지 (첫 성과 판단)
function intGainBefore(p,k){let v=p.attrs[k];const L=(p.log||[]).filter(l=>l.s===S.season);for(let i=0;i<L.length;i++){const d=(L[i].ch&&L[i].ch[k])||0;const v0=v-d;if(i>0&&Math.round(v)>Math.round(v0))return true;v=v0;}return false;}
// 「내 선수」: 감독이 직접 손댄 선수 (관심 ★ · 훈련 방향 · 기용 방침 · 우리가 지명한 2년 안 신인)
function myPlayers(n){const t=userTeam();const pins=new Set(S.pins||[]);return t.roster.concat(t.dev||[]).map(P_).filter(p=>p&&(pins.has(p.id)||p.plan||(p.focus&&p.focus!=='balance')||(p.transfers||[]).some(x=>/드래프트/.test(x.kind)&&x.s>=S.season-1)))
  .map(p=>{const L=(p.log||[])[0];const fresh=L&&L.s===S.season&&L.dd!=null&&S.phase==='season'&&S.day-L.dd<=7;const f=p.focus&&p.focus!=='balance'?p.focus:null;
    // 화면에 보이는 정수 능력치가 오른 것만 (속값 0.5 상승은 표시하지 않음). 집중 훈련 능력을 먼저
    let up=null;if(fresh&&L.ch){const ks=Object.keys(L.ch).filter(k=>p.attrs[k]!=null&&Math.round(p.attrs[k])>Math.round(p.attrs[k]-L.ch[k]));ks.sort((a,b)=>(b===f)-(a===f)||L.ch[b]-L.ch[a]);if(ks[0]){const k=ks[0];const to=Math.round(p.attrs[k]);up={k,d:to-Math.round(p.attrs[k]-L.ch[k]),to,first:!intGainBefore(p,k)};}}return {p,up,ev:planEval(p),pin:pins.has(p.id),score:(up?10+up.d:0)+(p.plan?5:0)+(pins.has(p.id)?3:0)+(t.lineup.includes(p.id)||t.rotation.includes(p.id)?1:0)};})
  .sort((a,b)=>b.score-a.score).slice(0,n||4);}
// ---------- 부상 ----------
// 1군 경기를 뛴 선수마다 경기 뒤 판정. 피로·나이·체력 특성이 위험을 바꾸고, 의무 코치(트레이너)가 회복 기간을 줄인다.
// 부상 중에는 라인업·로테이션·불펜·대타에서 빠지고(1군 등록은 유지), 다 나으면 돌아온다. AI 구단도 똑같이 적용.
const INJ_T={bat:[['햄스트링 통증',3,10],['옆구리 근육 손상',8,20],['손목 염좌',4,12],['발목 염좌',3,9],['허리 통증',3,10],['손가락 골절',25,45],['무릎 인대 부분 파열',40,80]],
  pit:[['손가락 물집',2,6],['어깨 염증',8,20],['팔꿈치 통증',10,25],['옆구리 근육 손상',10,22],['허리 통증',4,12],['팔꿈치 인대 손상',45,90]]};
function injRisk(p,b){const f=(p.fatigue||0);let r=b.pG?0.0012+(b.pPit||0)*0.000035:b.g?0.0018:0;if(!r)return 0;r*=1+f/70;if(p.age>=31)r*=1+(p.age-30)*0.07;if(p.traits.includes('강철체력'))r*=0.5;{const g=skG(p,'inj');if(g)r*=Math.max(0.3,1+g);}{const ml=invLv(S.teams[p.teamId],'med');if(ml)r*=1-INV.medInj*ml;}return r;}
function injRoll(p,b,lg){if(!p||p.inj||p.retired||!(b.g||b.pG))return;const t=S.teams[p.teamId];if(!t)return;if(rnd()>=injRisk(p,b))return;
  const L=INJ_T[isPitcher(p)?'pit':'bat'];const x=rnd();const pool=x<0.62?L.filter(e=>e[2]<=12):x<0.92?L.filter(e=>e[1]>=8&&e[2]<40):L.filter(e=>e[1]>=25);const e=pick(pool.length?pool:L);
  const mul=(t.staff||t.isUser?staffFx(t).inj:1)*(1-INV.medRec*invLv(t,'med'));const games=Math.max(1,Math.round(ri(e[1],e[2])*mul));const days=Math.max(1,Math.round(games*((S.kg||BAL.SEASON_GAMES)/144)*(BAL.SEASON_GAMES/Math.max(1,lgGames(t.league==='KR'?'KR':t.league)))));
  p.inj={type:e[0],left:days,total:days,games,s:S.season,d:S.day,major:e[1]>=25,role:t.rotation.includes(p.id)?'rot':t.lineup.includes(p.id)?'bat':null,pos:t.pos[p.id]||null,ent:inEntry(t,p.id)};p.injHist=(p.injHist||[]).concat([{s:S.season,type:e[0],games}]).slice(-8);
  if(p.inj.major){const ks=isPitcher(p)?['stuff','stamina','control']:['speed','power','arm'];const k=pick(ks.filter(k=>p.attrs[k]!=null));if(k){const d=ri(1,2);p.attrs[k]=Math.max(20,p.attrs[k]-d);p.inj.loss={k,d};}}
  S.injToday=S.injToday||[];if(t.isUser){S.injToday.push(p.id);news(`[부상] ${p.name} — ${e[0]}, 약 ${games}경기 결장 예상${p.inj.loss?` (${ATTR_KO[p.inj.loss.k]} −${p.inj.loss.d})`:''}`,'injury');}
  else if(t.league==='KR'&&calcOvr(p)>=levelOf(t)+4&&p.inj.games>=15)news(`[부상] ${t.name} ${p.name} ${e[0]} — 약 ${games}경기 결장`,'league');}
function injAfter(lg){for(const id of [lg.home,lg.away]){const t=S.teams[id];if(!t)continue;const hurt=[...t.lineup,...t.rotation,...t.bullpen].some(pid=>{const p=S.players[pid];return p&&p.inj;});if(!hurt)continue;if(t.isUser)fixLineup(t);else autoLineup(t);}}
function injTick(p,t){if(!p.inj)return false;p.inj.left--;if(p.inj.left>0)return false;const I=p.inj;delete p.inj;if(t.isUser){const back=injReturn(p,t,I);news(`[복귀] ${p.name} · ${I.type} 회복${back?` · ${back}`:''}`,'injury');}return true;}
// 우리 구단: 다 나은 선수는 다친 날 맡던 자리로 자동 복귀 (그 자리를 메우던 선수는 벤치·불펜으로)
function injReturn(p,t,I){if(!t.roster.includes(p.id))return null;
  // v61: 1군 엔트리였던 선수는 복귀하면 다시 등록 — 자리가 없으면 대신 들어온 선수(없으면 가장 약한 비주전)가 2군으로
  const cap=entryCap(t);t.entry=t.entry||[];const core=()=>new Set([...t.lineup,...t.rotation,...(t.closer!=null?[t.closer]:[]),...Object.keys(t.rpRole||{}).map(Number)]);let downName=null;
  const ensure=outId=>{if(t.entry.includes(p.id))return true;if(t.entry.length<cap){t.entry.push(p.id);return true;}let out=outId;if(out==null||!t.entry.includes(out)||core().has(out)){const c=core();out=t.entry.filter(id=>!c.has(id)&&isPitcher(P_(id))===isPitcher(p)).sort((a,b)=>calcOvr(P_(a))-calcOvr(P_(b)))[0];}if(out==null)return false;const q=P_(out);downName=q?q.name:null;t.entry=t.entry.filter(x=>x!==out);t.lineup=t.lineup.filter(x=>x!==out);delete t.pos[out];t.rotation=t.rotation.filter(x=>x!==out);t.bullpen=t.bullpen.filter(x=>x!==out);if(t.closer===out)t.closer=null;t.entry.push(p.id);return true;};
  const dn=()=>downName?` (${downName} 2군으로)`:'';
  if(I.role==='rot'&&!t.rotation.includes(p.id)){t.bullpen=t.bullpen.filter(x=>x!==p.id);if(t.closer===p.id)t.closer=null;
    const fill=t.rotation.map(P_).filter(Boolean).sort((a,b)=>spTier(t,b)-spTier(t,a)||spVal(a)-spVal(b))[0];   /* v233 (R206): 복귀 때 빠지는 선발 = 선발 값 가장 낮은 선수(하한 미만 21세 이하 먼저) — 포지션 RP 대체 선발을 먼저 빼서 18세 D 45가 남던 것 */
    if(t.rotation.length<5){if(!ensure(null))return null;t.rotation.push(p.id);applyEntry(t);return '선발 로테이션 복귀'+dn();}
    if(fill&&(lowKid(t,fill)||spVal(fill)<=spVal(p)+3)){if(!ensure(fill.id))return null;if(t.rotation.includes(fill.id)){t.rotation[t.rotation.indexOf(fill.id)]=p.id;if(t.entry.includes(fill.id))t.bullpen.push(fill.id);}else if(t.rotation.length<5)t.rotation.push(p.id);applyEntry(t);return `선발 로테이션 복귀${downName?dn():` (${fill.name} 불펜으로)`}`;}
    if(I.ent&&ensure(null)){applyEntry(t);return '1군 복귀 (불펜)'+dn();}return null;}
  if(I.role==='bat'&&I.pos&&!t.lineup.includes(p.id)){const cur=t.lineup.find(id=>t.pos[id]===I.pos);if(cur!=null&&!(t.locks&&t.locks[cur])){const q=P_(cur);const li=t.lineup.indexOf(cur);if(!ensure(cur))return null;if(t.lineup.includes(cur)){t.lineup[t.lineup.indexOf(cur)]=p.id;delete t.pos[cur];}else t.lineup.splice(Math.max(0,li),0,p.id);t.pos[p.id]=I.pos;applyEntry(t);return `${POS_KO[I.pos]||I.pos} 선발 복귀${downName?dn():q?` (${q.name} 벤치로)`:''}`;}}
  if(I.ent&&ensure(null)){applyEntry(t);return '1군 복귀 (벤치)'+dn();}
  return null;}
function injList(t){return t.roster.concat(t.dev||[]).map(P_).filter(p=>p&&p.inj);}
// ---------- 경기일 진행 ----------
function startDay(){
  if(S.phase!=='season')return null;if(S.liveGame)return S.liveGame;S.injToday=[];
  S.schedule.forEach((g,i)=>{if(g.day!==S.day||g.res||isUserGame(g))return;const lg=createGame(g.home,g.away,false);lg.gameRef=i;stepGame(lg);finalizeGame(lg);});
  const idx=S.schedule.findIndex(g=>g.day===S.day&&isUserGame(g));
  if(idx>=0&&!S.schedule[idx].res){const g=S.schedule[idx];{const ut=userTeam();if(rosterCheck(ut).length){const add=autoFillUser();if(add.length)news(`선수단이 경기를 치를 수 없을 만큼 줄어 최소 인원을 자동으로 보충: ${add.join(', ')}`,'contract');}}if(dlgOn('lineup'))autoLineup(userTeam());applyPlans(userTeam());fixLineup(userTeam());const lg=createGame(g.home,g.away,true);lg.gameRef=idx;S.liveGame=lg;missionsToday();return lg;}
  return null;
}
function endUserGame(){const lg=S.liveGame;if(!lg||!lg.done)return null;finalizeGame(lg);try{ugAfter(lg);}catch(e){}try{eqUnderGame(lg);}catch(e){}try{firstsGame(lg);}catch(e){}const summary={lg,mis:missionsResolve(lg)};try{achGame(lg);}catch(e){}S.liveGame=null;finishDay();return summary;}
function finishDay(){
  S.warn=[];const d=S.day;const healed=new Set();
  const recAdd={};for(const t of liveTeams()){if(d>BAL.SEASON_GAMES)break;const pay=Math.round(payroll(t)/BAL.SEASON_GAMES);const fr=t.wres>0?Math.min(t.wres,pay):0;if(fr)t.wres-=fr;t.cash-=pay-fr;t.fin.salary+=pay;   /* v259: 연봉 선지급(wres)에서 먼저 */
    if(t.isUser&&t.staff){const sp=Math.round(staffPay(t)/BAL.SEASON_GAMES);t.cash-=sp;t.fin.staff=(t.fin.staff||0)+sp;recAdd[t.id]=staffFx(t).rec;}}
  for(const g of S.schedule){if(g.day!==d||!g.res)continue;const h=S.teams[g.home];if(h.league!=='KR'&&!h.isUser&&h.league!==playLg())continue;const inc=Math.round(ticketIncome(h)*(g.post?gf()*0.35:1));/* 포스트시즌 홈 경기: 시즌 길이와 무관하게 같은 가치 */h.cash+=inc;h.fin.tickets+=inc;if(h.isUser)boardGate(h,inc);}
  for(const pid in S.players){const p=S.players[pid];if(p.retired||p.teamId==null)continue;const t=S.teams[p.teamId];if(!t||(t.league!=='KR'&&t.league!==playLg()))continue;if(d<=BAL.SEASON_GAMES&&t.entry&&t.entry.includes(p.id))svcDay(p);   /* v155: 1군 등록 일수 → 서비스 시즌 */
    const rec=BAL.FATIGUE_RECOVER+(t.fac.train-1)*2+(p.traits.includes('강철체력')?6:0)+skG(p,'rec')+(recAdd[t.id]||0)+(t.isUser&&driveFx(t)&&driveFx(t).rec?driveFx(t).rec:0);const rec2=rec+(t.isUser?(t.trainInt==='hard'?-3:t.trainInt==='light'?2:0):0);p.fatigue=Math.max(0,(p.fatigue||0)-rec2);
    if(p.inj&&injTick(p,t)&&!t.isUser)healed.add(t.id);
    p.cond=clamp((p.cond||0)*0.85+gauss()*1.3,-6,6);}
  for(const id of healed)autoLineup(S.teams[id]);
  marketTick(0.12/gf());
  if(d===dayAt(0.36)||d===dayAt(0.6))for(const t of krTeams())presCrisis(t);
  if(d===dayAt(0.54))endorseOffers();endorseTick();
  if(d<=BAL.SEASON_GAMES)futDay(d);
  if(d%7===0&&d<=BAL.SEASON_GAMES)userFarmWeek();
  if(d%7===0&&d<=BAL.SEASON_GAMES){for(const t of liveTeams())lockerWeek(t);for(const t of liveTeams()){if(!t.isUser&&t.league!=='KR'&&!(LONG_FX.plGrow||{})[t.league])continue;   /* v190 (R162): 맡은 리그 AI는 돈만 돌고 성장은 예전 해외 방식(겨울 한 번) — 시즌 중 성장까지 더하면 리그 수준이 10년에 +5 */   /* v252: plGrow = 맡은 리그 AI도 우리처럼 시즌 중 성장(우리만 커서 대만 110-10) — 부푸는 몫은 닻(lgAnchor)이 되돌림 */   /* v256 (평가봇 v255 ①): 미국 · 일본도 — 24세 이하 한 해 성장 우리 +3.6 ~ 4.0 · AI +0.8(4배)이라 맡김도 주전 차 +4 ~ +6 · 노랑 판 3년차 1위. 닻은 미국 0(10시즌 리그 +2.1 = 한국 +1.9) · 일본 0.5(0이면 5시즌 +3.8) */for(const pid of t.roster)growthTick(P_(pid),{kind:'season',label:`${yr(S.season)}시즌 ${d}일차`,team:t});for(const pid of t.dev)growthTick(P_(pid),{kind:'season',label:`${yr(S.season)}시즌 ${d}일차`,team:t,dev:true});if(t.isUser)for(const pid of t.roster.concat(t.dev)){const p=P_(pid);if(p){ogPush(p);gradeWatch(p,'season');}}}   /* v205 (R177): 주마다 종합 기록(성장 그래프) · 등급 오름 */
    for(const pid of userTeam().roster)improveScout(P_(pid),0.06);scoutWatch();}
  promiseTick();try{complainTick();rivalDay(d);aiPoachTick(d);pevTick();}catch(e){}try{sponFlashDay(d);}catch(e){}grievanceTick();convTick(1);if(d<=BAL.SEASON_GAMES){bdayTick(d);if(d%7===0)wgoalTick(d);}achCheck();if(d%7===0)try{achSeason();}catch(e){}
  if(d===dayAt(0.5)){interestCheck();aiAims(false);farmCheck();}
  if(d%7===0&&d<=BAL.SEASON_GAMES){osMoves(7);scoutTick();eqSweep();draftWatchTick();}if(d===dayAt(0.6))draftClassMake();
  if(d===asDay()&&(asLg()!=='KR'||krTeams().length===BAL.KR_TEAMS)&&(!S.allstar||S.allstar.s!==S.season))allStar();
  if(d===asDay()&&BAL.HALF.on&&(!S.half||S.half.s!==S.season))halfBreak();   /* v136: 올스타 브레이크 — 전반기 마감 · 휴식 */
  if(d<=BAL.SEASON_GAMES)try{lightLgDay(d);}catch(e){}   // v115 (R097): 직접 경기를 돌리지 않는 해외 리그도 순위가 쌓이게
  S.day++;S.clock++;wkGrowSnap(false);
  if(d<=BAL.SEASON_GAMES){try{ddlTick(d);oreqTick();wantTick();if(d%7===0)buyoutWeek();}catch(e){console.error(e);}}   // v102
  const ut=userTeam();if(ut.cash<0)warn(`현금이 ${money(ut.cash)}. 선수 판매, 긴급 대출(재정 탭) 등 회복 조치가 필요함`);
  const plg=playLg();
  if(plg&&LPOST_LG.includes(plg)){
    if(S.day===BAL.SEASON_GAMES+1&&!S.lpost){if(!S.post)krPostInstant();S.lpost=lpostCreate(plg);if(S.lpost){news(`정규 시즌 종료 — ${BAL.LEAGUES[plg].name} 가을야구: ${S.lpost.seedsTxt}`,'league');lpostSchedule();}else endSeason();}
    else if(S.lpost&&S.lpost.s===S.season&&!S.lpost.done){lpostAdvance();if(S.lpost.done)endSeason();}
    else if(S.day>BAL.SEASON_GAMES)endSeason();}
  else if(S.day===BAL.SEASON_GAMES+1&&!S.post)createPost();
  else if(S.post&&S.post.s===S.season&&!S.post.done){postAdvance();if(S.post.done)endSeason();}
  else if(S.day>BAL.SEASON_GAMES)endSeason();
}
function ticketIncome(t){const wp=(t.rec.w+t.rec.l)?t.rec.w/(t.rec.w+t.rec.l):0.5;return Math.round(invTicketF(t)*frTicketF(t)*econ(t).ticket*(0.7+t.rep/100*0.6)*presIncome(t)*(0.8+wp*0.4)*(0.9+rnd()*0.2));}
function applySponsor(t){if(t.isUser)return sponPay(t);const inc=Math.round(econ(t).sponsor*(0.7+t.rep/100*0.6)*presIncome(t));t.cash+=inc;t.fin.sponsor+=inc;}
function playDayAuto(){const lg=startDay();if(lg){stepGame(lg);return endUserGame();}else{finishDay();return null;}}

// ---------- 육성 ----------
// 성과 보너스: 시즌 누적 기록이 리그 평균보다 좋을 때만 작게 더한다 (부진해도 깎지 않음 — 단기 부진은 컨디션 문제)
function perfBonus(p){const c=p.cur;if(!c)return null;const L=lgCtx('KR1');if(isPitcher(p)){if((c.pOuts||0)<30*gf())return null;const era=c.pER*27/c.pOuts;const v=clamp((L.era-era)/L.era*0.25,0,0.1);return v>=0.02?{v,text:`좋은 투구 성과 (ERA ${era.toFixed(2)})`}:null;}
  if((c.pa||0)<36*gf())return null;const ops=ops_(c),lo=L.obp+L.slg;const v=clamp((ops-lo)/lo*0.35,0,0.1);return v>=0.02?{v,text:`좋은 타격 성과 (OPS ${ops.toFixed(3).replace(/^0/,'')})`}:null;}
/* v205 (R177): 크는 게 보이게 — 우리 선수 주간 종합 기록 p.og=[시즌, 값…](이번 시즌만 · 그래프용) · 등급 오름 p.gmax(오른 적 있는 최고 등급, 내려갔다 다시 올라도 한 번) → S.gup + 소식 */
const GRADE_L=['E','D','C','B','A','S','SS','SSS'];
function ogPush(p){const v=r1(calcOvr(p));if(!p.og||p.og[0]!==S.season)p.og=[S.season];p.og.push(v);if(p.og.length>27)p.og.splice(1,1);}
function gradeWatch(p,when){if(!p)return null;const g=gIdx(gradeOf(calcOvr(p)));if(p.gmax==null||p.gmax<0){p.gmax=g;return null;}if(g<=p.gmax)return null;const from=p.gmax;p.gmax=g;const o=Math.round(calcOvr(p));const hg=homegrown(p);
  S.gup=(S.gup||[]).filter(x=>x.s>=S.season-1).slice(-30);const x={pid:p.id,from:GRADE_L[from],to:GRADE_L[g],s:S.season,d:S.phase==='season'?S.day:0,w:when,ovr:o,hg:hg?1:0,gem:p.gem?1:0};S.gup.push(x);
  news(`[성장] ${p.name} 등급 ${x.from} → ${x.to} · 종합 ${o}${hg?' · 우리가 키운 선수':''}`,'growth');return x;}
function growPts(p){const ut=userTeam();const out=[];const j=p.joinSnap;if(j&&j.ovr!=null)out.push({l:`${yr(j.s)} ${p.joinClock?'입단':'부임'}`,v:r1(j.ovr),s:j.s});else if(p.ovrStart!=null)out.push({l:`${yr(S.phase==='season'?S.season:S.season+1)} 시작`,v:r1(p.ovrStart),s:S.season});
  const H={};for(const h of p.hist||[]){if(h.ovr==null||h.w||(j&&h.s<j.s))continue;H[h.s]=h.ovr;}for(const s of Object.keys(H).map(Number).sort((a,b)=>a-b)){if(S.phase==='season'&&s===S.season)continue;out.push({l:`${yr(s)} 끝`,v:H[s],s});}
  if(p.og&&p.og[0]===S.season)for(const v of p.og.slice(1))out.push({v,s:S.season});const now=r1(calcOvr(p));if(out.length<2||out[out.length-1].v!==now)out.push({l:'지금',v:now,s:S.season});else out[out.length-1].l='지금';return out;}
/* v211 (R184): 성장 이유 — 이번 시즌(겨울 포함) 성장 기록(ledger)의 이유를 오른 만큼 모아 많은 순 · 감독이 정한 것(훈련 방침 · 강도 · 2군 육성 · 출장 약속 · 멘토 · 시설 · 파견 · 캠프)은 「직접」 */
const GROW_DIRECT=[/집중 훈련/,/2군 집중 육성/,/출장 보장/,/멘토/,/파견/];   /* v233 (R206): 「직접」 = 그 선수에게 고른 일만 — 시설 · 코치진 · 캠프(구단 전체)와 맡김 파견은 빼기(맡김 판 「직접 1 ~ 2명」이던 것) */
function growWhy(p,s){if(!p||!p.ledger)return [];s=s==null?S.season:s;const W={};for(const e of p.ledger){if(e.s!==s&&!(e.s===s-1&&/겨울|동계|캠프|파견/.test(e.l||'')))continue;if(!(e.d>0)||!e.f||!e.f.length)continue;const share=e.d/e.f.length;for(const t0 of e.f){if(/노화|부족|감소|태만|피로|분산|낮음|과도|벤치|−/.test(String(t0)))continue;const t=String(t0).replace(/\s*\([^)]*\)\s*$/,'');W[t]=(W[t]||0)+share;}}
  /* v212: 「직접」 = 감독이 그 선수에게 고른 일(일괄 「추천대로」 · 자동 지정 훈련은 빼기) + 그 몫 종합 +1 이상 — 단추 한 번에 7명 전원 「직접」이던 것 */
  return Object.entries(W).map(([t,v])=>{const bulk=(/집중 훈련/.test(t)&&!!p.focusBy)||/맡김/.test(t);const dir=GROW_DIRECT.some(re=>re.test(t));return {t,v:r1(v),direct:dir&&!bulk&&v>=GROW_FX.direct,mine:dir&&!bulk,bulk};}).filter(x=>x.v>=0.1).sort((a,b)=>b.v-a.v);}
const GROW_FX={direct:1.0,plan:0.10,farm:0.10,men:0.0015};   /* v264 (평가봇 v263 ①: 「1위 · 우승 둘 다 4 ~ 5년차」 한국 0/6 — 3년차 정규 2위 우승) — 감독 결정 성장 덤 절반(v237의 0.2 · 0.2 · 0.003 → 0.1 · 0.1 · 0.0015). 한국 1년차부터 노랑 6시드: 첫 1위 · 첫 우승 둘 다 4 ~ 5년차 0/6 → 4/6 */   /* v237 (R210): 감독이 정한 훈련 +20% · 2군 집중 +20%(평소 2군 주전 대비) · 멘토 리더십 1당 +0.3% — 우리 구단만 · 숙제가 3년 뒤 남는 전력이 되게(평가봇 v235: 3년차 숙제 몫 +7%) */
function nextGrade(v){const T=[[50,'C'],[60,'B'],[70,'A'],[80,'S'],[88,'SS'],[95,'SSS']];const x=T.find(t=>Math.round(v)<t[0]);if(!x)return null;const prev=T[T.indexOf(x)-1];return {g:x[1],need:r1(Math.max(0.1,x[0]-0.5-v)),lo:prev?prev[0]-0.5:x[0]-10.5,hi:x[0]-0.5};}
function growthTick(p,ctx){
  if(!p||p.retired)return;const ovr0=calcOvr(p);const isP=isPitcher(p);const ovr=calcOvr(p);const peak=p.peakAge;const f=[];
  let expF;let resD=0,planB=0,menB=0;   /* v233 (R206): 숙제 · 감독 결정 몫(2군 집중 · 훈련 계획 · 멘토 · 선수별 집중) — 같은 성장식으로 「없었으면」을 같이 잼 */
  if(ctx.kind==='winter'&&ctx.os){expF=ctx.os==='start'?0.8:ctx.os==='farm'?0.72:0.55;f.push(ctx.os==='start'?'해외 1군 주전으로 한 시즌':ctx.os==='farm'?`${farmKo(ctx.osLg,p.tier||2)}에서 꾸준히 출장`:'해외 1군 벤치 (출장 부족)');}
  else if(ctx.kind==='winter'){expF=WIN_TRAIN;f.push('동계 훈련');}
  else if(ctx.kind==='rest'){expF=0.25;f.push('겨울 휴식 (성장 대신 회복)');}
  else if(ctx.kind==='dispatch'){const dd=ctx.dd;const fit=dispFit(p,dd.lg,dd.ovr!=null?dd.ovr:ovr0);expF=dispExp(p,dd.lg,dd.share,dd.ovr!=null?dd.ovr:ovr0);f.push(`${BAL.LEAGUES[dd.lg].name} 파견${dd.auto?' · 맡김':''} (${dd.role})`);if(dd.share<0.35)f.push('파견지 출장 부족');else if(fit.lvlF>1.05)f.push('수준 높은 실전 경험');else if(fit.lvlF<0.75)f.push('수준 낮은 리그');}
  else if(ctx.dev){expF=BAL.DEV_EXP;f.push('육성군(2군) 경기 출장');if(ctx.kind==='season'&&p.age>=23&&p.age<p.peakAge&&p.resRole==='bench'){p.pot=Math.max(ovr,p.pot-0.25);f.push('23세 이상 실전 부족 — 잠재력 조금 감소');}}
  else{const target=isP?BAL.XP_TARGET_PIT:BAL.XP_TARGET_BAT;const ratio=(p.xp||0)/target;expF=0.4+0.6*Math.pow(Math.min(1,ratio),0.7);
    if(ratio>1.7){expF-=0.15;f.push('과도한 출장(피로)');}else if(ratio>=0.8)f.push('주전 출장');else if(p.resWeek&&expF<BAL.RES_EXP){const rr=p.resRole||'start';expF=BAL.RES_EXP*(rr==='focus'?1.02+(p.resFocus&&ctx.team&&ctx.team.isUser?GROW_FX.farm:0.10):rr==='bench'?0.85:1.02);if(rr==='focus'&&p.resFocus)resD=expF-BAL.RES_EXP*1.02;f.push(rr==='focus'?'2군 집중 육성 (매 경기 출장)':rr==='bench'?'2군 벤치 (출장 적음)':ratio>=0.3?'1군 일부 출장 + 2군 주전':'2군 주전 출장');}else if(ratio>=0.3)f.push('일부 출장');else f.push('출장 기회 부족');
    if(ctx.team&&ctx.team.locks&&ctx.team.locks[p.id]&&p.age<=24){expF+=0.05;f.push('출장 보장(육성 약속)');}
    {const pf=perfBonus(p);if(pf){expF+=pf.v;f.push(pf.text);}}
    if(ratio<0.3&&p.age>=23&&p.age<peak&&!(p.resWeek&&(p.resRole==='start'||p.resRole==='focus'))){p.pot=Math.max(ovr,p.pot-0.25);f.push('23세 이상 실전 부족 — 잠재력 조금 감소');}}
  {const fl=invLv(S.teams[p.teamId],'farm');if(fl&&(ctx.dev||(p.resWeek&&ctx.kind==='season'))){expF+=INV.farmGrow*fl;f.push(`2군 구장 Lv.${fl}`);}}   /* v173 */
  const fat=p.fatigue||0;if(fat>80){expF*=0.8;resD*=0.8;f.push('피로 누적');}
  const gap=p.pot-ovr;const gapF=clamp(gap/18,0,1.3);const a=p.age;
  let ageF=a<peak-1?1:a<=peak+1?0.45:0;if(a<=21)ageF*=1.15;
  const fac=ctx.team?ctx.team.fac.train:1;const facF=1+(fac-1)*0.12;if(fac>=2)f.push(`훈련장 Lv.${fac} 효과`);
  // v64: 팀 공통 훈련 강도 (가볍게 0.85 / 보통 1 / 집중 1.15 — 집중은 피로 회복이 느려짐)
  const tiF=ctx.team&&ctx.team.isUser&&ctx.kind==='season'?(ctx.team.trainInt==='hard'?1.15:ctx.team.trainInt==='light'?0.85:1):1;if(tiF!==1){expF*=tiF;resD*=tiF;f.push(tiF>1?'집중 훈련 (+15%)':'가벼운 훈련 (−15%)');}
  const fx=ctx.team&&ctx.team.staff?staffFx(ctx.team):null;let devM=1;if(fx&&(p.age<=23||ctx.dev)){devM=fx.dev*(staffTrait(ctx.team,'dev','u20')&&p.age<=20?1.08:1)*(ctx.dev&&staffTrait(ctx.team,'dev','devsq')?1.08:1);}
  let traitF=1;if(p.traits.includes('성실')){traitF+=0.3;f.push('성실한 태도');}if(p.traits.includes('게으름')){traitF-=0.3;f.push('훈련 태만');}{const lv=skLv(p,'훈련벌레');if(lv){traitF+=0.2*SK_LV[lv];f.push('훈련벌레');}}
  {const wk=perOf(p).wk;traitF+=(wk-55)*0.0015;if(wk>=78&&!p.traits.includes('성실'))f.push('성실성 높음');else if(wk<=30&&!p.traits.includes('게으름'))f.push('성실성 낮음');}   // v100: 성실성 ±6%
  {const M=ctx.team&&(ctx.team.mentors||[]).find(x=>x.y===p.id);const mm=M&&P_(M.m);if(mm&&mm.teamId===ctx.team.id){const b=Math.max(0,perOf(mm).ld-50)*GROW_FX.men;if(b>0){traitF+=b;menB=b;f.push(`멘토 ${mm.name} (+${Math.round(b*100)}%)`);}}}
  if(ctx.team&&ctx.team.isUser&&p.focus&&p.focus!=='balance'&&p.focusBy!=='auto'&&p.age<=25){traitF+=GROW_FX.plan;planB=GROW_FX.plan;f.push(`감독 훈련 계획 (+${Math.round(GROW_FX.plan*100)}%)`);}   /* v230 (R203): 감독이 정한 훈련(추천대로 · 선수별)은 25세 이하 성장 +10% — 코치 자동 지정(auto)은 없음 · 숙제가 3년차 전력으로 남게 */
  const wint=ctx.kind==='winter'||ctx.kind==='dispatch'||ctx.kind==='rest';
  let pts=BAL.GROWTH_TICK*(wint?1.8:1/gf())*expF*gapF*ageF*facF*traitF*devM*(0.7+rnd()*0.6);if(ctx.campF&&ctx.campF!==1){pts*=ctx.campF;if(ctx.campL)f.push(ctx.campL);}
  if(gap<=0.5&&ageF>0)pts=rnd()*0.25/(wint?1:gf());
  const keys=isP?PIT_KEYS:BAT_KEYS;const focus=p.focus||'balance';const ch={};
  const fkey=focus==='balance'?null:focus;
  // 능력별 숨은 상한: 상한에 가까운 능력은 덜 오르고, 그만큼 다른 능력으로 돌아간다 (총 성장량은 그대로)
  const cap=capOf(p);const w0={},cw={};let sw=0,scw=0;for(const k of keys){w0[k]=fkey?(k===fkey?0.4:0.6/(keys.length-1)):1/keys.length;cw[k]=w0[k]*clamp((cap[k]-p.attrs[k])/5,0.15,1);sw+=w0[k];scw+=cw[k];}
  if(pts>0.3&&fkey&&cw[fkey]<w0[fkey]*0.5)f.push(`${ATTR_KO[fkey]} 한계 근접 — 다른 능력으로 성장이 분산`);
  const OW=ovrW(p);let gG=0;const hwT=!!(ctx.team&&ctx.team.isUser);const fMine=hwT&&fkey&&p.focusBy!=='auto';const eAct=fMine?focusE(p,fkey,ctx.team,fx):1,eBal=fMine?focusE(p,null,ctx.team,fx):1;
  for(const k of keys){const w=scw>0?cw[k]*sw/scw:w0[k];const hiF=clamp(1-(p.attrs[k]-60)/55,0.25,1);const dlt=pts*w*(0.6+rnd()*0.8)*hiF*(fx?attrMul(ctx.team,p,k,fx):1);const a0=p.attrs[k];p.attrs[k]=Math.min(99,p.attrs[k]+dlt);ch[k]=dlt;gG+=(p.attrs[k]-a0)*(OW[k]||0);}
  let hwH=0;if(hwT&&gG>0&&(resD||planB||menB||fMine)){const eB=expF>0?Math.max(0,expF-resD)/expF:1;const tB=traitF>0?Math.max(0,traitF-planB-menB)/traitF:1;const fB=eAct>0?eBal/eAct:1;hwH=gG*(1-eB*tB*fB);}
  if(fx&&pts>0.3){const ks=isP?PIT_KEYS:BAT_KEYS;const am=ks.reduce((s,k)=>s+attrMul(ctx.team,p,k,fx),0)/ks.length*devM;if(am>=1.04)f.push(`코치진 지도 (+${Math.round((am-1)*100)}%)`);else if(am<=0.96)f.push(`코치진 부족 (${Math.round((am-1)*100)}%)`);}
  if(fkey&&pts>0.3)f.unshift(`${(isP?FOCUS_PIT:FOCUS_BAT)[focus]} 집중 훈련`);
  if(a>peak+1){const yrs=Math.min(6,a-peak-1);let dec=BAL.DECLINE_PER_TICK*yrs*(wint?2.2:1/gf())*(0.7+rnd()*0.6);if(p.traits.includes('강철체력'))dec*=0.7;{const g=skG(p,'age');if(g)dec*=Math.max(0.4,1+g);}if(fx){dec*=fx.aging;if(fx.aging<=0.95)f.push('트레이너 관리로 노화 완화');}if(ctx.kind==='rest'){dec*=0.5;f.push('휴식으로 노화 완화');}f.push('노화');
    const dw=isP?{stuff:.4,stamina:.3,control:.1,movement:.2}:{speed:.35,defense:.2,contact:.15,power:.1,eye:.05,arm:.15};
    for(const k in dw){const dlt=dec*dw[k];p.attrs[k]=Math.max(10,p.attrs[k]-dlt);ch[k]=(ch[k]||0)-dlt;}}
  for(const k of keys)p.attrs[k]=r1(p.attrs[k]);
  p.xp=0;
  if(p.userLink){const chR={};let any=false;for(const k in ch){const v=Math.round(ch[k]*10)/10;if(Math.abs(v)>=0.1){chR[k]=v;any=true;}}
    p.log.unshift({s:S.season,label:ctx.label,ch:chR,f,ovr:r1(calcOvr(p)),d:r1(calcOvr(p)-ovr0),dd:S.phase==='season'?S.day:null});if(p.log.length>14)p.log.length=14;ledgerAdd(p,Object.assign({s:S.season,l:ctx.label,d:r1(calcOvr(p)-ovr0),o:r1(calcOvr(p)),c:chR,f:f.slice(0,3)},Math.abs(hwH)>=0.005?{h:Math.round(hwH*100)/100,g:Math.round(gG*100)/100}:{}));}
}
/* v233 (R206): 능력 → 종합 가중치(calcOvr와 같은 식) · 집중 훈련의 종합 기대 성장(성장식의 능력 몫 · 상한 · 높은 능력 감속 · 코치) */
function ovrW(p){if(isPitcher(p))return p.pos==='SP'?{stuff:.33,control:.3,movement:.25,stamina:.12}:{stuff:.4,control:.3,movement:.25,stamina:.05};const w=POS_W[p.pos]||POS_W.DH;const o={};BAT_KEYS.forEach((k,i)=>o[k]=w[i]);return o;}
function focusE(p,fkey,t,fx){const keys=isPitcher(p)?PIT_KEYS:BAT_KEYS;const cap=capOf(p);const OW=ovrW(p);const w0={},cw={};let sw=0,scw=0;for(const k of keys){w0[k]=fkey?(k===fkey?0.4:0.6/(keys.length-1)):1/keys.length;cw[k]=w0[k]*clamp((cap[k]-p.attrs[k])/5,0.15,1);sw+=w0[k];scw+=cw[k];}let e=0;for(const k of keys){const w=scw>0?cw[k]*sw/scw:w0[k];const hiF=clamp(1-(p.attrs[k]-60)/55,0.25,1);e+=w*hiF*(fx?attrMul(t,p,k,fx):1)*(OW[k]||0);}return e;}
/* 추천 훈련 = 종합이 가장 많이 오르는 집중(균형 대비 5% 이상일 때만) — 「가장 약한 능력」이 종합에 덜 닿던 것 */
function focusBest(p,t){if(!p)return null;t=t||userTeam();const fx=t&&t.staff?staffFx(t):null;const F=isPitcher(p)?FOCUS_PIT:FOCUS_BAT;const e0=focusE(p,null,t,fx);if(!(e0>0))return null;let best=null;for(const k of Object.keys(F)){if(k==='balance')continue;const e=focusE(p,k,t,fx);if(!best||e>best.e)best={k,e};}if(!best||best.e<e0*1.05)return null;return {k:best.k,ko:F[best.k],r:Math.round(best.e/e0*100)/100};}

// ---------- AI 구단 운영 목표 ----------
// 시즌 전(예상 전력)과 시즌 중반(실제 순위)에만 정한다: 우승 도전 · 가을야구 경쟁 · 리빌딩 · 재정 회복.
// 효과는 거래에만 작게: 우승 도전은 주전을 비싸게 지키고, 리빌딩은 노장을 싸게 내놓고 젊은 선수를 아끼며, 재정 회복은 조금 싸게 판다.
const AIM_KO={contend:'우승 도전',race:'가을야구 경쟁',rebuild:'리빌딩',money:'재정 회복'};
function aimLg(){const u=S&&S.teams&&S.teams[S.userTeamId];return u&&u.league!=='KR'&&LR(u.league)?u.league:null;}   /* v253 (평가봇 v252 ②): 맡은 해외 리그 AI도 운영 목표(리빌딩 · 재정 회복 구단이 매물을 냄 — 미국 트레이드 시장이 한국 구단을 보여 주던 것) */
function aiAimsLg(pre,lg){const ts=lrLgTeams(lg).filter(t=>!t.isUser);const n=ts.length+1;const wp=t=>{const g=t.rec.w+t.rec.l;return g?t.rec.w/g:0.5;};const order=pre?ts.map(t=>({t,v:teamPower(t).power})).sort((a,b)=>b.v-a.v).map(x=>x.t):ts.slice().sort((a,b)=>wp(b)-wp(a));const top=Math.max(2,Math.round(n*0.3));
  order.forEach((t,i)=>{const r=i+1;const was=t.aim;const aim=t.cash<payroll(t)*0.6?'money':r<=top?'contend':r<=Math.ceil(n*0.6)?'race':'rebuild';t.aim=aim;if(!pre&&was&&was!==aim&&aim==='rebuild')news(`[구단 동향] ${t.name} · 리빌딩 전환 · 베테랑 매물`,'league');});}
function aiAims(pre){{const L=aimLg();if(L)aiAimsLg(pre,L);}const ts=krTeams();const n=ts.length;const order=pre?ts.map(t=>({t,v:teamPower(t).power})).sort((a,b)=>b.v-a.v).map(x=>x.t):standings(1);
  order.forEach((t,i)=>{if(t.isUser){t.aim=null;return;}const r=i+1;const was=t.aim;const aim=t.cash<payroll(t)*0.6?'money':r<=3?'contend':r<=Math.ceil(n*0.6)?'race':'rebuild';t.aim=aim;
    if(!pre&&was&&was!==aim&&(aim==='rebuild'||aim==='contend'))news(aim==='rebuild'?`[구단 동향] ${t.name}, 리빌딩으로 방향 전환 — 베테랑을 싸게 내놓을 수 있음`:`[구단 동향] ${t.name}, 우승 도전 선언 — 주전 판매는 어렵고 보강을 노림`,'league');});}
function aimOf(t){return t&&!t.isUser&&(t.league==='KR'||t.league===aimLg())?(t.aim||'race'):null;}
function aimAskMul(t,p,starter){const a=aimOf(t);if(!a)return 1;if(a==='contend')return starter?1.12:1;if(a==='rebuild')return p.age>=30?0.85:p.age<=24?1.12:1;if(a==='money')return 0.92;return 1;}
// ---------- 시장가치/제안 ----------
function aiAsk(t,p){const v=calcValue(p);let m=1.15;const sorted=t.roster.map(P_).sort((a,b)=>calcOvr(b)-calcOvr(a));const rank=sorted.findIndex(x=>x.id===p.id);
  if(rank<5)m+=0.3;if(t.cash<0)m-=0.25;if(countPos(t,p.pos)>(NEED_TEMPLATE[p.pos]||1))m-=0.1;m*=aimAskMul(t,p,rank<9);return Math.round(v*clamp(m,0.8,2)/100)*100;}
function playerDemand(p,t){let base=Math.max(salaryFor(p,p.teamId==null&&t?t.league:undefined),p.contract?p.contract.salary*1.1:0);const from=p.teamId!=null?S.teams[p.teamId]:null;
  if(p.homecoming===t.id)base*=0.7;else if(t.league==='KR'&&presOf(t)>=80)base*=0.93;if(p.endorse)base*=BAL.SPON.endorse.demand;if(t.league==='KR')base=Math.max(base,minSal());return Math.round(base/10)*10;}
function willingInfo(p,t){const from=p.teamId!=null?S.teams[p.teamId]:null;let pw=0.75;const r=[];
  if(from&&from.league==='KR'&&t.league==='KR'){pw=0.7;r.push('한국 구단 간 이적에 소극적');}
  else if(from){const lf=levelOf(from),lt=levelOf(t);if(lt>=lf+3){pw=0.85;r.push('더 높은 무대 진출 희망');}else if(lt<=lf-3){pw=p.age>=31?0.55:0.3;r.push(p.age>=31?'수준은 낮지만 출장 기회를 원하는 베테랑':'수준 낮은 무대로의 이동 기피');}else{pw=0.55;r.push('비슷한 수준 무대 — 조건 중시');}
    if(from.league!=='KR'&&t.league==='KR'&&p.nat!=='KR'){pw-=0.08;r.push('타국 생활 부담');}}
  else r.push('FA · '+faPrefKo(p));
  const starter=t.roster.map(P_).filter(x=>x&&x.pos===p.pos&&x.id!==p.id).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];
  if(!starter||calcOvr(p)>=calcOvr(starter)){pw+=0.08;r.push('주전 출장 가능');}else{pw-=0.12;r.push('출장 역할 보장 필요 (현 주전보다 낮음)');}
  if(p.homecoming===t.id){pw=0.95;r.length=0;r.push('친정 복귀 희망');}
  if(p.traits.includes('강심장')){pw+=0.05;}
  if(t.isUser&&t.rep>=50){pw+=0.05;r.push('구단 명성 양호');}
  if(p.homecoming!==t.id){const pd=presPull(p,t);if(pd.d){pw+=pd.d;if(pd.why)r.push(pd.why);}}
  if(p.teamId==null&&faGate(p,t)){pw=0.05;r.length=0;r.push(faGate(p,t));}
  else if(p.teamId==null&&p.homecoming!==t.id){const k=faPref(p);if(k==='win'){const f=faWinFrac(t);if(f!=null&&f<0.3){pw+=FA_PREF.winWill[0];r.push(`우승 원함 · 지난 시즌 ${t.lastRank}위`);}else if(f!=null&&f>=0.7){pw+=FA_PREF.winWill[1];r.push(`우승 원함 · 지난 시즌 ${t.lastRank}위 — 강팀 선호`);}}else if(k==='home'&&faHomeTeam(p,t)){pw+=FA_PREF.homeWill;r.push(`고향 ${faHome(p)} 구단`);}}   /* v248 (R221) */
  pw=clamp(pw,0.05,0.97);return {pw,level:pw>=0.65?'긍정적':pw>=0.4?'보통':'부정적',reasons:r};}
function willingToJoin(p,t){const from=p.teamId!=null?S.teams[p.teamId]:null;let pw=0.75;
  if(p.homecoming===t.id)pw=0.95;else pw+=presPull(p,t).d;if(p.traits.includes('강심장'))pw+=0.05;return pw;}

function listPlayer(pid){const p=P_(pid);if(!p||p.teamId!==S.userTeamId)return '선수를 찾을 수 없음';if((p.lockUntil||0)>S.clock)return `영입 직후에는 판매 등록 불가 (${p.lockUntil-S.clock}일 후 가능)`;if(S.market.listed.includes(pid))return '이미 등록되어 있음';if(S.pendingFA.includes(pid))return '계약이 만료된 선수는 판매 불가 · 먼저 재계약';if(p.dispatch)return '겨울리그 파견 중에는 판매 등록 불가 · 복귀 후 가능함';S.market.listed.push(pid);return null;}
function unlistPlayer(pid){S.market.listed=S.market.listed.filter(x=>x!==pid);}
function marketTick(rate){
  const m=S.market;
  m.offers=m.offers.filter(o=>{if(o.expires<=S.clock){if(o.type==='overseas'){const p=P_(o.pid);if(p&&p.interest)p.interest.stage=1;}return false;}return true;});
  m.negs=m.negs.filter(n=>n.expires>S.clock);
  m.listed=m.listed.filter(pid=>P_(pid)&&P_(pid).teamId===S.userTeamId);
  const ut=userTeam();
  for(const pid of m.listed){const p=P_(pid);if(m.offers.filter(o=>o.pid===pid).length>=3)continue;
    for(const t of (ut?lrLgTeams(ut.league):krTeams())){if(t.isUser)continue;if(rnd()>rate)continue;if(m.offers.some(o=>o.pid===pid&&o.team===t.id))continue;makeAIOffer(t,p,false);}}   /* v264: 매물 제안은 맡은 리그 구단(일본 · 대만 구단을 맡아도 한국 구단이 사던 것 — 「수준 낮은 무대 기피」로 무산) */
}
function makeAIOffer(t,p,unsolicited){
  const v=calcValue(p);const need=needOf(t).includes(p.pos);const starter=t.roster.map(P_).filter(x=>x.pos===p.pos).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];
  const upgrade=!starter||calcOvr(p)>calcOvr(starter)+3;
  if(!need&&!upgrade&&!unsolicited)return null;
  if(t.cash<payroll(t)*0.25+v*0.7)return null;const aim=aimOf(t);if(aim==='rebuild'&&p.age>=30&&!unsolicited)return null;if(aim==='money'&&!need)return null;
  let fee=v*(0.8+rnd()*0.3)*(need?1.08:1)*(p.wantsOut===S.season?0.88:1)*(aim==='contend'?1.05:aim==='rebuild'&&p.age<=24?1.05:aim==='money'?0.9:1);
  if((p.acquired&&p.acquired.s===S.season))fee*=0.85;
  fee=Math.min(fee,t.cash*0.5);fee=Math.round(fee/100)*100;if(fee<500)return null;
  const wi=willingInfo(p,t);const o={id:S.nextOfferId++,type:'buy',pid:p.id,team:t.id,fee,max:Math.round(fee*(1.15+rnd()*0.2)/100)*100,expires:S.clock+BAL.OFFER_EXPIRE,counters:0,status:'open',willing:rnd()<wi.pw,pw:wi.pw,reasons:wi.reasons,unsolicited:!!unsolicited};
  if(p.teamId===S.userTeamId&&!o.willing)return null;   /* v264 (평가봇 v263 ②: 노랑 「수락」 88번 중 54번이 선수 거부로 무산) — 우리 선수가 거부할 제안은 만들지 않음(AI끼리는 그대로) */
  S.market.offers.push(o);news(`${josa(t.name,'이','가')} ${p.name}에게 ${money(fee)} 이적 제안`,'offer');return o;
}
function respondOffer(id,action,amt){
  const o=S.market.offers.find(x=>x.id===id);if(!o)return {ok:false,msg:'제안이 만료'};const p=P_(o.pid);const t=S.teams[o.team];
  if(!p||p.teamId!==S.userTeamId){S.market.offers=S.market.offers.filter(x=>x!==o);return {ok:false,msg:'해당 선수가 더 이상 우리 구단 소속이 아님'};}
  if(action==='reject'){S.market.offers=S.market.offers.filter(x=>x!==o);{const p=P_(o.pid);if(p){p.offNo={s:S.season,n:(p.offNo&&p.offNo.s===S.season?p.offNo.n:0)+1};if(o.type==='overseas'&&p.interest)p.interest.stage=1;}}return {ok:true,msg:'제안을 거절'};}   /* v261 (R234 — 평가봇 v260 ③ 「4년에 거절 40번 · 같은 선수 12번」): 거절한 선수는 그 시즌 다시 제안이 안 옴 · 해외 관심은 처음 단계로 */
  if(action==='counter'){
    if(o.counters>=2)return {ok:false,msg:'더 이상 재협상 불가'};o.counters++;amt=Math.round(+amt||0);
    if(amt<=o.fee)return {ok:false,msg:'현재 제안보다 높은 금액을 제시해야 함'};
    if(amt<=o.max){o.fee=amt;o.status='agreed';return {ok:true,msg:`${josa(t.name,'이','가')} ${money(amt)}에 동의 · 이제 수락 가능`};}
    if(amt<=o.max*1.2&&o.counters<2){o.fee=o.max;o.status='agreed';return {ok:true,msg:`${t.name}의 최종 제안: ${money(o.max)}. 수락 여부를 결정하기`};}
    S.market.offers=S.market.offers.filter(x=>x!==o);return {ok:true,msg:`${josa(t.name,'이','가')} 협상을 중단`};
  }
  if(action==='accept'){if(p.dispatch)return {ok:false,msg:`${p.name} 선수는 겨울리그 파견 중이라 복귀 후 이적 가능`};
    if(o.type==='overseas'){const ok=rnd()<o.pw;S.market.offers=S.market.offers.filter(x=>x!==o);if(!ok){if(p.interest)p.interest.stage=1;news(`${josa(p.name,'이','가')} ${t.name} 이적을 거부`,'offer');return {ok:false,msg:`${p.name} 선수가 개인 조건에 합의하지 않아 이적이 무산`};}
      transferPlayer(p.id,t.id,o.fee,{salary:o.salary,years:o.years},'해외 이적');return {ok:true,msg:`${p.name} 선수가 ${josa(t.name,'으로')} 이적 · 이적료 ${money(o.fee)} 입금`};}
    S.market.offers=S.market.offers.filter(x=>x!==o);
    if(!o.willing){news(`${josa(p.name,'이','가')} ${t.name} 이적을 거부`,'offer');return {ok:false,msg:`${p.name} 선수가 ${t.name} 이적을 원하지 않아 무산`};}
    if(t.cash<o.fee)return {ok:false,msg:`${t.name}의 자금이 부족해 거래가 무산`};
    transferPlayer(p.id,t.id,o.fee,{salary:Math.round(salaryFor(p,t.league)*1.05/10)*10,years:ri(2,4)},'이적');return {ok:true,msg:`${p.name} 선수를 ${t.name}에 ${money(o.fee)}에 판매`};
  }
  return {ok:false,msg:'알 수 없는 동작'};
}
// 유저 영입 협상 (구단 합의 → 선수 합의)
// ---------- 협상 테이블 ----------
function agentName(p){return p.agent||(p.agent=pick(['김','이','박','최','정','한','송','유'])+pick(['상무','에이전트','대리인']));}
function tableLines(p,neg,kind,x){
  const ut=userTeam();const agent=!!neg.agent;const who=agent?'agent':'player';const L=[];const push=(t,w)=>L.push({who:w||who,text:t});
  const T=p.traits;const young=p.age<=23,old=p.age>=33;
  if(kind==='greet'){
    if(neg.mode==='renew'){push(old?'어쩌면 제 마지막 계약일지도 모릅니다. 안정적인 기간을 원합니다.':'구단과 함께한 시간이 좋았습니다. 그래도 제 가치는 인정받고 싶습니다.');if(p.contract&&p.contract.years<=0)push('다른 구단에서도 연락이 옵니다. 2주차 안에 결론을 내고 싶어요.');}
    else if(neg.mode==='club'){push(`${josa(p.name,'은','는')} 우리 ${x.key?'핵심 전력':'선수'}입니다. 이적료 얘기부터 하시죠.`,'club');if(x.poor)push('솔직히 구단 사정이 넉넉지 않아 합리적인 제안이면 검토하겠습니다.','club');}
    else{if(p.homecoming===ut.id)push(`다시 ${ut.name}에서 뛰고 싶었습니다. 조건은 무리하게 부르지 않겠습니다.`);
      else if(neg.mode==='sign')push(agent?'제 선수는 시장에서 관심이 많습니다. 좋은 조건이면 빨리 끝낼 수 있습니다.':'자유계약 신분이라 여러 구단을 보고 있습니다. 조건을 들어보죠.');
      else push(agent?`구단 간 합의는 됐으니 이제 ${p.name} 선수의 조건입니다. 지금 연봉보다는 올라야 합니다.`:'구단끼리 얘기가 됐다고 들었습니다. 제 조건을 말씀드리죠.');
      if(young)push('솔직히 돈보다 경기에 나가는 게 더 중요합니다.');
      if(T.includes('강심장'))push('돌려 말하지 않겠습니다. 숫자로 얘기하죠.');if(T.includes('유리멘탈'))push('…(불안한 표정으로 손을 만지작거린다)','sys');if(T.includes('성실'))push('어디서든 열심히 할 자신은 있습니다.');}
  }
  else if(kind==='club_accept')push(`좋습니다. ${money(x.fee)}에 보내드리죠. 선수 본인과 얘기하시죠.`,'club');
  else if(kind==='club_counter')push(`${josa(money(x.ask),'은','는')} 받아야 합니다. 그 아래로는 어렵습니다.`,'club');
  else if(kind==='club_reject')push('그 돈으로는 안 팝니다. 다음에 다시 얘기하죠.','club');
  else if(kind==='counter'){push(agent?`${josa(money(x.dem),'은','는')} 받아야 합니다. 더 낮으면 다른 구단과 얘기하겠습니다.`:`연봉 ${money(x.dem)} 이상이면 사인하겠습니다.`);if(x.wantPromise&&!x.promise)push(young?'주전으로 뛸 수 있다는 약속이 있으면 금액은 조금 양보할 수 있어요.':'출장 기회만 보장되면 조건은 맞출 수 있습니다.');}
  else if(kind==='low'){push(T.includes('강심장')?'그 금액은 제 가치와 거리가 멉니다.':'그 금액은… 조금 실망스럽네요.');if(x.mood<35)push('(분위기가 차갑게 식었다)','sys');}
  else if(kind==='walk'){push(agent?'이 정도면 얘기가 안 되겠네요. 일어나겠습니다.':'죄송하지만 여기까지인 것 같습니다.');}
  else if(kind==='timeout')push('오늘은 여기까지 하죠. 다음에 다시 보겠습니다.');
  else if(kind==='accept'){push(T.includes('강심장')?'좋습니다. 사인하죠.':'좋습니다. 잘 부탁드립니다!');if(x.promise)push('주전 약속, 꼭 지켜주세요.');if(T.includes('성실'))push('기대에 보답하겠습니다.');if(T.includes('게으름'))push('그럼… 훈련 얘기는 나중에 하죠. 하하.');if(p.homecoming===ut.id)push('돌아오게 돼서 기쁩니다.');}
  else if(kind==='cash')push('현금이 부족하시다고요? 준비되면 다시 연락 주세요.');
  return L;
}
function moodOf(p,neg){if(neg.mode==='renew')return clamp(40+(p.morale-60)*0.6,20,85);if(p.homecoming===userTeam().id)return 80;return neg.mode==='sign'?55:60;}
function openTable(pid,opt){
  const p=P_(pid);const ut=userTeam();if(!p||p.retired)return {ok:false,msg:'선수를 찾을 수 없음'};
  if(p.loan)return {ok:false,msg:p.loan.from===S.userTeamId?'임대 보낸 우리 선수 · 시즌이 끝나면 돌아옴':'임대 중인 선수는 영입 불가'};
  const mine=p.teamId===S.userTeamId;const from=p.teamId!=null?S.teams[p.teamId]:null;const isFA=!from;
  let neg=S.market.negs.find(n=>n.pid===pid);if(neg)return {ok:true,neg};
  if(mine){const key='renew'+pid+':'+S.season;if((S.market.attempts[key]||0)>=3)return {ok:false,msg:'이번 시즌 재계약 협상 기회(3회)를 모두 사용'};
    let dem=Math.max(salaryFor(p),(p.contract?p.contract.salary:0)*1.05);if(calcOvr(p)>=68&&presOf(ut)<22&&p.age<=29)dem*=1.25;if(p.age>=33)dem*=0.85;if(p.grudge)dem*=1.15;if(isFr(p,ut))dem*=DEV_FX.frRenew;else if(homegrown(p,ut))dem*=DEV_FX.hgRenew;   /* v165: 원클럽 할인 */
    if(S.resv&&S.resv[pid]&&S.resv[pid].kind==='renew')dem=Math.min(dem,resvCap(p));   /* v263: 보류 선수 협상 요구도 한 해 인상 상한 안(보류 표 요구와 같은 쪽) */
    neg={id:S.nextOfferId++,pid,mode:'renew',stage:'player',demand:Math.round(dem/10)*10,fee:0,ask:0,rounds:0,maxRounds:3,expires:S.clock+3,log:[],promise:false};}
  else{if(ut.roster.length>=BAL.MAX_ROSTER)return {ok:false,msg:`선수단이 가득 참 (최대 ${BAL.MAX_ROSTER}명)`};
    const key=pid+':'+S.season;if((S.market.attempts[key]||0)>=2)return {ok:false,msg:'이번 시즌 이 선수와의 협상 기회(2회)를 모두 사용'};
    const osT=!isFA&&from.league!=='KR'&&ut.league==='KR';
    if(osT){const w=osWill(p,from);if(w.no)return {ok:false,msg:`${p.name} 선수는 한국행에 관심이 없음 (${w.why})`};}
    else if(!isFA){const wi=willingInfo(p,ut);if(wi.level==='부정적'){return {ok:false,msg:`${p.name} 선수는 우리 구단으로의 이적에 관심이 없음 (이적 의향: 부정적 — ${wi.reasons.join(', ')}).`};}}
    if(!isFA&&from.league===ut.league&&aiKeep(p,from))return {ok:false,msg:`${p.name} · ${from.name} 키운 유망주 · 안 팖`};   /* v259 (R232) */
    const fgnNew=ut.league==='KR'&&isFgn(p)&&!(p.hist||[]).some(h=>String(h.lg||'').startsWith('KR'));const st0=fgnStatus(ut);const asiaQ=fgnNew&&ASIA_NAT.includes(p.nat)&&st0.quotaFree&&(!st0.genFree||!!(opt&&opt.asia));   /* v137 (R108): 아시아 빈자리에서 열면 아시아쿼터 조건(상한 안 연봉)으로 */
    const dem0=fgnNew?Math.max(fgnSalary(p,asiaQ),p.contract?Math.min(BAL.FGN.genMax,Math.round(p.contract.salary*1.3/10)*10):0):playerDemand(p,ut);
    {const fb=fgnBlock(ut,p,dem0);if(fb&&!(ut.league==='KR'&&isFgn(p)))return {ok:false,msg:fb};}   /* v111 (R093): 외국인 정원이 차도 협상은 먼저 — 교체할 선수는 계약 확정 때 고름 (먼저 방출하지 않음) */
    neg={id:S.nextOfferId++,pid,mode:isFA?'sign':'club',stage:isFA?'player':'club',ask:isFA?0:aiAsk(from,p),demand:dem0,fee:0,rounds:0,maxRounds:4,expires:S.clock+3,log:[],promise:false};if(asiaQ)neg.asia=true;
    if(osT){neg.ask=osAsk(p,from);neg.os=true;}else if(!isFA&&from.league!=='KR')neg.ask=Math.round(neg.ask*1.3/100)*100;
    if(fgnNew){neg.fgn1=true;neg.asiaQ=asiaQ;}
    {const F=isFA&&S.phase==='offseason'?faM(pid):null;if(F){neg.major=true;neg.demand=F.ask.sal;neg.bonusAsk=F.ask.bonus;neg.yrsAsk=F.ask.yrs;}}}
  neg.agent=calcValue(p)>=10000?agentName(p):null;neg.mood=Math.round(moodOf(p,neg));
  const mk=negKey(neg);const mem=(S.market.negMem||{})[mk];
  if(mem){neg.mood=Math.min(neg.mood,mem.mood);neg.second=true;if(mem.stage==='player'&&neg.stage==='club'){neg.stage='player';neg.fee=mem.fee;}neg.rounds=0;neg.maxRounds=Math.max(1,Math.min(2,neg.maxRounds-mem.used));}
  const wi=mine?null:willingInfo(p,ut);neg.wantPromise=!!(wi&&wi.reasons.some(r=>r.startsWith('출장')))||p.age<=23;
  neg.hint=neg.major?[Math.round(neg.demand*0.95/10)*10,Math.round(neg.demand*1.1/10)*10]:[Math.round(neg.demand*0.85/10)*10,Math.round(neg.demand*1.15/10)*10];
  const key=from?from.roster.map(P_).sort((a,b)=>calcOvr(b)-calcOvr(a)).findIndex(x=>x.id===pid)<5:false;
  neg.log=tableLines(p,neg,'greet',{key,poor:from&&from.cash<0});if(mine&&p.grudge)neg.log.push({who:neg.agent?'agent':'player',text:'솔직히 말씀드리면, 그때 주전 약속 안 지키신 거 아직 마음에 걸립니다. 이번엔 조건으로 보여 주셔야 합니다.'});
  S.market.negs.push(neg);return {ok:true,neg};
}
// v65: 제시 이력(neg.offers) 기록 — 재협상 회신 화면(시안 24)용
function tableOffer(pid,offer){const neg=S.market.negs.find(n=>n.pid===pid);const st0=neg?neg.stage:null;const r=tableOffer0(pid,offer);
  if(neg&&r&&r.ok!==false){S.market.lastOff=S.market.lastOff||{};S.market.lastOff[pid]={s:S.season,ph:S.phase,stage:st0,fee:Math.round(+offer.fee||0),salary:Math.round(+offer.salary||0),years:Math.round(+offer.years||1),bonus:Math.round(+offer.bonus||0),promise:!!offer.promise,raise:offer.raise||0,buy:offer.buy||0};}   // v109 (R091): 다시 열면 마지막 제안에서 시작
  if(neg&&st0==='player'&&r&&(r.neg||r.done||r.ended)){const o={s:S.season,ph:S.phase,w:S.week,d:S.day,salary:offer.salary||0,years:offer.years||1,bonus:offer.bonus||0,promise:!!offer.promise,res:r.done?'수락':r.pending?'보류':r.ended?'결렬':r.ok?'거절':'무효'};if(r.ok!==false){neg.offers=(neg.offers||[]);neg.offers.push(o);if(neg.offers.length>8)neg.offers.shift();}}
  {const p=P_(pid);if(p&&r){const last=(r.neg&&r.neg.log||[]).filter(l=>l.who!=='me').slice(-1)[0];if(r.done&&r.ok!==false&&p.teamId===S.userTeamId)myResult(pid,true,`${p.name} ${neg&&neg.mode==='renew'?'재계약':'계약'} 완료`,r.msg||'');else if(r.pending)myResult(pid,null,`${p.name} — 결정 대기`,r.msg||'');else if(r.ended&&!r.done)myResult(pid,false,`${p.name} 협상 결렬`,last?`「${last.text}」`:(r.msg||''));   /* v200: 상대 말은 「」로 — 할 일 줄 설명이 문장처럼 보이던 것 */}}
  return r;}
function tableOffer0(pid,offer){
  const p=P_(pid);const ut=userTeam();const neg=S.market.negs.find(n=>n.pid===pid);if(!neg||!p)return {ok:false,msg:'진행 중인 협상이 없음 · 테이블을 다시 열기'};
  const from=p.teamId!=null&&p.teamId!==S.userTeamId?S.teams[p.teamId]:null;const isFA=p.teamId==null;
  const fee=Math.round(+offer.fee||0),salary=Math.round(+offer.salary||0),years=clamp(Math.round(+offer.years||1),1,4),bonus=Math.max(0,Math.round(+offer.bonus||0)),promise=!!offer.promise;
  const end=()=>{S.market.negs=S.market.negs.filter(n=>n!==neg);};const lines=[];
  neg.expires=S.clock+3;
  if(neg.stage==='club'){{const e=budgetCheck(p,0,fee);if(e)return {ok:false,msg:e,neg};}neg.rounds++;neg.lastFee=fee;neg.log.push({who:'me',text:`${neg.os?'이적 합의금':'이적료'} ${josa(money(fee),'을','를')} 제안함`});
    if(fee>=neg.ask){neg.stage='player';neg.fee=fee;const L=tableLines(p,neg,'club_accept',{fee});neg.log.push(...L);neg.log.push(...tableLines(p,neg,'greet',{}));neg.rounds=0;return {ok:true,neg};}
    if(fee>=neg.ask*0.8&&neg.rounds<3){neg.log.push(...tableLines(p,neg,'club_counter',{ask:neg.ask}));return {ok:true,neg};}
    neg.log.push(...tableLines(p,neg,'club_reject',{}));end();S.market.attempts[pid+':'+S.season]=2;return {ok:true,ended:true,neg,msg:`${josa(from.name,'이','가')} 협상을 끝냄 · 이번 시즌엔 이 선수 이적 협상에 다시 응하지 않음`};}
  // 선수 단계
  if(neg.fgn1){if(years!==1)return {ok:false,msg:'새로 오는 외국인 선수는 1년 계약만 할 수 있음 (리그 규정)',neg};if(salary+bonus>BAL.FGN.genMax)return {ok:false,msg:`신규 외국인 선수 계약 상한 ${money(BAL.FGN.genMax)} (연봉+계약금)을 넘음`,neg};if(neg.asiaQ&&salary>BAL.FGN.asiaCap)return {ok:false,msg:`아시아쿼터 자리는 연봉 ${money(BAL.FGN.asiaCap)} 이하만 됨`,neg};}
  if(neg.major&&S.phase==='offseason'&&faM(pid)&&faGate(p,ut))return {ok:false,neg,k:'gate',msg:faGate(p,ut)};   /* v248 (R221) */
  if(neg.major&&S.phase==='offseason'&&faM(pid)){const F=faM(pid);const mine={team:ut.id,sal:salary,yrs:years,bonus,promise};const tot=faOfferTot(mine);
    {const e=budgetCheck(p,salary,bonus,neg.swapId!=null?swapPayCredit(ut,neg.swapId):0);if(e)return {ok:false,msg:e,neg};}if(ut.cash<bonus)return {ok:false,msg:`현금이 부족함 (계약금 ${money(bonus)})`,neg};
    {const sw=swapOk(ut,neg.swapId);const fb=fgnBlock(ut,p,salary,sw?sw.id:undefined);if(fb)return {ok:false,neg,k:'fgn',msg:fb};if(sw)mine.swap=sw.id;const need=bonus+faCompMax(p,ut)+(sw?swapSev(sw):0);if(ut.cash<need)return {ok:false,neg,k:'cash',msg:`구단 자금 부족 — 계약금${faCompMax(p,ut)?' + FA 보상금(최대)':''}${sw?' + 위약금':''} ${money(need)} / 보유 ${money(ut.cash)}`};}   /* v171 (R142): 교체 선수 · 보상금 · 위약금까지 보내기 전에 검사 — 수락 뒤에 막히지 않게 */
    neg.rounds++;neg.log.push({who:'me',text:`${years}년 총액 ${money(tot)} — 연봉 ${money(salary)}${bonus?` + 계약금 ${money(bonus)}`:''}${promise?' + 주전 약속':''}`});
    const askTot=F.ask.tot*(neg.mood<35?1.06:neg.mood>=75?0.97:1);const best=faBest(p);const ms=faScore(p,mine),bs=best?faScore(p,best):0;const bt=best?S.teams[best.team]:null;const who=neg.agent?'agent':'player';
    if(salary>=F.ask.sal*0.9&&tot>=askTot&&(!best||ms>=bs*1.08)){neg.log.push(...tableLines(p,neg,'accept',{promise}));end();S.market.attempts[pid+':'+S.season]=(S.market.attempts[pid+':'+S.season]||0)+1;const e=faSignUser(p,mine);if(e)return {ok:false,done:true,neg,msg:e};delete S.faM.m[pid];
      news(`[FA] ${p.name} 영입 — ${years}년 총액 ${money(tot)}${best?` (경쟁: ${bt.name} 총액 ${money(faOfferTot(best))})`:''}`,'contract');return {ok:true,done:true,neg,log:neg.log,paid:{salary,years,bonus,fee:0,total:tot},msg:`${p.name} 선수와 계약 · ${years}년 총액 ${money(tot)} (연봉 ${money(salary)} × ${years}년${bonus?` + 계약금 ${money(bonus)}`:''})${faSignUser.sw||''}`};}
    if(tot>=askTot*0.93&&salary>=F.ask.sal*0.85&&(!best||ms>=bs*0.96)){F.mine=mine;neg.log.push({who,text:`좋은 조건 감사합니다. ${best?`${bt.name}도 조건을 냈습니다. `:''}${F.dec}주차까지 다른 제안과 비교하고 결정하겠습니다.`});end();
      return {ok:true,ended:true,pending:true,neg,msg:`${p.name}: ${F.dec}주차가 끝날 때 결정함 · 우리 제시 ${years}년 총액 ${money(tot)}${best?` · 지금 최고 경쟁 제시 ${bt.name} 총액 ${money(faOfferTot(best))}`:''}. 그 전에 조건을 올려 다시 제시 가능`};}
    neg.mood=clamp(neg.mood-(tot>=askTot*0.85?5:15),0,100);neg.revealed=F.ask.sal;neg.log.push({who,text:best&&ms<bs*0.96?`${josa(bt.name,'은','는')} ${best.yrs}년 총액 ${josa(money(faOfferTot(best)),'을','를')} 제시했습니다(연봉 ${money(best.sal)}). ${tot>=askTot*0.93&&salary>=F.ask.sal*0.85?'저희 요구는 채우셨지만, 선수는 그쪽 조건을 더 높게 봅니다.':`저희 요구(${F.ask.yrs}년 총액 ${money(F.ask.tot)})에도 못 미칩니다.`}`:`저희 기대는 ${F.ask.yrs}년 총액 ${money(F.ask.tot)} 정도입니다 (연봉 ${money(F.ask.sal)}${F.ask.bonus?` + 계약금 ${money(F.ask.bonus)}`:''}).`});
    neg.rejects=(neg.rejects||0)+1;if(neg.mood<20||neg.rounds>=neg.maxRounds){neg.log.push(...tableLines(p,neg,'timeout',{}));negRemember(neg);end();S.market.attempts[pid+':'+S.season]=(S.market.attempts[pid+':'+S.season]||0)+1;return {ok:true,ended:true,neg,msg:'협상이 끝남 · 기회가 남아 있으면 다시 테이블을 열 수 있음'};}
    return {ok:true,neg};}
  const bonusEq=years?bonus/years*0.8:0;const CV=neg.fgn1?{raiseEq:0,buyF:0,ok:true}:clauseVal(p,{salary,years,raise:offer.raise,buy:offer.buy});if(!CV.ok)return {ok:false,msg:`바이아웃은 시장가치의 절반(${money(CV.min)}) 이상이어야 함`,neg};const eff=(salary+bonusEq+CV.raiseEq)*(1+(CV.buyF||0));const clause={raise:neg.fgn1?0:offer.raise,buy:neg.fgn1?0:offer.buy,years};
  const totalCost=neg.fee+bonus+(neg.mode==='sign'?Math.round(calcValue(p)*0.1):0);
  if(neg.mode!=='renew'&&ut.cash<totalCost){return {ok:false,msg:`현금이 부족함 · 필요 ${money(totalCost)} / 보유 ${money(ut.cash)}`,neg};}
  {const e=budgetCheck(p,salary,neg.mode==='renew'?bonus:bonus+(neg.mode==='sign'?Math.round(calcValue(p)*0.1):0),neg.mode!=='renew'&&neg.swapId!=null?swapPayCredit(userTeam(),neg.swapId):0);if(e)return {ok:false,msg:e,neg};}
  neg.rounds++;neg.log.push({who:'me',text:`연봉 ${money(salary)} × ${years}년${bonus?` + 계약금 ${money(bonus)}`:''}${promise?' + 주전 출장 약속':''}`});
  const dem=negDem(neg,years,promise);
  if(eff>=dem){
    if(neg.mode!=='renew'){const sw=swapOk(ut,neg.swapId);const fb=fgnBlock(ut,p,salary,sw?sw.id:undefined);if(fb){neg.rounds--;neg.log.pop();return {ok:false,neg,k:'fgn',msg:fb};}}   /* v171: 정원이 안 맞으면 수락 전에 멈춤 — 협상 기회 · 테이블 그대로 */
    const key=neg.mode==='renew'?'renew'+pid+':'+S.season:pid+':'+S.season;S.market.attempts[key]=(S.market.attempts[key]||0)+1;
    neg.log.push(...tableLines(p,neg,'accept',{promise}));end();
    if(promise){p.promise={s:S.phase==='season'?S.season:S.season+1,n:0,on:0};p.apology=null;}
    if(neg.mode==='renew'){p.grudge=null;if(S.resv)delete S.resv[pid];   /* v155: 보류 선수를 협상으로 재계약하면 보류 목록에서 뺌 */if(BAL.LR[ut.league]&&faElig(p,ut.league)&&!isFgnIn(p,ut.league))faUse(p,ut.league);p.contract={salary,years:years+(S.phase==='season'?1:0)};capSetCb(p,bonus,years);clauseApply(p,clause);p.renewed=S.season;S.pendingFA=S.pendingFA.filter(x=>x!==pid);if(bonus){ut.cash-=bonus;ut.fin.buys+=bonus;budgetSpend(bonus);}p.morale=Math.min(100,p.morale+8);news(`${p.name} 재계약 (${years}년, ${money(salary)}${bonus?', 계약금 '+money(bonus):''})`,'contract');return {ok:true,done:true,neg,log:neg.log,paid:{salary,years,bonus,fee:0,total:salary*years+bonus},msg:`${p.name} 선수와 ${years}년 재계약`};}
    const sb=(neg.mode==='sign'?Math.round(calcValue(p)*0.1):0)+bonus;const fromT=p.teamId!=null?S.teams[p.teamId]:null;transferPlayer(pid,ut.id,neg.fee+sb,{salary,years},neg.mode==='sign'?'FA 영입':neg.os?(isFgn(p)?'외국인 영입':'해외 복귀'):'영입');if(bonus)capSetCb(p,bonus,years);clauseApply(p,clause);budgetSpend(neg.fee+sb);userSigned(p,{kind:neg.mode==='sign'?'fa':neg.os?'os':'buy',fee:neg.fee,bonus,sf:sb-bonus,from:fromT?fromT.name:null});   /* v112 (R094): 계약금(내가 정한 것)과 FA 영입 비용(가치 10%, 자동)을 나눠 기록 */if(faM(pid))delete S.faM.m[pid];
    const swMsg=swapDo(pid,neg.swapId);   /* v152 (R123): 완료 영수증에도 위약금 — 확인 창의 「즉시 지출」과 같은 합계 */
    return {ok:true,done:true,neg,log:neg.log,paid:{salary,years,bonus:sb,fee:neg.fee,total:salary*years+sb},msg:`${p.name} 선수와 계약 · ${years}년 총액 ${money(salary*years+sb)} (연봉 ${money(salary)} × ${years}년${bonus?` + 계약금 ${money(bonus)}`:''}${sb-bonus?` + FA 영입 비용 ${money(sb-bonus)}`:''})${neg.fee?` · ${neg.os?'이적 합의금':'이적료'} ${money(neg.fee)} 별도`:''}${swMsg}`};}
  if(eff>=dem*0.85){neg.mood=clamp(neg.mood-4,0,100);neg.revealed=dem;neg.log.push(...tableLines(p,neg,'counter',{dem,wantPromise:neg.wantPromise,promise}));}
  else{neg.mood=clamp(neg.mood-18,0,100);neg.log.push(...tableLines(p,neg,'low',{mood:neg.mood}));}
  neg.rejects=(neg.rejects||0)+1;neg.log.push({who:'sys',text:`${neg.rejects}차 거절 — 우리 제시 ${money(Math.round(eff))}${eff>=dem*0.85?` · 선수 요구 ${money(dem)}`:' · 요구액과 차이가 큼'}`});
  if(neg.mood<20){neg.log.push(...tableLines(p,neg,'walk',{}));end();const key=neg.mode==='renew'?'renew'+pid+':'+S.season:pid+':'+S.season;S.market.attempts[key]=(neg.mode==='renew'?3:2);return {ok:true,ended:true,neg,msg:`${p.name} 선수가 협상 테이블을 떠남 · 이번 시즌엔 다시 앉지 않음`};}
  if(neg.rounds>=neg.maxRounds){neg.log.push(...tableLines(p,neg,'timeout',{}));negRemember(neg);end();const key=neg.mode==='renew'?'renew'+pid+':'+S.season:pid+':'+S.season;S.market.attempts[key]=(S.market.attempts[key]||0)+1;return {ok:true,ended:true,neg,msg:'협상이 종료 · 기회가 남아 있으면 다시 테이블을 열 수 있음'};}
  return {ok:true,neg};
}
function negKey(neg){return (neg.mode==='renew'?'renew':'')+neg.pid+':'+S.season;}
function negRemember(neg){S.market.negMem=S.market.negMem||{};const k=negKey(neg);const old=S.market.negMem[k];S.market.negMem[k]={mood:neg.mood,stage:neg.stage,fee:neg.fee,used:(old?old.used:0)+neg.rounds};}
function negActed(neg){return !!(neg&&(neg.log||[]).some(l=>l.who==='me'));}   /* v137 (R108): 조건만 보고 나가면 협상 기회를 쓰지 않음 */
function tableLeave(pid){const neg=S.market.negs.find(n=>n.pid===pid);if(!neg)return;if(!negActed(neg)&&!neg.second){S.market.negs=S.market.negs.filter(n=>n!==neg);return 'view';}negRemember(neg);S.market.negs=S.market.negs.filter(n=>n!==neg);const key=neg.mode==='renew'?'renew'+pid+':'+S.season:pid+':'+S.season;S.market.attempts[key]=(S.market.attempts[key]||0)+1;}
function tableLeft(neg){const key=neg.mode==='renew'?'renew'+neg.pid+':'+S.season:neg.pid+':'+S.season;return Math.max(0,(neg.mode==='renew'?3:2)-(S.market.attempts[key]||0)-1);}
// 하위 호환 래퍼
function negotiate(pid,offer){const o=openTable(pid);if(!o.ok)return o;return tableOffer(pid,offer);}
function cancelNeg(pid){tableLeave(pid);}
function renewContract(pid,salary,years){const o=openTable(pid);if(!o.ok)return o;const r=tableOffer(pid,{salary,years});return r;}
// 주전 약속: 기용은 감독이 정한다. 14일차에 주전(라인업·로테이션·마무리·필승조)으로 쓰고 있는지 점검해 사기에 반영
function promiseKept(t,p){return t.lineup.includes(p.id)||t.rotation.includes(p.id)||t.closer===p.id||(p.pos==='RP'&&t.bullpen.indexOf(p.id)>=0&&t.bullpen.indexOf(p.id)<4);}
// 주전 약속 이행: 약속 이후 우리 경기에서 주전으로 쓴 비율로 판정 (13경기째 또는 시즌 끝, 60% 이상이면 지킴)
// 못 지키면 선수가 면담을 요청 → 감독이 사과(기회 약속) / 트레이드 요청 수용 / 무시 중 선택
const PROMISE_N=13,PROMISE_RATE=0.6;
function promiseTick(){const ut=userTeam();if(!userGameToday())return;
  for(const pid of ut.roster.concat(ut.dev)){const p=P_(pid);if(!p)continue;
    const pr=p.promise;if(pr&&pr.s===S.season){pr.n=(pr.n||0)+1;pr.on=(pr.on||0)+(promiseKept(ut,p)?1:0);if(pr.n>=PROMISE_N||S.day>=BAL.SEASON_GAMES)promiseJudge(p);}
    const ap=p.apology;if(ap&&ap.s===S.season){ap.n++;ap.on+=promiseKept(ut,p)?1:0;if(ap.n>=7||S.day>=BAL.SEASON_GAMES){if(ap.on>=4){p.morale=clamp(p.morale+8,0,100);news(`${p.name}: 약속대로 기회를 줘서 마음이 풀림`,'contract');}else{p.morale=clamp(p.morale-15,0,100);p.grudge=S.season;news(`${p.name}: 사과 뒤에도 기회가 없어 감독을 믿지 않게 됨`,'contract');}p.apology=null;}}}}
function promiseJudge(p){const pr=p.promise;if(!pr)return;const rate=pr.n?pr.on/pr.n:0;p.promise=null;
  if(rate>=PROMISE_RATE){p.morale=clamp(p.morale+10,0,100);news(`${p.name}: 주전 약속이 지켜짐 (${pr.n}경기 중 ${pr.on}경기 주전). 사기 상승`,'contract');return;}
  p.morale=clamp(p.morale-15,0,100);S.grievances=(S.grievances||[]).filter(g=>g.pid!==p.id);S.grievances.push({pid:p.id,s:S.season,on:pr.on,n:pr.n,exp:S.clock+3});
  news(`${p.name}: 주전 약속이 지켜지지 않았음 (${pr.n}경기 중 ${pr.on}경기 주전). 감독 면담을 요청함`,'contract');}
function promiseStatus(p){const pr=p.promise;if(pr&&pr.s===S.season&&S.phase==='season')return {kind:'promise',on:pr.on||0,n:pr.n||0,need:Math.ceil(PROMISE_N*PROMISE_RATE),of:PROMISE_N};if(pr)return {kind:'promise',on:0,n:0,need:Math.ceil(PROMISE_N*PROMISE_RATE),of:PROMISE_N,pending:true};
  const ap=p.apology;if(ap)return {kind:'apology',on:ap.on,n:ap.n,need:4,of:7};return null;}
/* v226 (R199): 기회 주기 — 1군 등록(꽉 차면 같은 쪽 주전 밖 가장 낮은 선수를 내림) + 그 자리 가장 낮은 주전 · 선발과 바꿈. 콜업 숙제 · 면담 「기회 약속」이 같이 씀 */
function chanceSpot(pid,slotId){const ut=userTeam();const q=P_(pid);if(!ut||!q||q.teamId!==ut.id||q.inj)return '기회 줄 수 없음';
  if(!inEntry(ut,pid)){let e=entryUp(pid);if(e&&ut.entry.length>=entryCap(ut)){const keep=new Set((S.acts||[]).filter(a=>a.s===S.season&&(a.k==='callup'||a.k==='sign'||a.k==='fgn')).map(a=>a.pid));const free=c=>c&&c.id!==pid&&!(ut.lineup.includes(c.id)||ut.rotation.includes(c.id)||c.id===ut.closer)&&!keep.has(c.id);const dn=ut.entry.map(P_).filter(free).sort((a,b)=>(isPitcher(b)===isPitcher(q))-(isPitcher(a)===isPitcher(q))||calcOvr(a)-calcOvr(b))[0];if(dn)e=entryUp(pid,dn.id);}if(e)return e;}
  try{const pl=placePlan(pid);if(pl&&!pl.none&&!pl.done)placeApply(pid);}catch(x){}
  if(isPitcher(q)){if(q.pos==='SP'&&!ut.rotation.includes(pid)){ut.bullpen=ut.bullpen.filter(x=>x!==pid);if(ut.rotation.length<5)ut.rotation.push(pid);else{const lo=ut.rotation.slice().sort((a,b)=>calcOvr(P_(a))-calcOvr(P_(b)))[0];const i=ut.rotation.indexOf(lo);ut.rotation[i]=pid;if(!ut.bullpen.includes(lo))ut.bullpen.push(lo);}}else if(!ut.rotation.includes(pid)&&!ut.bullpen.includes(pid))ut.bullpen.push(pid);}
  else if(!ut.lineup.includes(pid)){const vOf=(x,pos)=>pos==='DH'?offVal(x)+5:posOvr(x,pos);let best=null;if(slotId!=null&&ut.lineup.includes(slotId))best={id:slotId,pos:ut.pos[slotId]};else for(const id of ut.lineup){const pos=ut.pos[id];if(!pos||(pos!=='DH'&&pos!==q.pos&&pos!==q.pos2))continue;const cp=P_(id);if(!cp)continue;const g=vOf(q,pos)-vOf(cp,pos);if(!best||g>best.g)best={id,pos,g};}   /* v232 (R205): 기회 = 가장 덜 잃는 자리(같은 포지션 · 2포지션 · 지명) — 면담 기본 「기회 약속」이 C 60을 C 72 자리에 넣어 시즌 −16승이던 것 */
    if(best&&best.pos){const i=ut.lineup.indexOf(best.id);ut.pos[pid]=best.pos;delete ut.pos[best.id];ut.lineup[i]=pid;}}
  return null;}
/* v227 (R200): 콜업 계획 한 함수 — 숙제 문구 · 단추 · 실행이 같은 선수(평가봇 v226: 「천용호 52 자리」라 쓰고 하라다 61을 내림 · 52끼리 맞바꿈 · 노랑대로 한 판 −3승)
   올릴 선수 ≥ 내릴 선수 + gap · 그 자리 주전/선발 이상 · 최근 keep일 안에 올라온(콜업 · 영입) 선수는 내리지 않음 · 콜업 숙제로 내려간 선수는 back일 동안 다시 올리지 않음 · 내릴 선수가 없으면 계획 없음(숙제도 안 나옴) */
const CALL_FX={gap:2,keep:30,back:30};
function callRecent(pid,days){const p=P_(pid);const D=days||CALL_FX.keep;if(p&&p.cup&&p.cup.s===S.season&&(S.day||0)-p.cup.d<D)return true;return (S.acts||[]).some(a=>a.pid===pid&&a.s===S.season&&(a.k==='callup'||a.k==='sign'||a.k==='fgn')&&(S.day||0)-(a.d||0)<D);}
function callPlan(pid){const ut=userTeam();const q=P_(pid);if(!ut||!q||q.teamId!==ut.id||q.inj||q.dispatch||inEntry(ut,pid)||S.phase!=='season')return null;if(q.cdn&&q.cdn.s===S.season&&(S.day||0)-q.cdn.d<CALL_FX.back)return null;
  const isP=isPitcher(q);const oq=calcOvr(q);const o=isP?oq:posOvr(q,q.pos);const st=new Set(ut.lineup.concat(ut.rotation,ut.closer!=null?[ut.closer]:[]));let slot=null,cap=oq-CALL_FX.gap;
  if(isP&&q.pos==='SP'){const r=ut.rotation.map(P_).filter(Boolean).sort((a,b)=>calcOvr(a)-calcOvr(b))[0];if(!r||o<calcOvr(r))return null;slot={cur:r,v:calcOvr(r),ko:'선발'};cap=Math.min(cap,calcOvr(r));}
  else if(!isP){const c=ut.lineup.find(id=>ut.pos[id]===q.pos);const cp=c!=null?P_(c):null;if(!cp||o<posOvr(cp,q.pos))return null;slot={cur:cp,v:posOvr(cp,q.pos),ko:'주전 '+q.pos};}
  const full=ut.entry.length>=entryCap(ut);const pool=ut.entry.map(P_).filter(c=>c&&c.id!==pid&&isPitcher(c)===isP&&!st.has(c.id)&&!callRecent(c.id)&&calcOvr(c)<=cap).sort((a,b)=>calcOvr(a)-calcOvr(b));
  const down=full?pool[0]||null:null;if(full&&!down)return null;
  if(isP&&q.pos!=='SP'){const lo=down||ut.bullpen.map(P_).filter(c=>c&&c.id!==ut.closer).sort((a,b)=>calcOvr(a)-calcOvr(b))[0];if(!lo||oq<calcOvr(lo)+CALL_FX.gap)return null;slot={cur:lo,v:calcOvr(lo),ko:'불펜'};}
  return {q,o,slot,down,gain:r1(o-slot.v)};}
/* v233 (R206): 약한 선발 — 하한 미만 21세 이하 선발 또는 선발 값이 8 이상 높은 투수가 1군 불펜 · 2군에 있을 때(코치 추천 한 줄 → rotSwap) */
function rotWeak(t){t=t||userTeam();if(!t||S.phase!=='season')return null;const ent=new Set(t.entry||[]);const rot=t.rotation.map(P_).filter(Boolean);if(!rot.length)return null;
  const pool=t.roster.map(P_).filter(q=>q&&isPitcher(q)&&!q.inj&&!q.dispatch&&!t.rotation.includes(q.id)&&q.id!==t.closer&&!(q.rpLock&&q.pos!=='SP')&&spTier(t,q)===0&&(ent.has(q.id)||(fgnCanEnter(t,q)&&!(q.cdn&&q.cdn.s===S.season&&S.day-q.cdn.d<CALL_FX.back)))).sort((a,b)=>spVal(b)-spVal(a));const alt=pool[0];if(!alt)return null;
  const w=rot.slice().sort((a,b)=>spTier(t,b)-spTier(t,a)||spVal(a)-spVal(b))[0];if(!w)return null;const kid=lowKid(t,w);if(!(kid&&spVal(alt)>spVal(w))&&!(spVal(alt)>=spVal(w)+ENTRY_FX.weak))return null;
  return {w,alt,slot:t.rotation.indexOf(w.id)+1,up:!ent.has(alt.id),kid,d:Math.round(calcOvr(alt))-Math.round(calcOvr(w))};}
function rotSwap(wid,aid){const t=userTeam();const w=P_(wid),a=P_(aid);if(!w||!a||!t.rotation.includes(wid)||t.rotation.includes(aid))return '선발진이 바뀜';
  const i0=t.rotation.indexOf(wid);const orig=t.rotation.slice();if(!inEntry(t,aid)){const e=entryUp(aid,inEntry(t,wid)&&(t.entry||[]).length>=entryCap(t)?wid:undefined);if(e)return e;}
  t.rotation=t.rotation.filter(x=>x!==wid);t.bullpen=t.bullpen.filter(x=>x!==aid);if(t.closer===aid)t.closer=null;
  if(!t.rotation.includes(aid)){if(t.rotation.length<5)t.rotation.splice(Math.min(i0,t.rotation.length),0,aid);else{const j=t.rotation.findIndex(x=>!orig.includes(x));const k=j>=0?j:t.rotation.length-1;const x=t.rotation[k];t.rotation[k]=aid;if(!t.bullpen.includes(x))t.bullpen.push(x);}}
  if(inEntry(t,wid)){if(lowKid(t,w)){entryDown(wid,true);fillEntry(t);}else if(!t.bullpen.includes(wid))t.bullpen.push(wid);}
  applyEntry(t);fixLineup(t,{noFill:true});actAdd(a,'rot');news(`[선발] ${a.name} ${t.rotation.indexOf(aid)+1}선발 · ${w.name} ${inEntry(t,wid)?'불펜':'2군'}`,'contract');return null;}
/* 숙제 몫 → 승: 주전 평균(9 + 선발 5) 1점 = 승률 +0.0348(한국 4시드 × 3시즌 120구단-시즌 회귀, r 0.77) */
const HW_FX={wpg:0.0348};
function hwWins(t,s,pids,from){t=t||userTeam();s=s==null?S.season:s;const f0=from==null?s:from;const ps=(t.roster||[]).concat(t.dev||[]).map(P_).filter(p=>p&&!p.retired);const b=ps.filter(p=>!isPitcher(p)).sort((a,c)=>calcOvr(c)-calcOvr(a)).slice(0,9);const sp=ps.filter(isPitcher).sort((a,c)=>(c.pos==='SP')-(a.pos==='SP')||calcOvr(c)-calcOvr(a)).slice(0,5);const top=b.concat(sp);const set=pids?new Set(pids):null;
  let h=0,n=0,all=0;for(const p of ps){let x=0;for(const e of (p.ledger||[]))if(e.h&&((e.s>=f0&&e.s<=s)||(e.s===f0-1&&/겨울|동계|캠프|파견/.test(e.l||''))))x+=e.h;if(!x)continue;all+=x;if(set&&!set.has(p.id))continue;if(top.includes(p)){h+=x;n++;}}
  const g=lgGames(t.league)||144;return {h:Math.round(h*100)/100,all:Math.round(all*100)/100,n,gap:Math.round(h/14*100)/100,w:Math.round(h/14*HW_FX.wpg*g*10)/10};}
function callDo(pid){const pl=callPlan(pid);if(!pl)return '콜업 조건 바뀜';const ut=userTeam();const e=entryUp(pid,pl.down?pl.down.id:undefined);if(e)return e;if(pl.down)pl.down.cdn={s:S.season,d:S.day||0};const q=pl.q;q.cup={s:S.season,d:S.day||0};chanceSpot(pid,!isPitcher(q)&&pl.slot&&pl.slot.cur?pl.slot.cur.id:undefined);actAdd(q,'callup');return null;}
function grievanceAnswer(pid,choice){const g=(S.grievances||[]).find(x=>x.pid===pid);const p=P_(pid);if(!g||!p)return '면담 요청이 없음';S.grievances=S.grievances.filter(x=>x!==g);
  if(choice==='stay'){const ok=idHash(p.id,S.season*41+S.clock)<stayOdds(p);if(ok){p.morale=clamp(p.morale+6,0,100);news(`${p.name} · 잔류 설득 성공 · 사기 +6`,'contract');}else{p.morale=clamp(p.morale-8,0,100);p.grudge=S.season;news(`${p.name} · 잔류 설득 실패 · 사기 −8`,'contract');}return null;}
  if(choice==='apology'){p.morale=clamp(p.morale+8,0,100);p.apology={s:S.season,n:0,on:0};const e=S.phase==='season'&&g.kind==='play'?chanceSpot(pid):null;news(`${p.name} · 기회 약속(7경기 중 4경기 주전)${S.phase==='season'&&g.kind==='play'&&!e?' · 1군 주전 배치':''}`,'contract');return null;}   /* v226: 약속과 함께 바로 자리 */
  if(choice==='trade'){p.wantsOut=S.season;p.morale=clamp(p.morale+5,0,100);p.lockUntil=0;if(!S.market.listed.includes(pid))S.market.listed.push(pid);news(`${p.name}의 트레이드 요청을 받아들여 판매 목록에 올림 · 사정을 아는 구단들이 값을 조금 낮게 부를 수 있음`,'contract');return null;}
  p.morale=clamp(p.morale-10,0,100);p.grudge=S.season;news(`${p.name}의 면담 요청을 무시 · 선수가 서운함을 품었음`,'contract');return null;}
function grievanceTick(){for(const g of [...(S.grievances||[])])if(S.clock>=g.exp){const p=P_(g.pid);if(p&&p.teamId===S.userTeamId&&g.kind==='play'){grievanceAnswer(g.pid,'apology');continue;}   /* v226 (R199): 출전 면담에 답이 없으면 기본 = 기회 약속(사기 −10 「넘김」이던 것) */S.grievances=S.grievances.filter(x=>x!==g);if(p&&p.teamId===S.userTeamId){p.morale=clamp(p.morale-10,0,100);p.grudge=S.season;news(`${p.name}: 면담 요청에 답이 없어 서운함을 품었음`,'contract');}}}
/* ======================= v111 (R093): 내가 건드린 선수의 후속 결과 =======================
   콜업 · 타순 · 영입 · 훈련 변경을 한 때의 기록을 남겨 두고, 그 뒤 쌓인 기록만 보여 준다 (「덕분에」 같은 원인 판단은 하지 않음) */
function actSnap(){const ut=userTeam();const fo={};for(const id of ut.roster.concat(ut.dev||[])){const p=P_(id);if(p)fo[id]=p.focus||'balance';}return {lu:ut.lineup.slice(),en:(ut.entry||[]).slice(),fo};}
let actPre=null;
function actSync(){try{actPre=actSnap();}catch(e){actPre=null;}}
function actTrack(){if(!actPre)return;const a=actPre;actPre=null;let b;try{b=actSnap();}catch(e){return;}const ut=userTeam();
  if(S.phase==='season'){for(const id of b.en)if(!a.en.includes(id)){const p=P_(id);if(p)actAdd(p,'callup');}
    b.lu.forEach((id,i)=>{if(a.lu.indexOf(id)!==i){const p=P_(id);if(p&&!isPitcher(p))actAdd(p,'order',{slot:i+1});}});}
  for(const id in b.fo){if(a.fo[id]!=null&&a.fo[id]!==b.fo[id]&&b.fo[id]!=='balance'){const p=P_(+id);if(p&&p.attrs[b.fo[id]]!=null)actAdd(p,'train',{key:b.fo[id]});}}}
function actAdd(p,k,ex){S.acts=S.acts||[];S.acts=S.acts.filter(x=>!(x.pid===p.id&&(x.k===k||(k==='callup'||k==='sign'||k==='fgn')&&(x.k==='callup'||x.k==='sign'||x.k==='fgn'))));const inS=S.phase==='season';
  const c={};const cur=inS?p.cur:newStat();for(const kk of ['g','pa','ab','h','hr','bb','rbi','pG','pOuts','pER','pSO','pW'])c[kk]=cur[kk]||0;
  S.acts.unshift(Object.assign({pid:p.id,k,s:inS?S.season:S.season+1,d:inS?S.day:0,c,at:ex&&ex.key?r1(p.attrs[ex.key]):null},ex||{}));S.acts=S.acts.slice(0,12);}
/* v260 (R233): 장비 뒤 성적이 떨어진 선수 — 이번 시즌 장비 기록(actAdd 'eq') 뒤 타자 40타수+ 타율 −.030 아래 · 투수 15이닝+ 평균자책 +1.00 위 → 장비 숙제 · 추천에서 뺌 */
/* v260 (R233): 우리 팀 시즌 수 = 입단 뒤(겨울 입단은 다음 시즌부터) — 1군 기록 줄만 세어 「지명 뒤 3시즌째 = 1시즌」이던 것 */
function ourSeasons(p,t){t=t||userTeam();if(!p||!t)return 0;const hs=new Set((p.hist||[]).filter(h=>h.team===t.id).map(h=>h.s)).size+(p.cur&&(p.cur.g||p.cur.pG)&&p.teamId===t.id?1:0);const J=p.joinSnap;if(!J||J.s==null)return Math.max(1,hs);const first=J.s+(J.ph==='offseason'?1:0);const last=S.phase==='season'?S.season:S.season;return Math.max(1,hs,last-first+1);}
function eqBad(p){if(!p)return false;const a=(S.acts||[]).find(x=>x.pid===p.id&&x.k==='eq'&&x.s===S.season);if(!a||S.phase!=='season')return false;const c=p.cur||{};
  if(isPitcher(p)){const o=(c.pOuts||0)-(a.c.pOuts||0),er=(c.pER||0)-(a.c.pER||0);if(o<45)return false;const e1=er*27/o,e0=(a.c.pOuts||0)>=30?a.c.pER*27/a.c.pOuts:null;return e0!=null&&e1>e0+1.0;}
  const ab=(c.ab||0)-(a.c.ab||0),h=(c.h||0)-(a.c.h||0);if(ab<40||(a.c.ab||0)<40)return false;return h/ab<a.c.h/a.c.ab-0.030;}
function actKeep(pid,k){const x=(S.acts||[]).find(a=>a.pid===pid&&a.k===k);if(x)x.kept=1;return null;}
const ACT_KO={callup:'콜업',order:'타순',fgn:'외국인 영입',sign:'영입',train:'훈련 변경',eq:'장비'};
function actResults(){const ut=userTeam();const out=[];for(const a of (S.acts||[])){var dv=null;if(a.kept||a.s!==S.season)continue;const p=P_(a.pid);if(!p||p.teamId!==ut.id)continue;let c=p.cur||{};{const P0=isPitcher(p);const k0=P0?'pG':'g';if((c[k0]||0)<(a.c[k0]||0)){const h=(p.hist||[]).filter(x=>x.s===a.s&&x.st&&!x.w&&x.team===ut.id).pop();if(h)c=h.st;}}const d={};for(const kk in a.c)d[kk]=(c[kk]||0)-a.c[kk];if(Object.values(d).some(v=>v<0))continue;   /* v216: 시즌 끝에 이번 시즌 기록이 지워진 뒤 「−139경기」 — 그 시즌 기록 줄로, 그래도 음수면 숨김 */
    const P=isPitcher(p);const g=P?d.pG:d.g;let head='',line='';
    if(a.k==='train'){const now=r1(p.attrs[a.key]);head=`${ATTR_KO[a.key]} 집중`;line=`${ATTR_KO[a.key]} ${Math.round(a.at)} → ${Math.round(now)}`;var dv=Math.round(now)-Math.round(a.at);if(S.phase!=='season'&&now===a.at)continue;}
    else{if(!g)continue;head=a.k==='eq'?`장비 후 ${g}경기`:a.k==='callup'?`콜업 후 ${g}경기`:a.k==='order'?`${a.slot}번 배치 후 ${g}경기`:a.k==='rot'?`${a.slot}선발 배치 후 ${g}경기`:a.k==='fgn'?`합류 후 ${g}경기`:`입단 후 ${g}경기`;
      if(a.k==='eq'){const nm=EQUIP[a.item]?EQUIP[a.item].name:'장비';let fx='';try{const E=EQUIP[a.item];const eq=p.eq||[];if(E&&eq.includes(a.item)){const eq0=eq.filter(x=>x!==a.item);fx=EQ_KEYS[E.side].map(k=>[k,r1(eqCalc(p,eq,k)-eqCalc(p,eq0,k))]).filter(x=>x[1]).map(([k,v])=>`${ATTR_KO[k]} ${v>0?'+'+v:'−'+(-v)}`).join(' · ');}}catch(e){}   /* v254 (평가봇 v252 ⑤): 장비가 더한 몫 + 표본이 작으면 전후 비교 숨김(14경기 타율 .122 (전 .237)) */
        if(P){const o=d.pOuts;const big=o>=45;const e1=o?d.pER*27/o:null,e0=a.c.pOuts>=9?a.c.pER*27/a.c.pOuts:null;line=`${nm}${fx?' · '+fx:''} · ${Math.floor(o/3)}.${o%3}이닝 ${d.pER}자책${big&&e1!=null?` · ERA ${e1.toFixed(2)}`:''}${big&&e0!=null?` (전 ${e0.toFixed(2)})`:''}`;}
        else{const f3=v=>v.toFixed(3).replace(/^0/,'');const big=(d.pa||d.ab)>=50;const v1=d.ab?d.h/d.ab:null,v0=a.c.ab>=10?a.c.h/a.c.ab:null;line=`${nm}${fx?' · '+fx:''} · ${d.ab}타수 ${d.h}안타${d.hr?` ${d.hr}홈런`:''}${big&&v1!=null?` · 타율 ${f3(v1)}`:''}${big&&v0!=null?` (전 ${f3(v0)})`:''}`;}}
      else if(P){const o=d.pOuts;line=`${Math.floor(o/3)}.${o%3}이닝 ${d.pER}자책${d.pSO?` · ${d.pSO}탈삼진`:''}`;}
      else{const ob=d.ab+d.bb?((d.h+d.bb)/(d.ab+d.bb)).toFixed(3).replace(/^0/,''):'-';line=a.k==='order'?`출루율 ${ob} · ${d.pa}타석 ${d.h}안타`:`${d.ab}타수 ${d.h}안타${d.hr?` ${d.hr}홈런`:''}${d.rbi?` ${d.rbi}타점`:''}`;}}
    out.push({a,p,k:a.k,head,line,g:g||0,dv:a.k==='train'?dv:null});}
  const R={fgn:0,sign:1,callup:2,order:3,rot:3,eq:3,train:4};return out.sort((x,y)=>R[x.k]-R[y.k]).slice(0,4);}
/* v115 (R097): 해외 리그 간이 순위 — 우리가 뛰지 않는 일본·미국·대만 리그는 선수 기록 없이 승패·득실만 쌓음.
   전력(teamPower, 주마다 다시 잼)으로 승률을 정하고, 게임 본 난수와 따로 굴려 한국 경기 결과에 영향 없음 */
const LIGHT_LG=['JP','US','TW'];const _lpw=new Map();
function lgRng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function lightPow(t){const k=S.season*100+Math.floor(S.day/7);const c=_lpw.get(t.id);if(c&&c.k===k)return c.v;let v=50;try{v=teamPower(t).power;}catch(e){}_lpw.set(t.id,{k,v});return v;}
function lightLgDay(d){const pl=playLg();const SG=BAL.SEASON_GAMES;LIGHT_LG.forEach((lg,li)=>{if(lg===pl)return;const G=lgGames(lg);const R=lgRng(S.season*7919+d*131+li*17+Object.keys(S.teams).length);
  for(const c of leagueComps(lg)){const tgt=Math.min(G,Math.round(G*d/SG));for(let round=0;round<2;round++){const ts=compTeams(c).filter(t=>t.rec.w+t.rec.l<tgt);for(let i=ts.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[ts[i],ts[j]]=[ts[j],ts[i]];}
    for(let i=0;i+1<ts.length;i+=2){const a=ts[i],b=ts[i+1];const pa=1/(1+Math.exp(-(lightPow(a)-lightPow(b))/5));const aw=R()<pa;const w=aw?a:b,l=aw?b:a;const ws=2+Math.floor(R()*7),ls=Math.floor(R()*ws);
      w.rec.w++;l.rec.l++;w.rec.rs+=ws;w.rec.ra+=ls;l.rec.rs+=ls;l.rec.ra+=ws;}}}});}
/* v171 (R142): 교체 선수 — 계약과 함께 방출. FA 시장(경쟁 입찰) 계약도 같은 길로 */
function swapOk(ut,sid){const q=sid!=null?P_(sid):null;return q&&q.teamId===ut.id&&isFgn(q)&&!q.dispatch?q:null;}
function swapDo(pid,sid){const ut=userTeam();const q=swapOk(ut,sid);if(!q)return '';const sev=swapSev(q);const e=releasePlayer(q.id);if(e)return '';const sq=(S.signQ||[]).slice().reverse().find(x=>x.pid===pid);if(sq){sq.sev=sev;sq.sevName=q.name;sq.cash1=ut.cash;}return ` · 교체: ${q.name} 방출 (위약금 ${money(sev)})`;}
function swapSev(q){return Math.round((q.contract?q.contract.salary*Math.max(1,q.contract.years)*0.3:0)/10)*10;}
/* v111 (R093): 외국인 교체 — 협상 중인 선수(pid)와 맞바꿀 우리 외국인. 지금 방출하지 않고, 계약이 성사되는 순간 함께 처리 */
function fgnSwapCands(pid){const ut=userTeam();const p=P_(pid);if(!p)return [];const neg=S.market.negs.find(n=>n.pid===pid);const c=neg?negCost(pid,{salary:neg.revealed||neg.demand,years:1,bonus:0}):null;const sal=c?c.salary:fgnCost(p).sal;
  return fgnList(ut).filter(q=>q.id!==pid).map(q=>({q,sev:swapSev(q),ok:!q.dispatch&&!fgnBlock(ut,p,sal,q.id)})).sort((a,b)=>calcOvr(a.q)-calcOvr(b.q));}
function negSwap(pid,qid){const neg=S.market.negs.find(n=>n.pid===pid);if(!neg)return '협상 중인 선수가 아님';if(qid==null){delete neg.swapId;return null;}const q=P_(qid);const ut=userTeam();if(!q||q.teamId!==ut.id||!isFgn(q))return '우리 외국인 선수가 아님';if(q.dispatch)return '파견 중인 선수는 교체 불가';neg.swapId=qid;return null;}
function releasePlayer(pid){const p=P_(pid);const ut=userTeam();if(!p||p.teamId!==S.userTeamId)return '우리 구단 선수가 아님';if(p.dispatch)return '파견 중인 선수는 방출 불가';if(ut.roster.length<=BAL.MIN_ROSTER)return `최소 인원(${BAL.MIN_ROSTER}명) 이하로 줄일 수 없음`;
  const sev=swapSev(p);ut.cash-=sev;ut.fin.other+=sev;removeFromTeam(ut,p);S.fa.push(pid);p.exUser=true;p.transfers.push({s:S.season,from:ut.name,to:'FA',fee:0,kind:'방출'});fixLineup(ut);news(`${p.name} 방출 (위약금 ${money(sev)})`,'contract');frLeave(p,ut,'move');return null;}
function removeFromTeam(t,p){if(t&&t.isUser&&S.resv)delete S.resv[p.id];t.roster=t.roster.filter(id=>id!==p.id);if(t.entry)t.entry=t.entry.filter(id=>id!==p.id);t.dev=(t.dev||[]).filter(id=>id!==p.id);t.lineup=t.lineup.filter(id=>id!==p.id);delete t.pos[p.id];t.rotation=t.rotation.filter(id=>id!==p.id);t.bullpen=t.bullpen.filter(id=>id!==p.id);if(t.closer===p.id)t.closer=null;p.teamId=null;if(p.contract)p.lastSal=p.contract.salary;p.contract=null;
  S.market.listed=S.market.listed.filter(x=>x!==p.id);S.market.offers=S.market.offers.filter(o=>o.pid!==p.id);S.market.negs=S.market.negs.filter(n=>n.pid!==p.id);if(t.isUser&&S.pendingFA&&S.pendingFA.includes(p.id))S.pendingFA=S.pendingFA.filter(x=>x!==p.id);}   /* v152 (R123): 팀을 떠난 선수는 재계약 대기에서도 뺌 — 외국인 교체로 내보낸 만료 선수가 남아 겨울 감독실이 멈췄음 */
function transferPlayer(pid,toId,fee,contract,kind){
  const p=P_(pid);const to=S.teams[toId];const from=p.teamId!=null?S.teams[p.teamId]:null;
  if(to.cash<fee&&!to.isUser&&to.league==='KR')return false;
  if(!to.isUser&&fgnBlock(to,p,contract&&contract.salary))return false;   // AI 구단도 외국인 정원을 지킨다
  S.pendingFA=S.pendingFA.filter(x=>x!==pid);
  const wasStarter=!!from&&(from.lineup.includes(p.id)||from.rotation.includes(p.id)||from.closer===p.id);
  if(!from&&to.isUser&&(S.youth||[]).includes(pid)&&!p.dft)p.dft={s:S.season,team:to.id,k:'y'};   /* v165: 유소년 계약 = 우리가 키운 선수 */
  if(from)removeFromTeam(from,p);else{S.fa=S.fa.filter(x=>x!==pid);S.youth=S.youth.filter(x=>x!==pid);if(S.market.scoutResults)S.market.scoutResults.ids=S.market.scoutResults.ids.filter(x=>x!==pid);}
  if(from){from.cash+=fee;from.fin.sales+=fee;}
  to.cash-=fee;to.fin.buys+=fee;addToTeam(p,to,contract);
  if(kind==='FA 영입')faComp(p,to);   /* v132 (R106): FA 보상 */
  if(from&&from.isUser&&kind!=='해외 진출(포스팅)'&&kind!=='방출')frLeave(p,from,'move');
  else if(from&&p.fr&&p.fr.team===from.id&&!from.isUser)news(`[이적] ${from.name}의 프랜차이즈 ${josa(p.name,'이','가')} ${to.name}${to.isUser?'(우리 구단)':''}으로 옮김`,'market');   /* v165: 프랜차이즈를 팔거나 트레이드하면 팬 실망 */
  if(from&&to.league!==from.league&&levelOf(to)>levelOf(from)&&(p.userLink||p.exUser||from.isUser)&&!(p.ms&&p.ms.ab)){p.ms=Object.assign(p.ms||{},{ab:{s:S.season,lg:to.league,tn:to.name}});achGet('abroad');}
  if(BAL.FARM[to.league]){p.tier=farmTierOf(p,to);if(p.tier>1&&(p.userLink||p.exUser))news(`[해외] ${p.name} · ${to.name} · ${farmKo(to.league,p.tier)}에서 시작`,'overseas');}else delete p.tier;
  if(fee>0&&p.sellOn&&from&&p.sellOn.team!==from.id&&S.teams[p.sellOn.team]){const share=Math.round(fee*p.sellOn.pct/10)*10;const ex=S.teams[p.sellOn.team];from.cash-=share;from.fin.sales-=share;ex.cash+=share;ex.fin.sales+=share;
    if(ex.isUser)news(`[셀온] 우리 출신 ${josa(p.name,'이','가')} ${josa(to.name,'으로')} 이적 — 이적료 ${money(fee)}의 ${Math.round(p.sellOn.pct*100)}%, ${money(share)} 입금`,'alumni');p.sellOn=null;}
  else if(p.exUser&&from&&!from.isUser&&!to.isUser)news(`[출신] ${p.name}: ${from.name} → ${to.name}${fee?` (${money(fee)})`:''}`,'alumni');
  if(from&&from.isUser)p.coached=true;
  if(from&&from.isUser&&kind!=='방출'){p.exUser=true;if(fee>0)p.sellOn={team:from.id,pct:BAL.SELL_ON};}
  if(to.isUser){p.joinClock=S.clock;p.joinSnap={s:S.season,ph:S.phase,c:S.clock,ovr:r1(calcOvr(p)),val:calcValue(p),attrs:JSON.parse(JSON.stringify(p.attrs)),role:(to.dev||[]).includes(p.id)?'육성군':'1군 백업'};p.exUser=false;if(p.age<=23&&p.devStart==null)p.devStart=r1(calcOvr(p));if(!p.base)p.base=JSON.parse(JSON.stringify(p.attrs));if(p.snap&&!p.snap.attrs){p.snap.attrs=JSON.parse(JSON.stringify(p.attrs));p.snap.join=1;}}
  if(from&&from.isUser&&fee>0&&S.mgr&&S.mgr.cur){S.mgr.cur.sales.push({pid:p.id,fee,cost:(p._acqFee||0),st:wasStarter?1:0});}
  if(to.isUser)p._acqFee=fee;
  p.transfers.push({s:S.season,from:from?from.name:(p.homecoming?'FA(친정 복귀)':'FA'),to:to.name,fee,kind});
  p.acquired={s:S.season,d:S.day,fee};p.base=JSON.parse(JSON.stringify(p.attrs));p.ovrStart=r1(calcOvr(p));p.lockUntil=S.clock+BAL.SELL_LOCK;p.homecoming=null;p.scouted=false;
  if(to.league!=='KR'){p.interest=null;}else if(p.interest&&!to.isUser)p.interest=null;
  if(to.isUser||(from&&from.isUser)){p.userLink=true;p.valHist.push([S.season,calcValue(p)]);if(p.valHist.length>12)p.valHist.shift();}
  if(from){if(from.isUser)fixLineup(from);else autoLineup(from);}
  if(to.isUser)fixLineup(to);else autoLineup(to);
  if(to.isUser||(from&&from.isUser))news(`${p.name}: ${from?from.name:'FA'} → ${to.name} (${kind}${fee?', '+money(fee):''})`,'transfer');
  return true;
}
function takeLoan(amt){const ut=userTeam();amt=Math.round(+amt||0);if(amt<=0)return '금액을 확인';if(ut.loan+amt>BAL.LOAN_CAP)return `대출 한도(${money(BAL.LOAN_CAP)})를 초과함`;ut.cash+=amt;ut.loan+=Math.round(amt*(1+BAL.LOAN_RATE));ut.rep=Math.max(5,ut.rep-2);news(`긴급 대출 ${money(amt)} (다음 시즌 시작 시 ${money(Math.round(amt*(1+BAL.LOAN_RATE)))} 상환)`,'fin');return null;}
function upgradeFacility(key){const ut=userTeam();const f=BAL.FACILITY[key];if(!f)return '잘못된 시설';const lvl=ut.fac[key];if(lvl>=5)return '최대 레벨';const cost=f.cost*lvl;if(ut.cash<cost)return `자금 부족 (필요 ${money(cost)})`;ut.cash-=cost;ut.fin.facility+=cost;ut.fac[key]=lvl+1;news(`${key==='train'?'훈련장':key==='youth'?'유소년 센터':'스카우트 조직'} Lv.${lvl+1} 완료`,'fin');return null;}

// ---------- 스카우트 ----------
function runScout(kind,level,filter){
  const ut=userTeam();level=clamp(level|0,0,2);const cost=BAL.SCOUT_COST[level];if(ut.cash<cost)return {ok:false,msg:`자금 부족 (필요 ${money(cost)})`};
  const key='scout:'+S.season+':'+(S.phase==='season'?S.day:'w'+S.week);S.market.attempts[key]=(S.market.attempts[key]||0)+1;if(S.market.attempts[key]>2)return {ok:false,msg:'오늘은 더 이상 스카우트를 보낼 수 없음 · 다음 날 다시 시도'};
  ut.cash-=cost;ut.fin.scout+=cost;
  const sfx=staffFx(ut);const n=BAL.SCOUT_N[level]+(ut.fac.scout>=3?1:0)+sfx.scoutN;const conf=clamp(BAL.SCOUT_CONF[level]+(ut.fac.scout-1)*0.05+sfx.conf+invLv(ut,'lab')*INV.labConf+(kind==='overseas'&&staffTrait(ut,'scout','abroad')?0.1:0),0.05,0.85);filter=filter||{};
  if(S.market.scoutResults&&S.market.scoutResults.kind==='youth')for(const id of S.market.scoutResults.ids){const p=P_(id);if(p&&p.teamId==null&&p.scouted)delete S.players[id];}
  let ids=[];
  const match=p=>{if(filter.pos&&filter.pos!=='ALL'&&!(filter.pos==='P'?isPitcher(p):filter.pos==='B'?!isPitcher(p):p.pos===filter.pos))return false;if(filter.maxAge&&p.age>filter.maxAge)return false;if(filter.minAge&&p.age<filter.minAge)return false;
    if(filter.grade&&filter.grade!=='ALL'&&gradeOf(calcOvr(p))!==filter.grade)return false;if(filter.minPot&&filter.minPot!=='ALL'&&gIdx(gradeOf(p.scout.est))<gIdx(filter.minPot))return false;if(filter.maxValue&&calcValue(p)>filter.maxValue)return false;return true;};
  if(kind==='youth'){for(let i=0;i<n;i++){let pos=filter.pos&&!['ALL','P','B'].includes(filter.pos)?filter.pos:filter.pos==='P'?pick(['SP','RP']):filter.pos==='B'?pick(POS_BAT):pick(ROSTER_TEMPLATE);
      const p=genPlayer({pos,age:ri(17,21),lvl:BAL.LEVEL_OVR.ROOKIE+ut.fac.scout*1.5+level*1.5,potBoost:ut.fac.scout*1.5+level*2,conf});p.scouted=true;registerPlayer(p);ids.push(p.id);}}
  else{let pool;if(kind==='fa')pool=S.fa.map(P_);else if(kind==='domestic')pool=krTeams().filter(t=>!t.isUser).flatMap(t=>t.roster.map(P_));else pool=Object.values(S.teams).filter(t=>t.league!=='KR'&&(!filter.league||filter.league==='ALL'||t.league===filter.league)).flatMap(t=>t.roster.map(P_));
    pool=pool.filter(p=>p&&!p.retired&&match(p));shuffle(pool);pool.sort((a,b)=>(calcValue(b)*(0.6+rnd()*0.8))-(calcValue(a)*(0.6+rnd()*0.8)));
    pool=pool.slice(0,n);for(const p of pool){improveScout(p,conf);ids.push(p.id);}}
  S.market.scoutResults={kind,level,ids,s:S.season,d:S.day};
  return {ok:true,msg:`스카우트 보고서 ${ids.length}건이 도착`,ids};
}
function signScouted(pid,salary,years){const p=P_(pid);if(!p||!p.scouted||p.teamId!=null)return {ok:false,msg:'계약 가능한 선수가 아님'};return negotiate(pid,{fee:0,salary,years});}
function scoutReport(p){
  const lines=[];const dg=diagnose(p);
  lines.push(`${dg.arch} — ${josa(dg.bestTxt,'이','가')} 가장 돋보임`+(dg.weak?` ${josa(ATTR_KO[dg.weak],'은','는')} 보완이 필요함`:isPitcher(p)?' 구위·제구·변화구 쪽으로는 뚜렷한 약점이 없음':' 타격 쪽으로는 뚜렷한 약점이 없음')+(dg.fieldWeak&&dg.fieldWeak.length?` 다만 ${dg.fieldWeak.map(k=>ATTR_KO[k]+' '+Math.round(p.attrs[k])).join('·')}로 수비·주루가 크게 부족함`:''));
  const est=p.scout.est,ovr=calcOvr(p);
  if(p.age<=23&&est-ovr>=10)lines.push('지금 능력보다 잠재력이 크게 남아 있어, 꾸준히 출장하면 큰 성장이 기대됨');else if(p.age<=26&&est-ovr>=5)lines.push('아직 성장 여지가 남아 있다고 판단됨');else if(p.age>=31)lines.push('성장보다는 현재 전력으로 평가해야 하는 베테랑');else lines.push('현재 능력이 거의 완성 단계로 보임');
  if(p.scout.conf<0.35)lines.push('관찰 기간이 짧아 평가 신뢰도가 낮음');
  for(const t of p.traits)if(TRAITS[t])lines.push(`특성 ${t}: ${TRAITS[t]}.`);
  return lines;
}
function confText(c){return c<0.35?'낮음':c<0.65?'보통':'높음';}

// ---------- 해외 ----------
function overseasTeams(){return Object.values(S.teams).filter(t=>t.league!=='KR');}
function interestCheck(){
  const ut=userTeam();
  for(const pid of ut.roster){const p=P_(pid);if(!p||p.retired)continue;if(S.market.offers.some(o=>o.pid===pid&&o.type==='overseas'))continue;
    const ovr=calcOvr(p);let sc=ovr;const s=p.cur;
    if(isPitcher(p)){if(s.pOuts>=30*gf()){const era=s.pER*27/s.pOuts;if(era<3.0)sc+=4;else if(era>5.5)sc-=3;}}else if(s.pa>=40*gf()){const o=ops_(s);if(o>0.85)sc+=4;else if(o<0.62)sc-=3;}
    if(p.exposure===S.season||p.exposure===S.season-1)sc+=3;
    const vet=p.age>30;if(vet)sc-=8;if(p.age<=23&&p.pot>=80&&ovr>=60)sc=Math.max(sc,66);
    const myLv=levelOf(ut);let lg=null;if(sc>=BAL.LEVEL_OVR.US-2&&p.age<=30)lg='US';else if(sc>=BAL.LEVEL_OVR.JP-2&&p.age<=31)lg='JP';else if(sc>=59&&p.age<=31)lg=rnd()<0.5?'TW':'MX';else if(vet&&ovr>=58&&p.age<=34)lg='MX';
    if(lg&&BAL.LEVEL_OVR[lg]<=myLv+2)lg=null;
    if(lg){if(!p.interest||p.interest.lg!==lg){const t=pick(overseasTeams().filter(x=>x.league===lg&&!x.isUser));p.interest={team:t.id,lg,stage:p.interest?Math.max(0,p.interest.stage-1):0};}
      if(rnd()<0.55){p.interest.stage=Math.min(3,p.interest.stage+1);if(p.interest.stage===1)news(`[해외 관심] ${p.name} · ${S.teams[p.interest.team].name} 스카우트 관찰`,'overseas');}
      if(p.interest.stage===3)makeOverseasOffer(p);}
    else if(p.interest&&rnd()<0.4){p.interest.stage--;if(p.interest.stage<=0)p.interest=null;}
  }
}
function makeOverseasOffer(p){
  if(p.offNo&&p.offNo.s===S.season)return null;{const ut=userTeam();if(ut&&p.teamId===ut.id&&POST_TG[ut.league]&&!isFgnIn(p,ut.league))return null;}   /* v263 (평가봇 v260 ③: 노랑 거절 판당 34 ~ 42번 · 5년차 겨울 해외 제안 4건 한꺼번에) — 우리 자국 선수는 해외 진출 요청(포스팅)으로만 감 · 해외 공식 제안은 외국인(바이아웃)만 */{const ut=userTeam();if(ut&&p.teamId===ut.id&&grownKeep(p,ut)&&!(S.postReq&&S.postReq.some&&S.postReq.some(r=>r.pid===p.id&&r.st==='ask')))return null;}   /* v261: 키운 선수(우리가 지키는 선수)는 진출 요청 겨울이 아니면 해외 공식 제안이 안 옴 */
  const t=S.teams[p.interest.team];if(!t)return null;if(t.cash<calcValue(p))return null;
  const key='osbuy:'+t.id+':'+S.season;if((S.market.attempts[key]||0)>=1)return null;
  const LM={US:[1.3,3.5,0.1],JP:[1,2.5,0],TW:[0.8,1.6,-0.05],MX:[0.75,1.4,-0.05]}[t.league]||[0.7,1.2,-0.1];
  let fee=calcValue(p)*(1.5+rnd()*0.6)*LM[0];fee=Math.min(fee,t.cash*0.4);fee=Math.round(fee/100)*100;
  const salary=Math.round(salaryFor(p,t.league)*(PAY_LG[t.league]?1.1:LM[1])/10)*10;const years=ri(2,4);   /* v159: 그 리그 연봉 수준 + 웃돈 */
  {const ul=userTeam().league;fee=!isFgnIn(p,ul)?Math.max(100,Math.min(fee,postFee(salary*years))):Math.max(100,Math.min(fee,Math.round(salary/100)*100));}   /* v243 (R216): 이적료 = 리그 규정 — 자국 선수는 해외 진출 규정(계약 총액 20% · 17.5% · 15%, postFee) · 외국인은 바이아웃(연봉 1년치) — 계약 총액 100%로 붙던 것(22/25건) */
  fee=Math.min(fee,Math.floor(salary*years/100)*100);   /* v241 (R214): 해외 공식 제안 이적료 ≤ 그 선수에게 주는 계약 총액(917억 > 580억이던 것) */
  const incumbent=t.roster.map(P_).filter(x=>x.pos===p.pos).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];
  let pw=0.55+LM[2]-(p.age>=32?0.2:0)+(p.traits.includes('강심장')?0.15:0)-(p.traits.includes('유리멘탈')?0.15:0);
  if(incumbent&&calcOvr(incumbent)-calcOvr(p)>6)pw-=0.25;if(p.contract&&salary/p.contract.salary>3)pw+=0.1;pw=clamp(pw,0.1,0.95);
  const o={id:S.nextOfferId++,type:'overseas',pid:p.id,team:t.id,fee,salary,years,pw,expires:S.clock+(S.phase==='season'?4:3),status:'open',counters:0,max:Math.min(Math.round(fee*1.15/100)*100,Math.floor(salary*years/100)*100)};   /* v243: 역제안 한도 ≤ 계약 총액 */
  S.market.attempts[key]=1;S.market.offers.push(o);news(`${josa(t.name,'이','가')} ${p.name}에게 공식 영입 제안 · 이적료 ${money(fee)}, 연봉 ${money(salary)}`,'overseas');return o;
}
function summaryStat(p,lg,share){const L=BAL.LEAGUES[lg]||{games:140};const g=L.games/140;const st=newStat();const a=p.attrs;const lv=(BAL.LEVEL_OVR[lg]||60)-60;
  if(!isPitcher(p)){const pa=Math.max(4,Math.round(560*g*share+ri(-20,20)*g));const avg=clamp(0.2+(a.contact-50)*0.0028+(a.power-50)*0.0004+gauss()*0.02-lv*0.0018,0.12,0.38);
    st.pa=pa;st.bb=Math.round(pa*clamp(0.06+(a.eye-50)*0.0015,0.02,0.15));st.ab=pa-st.bb;st.h=Math.round(st.ab*avg);st.hr=Math.round(pa*clamp(0.008+(a.power-50)*0.0009-lv*0.0003,0.002,0.06));st.d2=Math.round(st.h*0.2);st.d3=Math.round(st.h*0.02);st.so=Math.round(pa*clamp(0.2-(a.contact-50)*0.0015+lv*0.002,0.08,0.38));st.g=Math.max(1,Math.round(pa/4.2));st.r=Math.round(st.h*0.5);st.rbi=Math.round(st.h*0.45+st.hr);const sv=a.speed+(p.traits&&p.traits.includes('빠른발')?8:0);st.sb=Math.round(st.g*clamp((sv-62)*0.009,0,0.4));st.cs=Math.round(st.sb*0.3);}
  else{const sp=p.pos==='SP';st.pOuts=Math.max(3,Math.round((sp?170:65)*g*share+ri(-8,8)*g))*3;const era=clamp(4.5-(calcOvr(p)-60)*0.09+gauss()*0.6+lv*0.06,1.2,9);st.pER=Math.round(st.pOuts/27*era);st.pR=st.pER;st.pH=Math.round(st.pOuts/3*(1.05-(a.movement-50)*0.004));st.pBB=Math.round(st.pOuts/3*clamp(0.4-(a.control-50)*0.004,0.15,0.7));st.pSO=Math.round(st.pOuts/3*clamp(0.85+(a.stuff-50)*0.012,0.4,1.5));st.pHR=Math.round(st.pOuts/27*clamp(1.0-(a.stuff-50)*0.012-(a.movement-50)*0.008+lv*0.02,0.3,2));
    st.pG=sp?Math.max(1,Math.round(30*g*share)):Math.max(1,Math.round(55*g*share));st.pGS=sp?st.pG:0;st.pW=Math.round((sp?10:3)*g*share*(5/Math.max(2,era)));st.pL=Math.round((sp?8:3)*g*share*(Math.max(2,era)/4.5));st.pPit=Math.round(st.pOuts*5.2);if(!sp)st.pHD=Math.round(clamp((calcOvr(p)-56)*0.9,0,24)*g*share);}
  return st;}
// 한 시즌에 1군과 하부를 오간 선수는 두 줄로 남긴다 (예: 메이저 23경기 · 미국 2군 98경기)
function osSplit(p,t,lg,winter){const o=p.osd;if(o&&!winter){if(o.u||o.d)p.osd={s:o.s,u:o.u,d:o.d,a:o.a,b:o.b};else delete p.osd;}if(!winter&&!p.userLink&&!p.exUser)delete p.acquired;if(winter||!BAL.FARM[lg]||!o||o.s!==S.season||!o.a||!o.b)return;const fa=o.a/(o.a+o.b);if(fa<0.08||fa>0.92)return;const ft=(p.tier&&p.tier>1)?p.tier:2;p.hist.pop();const ov=Math.round(calcOvr(p));
  p.hist.push({s:S.season,team:t.id,tn:`${t.name} · ${farmKo(lg,ft)}`,lg:lg+ft,st:summaryStat(p,lg+ft,0.85*(1-fa)),w:0,ovr:ov},{s:S.season,team:t.id,tn:t.name,lg,st:summaryStat(p,lg,(isPitcher(p)?0.7:0.75)*fa),w:0,ovr:ov,up:o.u,dn:o.d});}
function overseasSeasonSummary(winter,skip,skipRows){
  const tables={};
  if(skip&&skipRows)tables[skip]=skipRows;
  for(const lg of Object.keys(BAL.LEAGUES).filter(k=>!!BAL.LEAGUES[k].winter===!!winter&&k!==skip)){const ts=overseasTeams().filter(t=>t.league===lg&&activeT(t));if(!ts.length)continue;const G=BAL.LEAGUES[lg].games;const str=ts.map(t=>{const ps=t.roster.map(P_).filter(Boolean);const b=ps.filter(p=>!isPitcher(p)).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,9);const pi=ps.filter(isPitcher).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,8);const avg=a=>a.length?a.reduce((s,p)=>s+calcOvr(p),0)/a.length:50;return {t,s:avg(b)*0.55+avg(pi)*0.45};});
    const mean=str.reduce((s,x)=>s+x.s,0)/str.length;const all=str.map(x=>{const w=clamp(Math.round(G/2+(x.s-mean)*2.5*G/140+gauss()*6*G/140),Math.round(G*0.25),Math.round(G*0.75));return {id:x.t.id,name:x.t.name,w,l:G-w,sub:x.t.sub};});
    const rows=[];const subs=BAL.LEAGUES[lg].subs;for(let si=0;si<(subs?subs.length:1);si++){const grp=all.filter(r=>!subs||r.sub===si).sort((a,b)=>b.w-a.w);grp.forEach((r,i)=>{r.rank=i+1;const t=S.teams[r.id];t.rec={w:r.w,l:r.l,rs:0,ra:0};t.lastRank=i+1;rows.push(r);});}tables[lg]=rows;
    for(const t of ts){const ps=t.roster.map(P_).filter(Boolean);const bats=ps.filter(p=>!isPitcher(p)).sort((a,b)=>calcOvr(b)-calcOvr(a));const pits=ps.filter(isPitcher).sort((a,b)=>calcOvr(b)-calcOvr(a));
      const FM=!winter&&BAL.FARM[lg];const tierOf=p=>FM?(p.tier||1):1;
      bats.forEach((p,i)=>{const tr=tierOf(p);const fk=lg+tr;const st=tr>1?summaryStat(p,fk,0.85):summaryStat(p,lg,i<9?0.92:i<13?0.4:0.14);p.osRole=tr>1?'farm':i<9?'start':'bench';if(FM){if(tr>1)p.tier=tr;else delete p.tier;}p.hist.push({s:S.season,team:t.id,tn:tr>1?`${t.name} · ${farmKo(lg,tr)}`:t.name,lg:tr>1?fk:lg,st,w:winter?1:0,ovr:Math.round(calcOvr(p)),sal:p.userLink||p.exUser?salTag(p):undefined});osSplit(p,t,lg,winter);if(!winter&&tr<=1&&(p.userLink||p.exUser))addCar(p,st,t.name);while(p.hist.length>histCap(p))p.hist.shift();p.cur=newStat();});
      pits.forEach((p,i)=>{const tr=tierOf(p);const fk=lg+tr;const sp=p.pos==='SP'&&i<5;const st=tr>1?summaryStat(p,fk,0.85):summaryStat(p,lg,sp||i<8?0.9:0.35);if(tr===1&&!sp&&i===5){st.pSV=Math.round(ri(15,38)*G/140);st.pHD=Math.round((st.pHD||0)*0.15);}p.osRole=tr>1?'farm':(sp||i<8)?'start':'bench';if(FM){if(tr>1)p.tier=tr;else delete p.tier;}
        p.hist.push({s:S.season,team:t.id,tn:tr>1?`${t.name} · ${farmKo(lg,tr)}`:t.name,lg:tr>1?fk:lg,st,w:winter?1:0,ovr:Math.round(calcOvr(p)),sal:p.userLink||p.exUser?salTag(p):undefined});osSplit(p,t,lg,winter);if(!winter&&tr<=1&&(p.userLink||p.exUser))addCar(p,st,t.name);while(p.hist.length>histCap(p))p.hist.shift();p.cur=newStat();
        if(p.userLink){const ms=[];if(tr===1&&(sp||i<8)){if(!p.osStart){p.osStart=S.season;ms.push('해외 첫 주전 시즌');}if(!winter)osMs(p,t,ms);}news(`[해외] ${p.name}(${t.name}${tr>1?' · '+farmKo(lg,tr):''}) 시즌 성적: ${st.pW}승 ${st.pL}패 ERA ${(st.pER*27/st.pOuts).toFixed(2)}${ms.length?' — '+ms.join(', '):''}`,p.exUser&&ms.length?'alumni':'overseas');}});
      bats.forEach((p,i)=>{if(p.userLink){const tr=p.tier||1;const h=p.hist[p.hist.length-1].st;const ms=[];if(tr===1&&i<9){if(!p.osStart){p.osStart=S.season;ms.push('해외 첫 주전 시즌');}if(!winter)osMs(p,t,ms);}if(tr===1&&h.hr>0&&!p.osHr){p.osHr=S.season;ms.push('해외 무대 첫 홈런');}news(`[해외] ${p.name}(${t.name}${tr>1?' · '+farmKo(lg,tr):''}) 시즌 성적: 타율 ${(h.h/Math.max(1,h.ab)).toFixed(3)}, ${h.hr}홈런${ms.length?' — '+ms.join(', '):''}`,p.exUser&&ms.length?'alumni':'overseas');}});
    }}
  const key=winter?'whist':'hist';S.overseas[key]=S.overseas[key]||[];S.overseas[key].push({s:S.season,tables});if(S.overseas[key].length>8)S.overseas[key].shift();
}

// ---------- AI 구단 운영 ----------
function aiSignFA(t,maxN){
  let n=0;const need=needOf(t);const pl=playLg();const pool=S.fa.map(P_).filter(p=>p&&!p.retired&&(t.league==='KR'?!(pl&&p.faLg===pl):(p.faLg===t.league||(!p.faLg&&p.nat===t.league))));   /* v155: 맡은 해외 리그 구단은 그 리그 FA만 */
  pool.sort((a,b)=>calcValue(b)-calcValue(a));
  // v118 (R100): ① 빈 포지션만 채우던 것 → 그 자리 최고보다 확실히 나은 FA도 영입 ② 샐러리캡 여유가 모자라면 선수가 몸값을 낮춰(평소 연봉의 60%까지, 개막이 다가오면 40%, 한 시즌 넘게 무소속이면 30%) 계약 ③ 선수단이 32명보다 적으면 신인으로 채우기 전에 지금 25번째 선수보다 나은 FA부터 — 종합 80대 FA가 2년 무소속으로 사라지던 문제
  const room=t.league==='KR'?capLimit()-capUse(t,{all:1}):1e9;
  for(const p of pool){if(n>=maxN||t.roster.length>=aiCap(t))break;if(S.phase==='offseason'&&faM(p.id))continue;const full=salaryFor(p,t.league);const sal=Math.max(minSal(),Math.min(full,Math.floor(room/10)*10));if(sal<full*((p.faSeasons||0)>=1?0.3:(S.phase==='season'||S.week>=BAL.OFFSEASON_WEEKS-1)?0.4:0.6))continue;if(t.cash<sal*2+payroll(t)*0.15+faCompMax(p,t))continue;if(capBlock(t,p.id,sal))continue;
    const o_=calcOvr(p);const up=()=>{if(o_<levelOf(t))return false;if(p.pos==='SP'){const r=t.rotation.map(P_).filter(Boolean).sort((a,b)=>calcOvr(a)-calcOvr(b))[0];return !r||o_>=calcOvr(r)+4;}const b=t.roster.map(P_).filter(x=>x&&x.pos===p.pos).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];return !b||o_>=calcOvr(b)+3;};
    const depth=()=>{if(t.roster.length>=32||p.age>33)return false;const ov=t.roster.map(P_).filter(Boolean).map(calcOvr).sort((a,b)=>b-a);return o_>=(ov[Math.min(ov.length-1,24)]||0)+3;};
    const want=need.includes(p.pos)||(t.roster.length<BAL.MIN_ROSTER+2)||up()||depth();if(!want)continue;if(calcOvr(p)<levelOf(t)-12&&t.roster.length>=BAL.MIN_ROSTER)continue;
    if(fgnBlock(t,p,sal))continue;
    transferPlayer(p.id,t.id,0,{salary:Math.round(sal/10)*10,years:ri(1,3)},'FA 영입');n++;const ni=need.indexOf(p.pos);if(ni>=0)need.splice(ni,1);}
  return n;
}
function aiFillRookies(t){let guard=0;while((t.roster.length<BAL.MIN_ROSTER+4||rosterCheck(t).length)&&guard++<30){const ps=t.roster.map(P_);const pit=ps.filter(isPitcher).length;const c=ps.filter(p=>p.pos==='C').length;const need=needOf(t);const pos=c<1?'C':pit<BAL.MIN_PITCHERS?pick(['SP','RP']):need.length?need[0]:pick(ROSTER_TEMPLATE);const p=genPlayer({pos,age:ri(18,22),lvl:BAL.LEVEL_OVR.ROOKIE+(t.div===1?6:t.div===2?3:0),potBoost:t.fac.youth});registerPlayer(p);addToTeam(p,t,{salary:BAL.SALARY_MIN,years:3});}}
function aiWeek(t){presCrisis(t);
  if(t.cash<0){const ps=t.roster.map(P_).sort((a,b)=>calcValue(b)-calcValue(a));for(const p of ps.filter(x=>!x.loan).slice(0,3)){const buyers=krTeams().filter(x=>!x.isUser&&x.id!==t.id&&x.cash>calcValue(p)*1.3+payroll(x)*0.3).sort((a,b)=>b.cash-a.cash);
      if(buyers.length){const b=buyers[0];const fee=Math.round(calcValue(p)*0.95/100)*100;transferPlayer(p.id,b.id,fee,{salary:Math.round(salaryFor(p,b.league)/10)*10,years:ri(2,3)},'이적');if(t.cash>=0)break;}
      else{removeFromTeam(t,p);S.fa.push(p.id);p.transfers.push({s:S.season,from:t.name,to:'FA',fee:0,kind:'방출'});if(t.cash>=0)break;}}}
  if(t.roster.length<aiCap(t))aiSignFA(t,2);
  if(t.roster.length>=aiCap(t)-2&&t.cash>payroll(t)*1.3&&rnd()<0.3){
    const need=needOf(t);const weakPos=need.length?need[0]:(()=>{let worst=null,wv=999;for(const pos of POS_BAT.concat(['SP'])){const best=t.roster.map(P_).filter(p=>p.pos===pos).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];const v=best?calcOvr(best):0;if(v<wv){wv=v;worst=pos;}}return worst;})();
    const starter=t.roster.map(P_).filter(p=>p.pos===weakPos).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];const minO=starter?calcOvr(starter)+5:0;
    const cands=krTeams().filter(x=>!x.isUser&&x.id!==t.id).flatMap(x=>x.roster.map(P_)).filter(p=>!p.loan&&p.pos===weakPos&&calcOvr(p)>=minO&&calcValue(p)<=t.cash*0.35&&(p.lockUntil||0)<=S.clock);
    if(cands.length){const p=pick(cands);const seller=S.teams[p.teamId];const rank=seller.roster.map(P_).sort((a,b)=>calcOvr(b)-calcOvr(a)).findIndex(x=>x.id===p.id);
      if(rank>=3||seller.cash<0||rnd()<0.3){const fee=aiAsk(seller,p);if(t.cash>=fee)transferPlayer(p.id,t.id,fee,{salary:Math.round(salaryFor(p,t.league)*1.05/10)*10,years:ri(2,4)},'이적');}}}
  while(t.roster.length>aiCap(t)+4){const ps=t.roster.map(P_).filter(x=>!x.loan).sort((a,b)=>calcValue(a)-calcValue(b));const p=ps[0];if(!p)break;if(t.dev.length<devCap(t)&&p.age<=25){t.roster=t.roster.filter(x=>x!==p.id);t.dev.push(p.id);}else{removeFromTeam(t,p);S.fa.push(p.id);p.transfers.push({s:S.season,from:t.name,to:'FA',fee:0,kind:'방출'});}}
  autoLineup(t);
}
function overseasWeek(){
  for(const t of overseasTeams()){if(!BAL.BUY_MIN[t.league]||t.isUser)continue;const nL=compTeams(t.league).length||6;if(rnd()>(t.league==='US'||t.league==='JP'?0.05:0.03)*6/nL)continue;const key='osbuy:'+t.id+':'+S.season;if((S.market.attempts[key]||0)>=1)continue;
    const cands=krTeams().filter(x=>!x.isUser).flatMap(x=>x.roster.map(P_)).filter(p=>!p.loan&&p.age<=(t.league==='MX'?33:29)&&calcOvr(p)>=BAL.BUY_MIN[t.league]&&(p.lockUntil||0)<=S.clock);
    if(!cands.length)continue;const p=pick(cands);const seller=S.teams[p.teamId];const fee=Math.min(t.cash*0.4,Math.round(calcValue(p)*(t.league==='US'||t.league==='JP'?1.6:1.15)/100)*100);
    if(t.cash<fee)continue;S.market.attempts[key]=1;transferPlayer(p.id,t.id,fee,{salary:Math.round(salaryFor(p,t.league)*(PAY_LG[t.league]?1.1:1.5)/10)*10,years:ri(2,4)},'해외 이적');news(`${p.exUser?'[출신] ':''}${seller.name} ${josa(p.name,'이','가')} ${josa(t.name,'으로')} 해외 진출 (이적료 ${money(fee)})`,p.exUser?'alumni':'overseas');}
}


// ---------- 육성군 ----------
function promoteDev(pid){const ut=userTeam();const p=P_(pid);if(!p||!ut.dev.includes(pid))return '육성군 선수가 아님';if(ut.roster.length>=rosterMax(ut))return ut.league==='US'?`40인 명단이 가득 참 (40명)`:`선수단이 가득 참 (최대 ${BAL.MAX_ROSTER}명)`;ut.dev=ut.dev.filter(x=>x!==pid);ut.roster.push(pid);fixLineup(ut);news(`${p.name} 육성군 → 선수단${inEntry(ut,pid)?' (1군 등록)':' (2군)'}`,'contract');return null;}
function demoteDev(pid){const ut=userTeam();const p=P_(pid);if(!p||!ut.roster.includes(pid))return '1군 선수가 아님';if(ut.roster.length<=BAL.MIN_ROSTER)return `1군 최소 인원(${BAL.MIN_ROSTER}명) 이하로 줄일 수 없음`;if(ut.dev.length>=devCap(ut))return `육성군이 가득 참 (최대 ${devCap(ut)}명, 유소년 센터 Lv↑로 확장)`;if(S.market.listed.includes(pid))return '판매 등록 중인 선수는 말소 불가';
  ut.roster=ut.roster.filter(x=>x!==pid);ut.dev.push(pid);fixLineup(ut);news(`${p.name} 육성군으로 이동`,'contract');return null;}
// ---------- 고교 드래프트 ----------
const DRAFT_LG={KR:{name:'고교 드래프트',nat:'KR'},JP:{name:'신인 드래프트',nat:'JP',sch:[['삿포로','센다이','도쿄','요코하마','나고야','오사카','교토','고베','히로시마','후쿠오카','오키나와','니가타'],['학원고','상업고','공업고','실업고','대학','체육대']]},
  TW:{name:'신인 드래프트',nat:'TW',sch:[['타이베이','신베이','타오위안','타이중','타이난','가오슝','화롄','핑둥'],['체육고','상공고','고급중학','대학','체육대']]},
  US:{name:'아마추어 드래프트',nat:'US',sch:[['코스트','밸리','레이크','파인','리버','메사','프레리','베이','캐년','하버'],['고교','주립대','칼리지','커뮤니티 칼리지','대학']]}};
/* v155: 미국 — 퀄리파잉 오퍼 보상 지명(1라운드 뒤) · 오퍼 선수를 데려간 구단은 2라운드 지명 잃음 · 사치세 2차 초과 구단은 첫 지명 10순위 뒤로 */
function usPickOrder(order,n){const Q=(S.qoPk||[]).filter(x=>x.s===S.season-1);for(const q of Q){const i2=order.indexOf(q.lose,n);if(i2>=n&&i2<n*2)order.splice(i2,1);order.splice(n,0,q.gain);}
  for(const t of lrLgTeams('US'))if(t.cbtPick===S.season){const i=order.indexOf(t.id);if(i>=0&&i<n){order.splice(i,1);order.splice(Math.min(order.length,i+BAL.LR.US.cbt.pickBack),0,t.id);}}return order;}
function draftLeagueTeams(lg){return lg==='KR'?krTeams():Object.values(S.teams).filter(t=>t.league===lg&&activeT(t));}
// v106 (R088): 드래프트 대어 — 해마다 드물게 바로 1군에서 뛸 만한 신인(즉시 전력감, 약 45%)과 몇 년에 한 번 나오는 초대형 유망주(괴물 신인, 약 12%)
// 보통 후보는 그대로(18~19세 30~50대) · 대어는 그 리그 주전 수준보다 조금 아래에서 시작해 첫 시즌에 주전·신인왕 경쟁, 괴물 신인은 2~3년 안에 MVP급까지 클 수 있음
/* v172 (R143): 신인 · 유소년의 출발 수준을 리그 수준에 맞춤 — 예전에는 어느 리그든 한국 기준이라 대만에서는 신인이 곧바로 주전(리그가 10시즌에 +5.4), 일본에서는 반대 */
function rookOff(lg){return !lg||lg==='KR'||BAL.LEVEL_OVR[lg]==null?0:Math.round((BAL.LEVEL_OVR[lg]-BAL.LEVEL_OVR.KR1)*LONG_FX.rookK);}
function draftLvl(lg){return lg==='KR'?BAL.LEVEL_OVR.KR1+(S.krAdj?BAL.KR_LVL_UP:3):(BAL.LEVEL_OVR[lg]||BAL.LEVEL_OVR.KR1);}
function draftBoost(p,ovr,pot){const keys=isPitcher(p)?PIT_KEYS:BAT_KEYS;for(let i=0;i<3;i++){const d=ovr-calcOvr(p);for(const k of keys)p.attrs[k]=clamp(p.attrs[k]+d,15,99);}for(const k of keys)p.attrs[k]=r1(p.attrs[k]);
  p.pot=r1(clamp(Math.max(pot,calcOvr(p)+8),30,96));p.base=JSON.parse(JSON.stringify(p.attrs));p.snap={s:S.season||1,ovr:r1(calcOvr(p)),val:0,attrs:JSON.parse(JSON.stringify(p.attrs))};p.scout=makeScout(p,p.scout?p.scout.conf:0.3);}
const DSTAR_KO={ready:'즉시 전력감',gen:'괴물 신인'};
function draftStars(ids,lg){const ps=ids.map(P_).filter(p=>p&&!p.dstar);if(ps.length<4)return [];const L=draftLvl(lg);const out=[];const take=()=>{const i=ri(0,ps.length-1);return ps.splice(i,1)[0];};
  if(rnd()<BAL.DRAFT_STAR.gen){const p=take();draftBoost(p,L-1+gauss()*1.5,ri(90,95));p.dstar='gen';out.push(p);}
  if(rnd()<BAL.DRAFT_STAR.ready){const p=take();draftBoost(p,L-6+gauss()*1.5,ri(80,88));p.dstar='ready';out.push(p);}
  for(const p of out){if(p.hs!=null)p.hs=hsLine(p);const D=DRAFT_LG[lg]||DRAFT_LG.KR;news(`${yr(S.season)}시즌 ${lg==='KR'?'':BAL.LEAGUES[lg].short+' '}${D.name} 최대어 ${p.name}(${p.school||''} · ${POS_KO[p.pos]||p.pos}) — 「${DSTAR_KO[p.dstar]}」 평가${p.dstar==='gen'?', 몇 년에 한 번 나올 재목':''}`,'scout');}
  return out;}
function createDraft(lg){lg=lg||'KR';const DL=DRAFT_LG[lg]||DRAFT_LG.KR;const LT=draftLeagueTeams(lg);
  const ut=userTeam();const pool=[];const sfx=staffFx(ut);const hs=staffTrait(ut,'scout','draft');const NP=Math.round(BAL.DRAFT_POOL*Math.max(1,LT.length/10)*(lg==='KR'||!LR(lg)?1:Math.max(1,LR(lg).draft/BAL.DRAFT_ROUNDS)));
  if(lg==='KR'&&S.dclass&&(S.dclass.s===S.season)){for(const id of S.dclass.ids){const p=P_(id);if(p&&p.teamId==null&&!p.retired)pool.push(id);}}
  const fresh=[];for(let i=pool.length;i<NP;i++){const g=gauss();const p=genPlayer({nat:DL.nat,pos:pick(ROSTER_TEMPLATE),age:ri(18,lg==='US'?21:19),lvl:BAL.LEVEL_OVR.ROOKIE+3+rookOff(lg),potBoost:Math.max(0,g*6),conf:clamp(0.2+ut.fac.scout*0.05+sfx.conf+(hs?0.1:0),0.05,0.8)});p.draft=true;p.school=lg!=='KR'?`${pick(DL.sch[0])} ${pick(DL.sch[1])}`:pick(['경북고','부산고','광주일고','대구상원고','서울고','덕수고','천안북일고','유신고','마산용마고','인천고','강릉고','청주고','군산상고','세광고','장충고','휘문고','성남고','북일고','야탑고','제주고']);pool.push(p.id);fresh.push(p.id);}
  if(fresh.length>=NP*0.5)draftStars(fresh,lg);   /* 미리 공개한 후보(dclass)는 공개 때 이미 굴림 */
  const wp=t=>{const n=t.rec.w+t.rec.l;return n?t.rec.w/n:0.5;};
  const teams=lg==='KR'?LT.sort((a,b)=>(b.lastRank||BAL.KR_TEAMS)-(a.lastRank||BAL.KR_TEAMS)||a.id-b.id):LT.sort((a,b)=>wp(a)-wp(b)||a.id-b.id);let order=[];const RD=lg==='KR'?BAL.DRAFT_ROUNDS:(LR(lg)?LR(lg).draft:BAL.DRAFT_ROUNDS);for(let r=0;r<RD;r++)for(const t of teams)order.push(t.id);if(lg==='KR')order=capPenOrder(order,teams.length);let orig=null;if(S.pk&&Object.keys(S.pk).some(k=>pickParse(k).y===S.season)){const cnt={};orig=order.slice();order=order.map(tid=>{cnt[tid]=(cnt[tid]||0)+1;return pickOwner(pickKey(S.season,cnt[tid],tid));});}   /* v251: 넘긴 지명권은 가진 구단이 지명 */if(lg==='US'){order=usPickOrder(order,teams.length);orig=null;}
  S.draft={s:S.season,lg,n:teams.length,name:DL.name,pool,order,orig,idx:0,picks:[],done:false};if(lg==='KR')S.dclass=null;
  news(`${yr(S.season)}시즌 ${lg==='KR'?'':BAL.LEAGUES[lg].short+' '}${DL.name} 시작 — 지명 순서는 지난 시즌 ${lg==='KR'?'하위 순위':'승률 낮은 구단'}부터`,'sys');
}
function needCats(t){const out={short:needOf(t),upgrade:[],succ:[]};const L=levelOf(t);
  for(const id of t.lineup){const p=P_(id);const pos=t.pos[id];if(!p||!pos||pos==='DH')continue;if(posOvr(p,pos)<L-5)out.upgrade.push(pos);const young=t.roster.concat(t.dev).map(P_).some(x=>x&&x.id!==p.id&&x.pos===pos&&x.age<=24);if(p.age>=31&&!young)out.succ.push(pos);}
  const sps=t.rotation.map(P_).filter(Boolean);if(sps.filter(p=>calcOvr(p)<L-5).length>=2)out.upgrade.push('SP');if(sps.filter(p=>p.age>=32).length>=2&&!t.roster.concat(t.dev).map(P_).some(x=>x&&x.pos==='SP'&&x.age<=24&&!t.rotation.includes(x.id)))out.succ.push('SP');return out;}
function draftAvail(){return S.draft?S.draft.pool.map(P_).filter(p=>p&&p.teamId==null&&!p.drafted):[];}
// 지명 후 계약: 라운드·잠재력에 따라 계약금을 요구. AI는 바로 계약, 유저는 개막 전까지 계약하거나 포기 (계약하지 않으면 대학 진학)
function draftBonus(p,round){const base=[8000,2400,1500,1100,800][round-1]||600;   /* v101: 실제 계약금 — 1라운드 약 2~6억, 2라운드 1억 안팎, 그 뒤 4천~8천만 */const lf=S.draft&&S.draft.lg&&S.draft.lg!=='KR'?(LG_ECON[S.draft.lg]||1):1;return Math.round(base*lf*clamp(0.75+(p.scout.est-55)*0.02,0.6,1.6)/100)*100;}
function draftRoom(t){return t.isUser?(t.dev.length+draftPending().length<devCap(t)||t.roster.length+draftPending().length<rosterMax(t)):t.roster.length+t.dev.length<BAL.AI_ROSTER+devCap(t);}   // v62: 선수단 상한(50)·AI 목표(36) 기준
function draftWhyPass(t){if(t.isUser&&(!draftRoom(t)||draftSlots(t)<=0))return `계약 자리 없음 · 육성군 ${t.dev.length}/${devCap(t)} · 선수단 ${t.roster.length}/${rosterMax(t)}${draftPending().length?` · 계약 대기 ${draftPending().length}`:''}`;return null;}
function draftTrimCands(t){t=t||userTeam();if(!t)return [];const R=S.resv||{};const lv=levelOf(t);const pv=p=>p.scout&&p.scout.est!=null?p.scout.est:(p.pot||calcOvr(p));   /* v254: 지명 자리가 없을 때 정리 후보 = 보류(계약 끝 · FA 자격 전) 중 23세 이상 · 잠재가 리그 수준 −2 아래 · 주전 · 프랜차이즈 · 최근 2년 지명 빼고 — 위약금 없음 */
  return Object.keys(R).map(Number).map(P_).filter(p=>p&&p.teamId===t.id&&!p.retired&&p.age>=23&&!p.fr&&!(p.dft&&p.dft.s>=S.season-1)&&!t.lineup.includes(p.id)&&!t.rotation.includes(p.id)&&t.closer!==p.id&&pv(p)<lv-2).sort((a,b)=>calcValue(a)-calcValue(b));}
function draftTrimFree(t){t=t||userTeam();const C=draftTrimCands(t);const over=t.roster.length>rosterMax(t);return C.filter(p=>(t.dev||[]).includes(p.id)||!over);}   /* 자리를 실제로 내는 정리 후보(육성군 · 선수단은 상한 넘는 몫 뒤부터) — 「보류 8명 정리」를 눌러도 자리 0이던 것(미국 40인 초과) */
function draftTrimPlan(t,want){t=t||userTeam();const C=draftTrimFree(t);let dev=(t.dev||[]).length,ro=t.roster.length,n=0;const pend=draftPending().length,dc=devCap(t),rm=rosterMax(t);const sl=()=>Math.max(0,dc-dev)+Math.max(0,rm-ro)-pend;for(const p of C){if(sl()>=want)break;if((t.dev||[]).includes(p.id))dev--;else ro--;n++;}const g=sl();return g>0?{n,slots:g}:{n:0,slots:0};}   /* v254: 정리하면 실제로 생기는 자리까지만(육성군이 상한을 넘었으면 넘는 몫부터 빼야 자리가 생김 — 「보류 8명 정리」를 눌러도 자리 0 되풀이) */
function draftTrim(n){const t=userTeam();const C=draftTrimFree(t).slice(0,Math.max(1,n||1));const out=[];for(const p of C){if(!resvRelease(p.id))out.push(p.name);}return out;}
function draftSlots(t){t=t||userTeam();if(!t)return 0;return Math.max(0,devCap(t)-t.dev.length)+Math.max(0,rosterMax(t)-t.roster.length)-draftPending().length;}   /* v253: 계약 자리(지명 단계 머리줄 · 자리 밖이면 노랑 = 지명 안 함) */
function draftSign(t,p,dest){if(t.isUser&&dest!=='now'){const round=Math.floor(S.draft.picks.length/(S.draft.n||krTeams().length))+1;p.drafted={team:t.id,round,no:S.draft.picks.length+1,ask:draftBonus(p,round),dest:dest||'auto'};S.draft.picks.push({team:t.id,pid:p.id,no:S.draft.picks.length+1,round,pending:true});return true;}
  if(!t.isUser){const round=Math.floor(S.draft.picks.length/(S.draft.n||krTeams().length))+1;const b=Math.round(draftBonus(p,round)*(S.draft.lg&&S.draft.lg!=='KR'?1:(LG_ECON[t.league]||1)));t.cash-=b;   /* v159: 해외 리그 드래프트는 draftBonus에 이미 리그 배율이 들어 있음(두 번 곱하던 것) */t.fin.buys+=b;}
  return draftSignNow(t,p,dest);}
function draftSignNow(t,p,dest){const RM=t.isUser?rosterMax(t):BAL.MAX_ROSTER;const dev=dest==='dev'||(dest!=='roster'&&(t.roster.length>=BAL.AI_ROSTER||(t.isUser&&t.league==='US')));if(dev&&t.dev.length>=devCap(t)){if(t.roster.length>=RM)return false;addToTeam(p,t,{salary:BAL.SALARY_MIN,years:3},false);}else if(!dev&&t.roster.length>=RM){   /* v253: 우리 구단은 리그 선수단 상한(미국 40인) · 미국 지명은 40인 밖(육성)으로 */if(t.dev.length>=devCap(t))return false;addToTeam(p,t,{salary:BAL.SALARY_MIN,years:3},true);}else addToTeam(p,t,{salary:BAL.SALARY_MIN,years:3},dev);
  if(t.isUser){const no=p.drafted?p.drafted.no:S.draft.picks.length+1;const n=S.draft.n||krTeams().length;p.dft={s:S.season,team:t.id,r:p.drafted?p.drafted.round:Math.floor((no-1)/n)+1,n:no,k:'d'};}   /* v165: 지명 기록(육성 앨범 · 지명 동기) */
  p.draft=false;p.transfers.push({s:S.season,from:p.school||'고교',to:t.name,fee:0,kind:`드래프트 ${S.draft.picks.length+1}순위`});if(t.isUser){p.userLink=true;p.joinClock=S.clock;p.joinSnap={s:S.season,c:S.clock,ovr:r1(calcOvr(p)),val:calcValue(p),attrs:JSON.parse(JSON.stringify(p.attrs)),role:'드래프트 신인'};p.base=JSON.parse(JSON.stringify(p.attrs));p.valHist.push([S.season,calcValue(p)]);}
  if(p.drafted){const pk=S.draft&&S.draft.picks.find(x=>x.pid===p.id);if(pk){pk.pending=false;pk.dev=t.dev.includes(p.id);}delete p.drafted;}else S.draft.picks.push({team:t.id,pid:p.id,no:S.draft.picks.length+1,round:Math.floor(S.draft.picks.length/krTeams().length)+1,dev:t.dev.includes(p.id)});return true;}
function draftContract(pid,accept){const p=P_(pid);const ut=userTeam();if(!p||!p.drafted||p.drafted.team!==ut.id)return {ok:false,msg:'계약 대기 중인 지명 선수가 아님'};const d=p.drafted;
  if(!accept){const pk=S.draft&&S.draft.picks.find(x=>x.pid===pid);if(pk){pk.pending=false;pk.gaveUp=true;}delete p.drafted;news(`${p.name}(${d.no}순위)와 계약하지 않았음 — 대학 진학`,'contract');p.teamId=null;p.college=true;return {ok:true,msg:`${p.name} 계약 포기`};}
  if(ut.cash<d.ask)return {ok:false,msg:`계약금 ${money(d.ask)}을 낼 현금이 부족함`};const tr=p.transfers.length;if(!draftSignNow(ut,p,d.dest))return {ok:false,msg:'1군·육성군 모두 가득 참 · 선수를 정리한 뒤 계약'};ut.cash-=d.ask;ut.fin.buys+=d.ask;
  if(d.round===1)achGet('r1');const last=p.transfers[p.transfers.length-1];if(last)last.kind=`드래프트 ${d.round}라운드 ${d.no}순위 (계약금 ${money(d.ask)})`;news(`${p.name} 입단 계약 — 계약금 ${money(d.ask)}, ${ut.dev.includes(pid)?'육성군':'1군'}`,'contract');return {ok:true,msg:`${p.name} 선수와 계약 (계약금 ${money(d.ask)})`};}
function draftSignBlock(pid){const p=P_(pid);const ut=userTeam();if(!p||!p.drafted)return '지명 선수 아님';if(ut.cash<p.drafted.ask)return '현금 부족';if(ut.roster.length>=rosterMax(ut)&&ut.dev.length>=devCap(ut))return '1군 · 육성군 가득 참';return null;}   /* v244 (플레이봇 대만 2시즌): 계약 단추를 눌러도 안 되는 신인 — 개막 전 확인 창 「계약」 되풀이 */
function draftPending(){const ut=userTeam();return S.draft?S.draft.pool.map(P_).filter(p=>p&&p.drafted&&p.drafted.team===ut.id):[];}
function draftCleanup(){if(!S.draft)return;for(const p of draftPending())draftContract(p.id,false);for(const id of S.draft.pool){const p=P_(id);if(p&&p.teamId==null&&!S.fa.includes(id))delete S.players[id];}}
/* v209 (R181): 원석 — 25세 이하 · 우리가 보는 잠재(scout.est) − 지금 종합 10 이상 · 잠재 65 이상. FA · 해외 후보 목록 표시 · 거르기 */
const RAW_FX={age:25,gap:10,min:65};
function rawOf(p){if(!p||p.retired||p.age>RAW_FX.age+(S.phase==='offseason'?1:0))return false;   /* v210: 겨울엔 나이를 먹은 뒤라 26세까지 */const e=p.scout?p.scout.est:p.pot;return e-calcOvr(p)>=RAW_FX.gap&&e>=RAW_FX.min;}
/* v208 (R180): 보석 찾기 — 드래프트 후보마다 공개 평가(다른 구단이 보는 잠재, idHash로 고정 ±9) · 우리 평가는 p.scout(시설 · 관찰로 좁아짐).
   AI 구단 지명 · 모의 순위 = 공개 평가. 우리 평가가 공개보다 6 이상 높고 확신 0.5 이상이면 「보석」 — 관찰해야 찾음 */
const GEM_FX={w:9,gap:6,conf:0.5,floor:6};
/* v213: 보석 바닥 — 우리 평가 잠재가 1군 수준 − 6 이상(한국 60 · 백업급 이상). 관찰한 보석 5명 중 4명이 잠재 48 ~ 53이던 것 */
function gemFloor(){const ut=userTeam();return (ut?levelOf(ut):60)-GEM_FX.floor;}
function gemRole(p){if(!p||!p.scout)return null;const L=levelOf(userTeam());const e=p.scout.est;return e>=L?'주전급':e>=L-GEM_FX.floor?'백업급':'2군감';}
function consOf(p){if(!p)return 50;if(p.cons==null)p.cons=Math.round(clamp(p.pot+(idHash(p.id,77)*2-1)*GEM_FX.w,30,99));return p.cons;}
function gemOf(p){return !!(p&&p.draft&&p.scout&&p.teamId==null&&p.scout.conf>=GEM_FX.conf&&p.scout.est-consOf(p)>=GEM_FX.gap&&p.scout.est>=gemFloor());}
function draftStep(){
  const D=S.draft;if(!D||D.done)return 'done';
  while(D.idx<D.order.length){const t=S.teams[D.order[D.idx]];if(t.isUser)return 'user';
    const avail=draftAvail();if(!avail.length)break;const need=needOf(t);const rnd0=Math.floor(D.idx/(D.n||krTeams().length))+1;if(rnd0>2&&!draftRoom(t)){D.picks.push({team:t.id,pid:null,no:D.picks.length+1,pass:true,round:rnd0});D.idx++;continue;}
    avail.sort((a,b)=>(consOf(b)*0.7+calcOvr(b)*0.3+(need.includes(b.pos)?3:0)+rnd()*4)-(consOf(a)*0.7+calcOvr(a)*0.3+(need.includes(a.pos)?3:0)+rnd()*4));   /* v208: AI는 공개 평가로 */
    {const pk=avail[0];if(!draftSign(t,pk,'auto'))D.picks.push({team:t.id,pid:null,no:D.picks.length+1,pass:true});else if((S.draftWatch||[]).includes(pk.id))news(`[드래프트] 관찰하던 ${pk.name}(${pk.school}), ${D.picks.length}순위로 ${t.name}행`,'scout');}D.idx++;}
  D.done=true;for(const id of D.pool){const p=P_(id);if(p&&p.teamId==null&&!p.drafted&&!S.fa.includes(id))delete S.players[id];}
  const mine=D.picks.filter(x=>x.team===S.userTeamId&&x.pid);news(`드래프트 종료. 우리 구단 지명: ${mine.map(x=>P_(x.pid).name).join(', ')||'없음'}`,'sys');return 'done';}
function draftPick(pid,dest){const D=S.draft;if(!D||D.done)return {ok:false,msg:'진행 중인 드래프트가 없음'};const t=S.teams[D.order[D.idx]];if(!t||!t.isUser)return {ok:false,msg:'우리 구단 차례가 아님'};
  if(pid==null){D.picks.push({team:t.id,pid:null,no:D.picks.length+1,pass:true});D.idx++;draftStep();return {ok:true,msg:'지명을 포기'};}
  const p=P_(pid);if(!p||p.teamId!=null||!D.pool.includes(pid))return {ok:false,msg:'지명할 수 없는 선수'};const gem=gemOf(p)?{cons:consOf(p),est:p.scout.est,mock:draftMock()[pid]||null}:null;
  if(!draftSign(t,p,dest))return {ok:false,msg:'1군·육성군 모두 가득 참 · 선수를 정리하거나 지명을 포기'};
  const no=D.picks.length;D.idx++;news(`${no}순위 ${p.name}(${p.school}) 지명 — 계약금 요구 ${money(p.drafted.ask)}`,'contract');if(gem){p.gem=Object.assign({s:S.season,no},gem);news(`[보석] ${p.name} · 우리 평가 ${gradeOf(gem.est)} · 다른 구단 ${gradeOf(gem.cons)} · 예상 ${gem.mock||'-'}순위 → ${no}순위 지명`,'scout');}draftStep();return {ok:true,no,pid,dev:false,pending:true,ask:p.drafted.ask,msg:`${p.name} 선수를 ${no}순위로 지명 · 계약금 ${money(p.drafted.ask)}에 계약하면 입단함 (개막 전까지)`};}
function draftAutoOne(){const D=S.draft;if(!D||D.done||!draftTurn())return null;const t=userTeam();const avail=draftAvail();if(!avail.length||(D.lg&&D.lg!=='KR'&&draftSlots(t)<=0)){draftPick(null);return null;}   /* v253: 해외 리그는 계약 자리 밖이면 지명 안 함 */const need=needOf(t);avail.sort((a,b)=>draftAutoScore(b,need,t)-draftAutoScore(a,need,t));return draftPick(avail[0].id,'auto');}
function draftMyLeft(){const D=S.draft;if(!D||D.done)return 0;return D.order.slice(D.idx).filter(id=>id===S.userTeamId).length;}
function draftAutoScore(p,need,t){const w=(t&&t.isUser&&S.draftWatch)?S.draftWatch:[];return p.scout.est*0.7+calcOvr(p)*0.3+(need.includes(p.pos)?3:0)+(w.includes(p.id)?6:0);}
function draftAutoWhy(p,need){const w=S.draftWatch||[];const r=[];if(w.includes(p.id))r.push('관찰 명단');r.push(`잠재 ${potText(p)}`);if(need.includes(p.pos))r.push(`부족 포지션 ${POS_KO[p.pos]||p.pos}`);return r.join(' · ');}
function draftAuto(){const D=S.draft;if(!D||D.done)return;const t=userTeam();D.autoLog=D.autoLog||[];const avail=draftAvail();if(avail.length&&D.order[D.idx]===t.id&&(D.lg&&D.lg!=='KR'?draftSlots(t)>0:(Math.floor(D.idx/krTeams().length)<2||draftRoom(t)))){const need=needOf(t);avail.sort((a,b)=>draftAutoScore(b,need,t)-draftAutoScore(a,need,t));const p=avail[0];D.autoLog.push({no:D.picks.length+1,pid:p.id,why:draftAutoWhy(p,need)});draftPick(p.id,'auto');}else{const why=!avail.length?'남은 후보 없음':draftWhyPass(t)||'지명할 후보 없음';D.autoLog.push({no:D.picks.length+1,pid:null,why});news(`자동 지명: ${D.picks.length+1}순위 포기 — ${why}`,'contract');draftPick(null);}if(!D.done&&D.order[D.idx]===t.id)draftAuto();}
function draftTurn(){const D=S.draft;return D&&!D.done&&S.teams[D.order[D.idx]]&&S.teams[D.order[D.idx]].isUser;}

function alumniReport(s){const rows=Object.values(S.players).filter(p=>p.exUser&&!p.retired&&p.teamId!=null&&p.teamId!==S.userTeamId&&p.hist.length&&p.hist[p.hist.length-1].s===s);
  rows.sort((a,b)=>calcValue(b)-calcValue(a));for(const p of rows.slice(0,5)){const t=S.teams[p.teamId];const st=p.hist[p.hist.length-1].st;const starter=t.lineup.includes(p.id)||t.rotation.includes(p.id);
    const line=isPitcher(p)?(st.pOuts?`${st.pW}승 ${st.pL}패 ERA ${(st.pER*27/st.pOuts).toFixed(2)}`:''):(st.ab?`타율 ${(st.h/st.ab).toFixed(3).replace(/^0/,'')} ${st.hr}홈런`:'');
    news(`[출신] ${p.name} (${t.name}) ${line}${starter?` — 주전 ${POS_KO[t.pos[p.id]||p.pos]||''}`.trimEnd():''}`,'alumni');}
  for(const p of rows)if(p.interest==null&&calcOvr(p)>=66&&p.age<=29){const t=S.teams[p.teamId];if(t.league==='KR')news(`[출신] ${p.name} · 해외 구단 관심`,'alumni');}}
// ---------- 리그 내 위상 ----------
function leagueKey(t){return t.league==='KR'?'KR1':t.league;}
function leagueTeams(key){return Object.values(S.teams).filter(t=>leagueKey(t)===key);}
function roleVal(p,pos){return isPitcher(p)?calcOvr(p):posOvr(p,pos||p.pos);}
const _lgCache={};
function leagueBase(key){const c=_lgCache[key];if(c&&c.clock===S.clock&&c.n===Object.keys(S.players).length)return c;const ts=leagueTeams(key);const bat={},pit={SP:[],RP:[]},all=[];
  for(const t of ts){for(const id of t.lineup){const x=P_(id);const pos=t.pos[id];if(!x||!pos)continue;const v=pos==='DH'?offVal(x)+5:posOvr(x,pos);(bat[pos]=bat[pos]||[]).push(v);all.push(v);}
    for(const id of t.rotation){const x=P_(id);if(x){pit.SP.push(calcOvr(x));all.push(calcOvr(x));}}for(const id of t.bullpen.slice(0,4)){const x=P_(id);if(x){pit.RP.push(calcOvr(x));all.push(calcOvr(x));}}}
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;const o={clock:S.clock,n:Object.keys(S.players).length,all:avg(all),pos:{}};
  for(const k in bat)o.pos[k]={avg:avg(bat[k]),n:bat[k].length};o.pos.SP={avg:avg(pit.SP),n:pit.SP.length};o.pos.RP={avg:avg(pit.RP),n:pit.RP.length};_lgCache[key]=o;return o;}
function leagueStanding(p,key){const b=leagueBase(key);if(b.all==null)return {label:'-',cls:''};const ps=b.pos[isPitcher(p)?p.pos:p.pos]||{avg:null,n:0};const K=8;
  const avg=ps.avg==null?b.all:(ps.avg*ps.n+b.all*K)/(ps.n+K);const v=roleVal(p);
  return v>=avg+6?{label:'리그 정상급',cls:'g',avg}:v>=avg-2?{label:'리그 주전급',cls:'g',avg}:v>=avg-8?{label:'리그 백업급',cls:'',avg}:{label:'선수 수준 부족',cls:'r',avg};}
function expectedRole(p,t){if(BAL.FARM[t.league]&&t.id!==p.teamId){const tmp=t.roster.concat(p.id);const same=tmp.map(P_).filter(x=>x&&isPitcher(x)===isPitcher(p)).sort((a,b)=>calcOvr(b)-calcOvr(a));const rank=same.findIndex(x=>x.id===p.id);if(rank>=13){const F=BAL.FARM[t.league];const tr=F.length===1?F[0].t:(calcOvr(p)>=F[0].lvl-3?F[0].t:F[1].t);return farmKo(t.league,tr)+' 시작';}}
  const dh=p.pos==='DH';const mine=roleVal(p);const slots=isPitcher(p)?(p.pos==='SP'?5:4):dh?9:1;   /* v178: 지명타자는 그 팀 타자 전체와 겨룸 */
  const others=t.roster.map(P_).filter(x=>x&&x.id!==p.id&&!x.retired&&(isPitcher(p)?(p.pos==='SP'?x.pos==='SP':isPitcher(x)):dh?!isPitcher(x):x.pos===p.pos)).map(x=>roleVal(x,p.pos)).sort((a,b)=>b-a);
  const k=others.filter(v=>v>mine).length;
  if(k<slots){const c=others[slots-1];return c==null||mine>=c+3?'주전':'주전 경쟁';}
  const gap=others[slots-1]-mine;if(gap<=3)return '주전 경쟁';if(k<slots*2+1)return '백업';return '벤치';}
function standingAll(p){return ['KR1','JP','US','TW','MX','AU','CB','CN'].map(k=>({key:k,name:k==='KR1'?'한국 프로야구':BAL.LEAGUES[k].name,lvl:BAL.LEVEL_OVR[k],...leagueStanding(p,k)}));}

// ---------- 겨울리그 파견 (비시즌 전용, 동계훈련 대체) ----------
/* ======================= v180 (R151): 팀 전략 · 선수 이벤트 · 난이도 =======================
   팀 전략(우리 구단만 · AI 구단은 균형): 맞는 선수(능력 60 이상)만 덤을 받고 값은 타선 전체가 치른다 → 선수단에 맞춰 골라야 이득. 수치 STYLE_FX 한곳 */
const STYLE={bal:{ko:'균형',at:null,fx:'효과 없음',cost:'-'},
  run:{ko:'뛰는 야구',at:'speed',atKo:'주력',fx:'도루 시도 ×1.7 · 맞는 타자 주력 +3',cost:'타선 파워 −2'},
  big:{ko:'빅볼',at:'power',atKo:'파워',fx:'맞는 타자 파워 +3',cost:'타선 컨택 −2 · 도루 시도 절반'},
  small:{ko:'스몰볼',at:'contact',atKo:'컨택',fx:'맞는 타자 컨택 +3 · 접전 후반 보내기 번트',cost:'타선 파워 −3'},
  def:{ko:'지키는 야구',at:'control',atKo:'제구',pit:1,fx:'맞는 투수 제구 +2 · 수비 +2 · 빠른 투수 교체',cost:'타선 파워 −2'}};
const STYLE_FX={th:60,run:{sp:3,pow:-2,stl:1.7},big:{pow:3,con:-2,stl:0.5},small:{con:3,pow:-3},def:{ctl:2,df:2,hook:0.93,pow:-2}};
function styleOf(t){return t&&t.isUser&&t.style&&t.style!=='bal'&&STYLE[t.style]?t.style:null;}
function styleSet(k){const ut=userTeam();if(!STYLE[k])return '없는 전략';if((ut.style||'bal')===k){ut.style=k;return null;}ut.style=k;ut.styleD=S.clock;news(`[팀 전략] ${STYLE[k].ko} · ${STYLE[k].fx}`,'sys');return null;}
function styleFit(t,k){const X=STYLE[k];if(!X||!X.at)return {n:0,of:0,who:[]};const ids=X.pit?(t.rotation||[]).concat(t.bullpen||[]):(t.lineup||[]);const ps=ids.map(P_).filter(Boolean);const who=ps.filter(p=>p.attrs[X.at]>=STYLE_FX.th);return {n:who.length,of:ps.length,who:who.map(p=>p.id),avg:ps.length?Math.round(ps.reduce((a,p)=>a+p.attrs[X.at],0)/ps.length):0};}
function styleRows(t){return Object.keys(STYLE).map(k=>Object.assign({k,on:(t.style||'bal')===k},STYLE[k],{fit:styleFit(t,k)}));}
function styleBest(t){const R=styleRows(t).filter(r=>r.at).map(r=>Object.assign(r,{sc:r.fit.of?r.fit.n/r.fit.of:0})).sort((a,b)=>b.sc-a.sc);return R[0]&&R[0].sc>=0.55?R[0].k:'bal';}
function styleStat(t){const ps=t.roster.map(P_).filter(Boolean);const s=k=>ps.reduce((a,p)=>a+((p.cur&&p.cur[k])||0),0);const outs=s('pOuts');return {sb:s('sb'),cs:s('cs'),hr:s('hr'),era:outs?+(s('pER')*27/outs).toFixed(2):null};}

/* 선수 이벤트: 실제 기록에서만 생김 · 시즌 PEV.max건 · 한 번에 한 건 · 확률은 화면 값 그대로(해시 — 게임 난수 그대로) · 답 없으면 맨 끝 선택 */
const PEV={max:5,from:14,every:11,off:5,exp:4,slumpAB:18,slumpAvg:0.170,slumpERA:7.5,buffN:10,specAge:25,specGap:5,skCost:4000};
const PEV_KO={slump:'슬럼프',spec:'특훈 요청',skill:'스킬 조짐'};
function pevGames(p,n){return p.gl&&p.gl.s===S.season?p.gl.l.slice(-n):[];}
function pevHash(p,x){return idHash(p.id*7+x,S.season*131+S.day*3+11);}
function pevCands(){const ut=userTeam();const out=[];
  for(const id of ut.lineup||[]){const p=P_(id);if(!p||p.inj||p.pevS===S.season)continue;const g=pevGames(p,7);const ab=g.reduce((a,x)=>a+(x[12]||0),0),h=g.reduce((a,x)=>a+(x[13]||0),0);if(ab>=PEV.slumpAB&&h/ab<PEV.slumpAvg)out.push({k:'slump',pid:id,ab,h});}
  for(const id of ut.rotation||[]){const p=P_(id);if(!p||p.inj||p.pevS===S.season)continue;const g=pevGames(p,12).filter(x=>x[24]).slice(-3);const o=g.reduce((a,x)=>a+(x[3]||0),0),er=g.reduce((a,x)=>a+(x[5]||0),0);if(g.length>=3&&o>0&&er*27/o>=PEV.slumpERA)out.push({k:'slump',pid:id,era:+(er*27/o).toFixed(2),gs:g.length});}
  const all=ut.roster.map(P_).filter(p=>p&&!p.inj&&p.pevS!==S.season);
  for(const p of all){if(p.age<=PEV.specAge&&p.scout&&p.scout.est-calcOvr(p)>=PEV.specGap&&(p.morale==null||p.morale>=55)&&(p.fatigue||0)<50)out.push({k:'spec',pid:p.id,gap:Math.round(p.scout.est-calcOvr(p))});}
  for(const p of all){skOf(p);if(p.sk.length<SK_MAX&&calcOvr(p)>=55&&inEntry(ut,p.id)){const n=skPick(p,idRng(p.id*29+S.season*7+3),['C','B']);if(n)out.push({k:'skill',pid:p.id,sk:n});}}
  return out;}
function pevTick(){const ut=userTeam();if(S.phase!=='season'||!ut||!userGameToday())return;if(!S.pev||S.pev.s!==S.season)S.pev={s:S.season,n:0,open:null,seq:(S.pev&&S.pev.seq)||0};const V=S.pev;
  if(V.open){if(S.clock>=V.open.exp){const p=P_(V.open.pid);const o=pevOptions();if(p&&o.length)pevAnswer(o[o.length-1].k,true);else V.open=null;}return;}
  const G=ut.rec.w+ut.rec.l+(ut.rec.tie||0);if(V.n>=PEV.max||G<PEV.from||G%PEV.every!==PEV.off||G>userGames(ut)-8||(S.grievances||[]).length)return;
  const C=pevCands();if(!C.length)return;const order=['slump','spec','skill'];const want=order[(V.n+Math.floor(idHash(ut.id,S.season*17+G)*3))%3];const L=C.filter(c=>c.k===want);const pool=L.length?L:C;
  const c=pool[Math.floor(idHash(S.season*3+G,ut.id*11+7)*pool.length)];const p=P_(c.pid);if(!p)return;V.n++;V.seq++;p.pevS=S.season;V.open=Object.assign({id:V.seq,d:S.day,exp:S.clock+PEV.exp},c);
  news(`[선수 이벤트] ${p.name} · ${PEV_KO[c.k]}`,'contract');}
function pevWeak(p){const K=isPitcher(p)?['stuff','control','movement']:['contact','power','eye'];return K.slice().sort((a,b)=>p.attrs[a]-p.attrs[b])[0];}
function pevOptions(){const V=S.pev;const ev=V&&V.open;if(!ev)return [];const p=P_(ev.pid);if(!p)return [];const per=perOf(p);const ut=userTeam();const pc=x=>Math.round(clamp(x,0.1,0.95)*100)/100;
  if(ev.k==='slump'){const a=pc(0.45+(per.wk-50)*0.006),b=pc(0.35+(per.mt-50)*0.008);return [
    {k:'extra',t:isPitcher(p)?'불펜 피칭':'특타',odds:a,d:`성공 ${Math.round(a*100)}% · ${PEV.buffN}경기 능력 +2 · 피로 +12`},
    {k:'trust',t:'믿고 기용',odds:b,d:`성공 ${Math.round(b*100)}% · 사기 +6 · ${PEV.buffN}경기 +1 / 실패 사기 −4`},
    {k:'talk',t:'면담',d:'사기 +4'}];}
  if(ev.k==='spec'){const a=pc(0.5+(per.wk-50)*0.007);const w=pevWeak(p);ev.at=w;return [
    {k:'hard',t:'특훈 승인',odds:a,d:`성공 ${Math.round(a*100)}% · ${ATTR_KO[w]||w} +1 · 피로 +18`},
    {k:'light',t:'가볍게',d:`${ATTR_KO[w]||w} +0.4 · 피로 +6`},
    {k:'no',t:'지금은 아님',d:'사기 −3'}];}
  if(ev.k==='skill'){const cost=invCost(ut,PEV.skCost);const g=SKILLS[ev.sk]?SKILLS[ev.sk].g:'C';const a=pc(g==='B'?0.6:0.75),b=pc(g==='B'?0.22:0.32);return [
    {k:'coach',t:'전담 코치',odds:a,cost,d:`성공 ${Math.round(a*100)}% · 「${ev.sk}」 획득 · 비용 ${money(cost)}`},
    {k:'self',t:'스스로',odds:b,d:`성공 ${Math.round(b*100)}% · 「${ev.sk}」 획득 · 무료`},
    {k:'no',t:'지금은 아님',d:'변화 없음'}];}
  return [];}
function pevInfo(){const V=S.pev;const ev=V&&V.open;if(!ev)return null;const p=P_(ev.pid);if(!p)return null;const why=ev.k==='slump'?(ev.era!=null?`최근 ${ev.gs}선발 · ERA ${ev.era.toFixed(2)}`:`최근 7경기 · ${ev.ab}타수 ${ev.h}안타`):ev.k==='spec'?`${p.age}세 · 잠재 여유 +${ev.gap}`:`${SKILLS[ev.sk]?SKILLS[ev.sk].g:''}급 · ${SKILLS[ev.sk]?SKILLS[ev.sk].d:''}`;
  return {id:ev.id,k:ev.k,ko:PEV_KO[ev.k],pid:p.id,name:p.name,why,left:Math.max(0,ev.exp-S.clock),opts:pevOptions(),n:V.n,max:PEV.max};}
function pevAnswer(k,auto){const V=S.pev;const ev=V&&V.open;if(!ev)return {ok:false,msg:'이벤트 없음'};const p=P_(ev.pid);const o=pevOptions().find(x=>x.k===k);if(!p||!o)return {ok:false,msg:'없는 선택'};const ut=userTeam();
  if(o.cost){if(ut.cash<o.cost)return {ok:false,msg:`자금 부족 · ${money(o.cost)}`};ut.cash-=o.cost;ut.fin.other=(ut.fin.other||0)+o.cost;}
  const win=o.odds==null?true:pevHash(p,ev.id*5+k.length)<o.odds;const mor=d=>{p.morale=clamp((p.morale==null?60:p.morale)+d,0,100);};const fat=d=>{p.fatigue=clamp((p.fatigue||0)+d,0,100);};const buff=v=>{p.pevB={v,g:PEV.buffN,s:S.season};};let res='';
  if(ev.k==='slump'){if(k==='extra'){fat(12);if(win){buff(2);res=`반등 · ${PEV.buffN}경기 +2`;}else res='효과 없음 · 피로 +12';}else if(k==='trust'){if(win){mor(6);buff(1);res=`반등 · 사기 +6 · ${PEV.buffN}경기 +1`;}else{mor(-4);res='부진 계속 · 사기 −4';}}else{mor(4);res='사기 +4';}}
  else if(ev.k==='spec'){const w=ev.at||pevWeak(p);const up=v=>{p.attrs[w]=Math.min(99,+(p.attrs[w]+v).toFixed(2));if(p._per)p._per=null;};if(k==='hard'){fat(18);if(win){up(1);res=`${ATTR_KO[w]||w} +1`;}else res='성과 없음 · 피로 +18';}else if(k==='light'){fat(6);up(0.4);res=`${ATTR_KO[w]||w} +0.4`;}else{mor(-3);res='사기 −3';}}
  else if(ev.k==='skill'){if(k==='no')res='변화 없음';else if(win){skOf(p);if(p.sk.length<SK_MAX&&!p.sk.some(x=>x[0]===ev.sk)){p.sk.push([ev.sk,1]);skSet(p);}res=`「${ev.sk}」 획득`;}else res='획득 실패';}
  V.open=null;V.last={pid:p.id,k:ev.k,opt:o.t,res,win,auto:!!auto};news(`[선수 이벤트] ${p.name} · ${o.t}${auto?'(답 없음)':''} · ${res}`,'contract');return {ok:true,win,res,name:p.name,opt:o.t};}
function pevBuff(p){const b=p&&p.pevB;return b&&b.s===S.season&&b.g>0?b.v:0;}
function pevGameEnd(ids){for(const id of ids){const p=P_(id);if(p&&p.pevB&&p.pevB.g>0)p.pevB.g--;}}

/* v178: 파견 성장 기대 — 한 함수(목록 · 실제 성장 같음). 수준이 한참 낮은 리그는 훈련과 비슷, 경기 수가 적으면 덜 큼 */
const WIN_TRAIN=0.7;
function dispFit(p,lg,ovr){const o=ovr!=null?ovr:calcOvr(p);const L=BAL.LEAGUES[lg]||{games:36};return {lvlF:clamp(1+((BAL.LEVEL_OVR[lg]||55)-o)*0.03,0.55,1.25),gF:clamp(0.6+0.4*L.games/36,0.75,1.1)};}
function dispExp(p,lg,share,ovr){const f=dispFit(p,lg,ovr);return 0.3+0.6*share*f.lvlF*f.gF;}
function dispVs(x){return Math.round((x/WIN_TRAIN-1)*100);}
function winterTeams(){return overseasTeams().filter(t=>BAL.LEAGUES[t.league].winter);}
function dispatchEligible(p){const ut=userTeam();if(!p||p.retired)return false;if(!ut.roster.includes(p.id)&&!ut.dev.includes(p.id))return false;
  return p.age<=BAL.DISPATCH.maxAge&&!S.pendingFA.includes(p.id)&&!(p.contract&&p.contract.years<=0)&&!S.market.listed.includes(p.id);}
function dispatchFee(t){return invCost(userTeam(),BAL.DISPATCH.fee[t.league]||2000);}   /* v178: 리그 돈 규모 */
function dispatchOptions(p){return winterTeams().map(t=>{const role=expectedRole(p,t);const share=BAL.DISPATCH.share[role];const exp=dispExp(p,t.league,share);const vs=dispVs(exp);
  const mine=roleVal(p);const others=t.roster.map(P_).filter(x=>x&&x.id!==p.id&&!x.retired&&(isPitcher(p)?(p.pos==='SP'?x.pos==='SP':isPitcher(x)):x.pos===p.pos)).map(x=>roleVal(x,p.pos));const k=others.filter(v=>v>mine).length;const slots=isPitcher(p)?(p.pos==='SP'?5:4):1;
  const what=isPitcher(p)?(p.pos==='SP'?'선발 자원':'불펜 투수'):(POS_KO[p.pos]||p.pos);const why=`${what} ${others.length+1}명 중 ${k+1}번째 실력 (자리 ${slots}개)`;
  const back={fat:Math.round(30+share*35),cond:r1(2+share*3)};
  return {team:t,role,share,why,back,exp,vs,fee:dispatchFee(t),growth:`훈련 ${vs>=0?'+':'−'}${Math.abs(vs)}%`,gcls:vs>=8?'g':vs>-8?'':'r',need:needOf(t).includes(p.pos)};}).sort((a,b)=>b.exp-a.exp||a.fee-b.fee);}
function createDispatch(){createDispatchFor(userTeam());}
function createDispatchFor(ut){S.dispatch={s:S.season,phase:'open',reqs:[],list:[],declined:[]};
  const cands=ut.roster.concat(ut.dev).map(P_).filter(p=>dispatchEligible(p)&&(p.scout.est-calcOvr(p))>=4).sort((a,b)=>(b.scout.est-calcOvr(b))-(a.scout.est-calcOvr(a))).slice(0,3);
  for(const p of cands){const opts=dispatchOptions(p).filter(o=>(o.role==='주전'||o.role==='주전 경쟁')&&o.vs>0);const o=opts.find(x=>x.need)||opts[0];if(o)S.dispatch.reqs.push({pid:p.id,team:o.team.id});}   /* v178: 훈련보다 나은 곳만 요청 */
  if(S.dispatch.reqs.length)news(`[겨울리그] 파견 요청 ${S.dispatch.reqs.length}건 · 2주차 마감`,'sys');}
function dispatchPlayer(pid,teamId){const D=S.dispatch;const ut=userTeam();const p=P_(pid);const t=S.teams[teamId];
  if(!D||D.phase!=='open')return '파견 결정 기간(스토브리그 1~2주차)이 아님';if(!t||!BAL.LEAGUES[t.league]||!BAL.LEAGUES[t.league].winter)return '겨울리그 구단이 아님';
  if(!dispatchEligible(p))return `${BAL.DISPATCH.maxAge}세 이하이고 계약이 남은 우리 선수만 파견 가능`;if(p.dispatch)return '이미 파견이 정해진 선수';
  if(D.list.length>=BAL.DISPATCH.max)return `한 시즌에 최대 ${BAL.DISPATCH.max}명까지 파견 가능`;const fee=dispatchFee(t);if(ut.cash<fee)return `파견비가 부족함 (${money(fee)})`;
  const role=expectedRole(p,t);ut.cash-=fee;ut.fin.dispatch=(ut.fin.dispatch||0)+fee;p.dispatch={s:D.s,team:t.id,role,fee,lg:t.league};D.list.push({pid,team:t.id,role,fee});D.reqs=D.reqs.filter(r=>r.pid!==pid);
  news(`[겨울리그] ${p.name} → ${t.name} · ${BAL.LEAGUES[t.league].short} · ${role}`,'contract');return null;}
function cancelDispatch(pid){const D=S.dispatch;const p=P_(pid);if(!D||D.phase!=='open'||!p||!p.dispatch)return '취소 불가';const ut=userTeam();ut.cash+=p.dispatch.fee;ut.fin.dispatch=(ut.fin.dispatch||0)-p.dispatch.fee;D.list=D.list.filter(x=>x.pid!==pid);p.dispatch=null;return null;}
function declineDispatch(pid){const D=S.dispatch;if(!D)return;D.reqs=D.reqs.filter(r=>r.pid!==pid);if(!D.declined.includes(pid))D.declined.push(pid);}
/* v178: 겨울리그 성적은 개막 때 한 번 정하고(선수 번호 + 시즌 해시 — 게임 난수 그대로) 3주차에 절반 · 4주차에 끝 */
function dispRoll(x){const p=P_(x.pid);const t=S.teams[x.team];if(!p||!t)return;const r0=S.rng;S.rng=(Math.floor(idHash(p.id*7+3,S.season*31+t.id)*4294967296))|0;
  const base=BAL.DISPATCH.share[p.dispatch?p.dispatch.role:x.role]||0.5;x.share=clamp(base*(0.8+rnd()*0.4),0.05,1);x.st=summaryStat(p,t.league,x.share);x.ovr=calcOvr(p);S.rng=r0;}
function statHalf(st){const h={};for(const k in st)h[k]=typeof st[k]==='number'?Math.round(st[k]/2):st[k];return h;}
function dispLine(p,st){if(isPitcher(p))return `${st.pG||0}경기 ${st.pW}승 ${st.pL}패 · ERA ${st.pOuts?(st.pER*27/st.pOuts).toFixed(2):'-'}`;return `${st.g||0}경기 · 타율 ${st.ab?(st.h/st.ab).toFixed(3).replace(/^0/,''):'-'} · ${st.hr}홈런`;}
function dispNow(x){if(!x.st)return null;const D=S.dispatch;if(!D)return null;return D.phase==='done'?{k:'끝',st:x.st}:x.mid?{k:'중간',st:statHalf(x.st)}:{k:'개막',st:null};}   /* 3주차 개막 · 4주차 중간 · 5주차 끝 */
function dispatchWeek(){const D=S.dispatch;if(!D)return;
  if(D.phase==='open'&&S.week>=2){D.phase='running';D.reqs=[];for(const x of D.list)dispRoll(x);if(D.list.length)news(`[겨울리그] 개막 · 우리 선수 ${D.list.length}명`,'sys');}
  else if(D.phase==='running'&&S.week===3){for(const x of D.list){const p=P_(x.pid);if(!p||!x.st)continue;if(!x.mid){x.mid=1;news(`[겨울리그] ${p.name} · 중간 · ${dispLine(p,statHalf(x.st))}`,'contract');}}}
  else if(D.phase==='running'&&S.week>=4)resolveDispatch();}
function resolveDispatch(){const D=S.dispatch;if(!D||D.phase==='done')return;
  overseasSeasonSummary(true);
  for(const x of D.list){const p=P_(x.pid);if(!p||!p.dispatch)continue;const t=S.teams[x.team];if(!x.st)dispRoll(x);const share=x.share;
    const st=x.st;p.winter=p.winter||[];p.winter.push({s:D.s,tn:t.name,lg:t.league,role:p.dispatch.role,share:r1(share),st});if(p.winter.length>8)p.winter.shift();
    p.dispatchDone={s:D.s,lg:t.league,role:p.dispatch.role,share,ovr:x.ovr,auto:p.dispatch.auto?1:0};p.morale=clamp(p.morale+(share>=0.6?5:share<0.3?-6:0),0,100);
    const good=isPitcher(p)?(st.pOuts>=30&&st.pER*27/st.pOuts<3.6):(st.pa>=40&&ops_(st)>0.78);
    news(`[겨울리그] ${p.name} · 끝 · ${dispLine(p,st)}${good?' · 현지 호평':''} · 개막 성장 훈련 ${(v=>`${v>=0?'+':'−'}${Math.abs(v)}%`)(dispVs(dispExp(p,t.league,share,x.ovr)))}`,'contract');
    if(good&&share>=0.5){p.exposure=D.s;improveScout(p,0.05);if(!p.interest&&calcOvr(p)>=54){const my=userTeam().league;const lg=(calcOvr(p)>=62?['JP','US','TW']:['TW','MX','JP']).find(l=>l!==my);const os=overseasTeams().filter(o=>o.league===lg);if(os.length){const ot=os[Math.floor(idHash(p.id,D.s*13+5)*os.length)];p.interest={team:ot.id,lg,stage:1};news(`[겨울리그] ${p.name} · ${ot.name} 스카우트 관심`,'overseas');}}   /* v178: 우리 리그 밖 · 난수 대신 해시 */}
    p.dispatch=null;}
  D.phase='done';}

/* v209 (R182): 재건 3년 계약 — 예상 순위 아래 두 칸(한국 9 · 10위)으로 맡은 구단은 해임 판정을 3시즌 끝부터. 해마다 과정 목표 한 줄 · 달성하면 다음 시즌 연봉 한도 +1묶음.
   광우: 「약팀을 고르는 사람은 키우려고 고른다」 — 구단 전력은 그대로, 시간만 보장. 수치 PLAN_FX 한곳 */
const CORE_FX={lg:'KR',age:23,min:80,pot:6};   // v268 (R241 · 광우 「이어서 ㄱ」 — 평가봇 v265 ⓒ): 한국 개막 예상 최하위 구단(처음이면 여기)의 23세 이하 · 잠재 80+ 출발 핵심은 잠재 −6. 지금 능력은 그대로(약팀 그대로) · 크는 끝만 한 칸 — 노랑대로 1위가 3년차로 당겨지던 것(엔진 3년차 주전 차 −0.73, review/수정기록/v267.md · v268.md). 누가 맡든 같은 구단 같은 선수
function coreDamp(){const F=CORE_FX;const ts=Object.values(S.teams).filter(t=>t.league===F.lg&&!t.farm);if(!ts.length)return [];const w=ts.slice().sort((a,b)=>starterAvg(a)-starterAvg(b)||(a.id-b.id))[0];const out=[];for(const id of w.roster.concat(w.dev||[])){const p=P_(id);if(!p||p.age>F.age||!(p.pot>=F.min))continue;const p0=p.pot;p.pot=Math.max(r1(p.pot-F.pot),r1(calcOvr(p)+1));if(Object.prototype.hasOwnProperty.call(p,'_cap'))p._cap=null;   /* 캐시가 있을 때만 비움(없을 때 대입하면 저장 파일에 _cap이 들어감) */if(p.scout){const d=p0-p.pot;p.scout.est=Math.round(p.scout.est-d);p.scout.lo=Math.round(p.scout.lo-d);p.scout.hi=Math.round(p.scout.hi-d);}p.coreD=r1(p0-p.pot);out.push(p.id);}S.coreDamp={team:w.id,ids:out};return out;}   // 게임 난수를 쓰지 않음(선수단 · 시즌 흐름 그대로)
const PLAN_FX={boostL:{JP:2},boostW:1,yrs:3,gapUp:{KR:1.3,JP:0.4,TW:1.6,US:1.3},autoUp:{KR:1.1,JP:0.2,TW:1.4,US:1.1},wpUp:0.05,y3:{KR:5,JP:3,TW:3,US:3},bonusW:1,rankUp:2,hwNeed:0.6,hwMin:8,y3wp:0.08,ext:1,y3gap:0,procBonus:0.5,y3wp3:0.48};   /* v218 (R191): 3년차 둘째 길 = 부임 때 정한 「주전 차 +0」(1년차 승률에 붙지 않음) · 숙제로만 넘은 해 = 과정 달성 · 보너스 절반 · 신뢰 +0 */   /* v215: 1년차 과정 길 = 이번 주 숙제 60%(시즌 끝엔 8주 이상) · 3년차 둘째 길 = 1년차 승률 +.080 · 주전 차 0 이상 · 3년차 미달이면 한 번 1년 연장 */   /* v212: 1년차 목표 = 맡김 예상 오름(리그별 측정) + 0.2 — 예전 +2.0은 맡김 · 추천 훈련 · 직접 11판 모두 못 닿음 */   /* v263 (평가봇 v262 ①: 한국 1년차부터 노랑 3년차 평균 1.8위 · 3년차 1위 2/4) — 노랑 보강 한 겨울 둘 → 하나(pace 4판: 3년차 평균 1.5 → 3.0 · 첫 1위 4 ~ 5년차 1 → 3) · 사는 건 그대로(선택 업무) */
function planUp(k,lg){const v=PLAN_FX[k];return typeof v==='number'?v:(v[lg]!=null?v[lg]:v.KR);}
/* v212: 주전 평균 = 타자 상위 9 + 선발 상위 5(1군 + 2군 · 부상 포함) — 예전엔 그날 라인업 · 로테이션이라 부상 한 명에 ±1.5씩 흔들림 */
/* v215: 장비를 낀 선수는 장비 붙은 능력으로 종합(경기에서 쓰는 값) — 판정이 장비 숙제를 못 보던 것. AI 구단은 장비 없음(그대로) */
function ovrEq(p){if(!p||!p.eq||!p.eq.length)return calcOvr(p);const A=Object.assign({},p.attrs);for(const k of EQ_KEYS[isPitcher(p)?'P':'B'])if(A[k]!=null)A[k]=A[k]+eqBonus(p,k);return calcOvr({pos:p.pos,attrs:A});}
function starterAvg(t,eq){const O=eq?ovrEq:calcOvr;const ps=(t.roster||[]).concat(t.dev||[]).map(P_).filter(p=>p&&!p.retired);const b=ps.filter(p=>!isPitcher(p)).sort((a,c)=>O(c)-O(a)).slice(0,9);const sp=ps.filter(isPitcher).sort((a,c)=>(c.pos==='SP')-(a.pos==='SP')||O(c)-O(a)).slice(0,5);const a=b.concat(sp);return a.length?a.reduce((x,p)=>x+O(p),0)/a.length:0;}   /* v221 (R194): 판정은 장비 뺀 능력 — 장비 7개만 사도 1년차 합격이던 것(평가봇 v220 ①). 장비는 숙제(과정) 쪽 · eq=true면 장비 붙은 값 */
function hwOf(s){const H=S.hw;return H&&H.s===(s==null?S.season:s)?{done:H.done||0,set:H.set||0}:{done:0,set:0};}
function hwOk(s,end){const h=hwOf(s);return h.set>=(end?PLAN_FX.hwMin:3)&&h.done>=Math.ceil(h.set*PLAN_FX.hwNeed);}
function lgGap(t){const ts=lrLgTeams(t.league).filter(x=>x.id!==t.id&&x.lineup&&x.lineup.length);if(!ts.length)return 0;return r1(starterAvg(t)-ts.reduce((a,x)=>a+starterAvg(x),0)/ts.length);}
function planCheck(t){const ts=compTeams(compOf(t)).map(x=>({x,pw:teamPower(x).power})).sort((a,b)=>b.pw-a.pw);const er=ts.findIndex(o=>o.x.id===t.id)+1;const n=ts.length;return {er,n,ok:n>=4&&er>=n-1};}
function planOf(t){t=t||userTeam();const P=S.mgr&&S.mgr.plan;return P&&t&&P.team===t.id?P:null;}
function planYear(P,s){return (s==null?S.season:s)-P.s0+1;}   // 1 · 2 · 3, 그 뒤는 끝
function planActive(t,s){const P=planOf(t);return !!(P&&planYear(P,s)>=1&&planYear(P,s)<=P.yrs);}
function planGoal(P,t){const y=planYear(P);const tg=PLAN_FX.y3[t.league]||Math.ceil(P.n/2);
  if(y===1){const g=r1(P.gap0+planUp('gapUp',t.league));const rr=Math.max(Math.ceil(P.n/2),P.er-PLAN_FX.rankUp);return {kind:'plan',y,text:`재건 1/${P.yrs}년 · ${rr}위 이내(결과) 또는 주전 차 ${sgn(g)} · 시즌 숙제 ${Math.round(PLAN_FX.hwNeed*100)}%(과정)`,target:rr,gap:g,auto:r1(P.gap0+planUp('autoUp',t.league)),hw:PLAN_FX.hwNeed};}   /* v225 (R198): 1년차 결과 = 순위(예상 −2계단) · 주전 차 · 숙제 = 과정 — 10위 「달성 4칸」 · 9위 「과정 3칸」이던 것 */
  if(y===2){const last=(P.res||[]).find(r=>r.y===1);const wp=Math.round(((last&&last.wp)||0.4)*1000+PLAN_FX.wpUp*1000)/1000;const r=Math.max(1,P.n-2);return {kind:'plan',y,text:`재건 2/${P.yrs}년 · 승률 ${wpTxt(wp)} 이상 또는 ${r}위 이내`,target:r,wp};}
  {const g3=P.gap3!=null?P.gap3:PLAN_FX.y3gap;const w3=PLAN_FX.y3wp3;return {kind:'plan',y,text:`재건 ${y}/${P.yrs}년 · ${tg}위 이내 또는 주전 차 ${sgn(g3)} · 승률 ${wpTxt(w3)}`,target:tg,gap3:g3,wp3:w3};}}   /* v218 (R191): 1년차 승률 + .080은 1년차를 잘한 판을 벌함(평가봇 v217 — 숙제형 3년차 0/8 · 맡김 5/8) → 부임 때 고정한 「주전 차 +0」 */
function wpTxt(v){return v.toFixed(3).replace(/^0/,'');}
function sgn(v){return (v>=0?'+':'−')+Math.abs(v);}
function planEnsure(ut,er,n){S.mgr=S.mgr||{seasons:[],cur:null};const P=planOf(ut);if(P)return planActive(ut)?P:null;
  const c=(S.mgr.career||[]).slice(-1)[0];const from=c&&c.team===ut.id?c.from:S.season;if((S.mgr.seasons||[]).some(m=>m.team===ut.id&&m.s>=from))return null;   // 맡은 첫 시즌에만
  if(!(n>=4&&er>=n-1))return null;S.mgr.plan={team:ut.id,tn:ut.name,s0:S.season,yrs:PLAN_FX.yrs,er,n,lg:ut.league,gap0:lgGap(ut),gap3:PLAN_FX.y3gap,res:[],m2:1};news(`[구단주] 재건 ${PLAN_FX.yrs}년 계약 · 예상 ${er}위 · 해임 판정 ${yr(S.season+PLAN_FX.yrs-1)} 시즌 끝부터`,'sys');return S.mgr.plan;}
function planCheckGoal(goal,t,rank){const wp=t.rec.w+t.rec.l?t.rec.w/(t.rec.w+t.rec.l):0;
  if(goal.y===1){const g=lgGap(t);const P=planOf(t);const g0=P?P.gap0:goal.gap;const G=lgGames(t.league)||144;const f=S.phase==='season'?clamp((t.rec.w+t.rec.l+(t.rec.t||0))/G,0,1):1;const pace=r1(g0+(goal.gap-g0)*f);   /* 시즌 중엔 지금까지 몫 · v215: 주전 평균(상위 9 + 5)은 맡김이 거의 곧게 오름(10% → +0.1 … 끝 +1.1) → 곧은 줄 */
    const rk=goal.target||Math.ceil((P?P.n:10)/2);const h=hwOf();const hok=goal.hw!=null&&hwOk(null,f>=1);const hw=goal.hw!=null&&h.set?` · 숙제 ${h.done}/${h.set}`:'';
    const res=f>=0.15&&rank<=rk;const proc=!res&&(g>=pace||hok);   /* v225: 결과 = 순위 · 과정 = 주전 차 또는 숙제 */
    const short=f<1?`${rank}위 · ${rk}위 안 ${rank<=rk?'◯':'✗'}${goal.hw!=null&&h.set?` · 숙제 ${h.done}/${h.set}${h.set<3?'':hok?' ◯':' ✗'}`:''} · 주전 차 ${g>=pace?'◯':'✗'}`:null;   /* v258 (평가봇 v257 ⑤: 결과 창마다 소수점 판정식) — 세 길을 ◯ · ✗로, 소수점은 내 팀 · 결산 */
    const chips=[{k:`${rk}위 안`,ok:rank<=rk},{k:'주전 차',ok:g>=pace}].concat(goal.hw!=null&&h.set?[{k:`숙제 ${h.done}/${h.set}`,ok:h.set<3?null:hok}]:[]);   /* v265: 목표 게이지 칩 */
    return [{chips,ok:res||proc,proc,res,short,text:f<1?`주전 평균 리그 차 ${sgn(g0)} → ${sgn(g)} · 지금 기준 ${sgn(pace)} · 목표 ${sgn(goal.gap)}${hw}`:`${rank}위 · 주전 평균 리그 차 ${sgn(g)} (목표 ${sgn(goal.gap)})${hw}${res?` (${rk}위 안 · 달성)`:proc?` (${g>=goal.gap?'주전 차':'숙제'} · 과정 달성)`:''}`}];}
  if(goal.y===2)return [{chips:[{k:`${goal.target}위 안`,ok:rank<=goal.target},{k:`승률 ${wpTxt(goal.wp)}`,ok:wp>=goal.wp}],ok:wp>=goal.wp||rank<=goal.target,text:`승률 ${wpTxt(wp)} · ${rank}위 (목표 ${wpTxt(goal.wp)} 또는 ${goal.target}위)`}];
  if(goal.gap3!=null){const g=lgGap(t);return [{chips:[{k:`${goal.target}위 안`,ok:rank<=goal.target},{k:`주전 차 · 승률 ${wpTxt(goal.wp3||0)}`,ok:g>=goal.gap3&&wp>=(goal.wp3||0)}],ok:rank<=goal.target||(g>=goal.gap3&&wp>=(goal.wp3||0)),text:`${rank}위 · 주전 차 ${sgn(g)} · 승률 ${wpTxt(wp)} (목표 ${goal.target}위 또는 주전 차 ${sgn(goal.gap3)} · 승률 ${wpTxt(goal.wp3||0)})`}];}   /* v218 · v221: 둘째 길은 승률도 같이 — 9위도 달성이던 것 */
  if(goal.wp!=null){const g=lgGap(t);const ok2=wp>=goal.wp&&g>=0;return [{chips:[{k:`${goal.target}위 안`,ok:rank<=goal.target},{k:`승률 ${wpTxt(goal.wp)} · 주전 차`,ok:ok2}],ok:rank<=goal.target||ok2,text:`${rank}위 · 승률 ${wpTxt(wp)} · 주전 차 ${sgn(g)} (목표 ${goal.target}위 또는 ${wpTxt(goal.wp)} · +0)`}];}
  return [{ok:rank<=goal.target,text:`${rank}위 (목표 ${goal.target}위 이내)`}];}
// 시즌 끝: 재건 해 결과 기록 · 달성하면 다음 시즌 연봉 한도 +1묶음
function planSeasonEnd(s,met,rank,proc){const ut=userTeam();const P=planOf(ut);if(!P)return null;const y=planYear(P,s);if(y<1||y>P.yrs||(P.res||[]).some(r=>r.y===y))return null;const wp=ut.rec.w+ut.rec.l?ut.rec.w/(ut.rec.w+ut.rec.l):0;
  const r={y,s,met:!!met,proc:!!(met&&proc),rank,wp:Math.round(wp*1000)/1000,gap:lgGap(ut),hw:hwOf(s)};P.res.push(r);const bw=Math.round(bsUnit().w*PLAN_FX.bonusW*(r.proc?PLAN_FX.procBonus:1)/1000)*1000;if(met&&y<P.yrs){P.bonus={s:s+1,w:bw};}
  const ps=S.lastSummary&&S.lastSummary.s===s?S.lastSummary.ps:null;const Y0=P.yrs;if(y<P.yrs&&(rank===1||ps==='champ')){P.early={y,s,why:ps==='champ'?(rank===1?'정규 1위 · 우승':'우승'):'정규 1위'};P.yrs0=P.yrs;P.yrs=y;}   /* v263 (평가봇 v260 2-13 · 2-14: 1년차 우승 뒤 「재건 2/3년 · 8위 안」) — 재건 해에 정규 1위나 우승이면 재건 끝 · 다음 시즌부터 일반 목표 */
  news(`[구단주] 재건 ${y}/${Y0}년 · ${met?(r.proc?'과정 달성':'목표 달성'):'목표 미달'} · ${rank}위${met&&y<Y0?` · 다음 시즌 연봉 여유 +${money(bw)}`:''}${P.early&&P.early.s===s?` · ${P.early.why} · 재건 조기 끝 · 다음 시즌 일반 목표`:y===P.yrs?' · 재건 계약 끝':''}`,'sys');return r;}
// 구단주 신뢰 1 ~ 5: 해임 경고 1 · 지난 목표 ±1 · 이번 시즌 진행 ±1(20경기부터) · 재건 1 ~ 2년차는 해임 없음
function trustOf(){const ut=userTeam();if(!S.mgr||!ut)return null;let n=3;const why=[];const last=(S.mgr.seasons||[]).filter(m=>m.team===ut.id).slice(-1)[0];
  if(last&&last.goalMet!=null){n+=last.goalMet?(last.goalProc?0:1):-1;why.push(`지난 목표 ${last.goalMet?(last.goalProc?'과정 달성':'달성'):'미달'}`);}   /* v218: 숙제로만 넘은 해는 +0 — 같은 순위면 신뢰 차 1칸까지 */
  if(last&&last.expRank!=null&&last.rank!=null&&last.expRank-last.rank>=PLAN_FX.rankUp&&!last.goalMet){n+=1;why.push(`예상 ${last.expRank}위 → ${last.rank}위`);}   /* v212: 열심히 한 7위와 손 놓은 10위가 같은 신뢰이던 것 */
  const gp=S.phase==='season'&&ut.rec.w+ut.rec.l>=20?goalProgress():null;if(gp){n+=gp.met?(gp.proc?0:1):-1;why.push(`이번 시즌 ${gp.met?(gp.proc?'과정만 안':'목표 안'):'목표 밖'}`);const er=S.mgr.cur&&S.mgr.cur.expRank,rk=rankOf(ut);if(!gp.met&&er!=null&&er-rk>=PLAN_FX.rankUp){n+=1;why.push(`예상 ${er}위 → 지금 ${rk}위`);}}
  {const h=hwOf();if(S.phase==='season'&&h.set>=3&&h.done>=Math.ceil(h.set*PLAN_FX.hwNeed)&&!gp){n+=1;why.push(`숙제 ${h.done}/${h.set}`);}}   /* v215: 숙제를 해내면 신뢰도 오름 · v218: 목표 줄이 있으면 과정 길로만(+0) */
  const P=planOf(ut),y=P?planYear(P,S.phase==='offseason'?S.season+1:S.season):0;const safe=P&&y>=1&&y<P.yrs;
  if(S.mgr.warn&&S.mgr.warn.s>=S.season-1&&!safe){n=1;why.unshift('해임 경고');}n=clamp(n,1,5);
  return {n,why,safe,plan:P&&y>=1&&y<=P.yrs?{y,yrs:P.yrs,end:yr(P.s0+P.yrs-1)}:null};}
// ---------- 감독 실적 (2단계 평판용) ----------
function mgrStart(){S.mgr=S.mgr||{seasons:[],cur:null};const ut=userTeam();const c=compOf(ut);const ts=compTeams(c).map(t=>({t,pw:teamPower(t).power})).sort((a,b)=>b.pw-a.pw);const er=ts.findIndex(x=>x.t.id===ut.id)+1;
  ensureCareer();const P=planEnsure(ut,er,ts.length);S.mgr.cur={s:S.season,div:c,expRank:er,powerStart:ts.find(x=>x.t.id===ut.id).pw,sales:[],goal:P?planGoal(P,ut):goalFor(ut,er,ts.length)};}
function mgrEnd(s,rec){if(!S.mgr)S.mgr={seasons:[],cur:null};const ut=userTeam();const c=S.mgr.cur&&S.mgr.cur.s===s?S.mgr.cur:{s,div:rec.user.div,expRank:null,powerStart:null,sales:[]};
  let dev=0;for(const id of ut.roster){const p=P_(id);if(!p||p.devCredited||p.devStart==null)continue;const starter=ut.lineup.includes(id)||ut.rotation.includes(id)||ut.closer===id;if(dev<3&&starter&&calcOvr(p)-p.devStart>=8&&calcOvr(p)>=levelOf(ut)-2){p.devCredited=s;dev++;p.ms=Object.assign(p.ms||{},{st:{s}});news(`[육성 성과] ${josa(p.name,'이','가')} 우리 구단에서 주전으로 성장 (${Math.round(p.devStart)} → ${Math.round(calcOvr(p))})`,'sys');}}
  const abroad=Object.values(S.players).filter(p=>p.exUser&&!p.retired&&p.teamId!=null&&S.teams[p.teamId]&&S.teams[p.teamId].league!=='KR'&&!BAL.LEAGUES[S.teams[p.teamId].league].winter&&(S.teams[p.teamId].lineup.includes(p.id)||S.teams[p.teamId].rotation.includes(p.id))).length;
  const salesFee=c.sales.reduce((a,x)=>a+x.fee,0),salesProfit=c.sales.reduce((a,x)=>a+x.fee-x.cost,0);
  const goal=c.goal||null;S.mgr.seasons.push({s,team:ut.id,tn:ut.name,goal:goal?goal.text:null,goalMet:goal?goalCheck(goal,ut,rec.user.rank).met:null,goalProc:goal?!!goalCheck(goal,ut,rec.user.rank).proc:false,goalParts:goal?goalCheck(goal,ut,rec.user.rank).parts:null,goalKind:goal?goal.kind||'rank':null,young:youngGrown(ut),div:c.div,expRank:c.expRank,rank:rec.user.rank,ps:S.lastSummary?S.lastSummary.ps||null:null,pst:S.lastSummary&&S.lastSummary.ps&&ut.league!=='KR'?S.lastSummary.post:null,powerStart:c.powerStart,powerEnd:teamPower(ut).power,u:(()=>{try{return teamUnits(ut,null,null,true);}catch(e){return null;}})(),w:ut.rec.w,l:ut.rec.l,rs:ut.rec.rs,ra:ut.rec.ra,sales:c.sales.length,starterSales:c.sales.filter(x=>x.st).length,salesFee,salesProfit,devHits:dev,abroad});
  try{const L=S.mgr.seasons[S.mgr.seasons.length-1];if(goal&&goal.kind==='plan')planSeasonEnd(s,L.goalMet,L.rank,L.goalProc);}catch(e){}
  for(const id of ut.roster.concat(ut.dev)){const p=P_(id);if(p)p.coached=true;}
  if(S.mgr.seasons.length>40)S.mgr.seasons.shift();S.mgr.cur=null;S.mgr.rep=calcRep();S.mgr.repHist=S.mgr.repHist||[];S.mgr.repHist.push([s,S.mgr.rep]);if(S.mgr.repHist.length>40)S.mgr.repHist.shift();try{titleCheck();}catch(e){}}

// ---------- 감독 평판 · 이직 (2단계) ----------
// 구단 유형별 목표: 부임 후 첫 2시즌은 유형이 고른 운영 방식으로 평가 (유망주=육성, 재정난=흑자, 인기=높은 순위)
function archSeasons(t){return ((S.mgr&&S.mgr.seasons)||[]).filter(m=>m.team===t.id).length;}
// v94 (R078): 난이도 — 보통은 예전과 똑같음. 쉬움은 트레이드 기준 −8%p·목표 한 계단 아래, 어려움은 +8%p·한 계단 위 (AI 구단끼리는 그대로)
const DIFF_TRADE={easy:-0.08,normal:0,hard:0.08};const DIFF_CASH={easy:1.2,normal:1,hard:0.8};const DIFF_KO={easy:'쉬움',normal:'보통',hard:'어려움'};
function diffNow(){return S&&['easy','hard'].includes(S.diff)?S.diff:'normal';}
function goalFor(t,r,n){const g=goalFor1(t,r,n);const d=diffNow();if(!t.isUser||d==='normal'||!g)return g;const step=d==='easy'?1:-1;const tg=Math.max(1,Math.min(n||g.target,g.target+step));if(tg===g.target)return g;return Object.assign({},g,{target:tg,text:`${tg===1?'1위':tg+'위 이내'} (${DIFF_KO[d]} 난이도${g.kind==='youth'?' · 육성 23세 이하 '+g.young+'명 종합 +5':g.kind==='cash'?' · 시즌 말 현금 흑자':''})`});}
function goalFor1(t,r,n){const g=goalFor0(t,r,n);if(!t.isUser||!t.arch||t.league!=='KR')return g;const early=archSeasons(t)<2;
  if(t.arch==='popular'&&g.target>2){const tg=Math.max(2,g.target-2);return {text:`${tg}위 이내 (팬들의 기대)`,target:tg,kind:'rank'};}
  if(t.arch==='youth'&&early){const tg=Math.max(g.target,t.league==='KR'?8:6);return {text:`육성 — 23세 이하 3명 종합 +5 이상 (${tg}위 이내)`,target:tg,kind:'youth',young:3};}
  if(t.arch==='poor'&&early){const tg=Math.max(g.target,t.league==='KR'?8:5);return {text:`재정 — 시즌 말 현금 흑자 (${tg}위 이내)`,target:tg,kind:'cash'};}
  return g;}
// 목표 진행 상황 (홈·감독 탭 표시용)
function youngGrown(t){return t.roster.concat(t.dev).map(P_).filter(p=>{if(!p||p.age>23+(S.phase==='offseason'?1:0))return false;const B=growthBase(p);return B&&B.ovr!=null&&calcOvr(p)-B.ovr>=5;}).length;}
function goalCheck(goal,t,rank){if(!goal)return null;const pre=S.phase==='season'&&t.rec.w+t.rec.l===0;if(goal.kind==='plan'){const parts=pre?[{ok:null,text:'개막 전'}]:planCheckGoal(goal,t,rank);const met=parts.every(x=>x.ok===true);return {met,proc:met&&parts.some(x=>x.proc),parts};}const parts=[pre?{ok:null,text:`개막 전 (목표 ${goal.target}위 이내)`}:{ok:rank<=goal.target,text:`${rank}위 (목표 ${goal.target}위 이내)`}];
  if(goal.kind==='youth'){const n=youngGrown(t);parts.push({ok:n>=goal.young,text:`육성 ${n}/${goal.young}명`});}
  if(goal.kind==='cash')parts.push({ok:t.cash>=0,text:`현금 ${money(t.cash)}`});
  return {met:parts.every(x=>x.ok===true),parts};}
function goalProgress(){const ut=userTeam();const g=S.mgr&&S.mgr.cur&&S.mgr.cur.goal;if(!g)return null;return goalCheck(g,ut,S.phase==='season'?rankOf(ut):(S.lastSummary?S.lastSummary.rank:rankOf(ut)));}
function goalFor0(t,r,n){if(r<=3&&r>1&&presTierIdx(t)===0&&t.league!=='US')return {text:t.league==='JP'?'리그 2위 이내 (명문)':'상위 2위 이내 (명문)',target:2};   /* v202 (R174): 명문 구단은 예상 3위 안이면 목표를 한 계단 높게 — 「3위 이내」를 맡김만으로 넘기던 것 */
  if(t.league==='KR'){if(r<=1)return {text:'정규 시즌 1위',target:1};if(r<=3)return {text:'상위 3위 이내',target:3};if(r<=7)return {text:'가을야구 (5위 이내)',target:5};return {text:`탈꼴찌·재건 (${n-2}위 이내)`,target:n-2};}
  if(t.league==='JP'){if(r<=1)return {text:'리그 1위',target:1};if(r<=4)return {text:'클라이맥스 시리즈 (3위 이내)',target:3};return {text:'4위 이내 (재건)',target:4};}
  if(t.league==='US'){if(r<=1)return {text:'지구 우승',target:1};if(r<=3)return {text:'지구 2위 이내',target:2};return {text:'지구 3위 이내 (재건)',target:3};}
  if(t.league==='TW'){if(r<=1)return {text:'정규 시즌 1위',target:1};if(r<=3)return {text:'상위 3위 이내',target:3};return {text:'4위 이내 (재건)',target:4};}
  if(r<=1)return {text:'우승',target:1};if(r<=Math.ceil(n/3))return {text:'상위 2위 이내',target:2};return {text:`${Math.ceil(n/2)}위 이내 (재건)`,target:Math.ceil(n/2)};}
function ensureCareer(){S.mgr.career=S.mgr.career||[];const ut=userTeam();const last=S.mgr.career[S.mgr.career.length-1];if(!last||last.team!==ut.id)S.mgr.career.push({team:ut.id,name:ut.name,comp:compOf(ut),from:S.season,to:null});}
const REP_TIER={1:1.25,TW:1.0,JP:1.3,MX:1.0,US:1.5};
const PS_REP={champ:10,ks:5,po:3,semi:3,wc:2};   // 포스트시즌 도달 단계별 감독 평판
function repScore(m){let sc=0;if(m.expRank!=null)sc+=(m.expRank-m.rank)*3;else sc+=(m.rank<=2?3:m.rank>=8?-2:0);if(m.rank===1)sc+=6;sc+=PS_REP[m.ps]||0;
  if(m.goalMet===true)sc+=4;else if(m.goalMet===false)sc-=3;sc+=(m.devHits||0)*4+(m.abroad||0)*2;
  sc+=opsScore(m);
  return sc*(REP_TIER[lgOf(m.div)]||1)*0.5;}
// 운영 점수: 전력 변화 + 흑자 판매 보너스 − 시즌 중 주전 대량 매각(3명째부터) 감점
function opsScore(m){let o=0;if(m.powerStart!=null&&m.powerEnd!=null){const d=m.powerEnd-m.powerStart;o=clamp(d*1.5,-10,6);if(d>=-1.5&&m.salesProfit>0)o+=Math.min(4,m.salesProfit/50000);}o-=Math.max(0,(m.starterSales||0)-2)*2.5;return o;}
function calcRep(){const ms=(S.mgr&&S.mgr.seasons)||[];let sum=0;ms.forEach((m,i)=>{sum+=repScore(m)*Math.pow(0.85,ms.length-1-i);});return Math.round(clamp(25+sum+(S.mgr.loyalty||0),0,100));}
function repGrade(r){return r>=75?'전설적 명장':r>=62?'명장':r>=50?'유능한 감독':r>=35?'주목받는 신예':'무명';}
function repParts(){const ms=(S.mgr&&S.mgr.seasons)||[];const P={perf:0,dev:0,ops:0,abroad:0};ms.forEach((m,i)=>{const w=Math.pow(0.85,ms.length-1-i)*(REP_TIER[lgOf(m.div)]||1)*0.5;
  let pf=0;if(m.expRank!=null)pf+=(m.expRank-m.rank)*3;else pf+=(m.rank<=2?3:m.rank>=8?-2:0);if(m.rank===1)pf+=6;pf+=PS_REP[m.ps]||0;if(m.goalMet===true)pf+=4;else if(m.goalMet===false)pf-=3;
  P.perf+=pf*w;P.dev+=(m.devHits||0)*4*w;P.abroad+=(m.abroad||0)*2*w;P.ops+=opsScore(m)*w;});
  for(const k in P)P[k]=r1(P[k]);P.loyalty=S.mgr.loyalty||0;return P;}
function teamOutlook(t){const c=compOf(t);const ts=compTeams(c).map(x=>({x,pw:teamPower(x).power})).sort((a,b)=>b.pw-a.pw);const r=ts.findIndex(y=>y.x.id===t.id)+1;const n=ts.length;const plan=n>=4&&r>=n-1;return {rank:r,n,power:ts[r-1].pw,plan,goal:plan?{text:`재건 ${PLAN_FX.yrs}년 계약 · 해임 판정 3시즌 끝부터`,target:n,kind:'plan'}:goalFor(t,r,n)};}   /* v209: 예상 아래 두 칸 = 재건 계약 */
function genJobOffers(){S.jobOffers=[];const ut=userTeam();const rep=S.mgr.rep!=null?S.mgr.rep:calcRep();ensureCareer();const cand=[];const devTot=S.mgr.seasons.reduce((a,m)=>a+(m.devHits||0),0);
  const tenure=S.season-(S.mgr.career[S.mgr.career.length-1].from)+1;if(tenure<1)return;
  const former=new Set(S.mgr.career.map(c=>c.team));const lm=S.mgr.seasons[S.mgr.seasons.length-1];const nMy=compTeams(compOf(ut)).length;
  const lastGood=!lm||!!lm.ps||lm.rank<=Math.ceil(nMy/2)||(lm.expRank!=null&&lm.expRank-lm.rank>=1)||lm.goalMet===true;
  const facSum=t=>t.fac.train+t.fac.youth+t.fac.scout;const ok=(need)=>lastGood?rep>=need:rep>=need+12;
  for(const t of krTeams()){if(t.id===ut.id||former.has(t.id))continue;const need=BAL.REP_NEED[1]+(presOf(t)>=80?10:presOf(t)>=60?4:0);const unhappy=(t.lastRank||6)>=6;
    const sameTier=ut.league==='KR';if(sameTier&&!(lastGood&&(t.cash>ut.cash*1.2||facSum(t)>facSum(ut))))continue;
    if(ok(need)&&unhappy)cand.push({t,kind:'job',w:rep-need+(presOf(t)>presOf(ut)+15?8:0)});}
  for(const t of overseasTeams().filter(x=>BAL.JOB_LEAGUES.includes(x.league)&&!x.isUser&&!former.has(x.id))){const need=BAL.REP_NEED[t.league];const n=compTeams(compOf(t)).length;
    if((ok(need)||(t.league==='TW'&&devTot>=3&&rep>=40&&lastGood))&&(t.lastRank||n)>=Math.ceil(n/2))cand.push({t,kind:'job',w:rep-need+6});}
  for(const c of S.mgr.career){if(c.team===ut.id)continue;const t=S.teams[c.team];if(!t)continue;const n=compTeams(compOf(t)).length;const struggling=(t.lastRank||0)>=n-1;
    if(struggling&&rep>=30&&!cand.some(x=>x.t.id===t.id))cand.push({t,kind:'return',w:40});}
  const seen=new Set();cand.sort((a,b)=>(b.kind==='return')-(a.kind==='return')||(b.w+rnd()*8)-(a.w+rnd()*8));
  for(const c of cand){if(S.jobOffers.length>=3)break;if(seen.has(c.t.id))continue;const pr=c.kind==='return'?1:clamp(0.2+c.w/40,0.15,0.85);if(rnd()>pr)continue;seen.add(c.t.id);
    const o=teamOutlook(c.t);S.jobOffers.push({id:S.nextOfferId++,team:c.t.id,kind:c.kind,goal:o.goal,rankExp:o.rank,n:o.n,expires:2,reason:jobReason(c.t,c.kind)});}
  if(S.jobOffers.length)news(`감독 제의 ${S.jobOffers.length}건이 도착 (평판 ${rep} · ${repGrade(rep)}). 스토브리그 2주차까지 결정하기`,'sys');}
// v84 (R068): 장비 — EA 2011 「상점 → 아이템 / 관리 → 장비관리」를 참고. 구단 자금으로 사서(보관함) 선수에게 3칸까지 끼움.
// 경기 엔진이 읽는 능력(컨택·파워·선구안·주력·구위·제구·변화)에만 붙고, 한 능력에 장비 합 +3까지. 한 시즌용 — 정규 시즌이 끝나 겨울로 넘어갈 때 닳아 없어짐(겨울에 산 건 다음 시즌 끝까지)
const EQUIP={
  b_pow:{side:'B',ic:'🏏',name:'파워 배트',fx:{power:2,contact:-1},cost:25000},
  b_con:{side:'B',ic:'🏏',name:'교타 배트',fx:{contact:2,power:-1},cost:25000},
  b_bal:{side:'B',ic:'🏏',name:'밸런스 배트',fx:{contact:1,power:1},cost:30000},
  b_glv:{side:'B',ic:'🧤',name:'배팅 장갑',fx:{contact:1},cost:12000},
  b_hel:{side:'B',ic:'⛑️',name:'시야 고글 헬멧',fx:{eye:2},cost:20000},
  b_spk:{side:'B',ic:'👟',name:'경량 스파이크',fx:{speed:2},cost:18000},
  p_pow:{side:'P',ic:'🥎',name:'구위 글러브',fx:{stuff:2,control:-1},cost:25000},
  p_ctl:{side:'P',ic:'🥎',name:'제구 글러브',fx:{control:2,stuff:-1},cost:25000},
  p_brk:{side:'P',ic:'🧤',name:'그립 세트',fx:{movement:2},cost:22000},
  p_bal:{side:'P',ic:'🎽',name:'밸런스 밴드',fx:{control:1,movement:1},cost:28000},
  p_spk:{side:'P',ic:'👟',name:'투수 스파이크',fx:{stuff:1},cost:12000}};
/* v206 (R178): 장비 = 언더독 무기 — 약한 능력일수록 조금 더(×1.4) · 강한 능력은 덜(×0.6) · 한 능력 +3(55 미만 +4)
   광우: 「장비 효과를 넘 세게는 하지 마」 — 62 근처는 예전과 같음, 깎이는 쪽(−)은 그대로. 수치는 EQ_FX 한곳 */
const EQ_FX={mid:62,span:30,lo:0.6,hi:1.4,cap:3,weak:55,capWeak:4,udGap:10,udMin:69.5,udCut:2};
function eqMul(base){return clamp(1+(EQ_FX.mid-base)/EQ_FX.span,EQ_FX.lo,EQ_FX.hi);}
function eqRaw(eq,k){let b=0;for(const it of eq||[]){const E=EQUIP[it];if(E&&E.fx[k])b+=E.fx[k];}return b;}
function eqCalc(p,eq,k){const b=eqRaw(eq,k);if(!b)return 0;const base=p.attrs[k]!=null?p.attrs[k]:50;const v=b>0?b*eqMul(base):b;return r1(clamp(v,-EQ_FX.cap,base<EQ_FX.weak?EQ_FX.capWeak:EQ_FX.cap));}
function eqBonus(p,k){return eqCalc(p,p.eq,k);}
const EQ_KEYS={B:['contact','power','eye','speed'],P:['stuff','control','movement']};
// 이 장비를 끼우면 능력마다 얼마나 붙나(지금 장비에 더해서) — 상점 「가장 많이 붙는 선수」 · 장착 미리 보기와 같은 계산
function eqGain(p,key){const E=EQUIP[key];if(!E||!p)return null;const eq0=p.eq||[];if(eq0.includes(key)||eq0.length>=3||E.side!==eqSideOf(p))return null;const eq1=eq0.concat(key);const d={};let sum=0;for(const k of EQ_KEYS[E.side]){const a=eqCalc(p,eq0,k),b=eqCalc(p,eq1,k);if(a!==b){d[k]=r1(b-a);sum+=b-a;}}return {d,sum:r1(sum)};}
/* v213: 장비 추천 = 경기에 나오는 선수(주전 · 선발 · 마무리 · 셋업, 시즌 중엔 출장 타자 50% · 투수 30% 이상) — 벤치 C53(87일 중 17경기)에게 15억 배트를 권하던 것 */
function eqRole(ut,p){const id=p.id;const bp=ut.bullpen||[];if(ut.lineup.includes(id))return `주전 ${(ut.pos&&ut.pos[id])||p.pos}`;if(ut.rotation.includes(id))return '선발';if(ut.closer===id)return '마무리';if(bp.indexOf(id)>=0&&bp.indexOf(id)<2)return '필승조';
  const G=ut.rec.w+ut.rec.l+(ut.rec.t||0);const c=p.cur||{};if(S.phase==='season'&&G>=10&&(isPitcher(p)?(c.pG||0)>=G*0.3:(c.g||0)>=G*0.5))return isPitcher(p)?'불펜':'자주 출장';return null;}
/* v230 (R203): 그 선수 역할에 쓰이는 능력만 — 지명타자 · 1루수 · 포수에게 주력 장비를 권하지 않음(평가봇 v229 「지명타자 주력 +2.8」) */
function eqFits(ut,p,key){const E=EQUIP[key];if(!E||isPitcher(p))return true;if(E.fx.speed&&Object.keys(E.fx).length===1){const pos=(ut.pos&&ut.pos[p.id])||p.pos;if(['DH','1B','C'].includes(pos))return false;}return true;}
function eqBest(key,n){const ut=userTeam();const E=EQUIP[key];if(!E)return [];const ids=ut.roster.filter(id=>inEntry(ut,id));return (ids.length?ids:ut.roster).map(id=>P_(id)).filter(p=>p&&!p.inj&&eqSideOf(p)===E.side&&eqRole(ut,p)&&eqFits(ut,p,key)).map(p=>({p,g:eqGain(p,key)})).filter(x=>x.g&&x.g.sum>0)
  .sort((a,b)=>b.g.sum-a.g.sum||calcOvr(a.p)-calcOvr(b.p)).slice(0,n||3);}
function eqBuyOn(key,pid){const e=eqBuy(key);if(e)return e;const e2=eqOn(pid,key);return e2;}
function eqState(){S.eqInv=S.eqInv||{};return S.eqInv;}
function eqSideOf(p){return isPitcher(p)?'P':'B';}
function eqBuy(key){const E=EQUIP[key];if(!E)return '없는 장비';const ut=userTeam();if(ut.cash<E.cost)return `자금 부족 (필요 ${money(E.cost)})`;ut.cash-=E.cost;ut.fin.other=(ut.fin.other||0)+E.cost;const I=eqState();I[key]=(I[key]||0)+1;return null;}
function eqOn(pid,key){const p=P_(pid);const E=EQUIP[key];const ut=userTeam();if(!p||p.teamId!==ut.id)return '우리 선수에게만 끼울 수 있음';if(!E)return '없는 장비';if(E.side!==eqSideOf(p))return E.side==='P'?'투수 장비':'타자 장비';
  p.eq=p.eq||[];if(p.eq.length>=3)return '장비 칸 3개가 모두 참 — 하나를 빼고 끼우기';if(p.eq.includes(key))return '같은 장비는 하나만 끼울 수 있음';const I=eqState();if(!(I[key]>0))return '보관함에 없음 — 상점에서 사기';I[key]--;p.eq.push(key);try{actAdd(p,'eq',{item:key});}catch(e){}return null;}
function eqOff(pid,i){const p=P_(pid);if(!p||!p.eq||!p.eq[i])return '빈 칸';const key=p.eq.splice(i,1)[0];const I=eqState();I[key]=(I[key]||0)+1;if(!p.eq.length)delete p.eq;return null;}
// 우리 구단을 떠난 선수의 장비는 보관함으로 돌아옴 · 시즌이 끝나면 모두 닳음
function eqSweep(){const ut=userTeam();const I=eqState();for(const id in S.players){const p=S.players[id];if(p.eq&&p.teamId!==ut.id){for(const k of p.eq)I[k]=(I[k]||0)+1;delete p.eq;}}}
function eqWear(){let n=0;for(const id in S.players){const p=S.players[id];if(p.eq){n+=p.eq.length;delete p.eq;}}const I=eqState();for(const k in I){n+=I[k];}S.eqInv={};if(n)news(`[장비] 시즌이 끝나 장비 ${n}개가 닳았음 — 겨울에 새로 갖추기`,'sys');}
// v82: 감독 구인 게시판 — 한국·일본·대만·미국에서 이번 시즌 감독을 구하는 구단 (지난 시즌 하위권은 40%, 나머지는 10%가 감독 교체). 같은 시즌 안에서는 목록이 바뀌지 않음
const JOB_BOARD_LG=['KR','JP','TW','US'];
function repNeedOf(t){if(t.league==='KR')return BAL.REP_NEED[1]+(presOf(t)>=80?10:presOf(t)>=60?4:0);return BAL.REP_NEED[t.league]!=null?BAL.REP_NEED[t.league]:72;}
// ---------- v118 (R100): 감독 — AI 구단 감독(이름·부임·성향) · 성적 부진 해임 · 은퇴 선수의 코치·감독 전향 ----------
const BOSS_STYLE=['공격 야구','지키는 야구','육성 중시','데이터 야구','뚝심 야구','기동력 야구'];
const BOSS_SN=['김','이','박','최','정','강','조','윤','장','임','한','오','서','신','권','황','안','송','류','홍'];
function hsh(a,b){return (((S.seed|0)^(a*7919+b*104729))*2654435761>>>0);}   // 게임 난수를 쓰지 않는 고정 해시 (경기 결과 흐름을 건드리지 않음)
function bossGen(t,salt){const h=hsh(t.id+17,(salt||0)+3),h2=hsh(t.id+29,(salt||0)+11);const lg=t.league;
  const name=lg==='JP'?JS[h%JS.length]+' '+JG[h2%JG.length]:lg==='TW'?TWS[h%TWS.length]+' '+TWG[h2%TWG.length]:lg==='KR'?BOSS_SN[h%BOSS_SN.length]+KG[h2%KG.length]:(lg==='MX'||lg==='CB')?ESF[h%ESF.length]+' '+ESL[h2%ESL.length]:UF[h%UF.length]+' '+UL[h2%UL.length];
  return {name,age:44+h%20,since:S.season,style:BOSS_STYLE[h2%BOSS_STYLE.length],bad:0,ex:null};}
function bossOf(t){if(!t||t.isUser)return null;if(!t.boss){t.boss=bossGen(t,0);t.boss.since=S.season-(hsh(t.id,5)%4);}return t.boss;}
function bossInfo(tid){const t=S.teams[tid];const b=bossOf(t);if(!b)return null;return {name:b.name,age:b.age+Math.max(0,S.season-Math.max(1,b.since)),year:Math.max(1,S.season-b.since+1),style:b.style,ex:b.ex||null};}
// 은퇴 선수 명단: 코치 후보·AI 감독으로 다시 등장 (한국 선수, 주전급이었거나 내가 지도한 선수)
function exPoolAdd(p,t,s){if(!p||(p.nat||'KR')!=='KR')return;if(!(p.userLink||p.exUser||calcOvr(p)>=58||(p.hist||[]).length>=8))return;const lh=(p.hist||[]).slice(-1)[0];const tn=t?t.name:(lh&&S.teams[lh.team]?S.teams[lh.team].name:'');
  S.exPool=S.exPool||[];S.exPool.push({name:p.name,pos:p.pos,age:p.age,team:tn,s,link:!!(p.userLink||p.exUser),used:0});if(S.exPool.length>60)S.exPool.shift();}
function bossSeasonEnd(s){const myLg=userTeam().league;for(const t of Object.values(S.teams)){if(t.isUser||!JOB_BOARD_LG.includes(t.league))continue;const b=bossOf(t);const n=compTeams(compOf(t)).length;const lr=t.lastRank||0;if(!lr)continue;b.bad=lr>Math.ceil(n/2)?(b.bad||0)+1:0;
    const h=hsh(t.id+41,s)%100;if(!((b.bad>=2&&lr>=n-1)||(b.bad>=3&&h<60)||(s-b.since>=6&&h<12)))continue;const nb=bossGen(t,s);
    const pool=(S.exPool||[]).filter(x=>!x.used&&s-x.s>=1&&x.age+(s-x.s)>=36);if(t.league==='KR'&&pool.length&&h%2===0){const x=pool[h%pool.length];x.used=2;nb.name=x.name;nb.age=x.age+(s-x.s);nb.ex={pos:x.pos,team:x.team,link:x.link};}
    nb.since=s+1;t.boss=nb;if(t.league===myLg)news(`[감독] ${t.name}, ${b.name} 감독과 결별 (${lr}위) → ${nb.name} 감독 선임${nb.ex?` · 선수 출신 (前 ${nb.ex.team} ${POS_KO[nb.ex.pos]||nb.ex.pos})${nb.ex.link?' · 옛 제자':''}`:''}`,'league');}}
// 유저 감독 해임: 같은 구단에서 2년 연속 「목표 미달 + 최하위 2팀」 또는 3년 연속 「목표 미달 + 하위권」. 그 전 해에 구단주가 경고한다
function sackCheck(s){if(!S.mgr)return;const ms=S.mgr.seasons||[];const ut=userTeam();let mine=[];for(let i=ms.length-1;i>=0&&ms[i].team===ut.id;i--)mine.unshift(ms[i]);const n=compTeams(compOf(ut)).length;const half=Math.ceil(n/2);
  const bot=m=>m.goalMet===false&&m.rank>=n-1,low=m=>m.goalMet===false&&m.rank>half;S.mgr.warn=null;let why=null;
  const P=planOf(ut);if(P){const y=planYear(P,s);if(y>=1&&y<P.yrs)return;   /* v209 (R182): 재건 1 ~ 2년차는 해임 · 경고 없음 */
    if(y===P.yrs){const last=mine[mine.length-1];if(last&&bot(last)){if((P.ext||0)<PLAN_FX.ext){P.ext=(P.ext||0)+1;P.yrs++;S.mgr.warn={s,text:`재건 1년 연장 · ${yr(s+1)} 목표 미달 + 하위권이면 해임`};news(`[구단주] 재건 ${P.yrs-1}년 끝 · 목표 미달 · ${last.rank}위 · 1년 연장(마지막 기회)`,'sys');return;}why=`재건 ${P.yrs}년 끝 · 목표 미달 · ${last.rank}위`;}}mine=mine.filter(m=>m.s>=P.s0+P.yrs-1);}   /* v215: 해임 전 한 번 「경고 + 1년」 */
  const l2=mine.slice(-2),l3=mine.slice(-3);
  if(why);else if(l2.length>=2&&l2.every(bot))why=`2년 연속 목표 미달 · ${l2.map(m=>m.rank+'위').join(' → ')}`;else if(l3.length>=3&&l3.every(low))why=`3년 연속 목표 미달 · ${l3.map(m=>m.rank+'위').join(' → ')}`;
  if(!why){const last=mine[mine.length-1];if(last&&(bot(last)||(l2.length>=2&&l2.every(low)))){S.mgr.warn={s,text:'내년에도 하위권에 목표를 놓치면 해임'};news('[구단주] 내년도 하위권 → 감독 교체 검토','sys');}return;}
  const cand=Object.values(S.teams).filter(t=>!t.isUser&&JOB_BOARD_LG.includes(t.league)&&t.lastRank).sort((a,b)=>(b.lastRank/compTeams(compOf(b)).length)-(a.lastRank/compTeams(compOf(a)).length));
  const pickT=[...cand.filter(t=>t.league==='KR').slice(0,2),...cand.filter(t=>t.league==='TW').slice(0,1)];if(pickT.length<2)pickT.push(...cand.filter(t=>!pickT.includes(t)).slice(0,2-pickT.length));
  S.jobOffers=[];for(const t of pickT){const o=teamOutlook(t);S.jobOffers.push({id:S.nextOfferId++,team:t.id,kind:'sack',goal:o.goal,rankExp:o.rank,n:o.n,expires:2,reason:'감독 자리가 비어 재기의 기회를 제안함'});}
  S.mgr.sacked={s,why,from:ut.name,team:ut.id,done:false};ut.rep=clamp((ut.rep||50)-2,5,100);news(`[해임] ${ut.name} 구단이 감독 계약을 해지 — ${why}. 새 구단을 골라야 함`,'sys');}
function sackPending(){const k=S.mgr&&S.mgr.sacked;return !!(k&&!k.done&&k.s===S.season&&S.phase==='offseason'&&userTeam().id===k.team);}
function sackAuto(){if(!sackPending())return;const o=(S.jobOffers||[]).find(x=>x.kind==='sack');if(o)moveManager(o.id);else S.mgr.sacked.done=true;}
function jobBoard(){const rep=S.mgr?(S.mgr.rep!=null?S.mgr.rep:calcRep()):25;const out=[];const former=new Set(((S.mgr&&S.mgr.career)||[]).map(c=>c.team));
  for(const t of Object.values(S.teams)){if(!JOB_BOARD_LG.includes(t.league)||t.isUser)continue;const n=compTeams(compOf(t)).length;const lr=t.lastRank||null;const h=(((S.seed|0)^(S.season*7919+t.id*104729))*2654435761>>>0)%100;const bottom=lr?lr>Math.ceil(n/2):false;if(!(bottom?h<40:h<10))continue;
    const need=repNeedOf(t);out.push({t,need,ok:rep>=need,rank:lr,n,former:former.has(t.id),why:bottom?`지난 시즌 ${lr}위 — 감독 교체`:'감독 계약 만료',applied:(S.jobApplied||{})[t.id]===S.season,offered:(S.jobOffers||[]).some(o=>o.team===t.id)});}
  return {rep,grade:repGrade(rep),list:out.sort((a,b)=>(b.ok-a.ok)||(a.t.league==='KR'?0:1)-(b.t.league==='KR'?0:1)||a.need-b.need)};}
function applyJob(tid){if(S.phase!=='offseason')return '지원은 스토브리그에만 할 수 있음';if(S.week>2)return '감독 이동은 스토브리그 2주차까지';const b=jobBoard();const x=b.list.find(y=>y.t.id===tid);if(!x)return '감독을 구하는 구단이 아님';
  S.jobApplied=S.jobApplied||{};if(x.offered)return '이미 제의를 받은 구단';if(S.jobApplied[tid]===S.season)return '이번 겨울엔 이미 지원';S.jobApplied[tid]=S.season;
  if(!x.ok)return `${x.t.name}: 평판이 부족해 서류에서 떨어짐 (필요 ${x.need} · 지금 ${b.rep})`;
  const o=teamOutlook(x.t);S.jobOffers=S.jobOffers||[];S.jobOffers.push({id:S.nextOfferId++,team:tid,kind:'job',goal:o.goal,rankExp:o.rank,n:o.n,expires:2,reason:'지원서를 보고 연락 — '+jobReason(x.t,'job')});news(`${x.t.name}에 감독 지원 → 면접 뒤 제의가 옴 (2주차까지 결정)`,'sys');return null;}
// 감독 제의 이유: 내 강점(평판 구성) × 그 구단의 사정
function jobReason(t,kind){if(kind==='return')return '친정 구단이 어려움에 빠져 당신의 복귀를 요청함';const P=repParts();const top=Object.entries({dev:P.dev,perf:P.perf,ops:P.ops,abroad:P.abroad}).sort((a,b)=>b[1]-a[1])[0][0];
  const ps=t.roster.map(P_).filter(Boolean);const age=ps.reduce((a,p)=>a+p.age,0)/Math.max(1,ps.length);const n=compTeams(compOf(t)).length;
  const sit=age>=28.5?'세대교체 중인':(t.lastRank||0)>=n-1?'재건이 필요한':t.cash>payroll(t)*3?'투자 여력이 있는':'도약을 노리는';
  const me={dev:'유망주를 주전으로 키워 낸 당신을',perf:'성적을 내는 당신을',ops:'적자 없이 팀을 강하게 만든 당신을',abroad:'선수를 해외로 보낸 안목을 가진 당신을'}[top];
  return `${me} ${sit} ${t.name}${t.league!=='KR'?'('+BAL.LEAGUES[t.league].short+')':''}${josa(t.name,'이','가').slice(-1)} 원함`;}
function declineJob(id){const o=(S.jobOffers||[]).find(x=>x.id===id);if(!o||o.kind==='sack')return;S.jobOffers=S.jobOffers.filter(x=>x!==o);const t=S.teams[o.team];
  S.mgr.loyalty=Math.min(5,(S.mgr.loyalty||0)+1);const ut=userTeam();ut.rep=clamp(ut.rep+1,5,100);news(`${t.name}의 제의를 거절하고 ${ut.name}에 남기로 함 · 팬들이 환영함`,'sys');}
function moveManager(id){const o=(S.jobOffers||[]).find(x=>x.id===id);if(!o)return '유효한 제의가 아님';if(S.phase!=='offseason')return '이직은 스토브리그 중에만 할 수 있음';
  const old=userTeam();const nt=S.teams[o.team];if(!nt||nt.isUser)return '대상 구단을 찾을 수 없음';
  if(S.dispatch&&S.dispatch.phase==='open')for(const x of [...S.dispatch.list])cancelDispatch(x.pid);
  for(const pid of [...S.pendingFA]){const p=P_(pid);if(!p||p.teamId!==old.id)continue;if(rnd()<0.6&&p.age<35)p.contract={salary:Math.round(salaryFor(p)*(0.95+rnd()*0.2)/10)*10,years:ri(1,3)};else{removeFromTeam(old,p);S.fa.push(pid);faMark(p,old);p.transfers.push({s:S.season,from:old.name,to:'FA',fee:0,kind:'계약 만료'});}}
  S.pendingFA=[];S.market.listed=[];S.market.offers=[];S.market.negs=[];S.market.scoutResults=null;
  for(const pid of old.roster.concat(old.dev)){const p=P_(pid);if(!p)continue;p.coached=true;p.exUser=true;p.promise=null;}
  old.isUser=false;old.boss=bossGen(old,S.season+500);old.boss.since=S.season+1;nt.boss=null;if(S.mgr.sacked&&!S.mgr.sacked.done)S.mgr.sacked.done=true;old.locks={};old.lineupMode='win';autoLineup(old);for(const c of old.staff||[])if(c.years<=0){c.years=1;c.expiring=false;}if(!nt.staff)nt.staff=starterStaff(nt);
  const last=S.mgr.career[S.mgr.career.length-1];if(last&&last.team===old.id)last.to=S.season;
  nt.isUser=true;S.userTeamId=nt.id;nt.locks={};nt.dev=nt.dev||[];nt.loan=nt.loan||0;nt.fin=Object.assign(newFin(),nt.fin||{});
  if(nt.league!=='KR'){const e=econ(nt);nt.cash=Math.min(nt.cash,e.sponsor*1.5);}
  const reun=[];for(const pid of nt.roster.concat(nt.dev)){const p=P_(pid);if(!p)continue;if(p.coached)reun.push(p.name);p.userLink=true;p.exUser=false;p.base=JSON.parse(JSON.stringify(p.attrs));p.snap=snapOf(p);p.valHist=p.valHist||[];p.valHist.push([S.season,calcValue(p)]);if(p.age<=23&&p.devStart==null)p.devStart=r1(calcOvr(p));if(p.scout.conf<0.45)p.scout=makeScout(p,0.45);}
  for(const id of S.youth)if(P_(id)&&P_(id).teamId==null)delete S.players[id];S.youth=[];const yn=2+nt.fac.youth;for(let i=0;i<yn;i++){const need=needOf(nt);const p=genPlayer({pos:(need.length&&rnd()<0.6)?pick(need):pick(ROSTER_TEMPLATE),age:ri(17,20),lvl:BAL.LEVEL_OVR.ROOKIE+nt.fac.youth*1.2+rookOff(nt.league),potBoost:nt.fac.youth*2.5,conf:0.4,nat:nt.league==='KR'?'KR':nt.league});p.youth=true;registerPlayer(p);S.youth.push(p.id);}
  if(nt.league!=='KR'){userFarmFill(nt);lgRosterParity();}   /* v198 (R170): 해외 구단으로 옮기면 새 게임처럼 그 리그 선수단 수까지 채움(대만 24명 · 2군 없음으로 부임하던 것) */
  autoLineup(nt);S.mgr.career.push({team:nt.id,name:nt.name,comp:compOf(nt),from:S.season+1,to:null});S.jobOffers=[];S.budget=null;   /* v198 (R170): 예산은 새 구단 기준으로 다시 짬 */
  if(S.dispatch&&S.dispatch.phase==='open'){S.dispatch.list=[];createDispatchFor(nt);}
  news(`${josa(old.name,'을','를')} 떠나 ${nt.name}(${compName(compOf(nt))}) 감독으로 취임`,'sys');if(reun.length)news(`옛 제자와 재회: ${reun.join(', ')}`,'alumni');
  return null;}
function formerClubReport(s,rec){if(!S.mgr||!S.mgr.career)return;const ut=userTeam();const seen=new Set();for(const c of S.mgr.career){if(c.team===ut.id||seen.has(c.team))continue;seen.add(c.team);const t=S.teams[c.team];if(!t)continue;
  const k=rec.post?postReach(rec.post)[t.id]:null;
  news(`[친정] ${t.name}: ${yr(s)}시즌 ${compName(compOf(t))} ${t.lastRank||'-'}위${k?' — '+postTx(k,t.league):''}`,'alumni');}}
// ---------- 시즌 종료 / 스토브리그 / 새 시즌 ----------
function endSeason(){
  const s=S.season;const ut=userTeam();skSeasonTick(s);const rec={s,tables:{},user:null};
  const preKey={};for(const t of krTeams())preKey[t.id]='KR1';S.lgCtx=S.lgCtx||{};{const all=lgCtxAll(true),keep={};const pl0=playLg();for(const k in all)if(k.startsWith('KR')||k===pl0){const {n,...rest}=all[k];keep[k]=rest;}S.lgCtx[s]=keep;}for(const k in S.lgCtx)if(+k<s-10)delete S.lgCtx[k];
  // 정규 시즌 순위(포스트시즌 경기는 넣지 않음)대로 배당금·명성. 승강제 없음
  const tables={1:standings(1)};const NK=tables[1].length;
  tables[1].forEach((t,i)=>{t.lastRank=i+1;const dv=BAL.DIVIDEND[1][i]||BAL.DIVIDEND[1][BAL.DIVIDEND[1].length-1];t.cash+=dv;t.fin.dividend+=dv;t.rep=clamp(t.rep+(i<3?3:i>=NK-3?-3:0),5,100);if(!t.isUser){const cap=Math.max(BAL.AI_CASH_CAP[1],payroll(t)*1.5)*wfx(t,'cap');if(t.cash>cap)t.cash=Math.round(cap+(t.cash-cap)*0.3);if(t.cash<LONG_FX.aiFloor)t.cash=LONG_FX.aiFloor;   /* v172: 모기업 지원 — AI 구단 자금이 바닥(30억) 아래로 내려가지 않게 */}});
  rec.tables[1]=tables[1].map((t,i)=>({id:t.id,name:t.name,w:t.rec.w,l:t.rec.l,rank:i+1}));
  try{const u0=userTeam();const st0=standings(compOf(u0));const a0=st0[0],b0=st0[1];S.dom=a0&&b0&&a0.id===u0.id?{s:S.season,gap:((a0.rec.w-b0.rec.w)+(b0.rec.l-a0.rec.l))/2,wp:Math.round(a0.rec.w/Math.max(1,a0.rec.w+a0.rec.l)*1000)/1000}:null;}catch(e){}   /* v202 (R174): 우리 독주 기록 → 겨울 견제 */
  const pl=playLg();let plRows=null;if(pl){plRows=[];for(const c of leagueComps(pl)){const st=standings(c);st.forEach((t,i)=>{t.lastRank=i+1;if(!t.isUser&&activeT(t)){const k=LG_ECON[t.league]||1;const cap=Math.max(BAL.AI_CASH_CAP[1]*k,payroll(t)*1.5)*wfx(t,'cap');if(t.cash>cap)t.cash=Math.round(cap+(t.cash-cap)*0.3);if(t.cash<LONG_FX.aiFloor*k)t.cash=Math.round(LONG_FX.aiFloor*k);}   /* v190 (R162) */plRows.push({id:t.id,name:t.name,w:t.rec.w,l:t.rec.l,rank:i+1,sub:t.sub});});}
    const n=compTeams(compOf(ut)).length;const dv=econ(ut).dividend[ut.lastRank-1]||0;ut.cash+=dv;ut.fin.dividend+=dv;ut.rep=clamp(ut.rep+(ut.lastRank<=2?2:ut.lastRank>=n-1?-2:0),5,100);rec.tables[pl]=plRows;}
  capSettle();   // v101: 경쟁균형세 정산
  rec.user={div:compOf(ut),rank:ut.lastRank,w:ut.rec.w,l:ut.rec.l,cash:ut.cash,fin:{...ut.fin}};
  try{scenJudge(rec);}catch(e){console.error(e);}   // v102
  // 포스트시즌 결과: 단계별 배당금, 한국시리즈 우승은 챔피언(우승 기록·명성·위상)
  rec.post=postRecord();S.post=null;
  if(S.lpost&&S.lpost.s===s){const P=S.lpost;rec.lpost={lg:P.lg,rounds:P.rounds.map(R=>({name:R.name,ser:R.ser.map(c=>({k:c.k,name:c.name,hi:c.hi,lo:c.lo,w:c.w.slice(),winner:c.winner,loser:c.loser}))})),champ:P.champ,runner:P.runner};
    const ch=S.teams[P.champ];if(ch){ch.champ=(ch.champ||[]).concat(s);ch.rep=clamp(ch.rep+5,5,100);}const rr=S.teams[P.runner];if(rr)rr.rep=clamp(rr.rep+3,5,100);
    const reach=lpostReach(P,ut.id);rec.user_lpost=reach;
    {const f=LG_ECON[P.lg]||1;const K={};P.rounds.forEach((R,ri)=>R.ser.forEach(c=>{if(c.loser!=null)K[c.loser]=lpostKey(P,ri);}));if(P.champ!=null)K[P.champ]='champ';
      for(const id in K){const T=S.teams[id];if(!T)continue;const pz=Math.round((BAL.POST_PRIZE[K[id]==='ks'?'runner':K[id]]||0)*f);T.cash+=pz;T.fin.dividend+=pz;}}
    S.lpost=null;}
  if(rec.post){const R=postReach(rec.post);for(const id in R){const T=S.teams[id];if(!T)continue;const k=R[id];const pz=BAL.POST_PRIZE[k==='ks'?'runner':k]||0;T.cash+=pz;T.fin.dividend+=pz;T.rep=clamp(T.rep+(k==='champ'?5:k==='ks'?3:1),5,100);
      if(k==='champ'){T.champ=(T.champ||[]).concat(s);news(`${T.name}, ${yr(s)}시즌 한국시리즈 우승 (배당금 ${money(pz)})`,'league');}}}
  const presCh=presSeasonEnd(s,tables,rec);
  // 유저 시즌 결산
  const ups=ut.roster.map(P_);const bb=ups.filter(p=>!isPitcher(p)&&p.cur.pa>=40*gf()).sort((a,b)=>ops_(b.cur)-ops_(a.cur))[0];const bp=ups.filter(p=>isPitcher(p)&&p.cur.pOuts>=30*gf()).sort((a,b)=>(a.cur.pER/a.cur.pOuts)-(b.cur.pER/b.cur.pOuts))[0];
  S.lastSummary={s,div:rec.user.div,rank:ut.lastRank,w:ut.rec.w,l:ut.rec.l,bestBat:bb?`${bb.name} 타율 ${(bb.cur.h/Math.max(1,bb.cur.ab)).toFixed(3).replace(/^0/,'')} ${bb.cur.hr}홈런`:'-',bestPit:bp?`${bp.name} ${bp.cur.pW}승 ERA ${(bp.cur.pER*27/bp.cur.pOuts).toFixed(2)}`:'-',ps:rec.post?postReach(rec.post)[ut.id]||null:null,fin:{...ut.fin}};ownerGrantSettle(ut);
  if(S.lastSummary)S.lastSummary.pres=presCh[ut.id]||null;
  if(S.lastSummary)S.lastSummary.post=S.lastSummary.ps?postTx(S.lastSummary.ps,ut.league):(ut.league==='KR'?'가을야구 진출 실패':null);
  if(S.lastSummary&&rec.lpost){const P=rec.lpost;const L=S.lastSummary;L.post=lpostText(P,ut.id);L.champ=P.champ===ut.id;let k=null;if(P.champ===ut.id)k='champ';else P.rounds.forEach((R,ri)=>R.ser.forEach(c=>{if(c.loser===ut.id)k=lpostKey(P,ri);}));L.ps=k;}
  if(S.lastSummary&&!rec.lpost&&ut.league==='KR')S.lastSummary.champ=S.lastSummary.ps==='champ';
  sponSettle(s,rec);
  seasonAwards(s,preKey);
  S.history.push(rec);
  // 부상은 겨울 재활로 모두 회복
  {let n=0;const back=[];const ut0=userTeam();for(const pid in S.players){const p=S.players[pid];if(p.inj){const I=p.inj;delete p.inj;if(p.teamId===S.userTeamId){n++;try{const r=injReturn(p,ut0,I);if(r)back.push(`${p.name} ${r.replace(/\s*\(.*\)$/,'')}`);}catch(e){}}}}if(n)news(`부상 선수 ${n}명이 겨울 재활로 회복${back.length?` · ${back.slice(0,3).join(' · ')}`:''}`,'injury');}   /* v236 (R209): 시즌 끝에 다친 선수는 회복하면 원래 자리로(에이스가 2군에 남아 다음 시즌을 2군에서 시작하던 것 — 평가봇 v235 3년차 끝 저장 2판) */
  // 선수 시즌 기록 보존
  for(const pid in S.players){const p=S.players[pid];if(p.retired)continue;const t=p.teamId!=null?S.teams[p.teamId]:null;if(t&&t.league!=='KR'&&t.league!==pl)continue;
    if(p.cur.g>0||p.cur.pG>0||p.ps){const h={s,team:t?t.id:null,tn:t?t.name:'FA',lg:t?(preKey[t.id]||leagueKey(t)):'FA',st:p.cur,ovr:Math.round(calcOvr(p)),sal:salTag(p)};if(t)addCar(p,p.cur,t.name);if(p.ps){h.ps={};for(const k in p.ps)if(p.ps[k])h.ps[k]=p.ps[k];}p.hist.push(h);}delete p.ps;while(p.hist.length>histCap(p))p.hist.shift();p.cur=newStat();p.fatigue=0;
    if(p.userLink){p.valHist.push([s,calcValue(p)]);if(p.valHist.length>12)p.valHist.shift();}}
  overseasSeasonSummary(false,pl,plRows);
  asiaSeries(s,rec);
  alumniReport(s);
  formerClubReport(s,rec);
  mgrEnd(s,rec);
  S.lastRecap=buildRecap(s,rec);try{S.lastRecap.money=moneyRecap(s);}catch(e){}try{S.lastRecap.acts=actResults().map(x=>({pid:x.p.id,name:x.p.name,k:x.k,head:x.head,line:x.line}));}catch(e){}   /* v202 (R174): 결산 「직접 한 일」 — 내가 한 영입 · 콜업 · 배치 · 훈련의 실제 결과 */
  returnLoans(s);reserveSeasonEnd(s);
  try{lrSeasonEnd(s);}catch(e){console.error(e);}   /* v155 (R126): 서비스 시즌 · 사치세 */
  for(const id in S.players){const p=S.players[id];if(p.coachPlan&&!p.retired)try{coachJoin(p);}catch(e){console.error(e);}}   /* v155: 코치 제의를 받아들인 선수 */
  // 나이/은퇴
  const retired=[];
  for(const pid in S.players){const p=S.players[pid];if(p.retired)continue;p.age++;
    const ovr=calcOvr(p);let pr=p.age>=40?1:p.age>=34?((p.age-33)*0.1+(ovr<48?0.3:0))*(ovr>=68?0.5:1):0;   /* v118 (R100): 은퇴를 늦춤 (33세 13% · 38세 전원 → 34세 10% · 40세 전원, 주전급은 절반) — 32세 이상이 44명에서 20명으로 줄던 것 */if(p.teamId==null&&!p.scouted&&p.age>=30)pr+=0.3;
    if(rnd()<pr){const t=p.teamId!=null?S.teams[p.teamId]:null;if(!t||t.league==='KR')exPoolAdd(p,t,s);if(t)removeFromTeam(t,p);S.fa=S.fa.filter(x=>x!==p.id);S.pendingFA=S.pendingFA.filter(x=>x!==p.id);p.retired=true;p.retiredSeason=s;
      if(p.userLink){retired.push(p.name);news(`${p.name} 은퇴 (${p.age}세)`,'contract');alumniRetire(p);hofRetire(p,s);try{frRetire(p,s);}catch(e){}}else if(!hofRetire(p,s))delete S.players[pid];}}
  // 계약 갱신
  for(const t of [...new Set(liveTeams().concat(lrAI()))]){for(const pid of [...t.roster,...t.dev]){const p=P_(pid);if(!p.contract)continue;p.contract.years--;clauseRaiseTick(p);if(t.league==='KR'&&p.contract.years>0&&p.contract.salary<minSal(S.season+1))p.contract.salary=minSal(S.season+1);   /* v101: 최저 연봉 (2027년 3,300만) */
      if(p.contract.years<=0){if(BAL.LR[t.league]&&!faElig(p,t.league)){resvAdd(t,p,s);continue;}   /* v155: FA 자격 전 = 보류 (연봉 재계약 · 미국은 구단 결정 / 연봉 조정) */
        if(!t.isUser&&BAL.LR[t.league]&&!isFgnIn(p,t.league))faUse(p,t.league);
        if(t.isUser){S.pendingFA.push(pid);news(`${p.name} 계약 만료 — 스토브리그 2주차까지 우선 협상 가능`,'contract');}
        else if(t.league==='KR'&&isFgn(p)&&usReturn(p,t,s)){}   /* v162 (R133): 한국을 휩쓴 외국인은 메이저 구단이 다시 데려감 */
        else if(t.league==='KR'&&isFgn(p)){if(p.age<35&&calcOvr(p)>=levelOf(t)-1&&rnd()<0.8){p.contract={salary:asiaOk(p)?Math.min(BAL.FGN.asiaCap,p.contract.salary+1000):Math.min(BAL.FGN.renewMax,Math.round(Math.max(p.contract.salary,salaryFor(p)*BAL.FGN.genMul)/100)*100),years:1};}else if(!homeReturn(p,t,s)){removeFromTeam(t,p);S.fa.push(pid);p.transfers.push({s,from:t.name,to:'FA',fee:0,kind:'외국인 재계약 포기'});}}
        else{const ns=Math.max(minSal(S.season+1),Math.round(salaryFor(p)*(0.9+rnd()*0.3)/10)*10);if(rnd()<(calcOvr(p)>=levelOf(t)+6?0.9:calcOvr(p)>=levelOf(t)?0.8:0.75)&&(p.age<35||(p.age<38&&calcOvr(p)>=levelOf(t)-2))&&(calcOvr(p)>=levelOf(t)-10||(t.league==='KR'&&p.age<=30&&calcOvr(p)>=levelOf(t)-15))){
            // v118 (R100): 샐러리캡에 걸리면 내보내던 것 → 캡 여유에 맞춰 깎아서(평소 연봉의 60%까지) 재계약, 그것도 안 되면 FA
            let sal=ns;if(t.league==='KR'&&capBlock(t,p.id,ns)&&calcOvr(p)<levelOf(t)+4){const room=capLimit(S.season+1)-capUse(t,{all:1,pid:p.id});sal=Math.floor(Math.min(ns,room)/10)*10;if(sal<Math.max(minSal(S.season+1),salaryFor(p)*0.6))sal=0;}
            const tst=sal>0&&!t.isUser&&p.fr&&p.fr.team===t.id&&calcOvr(p)>=levelOf(t)+FA_PREF.star&&idHash(p.id,s,85)<FA_LOYAL.test;   /* v251 (R224): 상대 구단 프랜차이즈 스타도 시장에 나옴(원소속 충성 vs 다른 구단 거액) — 난수 ri는 그대로 씀 */
            if(sal>0&&!tst)p.contract={salary:sal,years:ri(1,3)};else{if(tst)ri(1,3);removeFromTeam(t,p);S.fa.push(pid);faMark(p,t);p.transfers.push({s,from:t.name,to:'FA',fee:0,kind:tst?'FA 선언':'계약 만료'});if(tst&&t.league===userTeam().league)news(`[FA] ${josa(p.name,'이','가')} FA 선언 · ${t.name} 프랜차이즈 ${faOrgSeasons(p,t.id)}시즌`,'contract');}}
          else{removeFromTeam(t,p);S.fa.push(pid);faMark(p,t);p.transfers.push({s,from:t.name,to:'FA',fee:0,kind:'계약 만료'});}}}}}
  // 해외 소속 유저 연계 선수 계약
  for(const t of overseasTeams()){if(t.isUser||t.league===playLg())continue;for(const pid of [...t.roster]){const p=P_(pid);if(!p.contract||!p.userLink)continue;p.contract.years--;
      if(p.contract.years<=0){if(rnd()<0.6&&p.age<34){p.contract={salary:p.contract.salary,years:ri(1,3)};news(`[해외] ${p.name} · ${t.name} 재계약`,'overseas');}
        else{removeFromTeam(t,p);if(p.age<=36){S.fa.push(pid);p.homecoming=S.userTeamId;faMark(p,t);p.transfers.push({s,from:t.name,to:'FA',fee:0,kind:'계약 만료'});news(`${josa(p.name,'이','가')} ${josa(t.name,'과','와')} 계약 만료 · 친정 복귀를 희망하며 FA로 나옴`,'overseas');}else{p.retired=true;p.retiredSeason=s;hofRetire(p,s);}}}}
    for(const pid of [...t.roster]){const p=P_(pid);if(p.age>=37||(p.age>=34&&rnd()<0.25)||osCut(p,t)){removeFromTeam(t,p);if(p.userLink){p.retired=true;p.retiredSeason=s;news(`[출신] ${p.name} ${t.name}에서 은퇴 (${p.age}세)`,'alumni');alumniRetire(p);hofRetire(p,s);}else if(!hofRetire(p,s))delete S.players[pid];}}}
  // 유소년/신인
  for(const t of krTeams()){if(t.isUser)continue;for(let i=0;i<1;i++){const need=needOf(t);const p=genPlayer({pos:need.length?pick(need):pick(ROSTER_TEMPLATE),age:ri(18,21),lvl:BAL.LEVEL_OVR.ROOKIE+5,potBoost:t.fac.youth*1.5});registerPlayer(p);addToTeam(p,t,{salary:BAL.SALARY_MIN,years:3});}}
  for(const id of S.youth)if(P_(id)&&P_(id).teamId==null)delete S.players[id];S.youth=[];
  staffSeasonEnd();const sfx=staffFx(ut);
  const yn=2+ut.fac.youth;for(let i=0;i<yn;i++){const need=needOf(ut);const p=genPlayer({pos:(need.length&&rnd()<0.6)?pick(need):pick(ROSTER_TEMPLATE),age:ri(17,20),lvl:BAL.LEVEL_OVR.ROOKIE+ut.fac.youth*1.2+rookOff(ut.league),potBoost:ut.fac.youth*2.5+Math.max(0,sfx.P.scout-0.4)*0.6,conf:clamp(0.35+ut.fac.youth*0.05+sfx.conf,0.1,0.8)});p.youth=true;registerPlayer(p);S.youth.push(p.id);}
  try{acadIntake(ut);}catch(e){}   /* v173 (R144): 해외 아카데미 유망주 */
  const _la={};for(const t of overseasTeams()){if(t.isUser)continue;const RS=BAL.LEAGUES[t.league].roster;while(t.roster.length<RS){const need=needOf(t);const p=genPlayer({pos:need.length?need[0]:pick(ROSTER_TEMPLATE),age:ri(19,26),lvl:levelOf(t)-4+(_la[t.league]!=null?_la[t.league]:(_la[t.league]=lgRefillAdj(t.league)))+(wealthOf(t)-2)*WEALTH_FX.refill,nat:t.league});   /* v183: 해외 AI 겨울 보충 — 부자 시장은 더 나은 선수 */registerPlayer(p);addToTeam(p,t,{salary:Math.round(salaryFor(p)*(t.league==='US'?3:t.league==='JP'?2.5:1.3)/10)*10,years:ri(1,4)});}
    osFarmFill(t);if(t.league!==playLg()){const oc=BAL.OVERSEAS_CASH[t.league]*(ECON_R[t.league]||1)*wfx(t,'cash');t.cash=Math.min(oc,t.cash+oc*0.5);}autoLineup(t);}   /* v190 (R162): 맡은 리그 AI는 시즌 경제로(겨울 고정값 충전 없음) */
  // FA 풀 정리: 2시즌 이상 미계약자 제거
  S.fa=S.fa.filter(id=>{const p=P_(id);if(!p)return false;p.faSeasons=(p.faSeasons||0)+1;if(p.faSeasons>=2&&!p.userLink&&!p.homecoming){delete S.players[id];return false;}return true;});
  S.grievances=[];S.market.attempts={};S.market.negMem={};S.market.negs=[];S.market.listed=[];
  S.market.offers=S.market.offers.filter(o=>o.type==='overseas');
  interestCheck();
  try{winterPlanStart(s);}catch(e){}
  {if(ut.league==='KR'){achGet('season');const R=rec.post?postReach(rec.post)[ut.id]:null;if(R)achGet('ps');if(R==='ks'||R==='champ')achGet('ks');if(R==='champ')achGet('champ');const F=S.resHist&&S.resHist.slice(-1)[0];if(F&&F.s===s&&F.cid===ut.id)achGet('fut');const fin=ut.fin||{};const inc=(fin.tickets||0)+(fin.sponsor||0)+(fin.ads||0)+(fin.endorse||0)+(fin.dividend||0)+(fin.sales||0)+(fin.other||0),out=(fin.salary||0)+(fin.buys||0)+(fin.scout||0)+(fin.facility||0)+(fin.dispatch||0)+(fin.staff||0);if(inc>out)achGet('black');}}
  try{devSeasonEnd(s);}catch(e){console.error(e);}   /* v165 (R136): 각성 · 프랜차이즈 · 해외 진출 요청 · 육성 결산 */
  S.phase='offseason';S.week=1;S.clock++;S.inboxSeen=S.newsSeq||0;   /* v171 (R142): 시즌이 넘어가면 지난 소식은 읽은 것으로 — 안 읽음 숫자가 시즌 내내 쌓이지 않게 */eqWear();
  {const pl=playLg();if(pl&&DRAFT_LG[pl]){createDraft('KR');draftStep();S.draftKR=S.draft;createDraft(pl);draftStep();}else{createDraft();draftStep();}}
  pickClean();   /* v251: 지난 드래프트 지명권 기록 정리 */
  createDispatch();
  for(const t of krTeams())if(!t.isUser)autoLineup(t);fixLineup(userTeam());
  try{rivalSeasonEnd();ballUpdate();aiStarOut();}catch(e){}try{invSeasonEnd(rec);}catch(e){}faMarketOpen();try{resRefund(userTeam());}catch(e){}makeBudget();
  genJobOffers();bossSeasonEnd(s);sackCheck(s);
  news(`${yr(s)}시즌 종료 · 스토브리그 시작`,'sys');
  return S.lastSummary;
}
function advanceWeek(){
  if(S.phase!=='offseason')return false;S.warn=[];sackAuto();
  const ut=userTeam();
  if(S.draft&&!S.draft.done){if(draftTurn())draftAuto();draftStep();}
  dispatchWeek();scoutWatch();scoutTick();eqSweep();draftWatchTick();grievanceTick();convTick(7);achCheck();if(S.week===1)try{aiChase();aiWinterNews();}catch(e){}   /* 1주차가 끝날 때(첫 제시가 나온 뒤) → 2주차 소식 */if(S.week===3)staffWeek3();
  if(S.jobOffers&&S.jobOffers.length&&S.week>=2){for(const o of S.jobOffers)news(`${S.teams[o.team].name}의 감독 제의가 만료`,'sys');S.jobOffers=[];}
  compTick();faBidsWeek();faDecideWeek();sdWeek();postWeek();try{lrWeek();}catch(e){console.error(e);}   /* v155 (R126): 퀄리파잉 오퍼 · 룰5 · 보류 재계약 마감 · 맡은 해외 리그 AI FA */   /* v132 (R106): 지난주 보상 정리 → 이번 주 FA 결정 → 2차 드래프트 */
  if(S.week===2&&dlgOn('renew')&&S.pendingFA.length){const keep=coachKeeps();if(keep.length){const r=renewAll(keep);if(r.length)news(`[코치에게 맡김] 재계약 코치 판단으로 ${r.length}명: ${r.join(', ')}`,'contract');}}
  if(S.week===2){for(const pid of [...S.pendingFA]){const p=P_(pid);if(!p||p.teamId!==ut.id)continue;removeFromTeam(ut,p);S.fa.push(pid);faMark(p,ut);p.transfers.push({s:S.season,from:ut.name,to:'FA',fee:0,kind:'계약 만료'});news(`${josa(p.name,'이','가')} FA로 떠남`,'contract');frLeave(p,ut,'fa');if(faIsMajor(p))faMarketAdd(p,3);}S.pendingFA=[];fixLineup(ut);}
  if(S.fdraft&&!S.fdraft.done&&S.fdraft.s===S.season){if(fdTurn())fdAuto();fdStep();}
  if(S.week>=2)osAIWeek();
  for(const t of shuffle(krTeams().filter(t=>!t.isUser)).sort((a,b)=>presTierIdx(a)-presTierIdx(b)))aiWeek(t);
  overseasWeek();
  marketTick(0.2);
  if(S.week<=4){const core=new Set(ut.lineup.concat(ut.rotation,ut.closer!=null?[ut.closer]:[]));const cands=ut.roster.map(P_).filter(p=>!S.market.listed.includes(p.id)&&(p.lockUntil||0)<=S.clock&&!core.has(p.id)&&!p.fr&&!grownKeep(p,ut)&&!(p.offNo&&p.offNo.s===S.season)&&!S.market.offers.some(o=>o.pid===p.id)).sort((a,b)=>calcValue(b)-calcValue(a)).slice(0,4);   /* v263 (평가봇 v260 ③): 겨울 먼저 제안은 주전 · 프랜차이즈 · 키운 선수 · 거절한 선수 밖(가치 상위 4명 = 거의 주전이라 노랑 거절만 — 같은 선수 한 겨울 두 번) · 같은 구단 같은 선수는 한 겨울 한 번 */
    for(const p of cands){if(p.dispatch)continue;if(rnd()<0.12){const buyers=lrLgTeams(ut.league).filter(t=>!t.isUser&&t.cash>calcValue(p)*1.5&&!S.market.attempts['wbuy:'+t.id+':'+p.id+':'+S.season]);if(buyers.length){const t=pick(buyers);S.market.attempts['wbuy:'+t.id+':'+p.id+':'+S.season]=1;makeAIOffer(t,p,true);}}}}
  if(S.week===2){interestCheck();endorseOffers();}endorseTick();
  S.week++;S.clock++;wkGrowSnap(true);
  if(ut.cash<0)warn(`현금이 ${money(ut.cash)}. 시즌 시작 전 회복 조치가 필요함`);
  return true;
}
function rosterCheck(t){const ps=t.roster.map(P_).filter(Boolean);const pit=ps.filter(isPitcher).length;const c=ps.filter(p=>p.pos==='C').length;const issues=[];
  if(ps.length<BAL.MIN_ROSTER)issues.push(`선수 ${ps.length}명 (최소 ${BAL.MIN_ROSTER}명)`);if(pit<BAL.MIN_PITCHERS)issues.push(`투수 ${pit}명 (최소 ${BAL.MIN_PITCHERS}명)`);if(c<1)issues.push('포수 없음');if(ps.length-pit<10)issues.push(`야수 ${ps.length-pit}명 (최소 10명)`);return issues;}
function autoFillUser(){const ut=userTeam();const added=[];let guard=0;
  while(rosterCheck(ut).length&&guard++<20){const ps=ut.roster.map(P_);const pit=ps.filter(isPitcher).length;const c=ps.filter(p=>p.pos==='C').length;
    const pos=c<1?'C':pit<BAL.MIN_PITCHERS?pick(['SP','RP']):ps.length-pit<10?(needOf(ut).find(x=>!['SP','RP'].includes(x))||pick(POS_BAT)):(needOf(ut)[0]||pick(ROSTER_TEMPLATE));
    const p=genPlayer({pos,age:ri(19,24),lvl:BAL.LEVEL_OVR.ROOKIE+2,conf:0.4});registerPlayer(p);p.userLink=true;addToTeam(p,ut,{salary:minSal(),years:2});p.transfers.push({s:S.season,from:'긴급 보강',to:ut.name,fee:0,kind:'최소 인원 보충'});added.push(p.name);}
  fixLineup(ut);return added;}
function startNewSeason(){
  if(S.phase!=='offseason')return {ok:false,msg:'시즌 진행 중'};sackAuto();
  if(S.fdraft&&!S.fdraft.done){if(fdTurn())fdAuto();fdStep();if(!S.fdraft.done)fdEnd();}
  // v116 (R098): 겨울을 건너뛸 때 자동 지명한 신인은 입단 계약까지 (전에는 지명만 하고 바로 대학 진학 처리 → 아무도 안 들어옴)
  if(S.draft&&!S.draft.done){const pre=new Set(draftPending().map(p=>p.id));if(draftTurn())draftAuto();draftStep();for(const p of draftPending())if(!pre.has(p.id))draftContract(p.id,true);}draftCleanup();
  const ut=userTeam();
  while(S.week<=BAL.OFFSEASON_WEEKS)advanceWeek();
  const issues=rosterCheck(ut);if(issues.length)return {ok:false,msg:'선수단 요건 미달: '+issues.join(', '),issues};
  for(const id of S.youth)if(P_(id)&&P_(id).teamId==null)delete S.players[id];S.youth=[];
  if(S.market.scoutResults&&S.market.scoutResults.kind==='youth'){for(const id of S.market.scoutResults.ids){const p=P_(id);if(p&&p.teamId==null)delete S.players[id];}}S.market.scoutResults=null;
  S.market.offers=S.market.offers.filter(o=>o.type==='overseas'&&o.expires>S.clock);
  sponAutoPick();osAIWeek(true);S.faM=null;
  compTick();sdAuto();
  S.season++;S.day=1;S.phase='season';S.week=0;S.clock++;S.inboxSeen=S.newsSeq||0;osTierInit();if(S.budget)S.budget.s=S.season;
  try{const ut=userTeam();if(ut){const M=(ut.mentors||[]).filter(x=>(x.s||0)<S.season);if(M.length){ut.mentors=(ut.mentors||[]).filter(x=>(x.s||0)>=S.season);news(`[라커룸] 멘토 짝 ${M.length}쌍 끝 · 새 시즌 짝 고르기`,'growth');}let nf=0;for(const id of ut.roster.concat(ut.dev||[])){const p=P_(id);if(p&&p.focusBy==='rec'&&p.age<=25){p.focus='balance';delete p.focusBy;nf++;}}if(nf)news(`[훈련] 새 시즌 · 추천 훈련 ${nf}명 다시 정하기`,'growth');let nr=0;for(const id of ut.roster.concat(ut.dev||[])){const p=P_(id);if(p&&p.resFocus){delete p.resFocus;delete p.wgoal;nr++;}}if(nr)news(`[2군] 새 시즌 · 2군 집중 육성 ${nr}명 다시 정하기`,'growth');}}catch(e){}   /* v230 (R203): 멘토 짝 · 추천 훈련은 한 시즌 — 2년차 숙제가 5 ~ 7개로 마르던 것(평가봇 v229) */
  const pl=playLg();if(pl)for(const t of compTeams(pl)){t.rec={w:0,l:0,rs:0,ra:0};t.rotIdx=0;if(!t.isUser)autoLineup(t);}
  for(const t of Object.values(S.teams))if(LIGHT_LG.includes(t.league)&&t.league!==pl)t.rec={w:0,l:0,rs:0,ra:0};
  for(const t of liveTeams()){t.rec={w:0,l:0,rs:0,ra:0};t.fin=newFin();t.rotIdx=0;
    if(t.loan>0){t.cash-=t.loan;t.fin.other+=t.loan;news(`대출 ${money(t.loan)} 상환`,'fin');t.loan=0;}
    applySponsor(t);let up=econ(t).overhead;if(t.isUser&&t.staff)up=Math.max(0,up-Math.min(up*0.8,BAL.STAFF_CREDIT[staffTier(t)]));for(const k in t.fac)up+=BAL.FACILITY[k].upkeep*t.fac[k];t.cash-=up;t.fin.facility+=up;if(t.isUser)try{invSeasonStart();}catch(e){}
    if(!t.isUser&&t.cash>payroll(t)*2.5){const k=pick(['train','youth','scout']);if(t.fac[k]<5){const c=BAL.FACILITY[k].cost*t.fac[k];t.cash-=c;t.fin.facility+=c;t.fac[k]++;}}
    campOpen(t);
    if(!t.isUser&&t.league!=='KR')continue;   /* v190 (R162): 맡은 리그 AI의 겨울 성장 · 신인 채우기는 해외 구단 길에서 한 번만 */
    if(!t.isUser){skCampAI(t);aiFillRookies(t);autoLineup(t);}
    for(const pid of t.roster.concat(t.dev)){const p=P_(pid);const dd=p.dispatchDone&&p.dispatchDone.s===S.season-1?p.dispatchDone:null;
      if(dd){growthTick(p,{kind:'dispatch',label:`${yr(S.season-1)}시즌 겨울리그 파견`,team:t,dd});p.fatigue=Math.round(30+dd.share*35);p.cond=-(2+dd.share*3);}
      else if(p.winterPlan==='rest'){growthTick(p,{kind:'rest',label:`${yr(S.season)}시즌 겨울 휴식`,team:t});p.fatigue=0;p.cond=3;p.morale=clamp(p.morale+3,0,100);}
      else{const cf=campFx(t,p);growthTick(p,{kind:'winter',label:`${yr(S.season)}시즌 동계훈련`,team:t,campF:cf.f,campL:cf.l});p.fatigue=0;if(cf.cond)p.cond=clamp((p.cond||0)+cf.cond,-5,5);}
      p.winterPlan=null;
      p.xp=0;p.ovrStart=r1(calcOvr(p));if(t.isUser)gradeWatch(p,'winter');}}
  for(const t of overseasTeams()){if(t.isUser)continue;for(const pid of t.roster){const p=P_(pid);if(p)growthTick(p,{kind:'winter',label:`${yr(S.season)}시즌 동계훈련`,team:null,os:p.osRole||null,osLg:t.league});}}
  for(const id of S.fa){const p=P_(id);if(p)growthTick(p,{kind:'winter',label:`${yr(S.season)}시즌 동계훈련`,team:null});}
  try{lgRosterParity();aiFgnRefill();lgAnchor();}catch(e){}   /* v172 (R143): 리그 수준 닻 — 겨울 성장 뒤 */
  const keepAttrs=new Set();for(const id of ut.roster.concat(ut.dev))keepAttrs.add(+id);for(const id of S.pins||[])keepAttrs.add(+id);
  for(const id in S.players){const p=S.players[id];if(p.retired){p.snapPrev=null;p.snap=null;continue;}const rich=keepAttrs.has(+id)||p.userLink||p.exUser;
    p.snapPrev=p.snap?(rich?p.snap:{s:p.snap.s,ovr:p.snap.ovr,val:p.snap.val}):null;p.snap=snapOf(p);if(!rich){delete p.snap.attrs;if(!p.userLink)delete p.base;}}
  S.dispatch=null;mgrStart();
  if(S.nextGames&&BAL.SEASON_OPTIONS.includes(S.nextGames)){S.kg=S.nextGames;S.nextGames=null;}
  setGames(calDays());S.games=BAL.SEASON_GAMES;
  fixLineup(ut);genSchedule();aiAims(true);S.lastSummary=null;savePrune();
  exhRun();
  news(`${yr(S.season)}시즌 개막 · ${compName(compOf(ut))} ${userGames(ut)}경기 일정이 확정`,'sys');
  return {ok:true};
}

// ---------- 홈: 이번 주 이야기 · 코치 한마디 · 기간 보고서 (모두 실제 기록 기반) ----------
// 시작 구단 유형 적용 (유저 구단만, 새 게임 시점)
// v96: part='roster'면 선수 구성만(모든 한국 구단 — 선수단 고정), 'fin'이면 돈·평판만(유저 구단), 없으면 둘 다
function applyArch(t,k,part){if(!BAL.ARCH[k])return;const R=part!=='fin',F=part!=='roster';if(F)t.arch=k;const ps=t.roster.map(P_);const byO=(a,b)=>calcOvr(b)-calcOvr(a);const scale=(p,d)=>{for(const x in p.attrs)p.attrs[x]=clamp(p.attrs[x]+d,20,99);};
  if(k==='youth'){if(F)t.fac.youth=2;if(!R){}else{const core=new Set(ps.slice().sort(byO).slice(0,5).map(p=>p.id));for(const p of ps){if(core.has(p.id)||p.age<=24)continue;if(rnd()<0.75){p.age=ri(19,23);scale(p,-3);p.pot=clamp(calcOvr(p)+ri(10,20),40,92);p.peakAge=ri(26,28);p.scout=makeScout(p,0.45);}}}}
  else if(k==='popular'){if(F){t.rep=clamp(t.rep+12,5,100);t.cash=Math.round(t.cash*1.25);}}
  else if(k==='poor'){const top=ps.filter(p=>!isFgn(p)).sort(byO).slice(0,2);   /* 고액 장기계약 베테랑은 한국 선수 (외국인은 1년 계약)*/if(R)for(const p of top)scale(p,5);if(F){t.cash=Math.round(t.cash*0.45);for(const p of top)p.contract={salary:Math.round(salaryFor(p)*2.2/10)*10,years:2};t.rep=clamp(t.rep-8,5,100);}}
  else if(k==='vet'&&R){for(const p of ps.slice().sort(byO).slice(0,9)){p.age=Math.max(p.age,ri(31,34));scale(p,4);p.pot=Math.min(p.pot,calcOvr(p)+1);p.peakAge=Math.min(p.peakAge,29);p.scout=makeScout(p,0.6);}for(const p of ps.filter(p=>p.age<=23))scale(p,-2);}
  for(const p of t.roster.map(P_))p.snap=snapOf(p);autoLineup(t);}
// 시즌 결산: 기록에 근거한 요약 (최고 성장·최고 영입·판매 수익·팬/구단주 평가·감독 평판)
// 결산의 「다음 과제」: 실제 상태에서 하나만 (성장했는데 1군 기회가 적은 선수 → 약한 포지션 → 재정)
function recapNext(ut){const ps=ut.roster.concat(ut.dev).map(P_).filter(Boolean);const top=new Set(ut.lineup.concat(ut.rotation,ut.closer!=null?[ut.closer]:[],ut.bullpen.slice(0,5),Object.keys(ut.rpRole||{}).map(Number)));
  const used=p=>(p.cur&&((p.cur.pa||0)>=150||(p.cur.pOuts||0)>=120))||(p.hist||[]).some(h=>h.s===S.season&&h.team===ut.id&&h.st&&((h.st.pa||0)>=150||(h.st.pOuts||0)>=120));
  const g=ps.filter(p=>!top.has(p.id)&&!used(p)&&growthBase(p)&&calcOvr(p)-growthBase(p).ovr>=4).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];if(g)return `성장한 ${josa(g.name,'에게','에게')} 1군 기회 주기 (지금 ${rosterRole(ut,g.id).text})`;
  const weak=ut.lineup.map(id=>({p:P_(id),pos:ut.pos[id]})).filter(x=>x.p).sort((a,b)=>posOvr(a.p,a.pos)-posOvr(b.p,b.pos))[0];if(weak&&posOvr(weak.p,weak.pos)<levelOf(ut)-6)return `가장 약한 자리 보강: ${POS_KO[weak.pos]||weak.pos} (${weak.p.name})`;
  if(ut.cash<0)return '재정 회복 (현금 적자)';return '주전 유지하며 유망주 출장 시간 늘리기';}
function buildRecap(s,rec){const ut=userTeam();const m=(S.mgr&&S.mgr.seasons||[]).slice(-1)[0]||{};const ids=ut.roster.concat(ut.dev);
  const grow=ids.map(P_).filter(p=>p&&growthBase(p)).map(p=>{const B=growthBase(p);const dd=ovrD(calcOvr(p),B.ovr);return {id:p.id,name:p.name,from:Math.round(calcOvr(p))-dd,to:Math.round(calcOvr(p)),d:r1(calcOvr(p)-B.ovr),vFrom:B.val,vTo:calcValue(p),join:!!B.join};}).sort((a,b)=>b.d-a.d)[0]||null;
  const newcomers=ids.map(P_).filter(p=>p&&(p.transfers||[]).some(t=>t.s===s&&t.to===ut.name));
  const sc=p=>{const st=p.hist.length&&p.hist[p.hist.length-1].s===s?p.hist[p.hist.length-1].st:p.cur;if(isPitcher(p))return st.pOuts>=30*gf()?{v:(st.pOuts/3)*(4.5-st.pER*27/st.pOuts),line:`${Math.floor(st.pOuts/3)}이닝 ERA ${(st.pER*27/st.pOuts).toFixed(2)}`}:null;return st.pa>=30*gf()?{v:st.pa*(ops_(st)-0.68),line:`타율 ${(st.h/Math.max(1,st.ab)).toFixed(3).replace(/^0/,'')} ${st.hr}홈런 OPS ${ops_(st).toFixed(3).replace(/^0/,'')}`}:null;};
  const bs=newcomers.map(p=>({p,x:sc(p)})).filter(o=>o.x).sort((a,b)=>b.x.v-a.x.v)[0];
  const exp=m.expRank,rank=rec.user.rank;const fans=exp==null?(rank<=2?'열광':rank>=8?'실망':'무난'):rank<exp?'열광':rank===exp?'무난':rank>exp+1?'실망':'아쉬움';
  const fanText={열광:'예상을 뛰어넘은 시즌에 팬들이 열광함',무난:'기대만큼의 시즌이었다는 평가',아쉬움:'조금 더 위를 기대했던 팬들이 아쉬워함',실망:'기대에 못 미친 성적에 팬들이 실망'}[fans];
  const owner=m.goalMet===true?'구단주: "목표를 달성했습니다. 다음 시즌도 맡기겠습니다."':m.goalMet===false?(ut.cash>0?'구단주: "목표는 놓쳤지만 재정은 건전합니다. 다음 시즌엔 결과를 보여주세요."':'구단주: "목표도 재정도 놓쳤습니다. 각성이 필요합니다."'):'구단주: "수고했습니다."';
  const rh=(S.mgr&&S.mgr.repHist)||[];const repFrom=rh.length>=2?rh[rh.length-2][1]:25,repTo=S.mgr?S.mgr.rep:25;
  return {s,comp:rec.user.div,rank,w:rec.user.w,l:rec.user.l,expRank:exp,goal:m.goal||null,goalMet:m.goalMet,goalProc:!!m.goalProc,ps:(S.lastSummary&&S.lastSummary.ps)||null,post:(S.lastSummary&&S.lastSummary.post)||null,
    grow,growList:ids.map(P_).filter(p=>p&&growthBase(p)).map(p=>{const B=growthBase(p);const dd=ovrD(calcOvr(p),B.ovr);return {id:p.id,name:p.name,from:Math.round(calcOvr(p))-dd,to:Math.round(calcOvr(p)),d:r1(calcOvr(p)-B.ovr),role:rosterRole(ut,p.id).text};}).filter(x=>x.d>=2).sort((a,b)=>b.d-a.d).slice(0,3),goalParts:m.goalParts||null,nextTask:recapNext(ut),bestSign:bs?{id:bs.p.id,name:bs.p.name,line:bs.x.line}:null,sales:m.sales||0,salesFee:m.salesFee||0,salesProfit:m.salesProfit||0,devHits:m.devHits||0,fans,fanText,owner,repFrom,repTo,seen:false};}
// 겨울의 결과: 파견 복귀 · 동계훈련 성장 · 신인 합류 · 출신 코치 복귀 (개막 첫 주 홈 카드)
function winterResults(){const ut=userTeam();const out=[];const ps=ut.roster.concat(ut.dev).map(P_).filter(Boolean);const prev=S.season-1;
  const starterAt=p=>{if(isPitcher(p))return p.pos==='SP'?ut.rotation.map(P_).filter(x=>x&&x.id!==p.id).sort((a,b)=>calcOvr(a)-calcOvr(b))[0]:P_(ut.closer);const id=ut.lineup.find(id=>ut.pos[id]===p.pos&&id!==p.id);return id!=null?P_(id):null;};
  for(const p of ps){const l=(p.log||[]).find(x=>x.s===S.season&&/겨울리그 파견/.test(x.label));if(!l)continue;const w=(p.winter||[]).slice(-1)[0];let bk=null,bd=0;for(const k in l.ch)if(l.ch[k]>bd){bd=l.ch[k];bk=k;}
    const role=rosterRole(ut,p.id);const st=starterAt(p);const pos=isPitcher(p)?(p.pos==='SP'?'선발':'불펜'):(POS_KO[p.pos]||p.pos);const from=Math.round(l.ovr-l.d),to=Math.round(l.ovr);const where=w?(BAL.LEAGUES[w.lg]?BAL.LEAGUES[w.lg].short:w.tn):'겨울리그';
    const inRole=['bat','sp','cl','rp'].includes(role.key);
    out.push({score:30+l.d,pid:p.id,title:`${where}에서 돌아온 ${p.name}, ${inRole?`${josa(isPitcher(p)?pos+' 주전':role.text,'으로')} 개막을 맞음`:`${pos} 주전에 도전함`}`,lines:[`종합 ${from} → ${to}${bk&&bd>=0.5?` · ${ATTR_KO[bk]} 성장`:''} · 복귀 피로 ${Math.round(p.fatigue||0)}`,w?`겨울리그 ${w.tn} · ${w.role}${w.st&&w.st.pa?` · 타율 ${(w.st.h/Math.max(1,w.st.ab)).toFixed(3).replace(/^0/,'')}`:w.st&&w.st.pOuts?` · ERA ${(w.st.pER*27/w.st.pOuts).toFixed(2)}`:''}`:''].filter(Boolean),
      short:`${p.name} 파견 ${l.d>0?'+':''}${l.d}`,acts:[st&&!inRole?{label:'현재 주전과 비교',cmp:[p.id,st.id]}:null,{label:'개막 편성하기',go:['roster','lineup']}].filter(Boolean)});}
  for(const p of ps){const L=p.loanDone;if(!L||L.s!==prev)continue;const role=rosterRole(ut,p.id);const inRole=['bat','sp','cl','rp'].includes(role.key);const pos=isPitcher(p)?(p.pos==='SP'?'선발':'불펜'):(POS_KO[p.pos]||p.pos);const st=L.st;
    const line=st?(isPitcher(p)?(st.pOuts?`${Math.floor(st.pOuts/3)}이닝 ERA ${(st.pER*27/st.pOuts).toFixed(2)}`:''):(st.ab?`${st.g}경기 타율 ${(st.h/st.ab).toFixed(3).replace(/^0/,'')} ${st.hr}홈런`:'')):'';const starter=starterAt(p);
    out.push({score:31+(L.to-L.from),pid:p.id,title:`${L.tn} 임대에서 돌아온 ${p.name}, ${inRole?`${josa(isPitcher(p)?pos+' 주전':role.text,'으로')} 개막을 맞음`:`${pos} 주전에 도전함`}`,lines:[`종합 ${Math.round(L.from)} → ${Math.round(calcOvr(p))} · 임대 역할 ${L.role}`,line?`임대 시즌 ${line}`:''].filter(Boolean),short:`${p.name} 임대 복귀`,acts:[starter&&!inRole?{label:'현재 주전과 비교',cmp:[p.id,starter.id]}:null,{label:'개막 편성하기',go:['roster','lineup']}].filter(Boolean)});}
  for(const c of (ut.staff||[]))if(c.alumni&&c.hiredFor===S.season){const op=P_(c.alumni);out.push({score:22,pid:op?op.id:null,title:`${c.name}, 이제 ${josa(BAL.STAFF[c.dept].name,'으로','로')} 돌아옴`,lines:[`우리 구단 출신 · 코치 평점 ${c.rating} (${gradeOf(c.rating)}급)`,`${BAL.STAFF[c.dept].what}`],short:`${c.name} 코치 복귀`,acts:[{label:'코치진 보기',go:['club','staff']}]});}
  const wg=ps.map(p=>({p,l:(p.log||[]).find(x=>x.s===S.season&&/동계훈련|겨울 휴식/.test(x.label))})).filter(x=>x.l&&x.l.d>=1.5).sort((a,b)=>b.l.d-a.l.d)[0];
  if(wg)out.push({score:14+wg.l.d,pid:wg.p.id,title:`${wg.p.name} · 겨울 성장 +${Math.round(wg.l.d*10)/10}`,lines:[`종합 ${Math.round(wg.l.ovr-wg.l.d)} → ${Math.round(wg.l.ovr)} · ${wg.l.f.slice(0,2).join(', ')}`],short:`동계훈련 ${wg.p.name} +${wg.l.d}`,acts:[{label:'성장 과정 보기',open:wg.p.id}]});
  const rook=ps.filter(p=>(p.transfers||[]).some(t=>t.s===prev&&/드래프트/.test(t.kind)));
  if(rook.length)out.push({score:10,pid:rook[0].id,title:`신인 ${rook.length}명이 합류`,lines:[rook.map(p=>`${p.name}(${POS_KO[p.pos]||p.pos}, 잠재 ${gradeOf(p.scout.lo)}~${gradeOf(p.scout.hi)})`).join(', ')],short:`신인 ${rook.length}명 합류`,acts:[{label:'육성 보기',go:['dev','train']}]});
  return out.sort((a,b)=>b.score-a.score);}
function teamStreak(t){const gs=S.schedule.filter(g=>g.res&&(g.home===t.id||g.away===t.id)).sort((a,b)=>b.day-a.day);let k=0,w=null;for(const g of gs){const win=(g.home===t.id?g.res.hs>g.res.as:g.res.as>g.res.hs);if(w==null)w=win;if(win!==w)break;k++;}return {n:k,win:w};}
function weeklyStory(){const ut=userTeam();const C=[];const F=p=>isPitcher(p)?FOCUS_PIT:FOCUS_BAT;
  // v109 (R091): 같은 성장 소식은 한 곳에서만 — 「내 선수」·「성장 점검」에 나오는 선수의 성장은 이야기 카드에 다시 쓰지 않음 (이야기는 데뷔·첫 승 같은 별도 사건)
  let feat=new Set();try{feat=new Set(myPlayers(4).map(x=>x.p.id).concat(growthReport(3).map(x=>x.p.id)));}catch(e){}
  for(const id of ut.roster.concat(ut.dev)){const p=P_(id);const B=p&&growthBase(p);if(!B)continue;const now=calcOvr(p);const d=now-B.ovr;const val=calcValue(p);const dv=B.val!=null?val-B.val:0;
    if(d>=1&&!feat.has(p.id)){let bk=null,bd=0;if(B.attrs)for(const k in p.attrs){const x=p.attrs[k]-B.attrs[k];if(x>bd){bd=x;bk=k;}}
      const what=p.focus&&p.focus!=='balance'?F(p)[p.focus]+' 훈련':'꾸준한 출장';const lines=[];lines.push(`종합 ${Math.round(B.ovr)} → ${Math.round(now)} · ${what}`);if(Math.abs(dv)>=500)lines.push(`시장 가치 ${money(B.val)} → ${money(val)}`);
      const it=p.interest&&p.interest.stage>=1&&S.teams[p.interest.team]?`${S.teams[p.interest.team].name}(${BAL.LEAGUES[p.interest.lg]?BAL.LEAGUES[p.interest.lg].short:''}) 스카우트 관찰`:(p.log&&p.log[0]?`최근 성장 요인: ${p.log[0].f.slice(0,3).join(', ')}`:'');
      C.push({score:d*3+Math.max(0,dv)/20000+(p.age<=23?2:0)+((S.pins||[]).includes(p.id)?3:0),kind:'growth',pid:p.id,title:bk&&bd>=1?`${p.name} · ${ATTR_KO[bk]} +${Math.round(bd)}`:`${p.name} · 종합 +${Math.round(d)}`,lines,sub:it,since:B.label});}
    if(d<=-2&&(ut.lineup.includes(id)||ut.rotation.includes(id)))C.push({score:-d*2,kind:'decline',pid:p.id,title:`${p.name}의 기량이 떨어지고 있음`,lines:[`종합 ${Math.round(B.ovr)} → ${Math.round(now)}`],sub:p.log&&p.log[0]?`요인: ${p.log[0].f.slice(0,3).join(', ')}`:'',since:B.label});}
  if(S.phase==='season'){const M=myPlayers(6).filter(x=>x.up&&!feat.has(x.p.id));for(const x of M){const p=x.p;const first=x.up.first;const F2=isPitcher(p)?FOCUS_PIT:FOCUS_BAT;const fo=p.focus&&p.focus!=='balance'?F2[p.focus]+' 훈련':null;const st=(p.log[0].f||[]).some(s=>/주전|출장|선발/.test(s));
      const onF=x.up.k===p.focus;C.push({score:first?27:16+x.up.d,kind:'mine',pid:p.id,title:`${p.name}, ${onF?(first?'첫 훈련 성과':'훈련 성과'):(first?'첫 성장':'성장')}`,lines:[`${ATTR_KO[x.up.k]} ${x.up.to-x.up.d} → ${x.up.to}`,`이번 주 ${(onF?[st?'출장':null,fo]:[st?'꾸준한 출장':'훈련']).filter(Boolean).join('과 ')||'훈련'} → 성장`,x.ev?`${PLAN_KO[x.ev.k]} ${x.ev.games}경기째 · ${x.ev.line}`:''].filter(Boolean),sub:'',acts:[{label:'선수 보기',open:p.id}]});}}
  if(S.phase==='season')for(const id of ut.roster){const p=P_(id);if(p&&p.deb&&p.deb.s===S.season&&S.day-p.deb.d<=7)C.push({score:19,kind:'growth',pid:p.id,title:`${p.name}, 1군 데뷔전을 치름`,lines:[`${p.deb.vs}전 · ${p.deb.line}`,`종합 ${Math.round(calcOvr(p))} · ${p.age}세 · ${POS_KO[p.pos]||p.pos}`],sub:'첫 1군 경기는 기록에 남음 · 계속 기회를 줄지, 2군에서 더 키울지 정할 때'});}
  if(S.phase==='season'){const st=teamStreak(ut);if(st.n>=4)C.push({score:6+st.n,kind:'streak',title:`${st.n}${st.win?'연승':'연패'}`,lines:[`${compName(compOf(ut))} ${rankOf(ut)}위 · ${ut.rec.w}승 ${ut.rec.l}패`],sub:st.win?'흐름을 탔을 때 주전을 무리시키지 않도록 피로를 확인':'라인업과 선발 순서를 점검해 볼 때'});
    const goal=S.mgr&&S.mgr.cur&&S.mgr.cur.goal;if(goal&&S.day>=dayAt(0.64)){const st2=standings(compOf(ut));const r=rankOf(ut);const tgt=st2[goal.target-1];const gap=tgt?tgt.rec.w-ut.rec.w:0;C.push({score:7,kind:'race',title:r<=goal.target?`목표(${goal.text}) 안에 있음`:`목표(${goal.text})까지 ${gap}승 차`,lines:[`현재 ${r}위 · 남은 ${BAL.SEASON_GAMES-S.day+1}경기`],sub:''});}}
  for(const n of S.news.slice(0,12))if(n.kind==='alumni'&&n.s===S.season&&(S.phase!=='season'||n.d==='OFF'||+n.d>=S.day-7)){C.push({score:6.5,kind:'alumni',title:'우리가 키운 선수의 소식',lines:[n.text.replace(/^\[(출신|셀온|친정)\] /,'')],sub:''});break;}
  if(S.phase==='offseason'&&S.lastSummary&&S.week<=2){const L=S.lastSummary;C.push({score:9,kind:'season',title:`${L.s}시즌 ${compName(L.div)} ${L.rank}위${L.champ||(L.ps==='champ'&&userTeam().league==='KR')?' — '+(L.post||'우승'):L.ps?' — '+(userTeam().league==='KR'?'가을야구 진출':L.post):''}`,lines:[`${L.w}승 ${L.l}패${L.post?' · '+L.post:''}`,`최고 타자 ${L.bestBat}`,`최고 투수 ${L.bestPit}`],sub:'스토브리그: 재계약·드래프트·파견을 결정하기'});}
  if(S.phase==='offseason'&&S.lastSummary&&S.week<=2&&((S.lastSummary.awards||[]).length||S.lastSummary.asia)){const L=S.lastSummary;const aw=L.awards||[];const big=aw.find(x=>/MVP/.test(x))||aw.find(x=>/신인왕/.test(x))||aw[0];const pid=big?(Object.values(S.awards[L.s]||{}).flatMap(R=>[R.mvp,R.roy,...R.titles,...R.gg]).find(e=>e&&e.tid===ut.id&&big.startsWith(e.name))||{}).pid:null;
    C.push({score:/우승/.test(L.asia||'')?24:big&&/MVP/.test(big)?22:14,kind:'award',pid:pid!=null?pid:null,title:L.asia&&/우승/.test(L.asia)?`${ut.name}, 아시아 정상`:big?`${big}`:L.asia,lines:[aw.length?`우리 선수 수상 ${aw.length}건: ${aw.slice(0,3).join(', ')}${aw.length>3?' 외':''}`:'',L.asia||''].filter(Boolean),sub:'수상 선수는 시장 가치와 사기가 오름',acts:[{label:'시상식 보기',cer:L.s}]});}
  if(S.phase==='offseason'&&S.lastSummary&&S.lastSummary.pres&&S.week<=3){const P=S.lastSummary.pres;if(P.tierFrom!==P.tierTo){const up=P.to>P.from;C.push({score:up?20:12,kind:'pres',title:up?`${ut.name}, 이제 「${P.tierTo}」 구단`:`${ut.name}의 위상이 「${P.tierTo}」로 내려감`,lines:[`구단 위상 ${Math.round(P.from)} → ${Math.round(P.to)}`,up?(P.tierTo==='명문'?'선수들이 먼저 찾아오고, 연봉·코치 비용이 줄고, 위기에는 모기업이 지원함':'선수 영입 의향과 수입이 좋아짐'):'수입과 선수 영입 의향이 조금 줄어듬'],sub:'구단 → 구단 위상에서 자세히 볼 수 있음',acts:[{label:'구단 위상 보기',go:['club','pres']}]});}}
  if(S.season>=2&&S.phase==='season'&&S.day<=7){const W=winterResults();if(W.length){const m=W[0];C.push({score:40,kind:'winter',pid:m.pid,title:m.title,lines:m.lines,sub:W.slice(1,4).map(x=>x.short).join(' · '),since:`${S.season-1}시즌 겨울 결과`,acts:m.acts});}}
  if(S.season===1&&S.phase==='season'&&S.day<=7){const A=ut.arch&&BAL.ARCH[ut.arch];const yp=ut.roster.concat(ut.dev).map(P_).filter(p=>p&&p.age<=23).sort((a,b)=>b.scout.est-a.scout.est)[0];const g=S.mgr&&S.mgr.cur&&S.mgr.cur.goal;
    C.push({score:30,kind:'start',pid:yp?yp.id:null,title:`${ut.name} 감독 첫 시즌${A?' — '+A.name:''}`,lines:[A?A.pitch:`${compName(compOf(ut))}에서 시작하는 첫 시즌 · ${fgnRuleText(ut.league)}.`,yp?`주목할 유망주: ${yp.name} (${POS_KO[yp.pos]||yp.pos}, 예상 잠재 ${potText(yp)})`:''].filter(Boolean),sub:(A?A.tip+' ':'')+(g?`시즌 목표: ${g.text}`:'')});}
  C.sort((a,b)=>b.score-a.score);return C[0]||{kind:'quiet',title:S.phase==='season'?'조용한 한 주':'스토브리그가 진행 중',lines:[],sub:S.phase==='season'?`다음 성장 점검까지 ${nextCheck()}경기`:''};}
function coachNotes(){const ut=userTeam();const out=[];const st=ut.staff||[];const who=d=>{const c=st.filter(x=>x.dept===d&&(x.years>0||x.expiring)).sort((a,b)=>b.rating-a.rating)[0];return c?`${BAL.STAFF[d].name} ${c.name}`:null;};
  const ps=ut.roster.map(P_).filter(Boolean);
  const bat=ps.filter(p=>!isPitcher(p)&&p.log&&p.log[0]&&p.log[0].s===S.season).sort((a,b)=>(b.log[0].d||0)-(a.log[0].d||0))[0];
  if(bat&&who('bat')&&bat.log[0].d>0)out.push({who:who('bat'),pid:bat.id,text:`${bat.name} · 성장 +${bat.log[0].d} · 훈련 유지`});
  const tired=ps.filter(p=>(p.fatigue||0)>=70).sort((a,b)=>b.fatigue-a.fatigue)[0];
  if(tired)out.push({who:who('med')||who('pit')||'트레이너',pid:tired.id,text:`${p_n(tired)} · 피로 ${Math.round(tired.fatigue)} · 휴식 1~2경기`});
  const pit=ps.filter(p=>isPitcher(p)&&p.log&&p.log[0]&&p.log[0].s===S.season).sort((a,b)=>(b.log[0].d||0)-(a.log[0].d||0))[0];
  if(pit&&who('pit')&&pit.log[0].d>0)out.push({who:who('pit'),pid:pit.id,text:`${pit.name} · 구위 ↑ · 최근 +${pit.log[0].d}`});
  {const pl=ps.filter(p=>p.plan&&p.plan.n>=5).sort((a,b)=>b.plan.n-a.plan.n)[0];if(pl){const E=planEval(pl);const grew=E.fd&&E.fd.to>E.fd.from?`${ATTR_KO[E.fd.k]} ${E.fd.from} → ${E.fd.to}`:E.ovrTo>E.ovrFrom?`종합 ${E.ovrFrom} → ${E.ovrTo}`:'아직 능력 변화 없음';out.push({who:who('bat')||who('pit')||'수석코치',pid:pl.id,plan:true,text:`${PLAN_KO[E.k]} ${E.games}경기째 — ${pl.name}: ${grew} · ${E.line}${E.alt&&E.alt.gap>0?` · ${E.alt.name}(${E.alt.ovr})보다 −${E.alt.gap}`:''} · 계속 기용`});}}
  const mis=ut.lineup.filter(id=>{const p=P_(id);const pos=ut.pos[id];return p&&!p.plan&&!(ut.locks&&ut.locks[id])&&pos&&pos!=='DH'&&pos!==p.pos&&posPenalty(p,pos)>=12;});
  if(mis.length){const m=P_(mis[0]),mp=ut.pos[mis[0]],pen=posPenalty(m,mp);const alt=ut.roster.map(P_).filter(q=>q&&!isPitcher(q)&&!ut.lineup.includes(q.id)&&posPenalty(q,mp)<12).sort((a,b)=>fitScore(b,mp)-fitScore(a,mp))[0];
    if(alt&&fitScore(alt,mp)>=fitScore(m,mp))out.push({who:who('def')||who('bat')||'수석코치',pid:m.id,text:`${POS_KO[mp]} · ${alt.name} ↑ ${m.name} ↓ · 적성 밖 −${pen}`});
    else out.push({who:who('def')||who('bat')||'수석코치',pid:m.id,text:`${m.name} ${POS_KO[mp]} · 타격 우선 · 수비 −${pen} 감수`});}
  if(S.phase==='offseason'&&S.draft&&!S.draft.done&&who('scout')){const top=S.draft.pool.map(P_).filter(Boolean).sort((a,b)=>b.scout.est-a.scout.est)[0];if(top)out.push({who:who('scout'),pid:top.id,text:`드래프트 · ${top.name} · ${top.school||''} ${POS_KO[top.pos]||top.pos} · 잠재력 ↑`});}
  return out.slice(0,3);}
function p_n(p){return josa(p.name,'의','의').replace('의의','의');}
function reportStart(){const ut=userTeam();const pl={};for(const id of ut.roster.concat(ut.dev)){const p=P_(id);if(!p)continue;const c=p.cur;pl[id]={ovr:calcOvr(p),val:calcValue(p),pa:c.pa,ab:c.ab,h:c.h,hr:c.hr,bb:c.bb,rbi:c.rbi,o:c.pOuts,er:c.pER,so:c.pSO,w:c.pW};}
  return {s:S.season,day:S.day,w:ut.rec.w,l:ut.rec.l,rs:ut.rec.rs,ra:ut.rec.ra,rank:S.phase==='season'&&(ut.rec.w+ut.rec.l+(ut.rec.tie||0))?rankOf(ut):null,cash:ut.cash,sal0:(ut.fin&&ut.fin.salary)||0,pl};}
function reportEnd(r0){const ut=userTeam();if(!r0||r0.s!==S.season)return null;const g=(ut.rec.w-r0.w)+(ut.rec.l-r0.l);if(g<=0)return null;const ended=S.phase!=='season';
  // 시즌이 끝났으면 승강 뒤 새 부 순위가 아니라 그 시즌 최종 순위로 고정
  const rep={s:r0.s,ended,games:g,w:ut.rec.w-r0.w,l:ut.rec.l-r0.l,rs:ut.rec.rs-r0.rs,ra:ut.rec.ra-r0.ra,rankFrom:r0.rank,rankTo:ended&&S.lastSummary&&S.lastSummary.s===r0.s?S.lastSummary.rank:rankOf(ut),cash:ut.cash-r0.cash,sal:r0.sal0!=null&&ut.fin&&ut.fin.salary>=r0.sal0?ut.fin.salary-r0.sal0:null,bat:null,pit:null,grow:[]};
  let bb=null,bp=null;for(const id in r0.pl){const p=P_(+id);if(!p||p.teamId!==ut.id)continue;const a=r0.pl[id],c=p.cur;const pa=c.pa-a.pa,ab=c.ab-a.ab,h=c.h-a.h,hr=c.hr-a.hr,rbi=c.rbi-a.rbi;
    if(pa>=Math.max(6,g*2.5)){const sc=(h+hr*2+(c.bb-a.bb)*0.6)/pa+rbi*0.03;if(!bb||sc>bb.sc)bb={sc,p,line:`${ab}타수 ${h}안타${hr?` ${hr}홈런`:''}${rbi?` ${rbi}타점`:''}`};}
    const o=c.pOuts-a.o,er=c.pER-a.er;if(o>=9){const sc=(o/3)*(1-er*27/o/9)+(c.pW-a.w)*2;if(!bp||sc>bp.sc)bp={sc,p,line:`${Math.floor(o/3)}.${o%3}이닝 ${er}자책${c.pW-a.w?` ${c.pW-a.w}승`:''} ${c.pSO-a.so}탈삼진`};}
    const d=calcOvr(p)-a.ovr;if(Math.abs(d)>=0.1)rep.grow.push({p,d:r1(d),val:calcValue(p)-a.val});}
  rep.bat=bb;rep.pit=bp;rep.grow.sort((x,y)=>y.d-x.d);rep.chk=weakCheck(r0,rep);return rep;}
/* v112 (R094): 진 주에 「확인할 곳 하나」 — 실제 기록(이 기간 vs 시즌 전체)으로만 고르고 원인은 단정하지 않음 */
/* v112 (R094): 시즌 결산 한 장 — 올해(순위 · 영입 성과 · 최대 성장 · 보강 필요)와 내년 할 일. 모두 실제 기록에서 */
// v126 (R104 주간 성장): 주마다 우리 선수 종합·주요 능력을 떠 둠 (최근 6주만 — 저장 크기 작게). 시즌 중엔 7일마다, 겨울엔 주마다
function wkGrowSnap(off){try{const ut=userTeam();if(!ut)return;if(!off&&S.day%7!==1)return;const W=S.wkg=S.wkg||[];const m={};for(const id of ut.roster.concat(ut.dev||[])){const p=P_(id);if(!p)continue;const a=p.attrs;m[id]=[Math.round(calcOvr(p)*10)/10].concat((isPitcher(p)?['stuff','control','movement','stamina']:['contact','power','eye','speed','defense']).map(k=>Math.round(a[k]||0)));}
  W.push({s:S.season,d:off?null:S.day,w:off?S.week:null,m});while(W.length>6)W.shift();}catch(e){}}
function wkGrow(){return S.wkg||[];}
function seasonRecap(){const L=S.lastSummary;if(!L||L.s!==S.season)return null;const ut=userTeam();const ids=ut.roster.concat(ut.dev||[]);const ps=ids.map(P_).filter(Boolean);
  const signed=ps.filter(p=>{const t=(p.transfers||[]).filter(x=>x.to===ut.name).slice(-1)[0];if(!t||!/영입/.test(t.kind))return false;return t.s===S.season||(t.s===S.season-1&&!(p.hist||[]).some(h=>h.s===S.season-1&&h.team===ut.id));});   /* 이번 시즌 영입 + 지난겨울 영입 */
  const dl=p=>{const d=seasonDelta(p);return d?Math.round(d.d):null;};
  const sg=signed.map(p=>({p,d:dl(p)})).filter(x=>x.d!=null).sort((a,b)=>b.d-a.d)[0]||null;
  const gr=ps.filter(p=>!sg||p.id!==sg.p.id).map(p=>({p,d:dl(p)})).filter(x=>x.d!=null&&x.d>=1).sort((a,b)=>b.d-a.d)[0]||null;
  let need=[];try{const R=unitRanks()[ut.id];const n=krTeams().length;need=Object.keys(R).filter(k=>R[k].rank>n/2).sort((a,b)=>R[b].rank-R[a].rank).slice(0,2);}catch(e){}
  return {s:L.s,rank:L.rank,w:L.w,l:L.l,ps:L.ps,sign:sg,grow:gr,need:need.map(k=>({k,ko:UNIT_KO[k]}))};}
function weakCheck(r0,rep){if(!rep||rep.games<5||rep.ended)return null;if(!(rep.w<rep.l||(rep.rankFrom&&rep.rankTo>rep.rankFrom)))return null;const ut=userTeam();
  const grp=f=>{let o=0,er=0,so=0,se=0;for(const id in r0.pl){const p=P_(+id);if(!p||p.teamId!==ut.id||!isPitcher(p)||!f(p))continue;const a=r0.pl[id],c=p.cur;o+=c.pOuts-a.o;er+=c.pER-a.er;so+=c.pOuts;se+=c.pER;}return {o,w:o?er*27/o:0,s:so?se*27/so:0};};
  const sp=grp(p=>p.pos==='SP'),rp=grp(p=>p.pos!=='SP');const gp=ut.rec.w+ut.rec.l+(ut.rec.tie||0);const rpgW=rep.rs/rep.games,rpgS=gp?ut.rec.rs/gp:0;const C=[];
  if(sp.o>=45&&sp.w-sp.s>=1.0)C.push({k:'sp',sc:sp.w-sp.s,line:`최근 ${rep.games}경기 · 선발 평균자책 ${sp.w.toFixed(2)} (시즌 ${sp.s.toFixed(2)})`,btn:'선발 비교'});
  if(rp.o>=24&&rp.w-rp.s>=1.5)C.push({k:'rp',sc:(rp.w-rp.s)*0.8,line:`최근 ${rep.games}경기 · 불펜 평균자책 ${rp.w.toFixed(2)} (시즌 ${rp.s.toFixed(2)})`,btn:'불펜 보기'});
  if(rpgS-rpgW>=1.0)C.push({k:'off',sc:(rpgS-rpgW)*1.2,line:`최근 ${rep.games}경기 · 경기당 득점 ${rpgW.toFixed(1)} (시즌 ${rpgS.toFixed(1)})`,btn:'타순 보기'});
  C.sort((a,b)=>b.sc-a.sc);return C[0]||null;}

// ---------- 테스트 도구 (주소에 ?test=1 일 때만 화면에 노출) ----------
function testInfo(){const ut=userTeam();return [`게임 ${GAME_VER} (저장 형식 ${VERSION})`,`시드 ${S.seed} · 구단 ${ut.name}${ut.arch?' ('+BAL.ARCH[ut.arch].name+')':''}`,`${yr(S.season)}시즌 ${S.phase==='season'?S.day+'일차':'스토브리그 '+S.week+'주차'} · ${compName(compOf(ut))}`,`현금 ${money(ut.cash)} · 선수 ${ut.roster.length}명 + 육성군 ${ut.dev.length}명 · 코치 ${(ut.staff||[]).length}명`].join('\n');}
function testCmd(k){const ut=userTeam();
  if(k==='cash'){ut.cash+=100000;return '현금 +'+money(100000);}
  if(k==='reveal'){for(const id in S.players){const p=S.players[id];if(p.scout)p.scout={est:Math.round(p.pot),lo:Math.round(p.pot),hi:Math.round(p.pot),conf:0.95};}return '모든 선수 잠재력 공개';}
  if(k==='endSeason'){if(S.liveGame){stepGame(S.liveGame);endUserGame();}let g=0;while(S.phase==='season'&&g++<60){const lg=startDay();if(lg){stepGame(lg);endUserGame();}else finishDay();}return '시즌 종료';}
  if(k==='nextSeason'){if(S.phase==='season')testCmd('endSeason');while(S.week<=BAL.OFFSEASON_WEEKS)advanceWeek();let r=startNewSeason();if(!r.ok){autoFillUser();r=startNewSeason();}return r.ok?`${yr(S.season)}시즌 개막`:r.msg;}
  return '알 수 없는 명령';}

// ---------- 2군(퓨처스) 리그 ----------
// 육성군 + 1군에서 주전·필승조가 아닌 선수가 매주 2군 7경기를 치른다(요약 시뮬). 기록·순위가 쌓이고, 1군 출장이 적어도 성장이 덜 막힌다.
function reserveIds(t){if(!t.entry)autoEntry(t);const e=new Set(t.entry);return t.roster.filter(id=>!e.has(id)).concat(t.dev||[]);}
function addStat(a,b,k){for(const x in b){const v=b[x]*k;const n=Math.floor(v)+(rnd()<v-Math.floor(v)?1:0);a[x]=(a[x]||0)+n;}}
// 퓨처스리그(2026 KBO처럼 12팀): 한국 10개 구단 2군 + 시민 구단 + 군 팀, 북부·남부 6팀씩. 1군 시즌 동안 실제 일정으로 매일 경기
const FUT_INDEP=[{id:'F1',name:'울산 시티즌스',color:'#0369a1',div:'S',adj:-1,kind:'시민 구단'},{id:'F2',name:'문경 솔저스',color:'#4d7c0f',div:'S',adj:3,kind:'군 팀'}];
const FUT_NORTH=[0,2,4,5,6,9];   // TEAM_NAMES.KR 순서: 서울·수원·인천·대전 = 북부, 대구·광주·부산·창원 + 울산·문경 = 남부
const FUT_DIV_KO={N:'북부리그',S:'남부리그'};
function futDivOf(id){const f=FUT_INDEP.find(x=>x.id===id);if(f)return f.div;const t=S.teams[id];const i=t?TEAM_NAMES.KR.findIndex(x=>x[0]===(t.orig||t.name)):-1;return FUT_NORTH.includes(i)?'N':'S';}
function futTeam(id){const f=FUT_INDEP.find(x=>x.id===id);if(f)return {id:f.id,name:f.name,color:f.color,indep:true,kind:f.kind,isUser:false};return S.teams[id];}
function futGames(){const G=BAL.SEASON_GAMES;return Math.max(2,Math.round(G*0.69/11))*11;}   // 36경기 시즌 22경기 · 72 → 55 · 144 → 99 (실제 퓨처스 약 100경기)
function futInit(){const ids=krTeams().map(t=>t.id).concat(FUT_INDEP.map(x=>x.id));const R=rrRounds(ids);const G=BAL.SEASON_GAMES;const F=futGames();const sched=[];
  for(let k=0;k<F;k++){const c=Math.floor(k/R.length),r=k%R.length;const d=Math.floor(k*G/F)+1;for(const [h,a] of R[r]){const fl=c%2===1;sched.push({k,d,home:fl?a:h,away:fl?h:a,res:null});}}
  balanceHome(sched);const rec={};for(const id of ids)rec[id]={w:0,l:0,tie:0,rs:0,ra:0};S.res={s:S.season,v:2,rec,sched,rot:{},log:[],post:null};}
// 2군 출장 순서: 집중 육성 → 실력 순. 야수 9명·투수 6명이 2군 주전, 나머지는 벤치
function futRoles(t){const res=new Set(reserveIds(t));for(const id of t.roster.concat(t.dev||[])){const p=P_(id);if(p)p.resWeek=res.has(id);}
  const ps=[...res].map(P_).filter(Boolean);const fo=p=>t.isUser&&p.resFocus?1:0;
  const bats=ps.filter(p=>!isPitcher(p)).sort((a,b)=>fo(b)-fo(a)||roleVal(b)-roleVal(a)),pits=ps.filter(isPitcher).sort((a,b)=>fo(b)-fo(a)||calcOvr(b)-calcOvr(a));
  bats.forEach((p,i)=>{p.resRole=fo(p)?'focus':i<9?'start':'bench';});pits.forEach((p,i)=>{p.resRole=fo(p)?'focus':i<6?'start':'bench';});
  const avg=a=>a.length?a.reduce((x,p)=>x+roleVal(p),0)/a.length:35;return {bats,pits,str:avg(bats.slice(0,9))*0.55+avg(pits.slice(0,6))*0.45};}
// v162 (R133): 우리 구단이 미국 · 일본이면 1군 밖 선수(40인 · 육성 포함)도 그 단계 리그에서 뛴다 — 주마다 그 단계 수준으로 경기 기록을 쌓음(p.res, 시즌 끝 rhist)
function userFarmWeek(){const t=userTeam();if(!t||!BAL.FARM[t.league])return;const G=lgGames(t)||140;
  for(const id of t.roster.concat(t.dev||[])){const p=P_(id);if(!p||p.inj||p.loan||inEntry(t,id))continue;const tr=uTier(p,t);const st=summaryStat(p,t.league+tr,0.85*7/G);if(isPitcher(p)&&st.pOuts>0){const era=st.pER*27/Math.max(1,st.pOuts);const h1=idHash(p.id,S.season*53+S.day),h2=idHash(p.id,S.season*59+S.day+1);if(st.pGS){st.pW=h1<clamp(0.62-era*0.045,0.12,0.75)?1:0;st.pL=!st.pW&&h2<clamp(0.2+era*0.07,0.2,0.85)?1:0;}else{st.pW=h1<0.05*st.pG?1:0;st.pL=!st.pW&&h2<0.05*st.pG?1:0;}}   /* v175: 주간 요약의 승패 — 예전엔 반올림 때문에 매주 1승 0패 */
    futAdd(p,st);p.resLg=t.league+tr;}}
/* v257 (pace 대만: 한국 구단이 1년 쓰고 놓은 대만 · 일본 선수가 자유계약 FA로 나와 대만 꼴찌가 한 겨울에 A73 · A75 둘을 공짜로 — 2년차 1위): 친정 보류권 — 그 나라 리그 원래 구단(AI)으로 돌아감 · 우리 구단 출신은 FA(우리 우선) */
function homeReturn(p,t,s){if(!p||p.age>33)return false;const lg=p.nat==='TW'?'TW':p.nat==='JP'?'JP':null;if(!lg)return false;let org=null;for(const x of (p.transfers||[]).slice().reverse()){if(x.to===t.name&&/외국인 영입/.test(x.kind||'')){org=Object.values(S.teams).find(q=>q.name===x.from&&q.league===lg);break;}}
  if(!org||org.isUser||!activeT(org)||calcOvr(p)<levelOf(org)-2)return false;const y=1+Math.floor(idHash(p.id,s*13+5)*3);const sal=Math.max(minSal(S.season+1),Math.round(salaryFor(p,lg)/10)*10);
  if(!transferPlayer(p.id,org.id,0,{salary:sal,years:y},'친정 복귀'))return false;if(lg===playLg())news(`[복귀] ${p.name} · ${t.name} → ${org.name} · 친정 복귀 ${y}년 ${money(sal)}`,'league');return true;}
function usReturn(p,t,s){if(p.age>33||calcOvr(p)<BAL.LEVEL_OVR.US-5||rnd()>0.4)return false;const us=overseasTeams().filter(x=>x.league==='US'&&!x.isUser&&activeT(x));if(!us.length)return false;const T=pick(us);const y=ri(1,2);const sal=Math.round(salaryFor(p,'US',1)*0.9/10)*10;
  if(!transferPlayer(p.id,T.id,0,{salary:sal,years:y},'메이저 복귀'))return false;news(`[해외] ${p.name} · ${t.name} → ${T.name} · ${y}년 ${money(sal)} · 메이저 복귀`,'league');return true;}
function setTier(pid,tr){const t=userTeam();const p=P_(pid);if(!p||p.teamId!==t.id||!BAL.FARM[t.league])return '하부 단계가 없는 리그';if(inEntry(t,pid))return '1군 선수 — 먼저 내리기';if(!BAL.FARM[t.league].some(x=>x.t===tr))return '없는 단계';p.tier=tr;return null;}
function reserveWeek(){for(const t of krTeams())futRoles(t);}
// v32 이전 저장(주간 요약 2군)을 시즌 중에 불러오면 남은 날짜만 실제 일정으로 바꾸고 지금까지의 승패는 그대로 둔다
function futMigrate(){const old=S.res&&S.res.s===S.season&&!S.res.sched?S.res.rec:null;futInit();S.res.sched=S.res.sched.filter(g=>g.d>=S.day);
  if(old){let n=0,tot=0;for(const id in old)if(S.res.rec[id]){S.res.rec[id].w=old[id].w||0;S.res.rec[id].l=old[id].l||0;n++;tot+=(old[id].w||0)+(old[id].l||0);}const half=Math.round(tot/Math.max(1,n)/2);for(const f of FUT_INDEP){S.res.rec[f.id].w=half;S.res.rec[f.id].l=half;}}}   // 예전 이름 유지 (역할만 정함)
function sround(v){const f=Math.floor(v);return f+(rnd()<v-f?1:0);}
// 타석 단위 요약: 1군 엔진 대신 능력치로 타석 결과를 뽑고, 팀 득점은 그 타석 결과에서 만든다 (선수 기록과 점수가 어긋나지 않게)
function futBat(side,oppQ,baseQ){const lv=(oppQ-baseQ)*0.6-18;   /* 평균 2군 투수 상대면 2군 기본 타격 환경 (리그 타율 약 .260) */const lines=[];
  const bat=(a,pa)=>{const st=newStat();st.g=1;const pBB=clamp(0.06+(a.eye-50)*0.0015,0.02,0.15),pHR=clamp(0.008+(a.power-50)*0.0009-lv*0.0003,0.002,0.06),avg=clamp(0.2+(a.contact-50)*0.0028+(a.power-50)*0.0004-lv*0.0018,0.12,0.38),pSO=clamp(0.2-(a.contact-50)*0.0015+lv*0.002,0.08,0.38);
    for(let i=0;i<pa;i++){st.pa++;if(rnd()<pBB){st.bb++;continue;}st.ab++;const r=rnd();if(r<pHR/(1-pBB)){st.h++;st.hr++;}else if(r<avg){st.h++;const x=rnd();if(x<0.02)st.d3++;else if(x<0.22)st.d2++;}else if(rnd()<pSO/(1-avg))st.so++;}return st;};
  for(const b of side.bats){const pa=b.pa;lines.push({p:b.p,st:bat(b.p.attrs,pa),ghost:b.ghost||side.indep});}
  const T=newStat();for(const l of lines)for(const k of ['pa','ab','h','hr','bb','so','d2','d3'])T[k]+=l.st[k];
  let runs=Math.max(T.hr,Math.round(T.hr*1.35+(T.h-T.hr)*0.34+T.d2*0.22+T.d3*0.4+T.bb*0.2+gauss()*0.9));
  // 득점·타점 나누기: 홈런 친 타자는 최소 1득점·1타점, 나머지는 출루·안타 비중대로
  for(const l of lines){l.st.r=l.st.hr;l.st.rbi=l.st.hr;}let restR=runs-T.hr,restB=runs-T.hr;
  const wpick=(f)=>{const w=lines.map(f);const tot=w.reduce((a,b)=>a+b,0);if(!tot)return lines[Math.floor(rnd()*lines.length)];let r=rnd()*tot;for(let i=0;i<w.length;i++){r-=w[i];if(r<=0)return lines[i];}return lines[lines.length-1];};
  while(restR-->0)wpick(l=>l.st.h-l.st.hr+l.st.bb).st.r++;while(restB-->0)wpick(l=>l.st.h+0.2).st.rbi++;
  return {lines,T,runs};}
function futPitch(side,opp,won,lost){const ps=side.pitchers;if(!ps.length)return;const outs=27;const sp=ps[0];let spO=clamp(Math.round((sp.p.pos==='SP'?17:9)+gauss()*3-(opp.runs>=6?4:0)),6,24);if(ps.length===1)spO=outs;
  const share=[spO];let left=outs-spO;const rel=ps.slice(1);rel.forEach((r,i)=>{const o=i===rel.length-1?left:Math.min(left,ri(3,6));share.push(o);left-=o;});
  const lines=ps.map((x,i)=>({p:x.p,ghost:x.ghost,st:Object.assign(newStat(),{pG:1,pGS:i===0?1:0,pOuts:share[i]||0})})).filter(l=>l.st.pOuts>0);
  const give=(k,tot)=>{let rest=tot;lines.forEach((l,i)=>{const v=i===lines.length-1?rest:Math.min(rest,sround(tot*l.st.pOuts/outs));l.st[k]=v;rest-=v;});};
  give('pH',opp.T.h);give('pHR',Math.min(opp.T.hr,opp.T.h));give('pBB',opp.T.bb);give('pSO',opp.T.so);give('pR',opp.runs);
  for(const l of lines){l.st.pHR=Math.min(l.st.pHR,l.st.pH);l.st.pER=l.st.pR;l.st.pPit=Math.round(l.st.pOuts*5.2+l.st.pBB*4+l.st.pH*2);}
  if(won){const rl=lines.slice(1);const w=lines[0].st.pOuts>=15||!rl.length?lines[0]:rl[(S.day||0)%rl.length];w.st.pW=1;}   /* v175: 선발이 5회를 못 채운 승리는 구원 투수들이 돌아가며(예전엔 늘 둘째 투수 — 2군 10승 0패) */
  if(lost){const rl=lines.slice(1);const l=lines[0].st.pOuts>=18&&lines[0].st.pR<=2&&rl.length?rl.slice().sort((a,b)=>b.st.pR-a.st.pR||(a.p?a.p.id:0)-(b.p?b.p.id:0))[0]:lines.slice().sort((a,b)=>b.st.pR-a.st.pR)[0];l.st.pL=1;}
  return lines;}
function futSide(id,sq,avgStr,base){const f=FUT_INDEP.find(x=>x.id===id);
  if(f){const A=base.attrs,a=f.adj;const gen=()=>({attrs:{eye:A.eye+a+gauss()*4,power:A.power+a+gauss()*5,contact:A.contact+a+gauss()*4}});return {id,str:avgStr+a,bats:Array.from({length:9},()=>({p:gen(),pa:ri(4,5)})),pitchers:[],q:base.q+a,indep:true};}
  const R=sq[id];const t=S.teams[id];const bats=R.bats.slice(0,9).map(p=>({p,pa:ri(4,5)}));for(const p of R.bats.slice(9))if(rnd()<0.14)bats.push({p,pa:1});
  // 2군 선수가 9명이 안 되면 이름 없는 2군 등록 선수(육성 선수·재활 선수 몫)가 빈자리를 채운다 — 기록은 남기지 않음
  const A0=base.attrs;while(bats.filter(b=>b.pa>1).length<9)bats.push({p:{attrs:{eye:A0.eye-4,power:A0.power-4,contact:A0.contact-4}},pa:ri(4,5),ghost:true});
  const sps=R.pits.filter(p=>p.pos==='SP'),rps=R.pits.filter(p=>p.pos!=='SP');const rot=S.res.rot[id]=(S.res.rot[id]||0)+1;
  const focusSP=sps.filter(p=>p.resRole==='focus');const spList=sps.slice(0,5);while(spList.length<5)spList.push(null);const sp=spList[rot%5];
  const relPool=(rps.length?rps:R.pits).filter(p=>p!==sp&&!spList.includes(p));const pickR=[];const fr=relPool.filter(p=>p.resRole==='focus');for(const p of fr)if(pickR.length<2&&rot%2===0)pickR.push(p);
  const others=relPool.filter(p=>!pickR.includes(p));for(let i=0;pickR.length<2&&i<others.length;i++){const p=others[(rot*2+i)%others.length];if(!pickR.includes(p))pickR.push(p);}
  const nRel=relPool.length>=5?2:relPool.length>=2?1:0;const pitchers=(sp?[{p:sp}]:[{p:{pos:'SP'},ghost:true}]).concat(pickR.slice(0,nRel).filter(p=>p!==sp).map(p=>({p})));
  while(pitchers.length<3)pitchers.push({p:{pos:pitchers.length?'RP':'SP'},ghost:true});
  return {id,str:R.str,bats,pitchers,q:sp?calcOvr(sp):base.q-4,t,focusSP};}
// 시민 구단·군 팀은 개별 선수 없이 「한국 2군 주전 평균 능력 + 팀 보정」으로 경기한다
function futBase(sq){let n=0,e=0,pw=0,c=0,q=0,m=0;for(const id in sq){const R=sq[id];for(const p of R.bats.slice(0,9)){n++;e+=p.attrs.eye;pw+=p.attrs.power;c+=p.attrs.contact;}for(const p of R.pits.filter(p=>p.pos==='SP').slice(0,5)){m++;q+=calcOvr(p);}}n=n||1;return {attrs:{eye:e/n,power:pw/n,contact:c/n},q:m?q/m:52};}
function futAdd(p,st){p.res=Object.assign(newStat(),p.res||{});for(const k in st)if(typeof st[k]==='number')p.res[k]=(p.res[k]||0)+st[k];}
function futLine(p,st){if(isPitcher(p)){const ip=Math.floor(st.pOuts/3)+(st.pOuts%3?'.'+st.pOuts%3:'');return `${p.name} ${ip}이닝 ${st.pR}실점 ${st.pSO}탈삼진${st.pW?' · 승':st.pL?' · 패':''}`;}
  return `${p.name} ${st.ab}타수 ${st.h}안타${st.hr?` ${st.hr}홈런`:''}${st.rbi?` ${st.rbi}타점`:''}${st.bb?` ${st.bb}볼넷`:''}`;}
function futDay(d){if(!S.res||!S.res.sched||S.res.s!==S.season)return;const games=S.res.sched.filter(g=>g.d===d&&!g.res);
  const sq={};for(const t of krTeams())sq[t.id]=futRoles(t);if(!games.length)return;const strs=Object.values(sq).map(x=>x.str);const avgStr=strs.reduce((a,b)=>a+b,0)/strs.length;
  const base=futBase(sq);for(const g of games){const H=futSide(g.home,sq,avgStr,base),A=futSide(g.away,sq,avgStr,base);const bh=futBat(H,A.q,base.q),ba=futBat(A,H.q,base.q);
    if(bh.runs===ba.runs&&rnd()<0.65){const x=rnd()<0.5+(H.str-A.str)*0.02?bh:ba;const ls=x.lines;const on=ls.slice().sort((p,q)=>(q.st.h+q.st.bb)-(p.st.h+p.st.bb))[0];on.st.r++;ls[Math.floor(rnd()*ls.length)].st.rbi++;x.runs++;}   /* 연장전 결승점 (퓨처스는 무승부도 있음) */
    const hw=bh.runs>ba.runs,aw=ba.runs>bh.runs;const lh=H.indep?[]:futPitch(H,ba,hw,aw)||[];const la=A.indep?[]:futPitch(A,bh,aw,hw)||[];
    for(const [side,bat,pit] of [[H,bh,lh],[A,ba,la]])if(!side.indep){for(const l of bat.lines)if(!l.ghost)futAdd(l.p,l.st);for(const l of pit)if(!l.ghost)futAdd(l.p,l.st);}
    g.res={hs:bh.runs,as:ba.runs};const rh=S.res.rec[g.home],ra=S.res.rec[g.away];rh.rs+=bh.runs;rh.ra+=ba.runs;ra.rs+=ba.runs;ra.ra+=bh.runs;
    if(hw){rh.w++;ra.l++;}else if(aw){ra.w++;rh.l++;}else{rh.tie++;ra.tie++;}
    const uid=S.userTeamId;if(g.home===uid||g.away===uid){const home=g.home===uid;const mb=home?bh:ba,mp=home?lh:la;const fo=p=>p.resFocus?1:0;
      const top=mb.lines.filter(l=>l.st.pa>0&&!l.ghost).sort((a,b)=>fo(b.p)-fo(a.p)||(b.st.h*2+b.st.hr*3+b.st.rbi)-(a.st.h*2+a.st.hr*3+a.st.rbi)).slice(0,2).map(l=>({pid:l.p.id,text:futLine(l.p,l.st)}));
      const sp=mp[0];if(sp&&!sp.ghost)top.push({pid:sp.p.id,text:futLine(sp.p,sp.st)});for(const l of mp.slice(1))if(!l.ghost&&l.p.resFocus)top.push({pid:l.p.id,text:futLine(l.p,l.st)});
      S.res.log.unshift({d,opp:home?g.away:g.home,home,us:home?bh.runs:ba.runs,them:home?ba.runs:bh.runs,top});if(S.res.log.length>10)S.res.log.length=10;}}
  if(d===BAL.SEASON_GAMES)futPost();}
function futPct(r){return (r.w+r.l)?r.w/(r.w+r.l):0;}
function futStand(div){if(!S.res)return [];return Object.entries(S.res.rec).filter(([id])=>futDivOf(id)===div).map(([id,r])=>({id,t:futTeam(id),...r,pct:futPct(r)})).filter(x=>x.t).sort((a,b)=>b.pct-a.pct||b.w-a.w||(b.rs-b.ra)-(a.rs-a.ra)||String(a.id).localeCompare(String(b.id)));}
function futNext(){if(!S.res||!S.res.sched)return null;const uid=S.userTeamId;return S.res.sched.find(g=>!g.res&&g.d>=S.day&&(g.home===uid||g.away===uid))||null;}
// 퓨처스 챔피언결정전 (2025년부터 KBO가 도입한 방식): 각 리그 1위 vs 상대 리그 2위 준결승 → 결승, 단판
function futQuick(a,b){const sa=a.str,sb=b.str;let x=Math.max(0,Math.round(4.5+(sa-sb)*0.12+gauss()*2.4)),y=Math.max(0,Math.round(4.5+(sb-sa)*0.12+gauss()*2.4));if(x===y){if(rnd()<0.5+(sa-sb)*0.02)x++;else y++;}return {as:x,bs:y,w:x>y?a.id:b.id};}
function futPost(){if(!S.res||S.res.post)return;const N=futStand('N'),So=futStand('S');if(N.length<2||So.length<2)return;
  const sq={};for(const t of krTeams())sq[t.id]=futRoles(t);const strs=Object.values(sq).map(x=>x.str);const avg=strs.reduce((a,b)=>a+b,0)/strs.length;
  const strOf=id=>{const f=FUT_INDEP.find(x=>x.id===id);return {id,str:f?avg+f.adj:sq[id].str};};
  const s1=futQuick(strOf(N[0].id),strOf(So[1].id)),s2=futQuick(strOf(So[0].id),strOf(N[1].id));const semi=[{a:N[0].id,b:So[1].id,...s1},{a:So[0].id,b:N[1].id,...s2}];
  const f=futQuick(strOf(s1.w),strOf(s2.w));const fin={a:s1.w,b:s2.w,...f};const champ=fin.w;const runner=champ===fin.a?fin.b:fin.a;
  S.res.post={semi,final:fin,champ,runner,n1:N[0].id,s1:So[0].id};const ct=futTeam(champ);
  const prize=BAL.FUT_PRIZE||3000;if(S.teams[champ]){S.teams[champ].cash+=prize;S.teams[champ].fin.other+=prize;}if(S.teams[runner]){S.teams[runner].cash+=Math.round(prize/3);S.teams[runner].fin.other+=Math.round(prize/3);}
  const uid=S.userTeamId;const sc=g=>`${futTeam(g.a).name} ${g.as}:${g.bs} ${futTeam(g.b).name}`;
  news(`[퓨처스] 챔피언결정전 — 준결승 ${sc(semi[0])}, ${sc(semi[1])} · 결승 ${sc(fin)} → ${ct.name} 우승${S.teams[champ]?` (상금 ${money(prize)})`:''}`,champ===uid||runner===uid||semi.some(g=>g.a===uid||g.b===uid)?'league':'sys');}
// 2군 집중 육성: 최대 3명. 2군 경기에 우선 출장(주전 몫)할 뿐 성장 포인트를 공짜로 주지 않는다 (출장이 늘어 성장 계수가 조금 오름)
function resFocusList(){const ut=userTeam();return ut.roster.concat(ut.dev).map(P_).filter(p=>p&&p.resFocus);}
function setResFocus(pid,on){const ut=userTeam();const p=P_(pid);if(!p||(!ut.roster.includes(pid)&&!ut.dev.includes(pid)))return '우리 구단 선수가 아님';
  if(!on){delete p.resFocus;delete p.wgoal;return null;}if(!reserveIds(ut).includes(pid))return '1군 주전·주요 투수는 이미 1군에서 뛰고 있어 2군 집중 대상이 아님';
  if(resFocusList().length>=3&&!p.resFocus)return '2군 집중 육성은 최대 3명까지';p.resFocus=true;return null;}
function resFocusWarn(){const L=resFocusList();const by={};for(const p of L){const k=isPitcher(p)?(p.pos==='SP'?'선발':'불펜'):p.pos;by[k]=(by[k]||0)+1;}
  const w=[];for(const k in by)if(by[k]>=2)w.push(`${POS_KO[k]||k} ${by[k]}명이 겹쳐 2군에서도 출장을 나눠 가짐`);for(const p of L)if(!reserveIds(userTeam()).includes(p.id))w.push(`${p.name}: 지금 1군 주전이라 2군 집중이 적용되지 않음`);return w;}
function reserveTable(){if(!S.res)return [];return futStand('N').concat(futStand('S')).map(x=>({...x,div:futDivOf(x.id)})).sort((a,b)=>b.pct-a.pct||b.w-a.w);}
/* v218 (R191): 그 시즌 2군 기록(시즌 중 p.res · 끝난 뒤 rhist) — 숙제가 바꾼 것 · 반기 · 결산 · 카드가 같이 씀 */
function farmSt(p,s){if(!p)return null;s=s==null?S.season:s;if(p.res&&s===S.season&&(p.res.g||p.res.pG))return p.res;const h=(p.rhist||[]).find(x=>x&&x.s===s&&x.st&&(x.st.g||x.st.pG));return h?h.st:null;}
function reserveSeasonEnd(s){for(const id in S.players){const p=S.players[id];if(!p.res)continue;const st=p.res;if(st.g||st.pG){p.rhist=(p.rhist||[]);const t=p.teamId!=null?S.teams[p.teamId]:null;const fk=p.resLg&&t&&BAL.FARM[t.league]?p.resLg:null;p.rhist.push(fk?{s,tn:`${t.name} · ${farmKo(t.league,+fk.slice(-1))}`,st,lg:fk}:{s,tn:t?t.name:'-',st});delete p.resLg;while(p.rhist.length>((p.userLink||p.exUser)?4:1))p.rhist.shift();}delete p.res;p.resWeek=false;}
  const tb=reserveTable();S.resHist=S.resHist||[];if(S.res&&S.res.sched&&!S.res.post)futPost();const P=S.res&&S.res.post;const c=P?futTeam(P.champ):tb[0]&&tb[0].t;const cr=c&&S.res.rec[c.id];if(c)S.resHist.push({s,champ:c.name,w:cr?cr.w:0,l:cr?cr.l:0,runner:P?futTeam(P.runner).name:null,n1:P?futTeam(P.n1).name:null,s1:P?futTeam(P.s1).name:null,cid:c.id});if(S.resHist.length>20)S.resHist.shift();S.res=null;}


// ---------- 성장 원장 · 숨은 상한 · 생일 ----------
// 성장 원장: 우리 선수(연계 선수 포함)의 모든 성장 점검을 날짜별로 남긴다 (최근 160건)
function ledgerAdd(p,e){p.ledger=p.ledger||[];p.ledger.push(e);const cap=p.teamId===S.userTeamId?160:30;if(p.ledger.length>cap)p.ledger.splice(0,p.ledger.length-cap);}   /* v118: 우리 선수가 아니면 최근 30줄만 (저장 크기) */
// v118 (R100): 선수가 리그에 오래 남게 되면서 저장이 커짐 → 개막 때 정리: 지난 시즌 경기별 기록 삭제 · 다른 구단 선수의 성장 기록 30줄·사건 기록 12줄만
function savePrune(){const uid=S.userTeamId;for(const id in S.players){const p=S.players[id];if(p.gl)delete p.gl;if(p.teamId===uid){if(p.log&&p.log.length>40)p.log=p.log.slice(-40);continue;}if(p.rhist&&p.rhist.length>5)p.rhist=p.rhist.slice(-5);const t=p.teamId!=null?S.teams[p.teamId]:null;const far=t&&t.league!=='KR'&&!p.userLink&&!p.exUser;   /* 우리와 인연 없는 해외 구단 선수: 최근 5시즌 기록 · 성장 기록 10줄 */
    const c=p.retired?12:far?10:30;if(p.ledger&&p.ledger.length>c)p.ledger=p.ledger.slice(-c);if(p.log&&p.log.length>8)p.log=p.log.slice(-8);if(far&&p.hist&&p.hist.length>5)p.hist=p.hist.slice(-5);}}
/* ======================= v172 (R143): 10시즌 자동 진행 점검 — 리그 수준 닻 · AI 자금 바닥 · 스타 해외 진출 / 라이벌 · 상대 구단 소식 · 출전 불만 =======================
   새 규칙은 게임 난수를 쓰지 않는다(idHash). 수치는 LONG_FX 한곳. */
const LVA0={JP:71.2,US:80.7,TW:58.1};
const LONG_FX={plGrow:{TW:1,US:1,JP:1},chaseGap:8,chaseWp:0.6,chaseUp:3,chaseN:2,poachMax:4,rookK:0.6,ballK:0.5,ballDead:0.03,ballStep:0.05,ballLo:0.9,ballHi:1.12,nudge:0.8,nudgeMax:1.5,nudgeMaxPl:1.5,nudgePl:{TW:0,US:0,JP:0.5},dead:0.6,cutAge:30,cutGap:2,cutP:0.5,farmAge:29,refill:2,refillMax:6,aiFloor:300000,starOut:0.6,starMax:3,cmpMax:2,cmpGap:2,cmpEvery:10,cmpFrom:30,cmpMor:6,stayBase:0.3,rvMor:1,rvRep:1};
function lgStarters(lg){const a=[];for(const t of Object.values(S.teams))if(t.league===lg&&!t.isUser&&activeT(t))for(const id of (t.lineup||[]).concat(t.rotation||[])){const q=P_(id);if(q&&!q.retired)a.push(q);}return a;}
function lgLevelNow(lg){const a=lgStarters(lg);return a.length>=18?a.reduce((x,q)=>x+calcOvr(q),0)/a.length:null;}
function lgAnchorInit(){S.lvA={};for(const lg of Object.keys(BAL.LEAGUES)){if(lg==='KR')continue;const v=lgLevelNow(lg);if(v!=null)S.lvA[lg]=r1(v);}}
function lgTarget(lg){S.lvA=S.lvA||{};if(S.lvA[lg]==null){const A=lgLevelNow(lg);if(A==null)return null;S.lvA[lg]=LVA0[lg]!=null?LVA0[lg]:r1(A);}return S.lvA[lg];}
/* 겨울마다: 리그 주전 평균이 처음 수준에서 벗어난 만큼 AI 구단 1군 선수를 조금 되돌린다(우리 구단 · 우리 출신 선수는 그대로) */
function lgAnchor(){const out={};for(const lg of Object.keys(BAL.LEAGUES)){if(lg==='KR')continue;const A=lgLevelNow(lg);const T=lgTarget(lg);if(A==null||T==null)continue;const d=T-A;if(Math.abs(d)<LONG_FX.dead)continue;const nm=lg===playLg()?((LONG_FX.nudgePl||{})[lg]!=null?LONG_FX.nudgePl[lg]:LONG_FX.nudgeMaxPl):LONG_FX.nudgeMax;   /* v252: 대만은 맡으면 AI도 시즌 중 성장 · 닻 없음(일본은 +3 부풀어 예전대로) */const sh=r1(clamp(d,-nm,nm)*LONG_FX.nudge);   /* v190 (R162): 맡은 리그는 AI도 돈이 돌아 FA가 리그에 남음 — 되돌리는 힘을 키움 */if(!sh)continue;
    for(const t of Object.values(S.teams)){if(t.league!==lg||t.isUser||!activeT(t))continue;for(const id of t.roster){const p=P_(id);if(!p||p.retired||p.userLink||p.exUser||p.loan||(p.tier||1)!==1)continue;if(sh>0&&p.age>=34)continue;for(const k in p.attrs)if(typeof p.attrs[k]==='number')p.attrs[k]=clamp(r1(p.attrs[k]+sh),10,99);if(p.pot!=null&&p.pot<calcOvr(p))p.pot=r1(calcOvr(p));}autoLineup(t);}out[lg]=sh;}return out;}
function tierLvl(p,t){const tr=p.tier||1;if(tr===1)return levelOf(t);return t.league==='US'?(tr===2?BAL.LEVEL_OVR.US2:BAL.LEVEL_OVR.US3):t.league==='JP'?BAL.LEVEL_OVR.JP2:levelOf(t)-8;}
/* 해외 AI 구단의 세대 교체: 서른 넘어 그 단계 수준에 못 미치는 선수는 절반쯤 팀을 떠난다(예전에는 34세부터만 — 10시즌 뒤 평균 나이 +3.5세 · 수준 −2.5) */
function osCut(p,t){if(!p||p.userLink||p.exUser||p.loan)return false;const h=idHash(p.id,S.season*7+3);if((p.tier||1)>1&&p.age>=LONG_FX.farmAge)return h<LONG_FX.cutP;return p.age>=LONG_FX.cutAge&&calcOvr(p)<tierLvl(p,t)-LONG_FX.cutGap&&h<LONG_FX.cutP;}
function lgRefillAdj(lg){const A=lgLevelNow(lg);const T=lgTarget(lg);return A!=null&&T!=null?clamp((T-A)*LONG_FX.refill,0,LONG_FX.refillMax):0;}
/* 우리 리그 AI 구단의 SS급 자국 선수는 더 높은 리그로 — 한 해 리그에서 3명까지(한국 86 · 대만 77 · 일본 88부터) */
function aiStarOut(){const lg=playLg()||'KR';if(lg==='US')return [];const out=[];const thr=Math.min(88,levelOf({league:lg})+20);const usT=overseasTeams().filter(x=>x.league==='US'&&!x.isUser&&activeT(x)),jpT=overseasTeams().filter(x=>x.league==='JP'&&!x.isUser&&activeT(x));
  const ts=lrLgTeams(lg).filter(t=>!t.isUser).sort((a,b)=>idHash(a.id,S.season*3+1)-idHash(b.id,S.season*3+1));
  for(const t of ts){if(out.length>=LONG_FX.starMax)break;const c=t.roster.map(P_).filter(p=>p&&!p.loan&&!p.retired&&p.age<=31&&!(lg==='KR'?isFgn(p):isFgnIn(p,lg))&&calcOvr(p)>=thr&&(p.lockUntil||0)<=S.clock&&idHash(p.id,S.season*13+1)<LONG_FX.starOut).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];if(!c)continue;
    const dl=calcOvr(c)>=BAL.LEVEL_OVR.US+1&&usT.length?'US':(lg!=='JP'&&jpT.length?'JP':usT.length?'US':null);if(!dl)continue;const pool=(dl==='US'?usT:jpT).slice().sort((a,b)=>idHash(a.id,c.id+S.season)-idHash(b.id,c.id+S.season));const T=pool[0];
    const fee=Math.round(Math.min(T.cash*0.5,calcValue(c)*1.6)/100)*100;if(!transferPlayer(c.id,T.id,fee,{salary:Math.round(salaryFor(c,dl)*1.1/10)*10,years:3},'해외 이적'))continue;autoLineup(t);out.push(c.id);
    news(`[해외 진출] ${c.name}(${t.name} · 종합 ${Math.round(calcOvr(c))}) → ${T.name} · 이적료 ${money(fee)}`,'overseas');}
  return out;}
/* 맡은 일본 · 대만 리그의 AI 구단: 외국인이 계약 만료로 빠진 자리를 겨울마다 다시 채운다(처음 인원까지 — 예전에는 7시즌 뒤 절반) */
function fgnCnt(t){return t.roster.map(P_).filter(p=>p&&!p.retired&&(p.tier||1)===1&&isFgnIn(p,t.league)).length;}
function fgn0Init(){S.fgn0={};for(const lg of ['JP','TW']){const ts=Object.values(S.teams).filter(t=>t.league===lg&&!t.isUser&&activeT(t));if(ts.length)S.fgn0[lg]=Math.round(ts.reduce((a,t)=>a+fgnCnt(t),0)/ts.length);}}
function aiFgnRefill(){const lg=playLg();if(lg!=='JP'&&lg!=='TW')return 0;const R=LR(lg);const tgt=R&&R.fgn&&R.fgn.ent?R.fgn.ent:4;let n=0;   /* v252: AI도 리그 제도 외국인 수까지(처음 평균 2명 → 우리만 4명 채워 2년차 점프 · 대만 3/3 2년차 1위) */
  for(const t of lrLgTeams(lg)){if(t.isUser)continue;let g=0;while(fgnCnt(t)<tgt&&g++<4){const need=needOf(t);const k=idHash(t.id,S.season*11+g);const p=genPlayer({pos:need.length?need[0]:(k<0.5?'SP':pick(ROSTER_TEMPLATE)),age:25+Math.floor(k*7),lvl:levelOf(t)+3+Math.round(k*4),nat:k<0.55?'US':k<0.75?'CB':k<0.9?'MX':'KR'});registerPlayer(p);addToTeam(p,t,{salary:Math.round(salaryFor(p,lg)*1.3/10)*10,years:1});p.transfers.push({s:S.season,from:'해외',to:t.name,fee:0,kind:'외국인 영입'});n++;
      news(`[외국인] ${t.name} · ${p.name} 영입 · ${NAT_KO[p.nat]||p.nat} · ${POS_KO[p.pos]||p.pos}`,'league');}if(g)autoLineup(t);}return n;}
/* ---------- 라이벌 ---------- */
/* v175 (R146): 라이벌은 구단마다 하나 — 같은 리그(미국은 지구) 안에서 짝을 지음. 같은 연고끼리 먼저, 나머지는 고정 순서로 둘씩. 홀수면 남은 한 구단은 첫 구단을 라이벌로 */
const CITY_XY={서울:[37.57,126.98],대구:[35.87,128.6],수원:[37.26,127.03],광주:[35.16,126.85],인천:[37.46,126.71],대전:[36.35,127.38],부산:[35.18,129.08],창원:[35.23,128.68],
  도쿄:[35.68,139.69],오사카:[34.69,135.5],삿포로:[43.06,141.35],후쿠오카:[33.59,130.4],나고야:[35.18,136.91],히로시마:[34.39,132.46],요코하마:[35.44,139.64],센다이:[38.27,140.87],사이타마:[35.86,139.65],치바:[35.61,140.12],고베:[34.69,135.2],
  타이베이:[25.03,121.57],가오슝:[22.63,120.3],타이중:[24.15,120.67],타이난:[22.99,120.21],신베이:[25.01,121.46],타오위안:[24.99,121.3],
  뉴욕:[40.71,-74.01],댈러스:[32.78,-96.8],샌디에이고:[32.72,-117.16],시카고:[41.88,-87.63],마이애미:[25.76,-80.19],애틀랜타:[33.75,-84.39],보스턴:[42.36,-71.06],볼티모어:[39.29,-76.61],탬파베이:[27.95,-82.46],토론토:[43.65,-79.38],클리블랜드:[41.5,-81.69],디트로이트:[42.33,-83.05],캔자스시티:[39.1,-94.58],미네소타:[44.98,-93.27],휴스턴:[29.76,-95.37],애너하임:[33.84,-117.91],시애틀:[47.61,-122.33],새크라멘토:[38.58,-121.49],필라델피아:[39.95,-75.17],워싱턴:[38.91,-77.04],신시내티:[39.1,-84.51],밀워키:[43.04,-87.91],피츠버그:[40.44,-80],세인트루이스:[38.63,-90.2],로스앤젤레스:[34.05,-118.24],샌프란시스코:[37.77,-122.42],피닉스:[33.45,-112.07],덴버:[39.74,-104.99]};
function rivalMap(comp){const ts=compTeams(comp).filter(activeT).slice().sort((a,b)=>idHash(a.id,31)-idHash(b.id,31)||a.id-b.id);const M={};const city=n=>String(n||'').split(' ')[0];const left=[];const by={};for(const t of ts)(by[city(t.name)]=by[city(t.name)]||[]).push(t);
  for(const c of Object.keys(by).sort()){const g=by[c];while(g.length>=2){const a=g.shift(),b=g.shift();M[a.id]=b.id;M[b.id]=a.id;}if(g.length)left.push(g[0]);}
  /* v176 (R147): 남은 구단은 가까운 연고끼리(CITY_XY) — 모르는 도시는 맨 뒤 */
  const D=(a,b)=>{const p=CITY_XY[city(a.name)],q=CITY_XY[city(b.name)];if(!p||!q)return 1e6+Math.abs(idHash(a.id,31)-idHash(b.id,31));const dy=p[0]-q[0],dx=(p[1]-q[1])*Math.cos((p[0]+q[0])/2*Math.PI/180);return Math.sqrt(dx*dx+dy*dy);};
  left.sort((a,b)=>a.id-b.id);while(left.length>=2){let bi=0,bj=1,bd=Infinity;for(let x=0;x<left.length;x++)for(let y=x+1;y<left.length;y++){const d=D(left[x],left[y]);if(d<bd-1e-9){bd=d;bi=x;bj=y;}}const b=left.splice(bj,1)[0],a=left.splice(bi,1)[0];M[a.id]=b.id;M[b.id]=a.id;}
  if(left.length&&ts.length>1){const a=left[0];M[a.id]=ts.filter(t=>t.id!==a.id).sort((x,y)=>D(a,x)-D(a,y)||x.id-y.id)[0].id;}return M;}
function rivalOfTeam(t){if(!t)return null;const id=rivalMap(compOf(t))[t.id];return id!=null?S.teams[id]:null;}
function rivalPick(ut){const R=rivalOfTeam(ut);return R?R.id:null;}
function rivalId(){const ut=userTeam();if(!ut)return null;const R=S.rival;if(!R||R.v!==3||R.me!==ut.id||!S.teams[R.id]||compOf(S.teams[R.id])!==compOf(ut)){const id=rivalPick(ut);if(id==null){S.rival=null;return null;}S.rival={v:3,me:ut.id,id,s:S.season,hist:R&&R.me===ut.id&&R.id===id?(R.hist||[]):[]};}return S.rival.id;}
function rivalTeam(){const id=rivalId();return id!=null?S.teams[id]:null;}
function isRivalGame(g){const ut=userTeam();const id=rivalId();return !!(g&&id!=null&&(g.home===ut.id&&g.away===id||g.away===ut.id&&g.home===id));}
function rivalH2H(){const ut=userTeam();const o={w:0,l:0,t:0,left:0};if(rivalId()==null)return o;for(const g of S.schedule||[]){if(g.post||!isRivalGame(g))continue;if(!g.res){o.left++;continue;}const my=g.home===ut.id?g.res.hs:g.res.as,op=g.home===ut.id?g.res.as:g.res.hs;if(my>op)o.w++;else if(my<op)o.l++;else o.t++;}return o;}
function rankIn(t){const ts=compTeams(compOf(t));const pc=x=>(x.rec.w||0)/Math.max(1,(x.rec.w||0)+(x.rec.l||0));return ts.filter(x=>pc(x)>pc(t)+1e-9).length+1;}
function rivalInfo(){const R=rivalTeam();if(!R)return null;const ut=userTeam();const h=rivalH2H();const hist=(S.rival.hist||[]);return {team:R,h,my:rankIn(ut),rk:rankIn(R),hist,up:hist.filter(x=>x.w>x.l).length,down:hist.filter(x=>x.w<x.l).length};}
/* 경기 날: 라이벌전 승패가 주전의 사기에 조금(+1 / −0.5), 주마다 순위가 뒤바뀌면 소식 */
function rivalDay(d){const ut=userTeam();if(S.phase!=='season'||rivalId()==null)return;const g=(S.schedule||[]).find(x=>x.day===d&&!x.post&&isRivalGame(x));
  if(g&&g.res){const my=g.home===ut.id?g.res.hs:g.res.as,op=g.home===ut.id?g.res.as:g.res.hs;if(my!==op){const dv=my>op?LONG_FX.rvMor:-LONG_FX.rvMor/2;const hurt=new Set((S.grievances||[]).map(x=>x.pid));for(const id of ut.lineup.concat(ut.rotation)){const p=P_(id);if(p&&!hurt.has(p.id))p.morale=clamp((p.morale==null?60:p.morale)+dv,0,100);}}}
  if(d%7===0&&d>=21&&d<=BAL.SEASON_GAMES){const R=S.teams[S.rival.id];const a=rankIn(ut),b=rankIn(R);const st=a<b?1:a>b?-1:0;if(st&&S.rival.ab&&S.rival.ab!==st&&S.rival.abS===S.season)news(st>0?`${R.name} 추월 · 우리 ${a}위`:`${R.name}에 추월당함 · 우리 ${a}위`,'league');if(st){S.rival.ab=st;S.rival.abS=S.season;}}}
function rivalSeasonEnd(){const R=rivalTeam();if(!R)return;const ut=userTeam();const h=rivalH2H();if(h.w+h.l+h.t===0)return;S.rival.hist=(S.rival.hist||[]).filter(x=>x.s!==S.season);S.rival.hist.push({s:S.season,w:h.w,l:h.l,t:h.t});if(S.rival.hist.length>20)S.rival.hist.shift();
  if(h.w!==h.l)ut.rep=clamp(ut.rep+(h.w>h.l?LONG_FX.rvRep:-LONG_FX.rvRep),5,100);news(`${R.name}전 ${h.w}승 ${h.l}패${h.t?` ${h.t}무`:''} · ${h.w>h.l?'우세 · 평판 +1':h.w<h.l?'열세 · 평판 −1':'동률'}`,'league');}
/* ---------- 상대 구단 소식: 겨울 2주차, 우리 리그 구단 셋(라이벌 먼저)이 어디를 보강하려는지 — 실제 약점과 실제 FA 제시 ---------- */
/* v202 (R174): 독주 견제 — 지난 시즌 우리가 1위로 승차 8경기 넘게 · 또는 승률 .600 넘게 앞서면 우리 리그 상위 AI 두 구단이 가장 약한 단위를 실제로 보강(그 리그 FA 먼저 · 없으면 그 리그 베테랑 FA). 선수 · 연봉 · 소식 모두 실제, 난수는 idHash */
function aiChase(){const D=S.dom;const ut=userTeam();if(!D||D.s!==S.season||D.done||!(D.gap>=LONG_FX.chaseGap||D.wp>=LONG_FX.chaseWp))return 0;D.done=1;
  const all=compTeams(compOf(ut)).filter(activeT);const U={};for(const t of all)U[t.id]=teamUnits(t);const lg=ut.league;let n=0;
  for(const t of all.filter(t=>!t.isUser).sort((a,b)=>(a.lastRank||99)-(b.lastRank||99)).slice(0,LONG_FX.chaseN)){let bk=null,bv=0;for(const k of Object.keys(UNIT_KO)){const r=all.filter(x=>U[x.id][k]>U[t.id][k]).length+1;if(r>bv){bv=r;bk=k;}}
    const want=U[t.id][bk]+LONG_FX.chaseUp;const h=idHash(t.id,S.season*37+5);
    let p=S.fa.map(P_).filter(q=>q&&!q.retired&&q.age<=33&&unitOf(q)===bk&&(q.faLg===lg||(!q.faLg&&q.nat===lg))&&!fgnBlock(t,q,salaryFor(q,lg))&&calcOvr(q)>=want-1).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];
    if(p)transferPlayer(p.id,t.id,0,{salary:salaryFor(p,lg),years:2},'FA 영입');
    else{const pos={sp:'SP',rp:'RP',c:'C',dh:'1B'}[bk]||(bk==='inf'?['SS','2B','3B','1B']:['CF','LF','RF'])[Math.floor(h*(bk==='inf'?4:3))];p=genPlayer({pos,age:28+Math.floor(h*4),lvl:Math.round(want),nat:lg==='US'?'US':lg});registerPlayer(p);addToTeam(p,t,{salary:salaryFor(p,lg),years:2});p.transfers.push({s:S.season,from:'FA',to:t.name,fee:0,kind:'FA 영입'});}
    autoLineup(t);n++;news(`[스토브리그] ${t.name} · ${p.name} 영입 · ${UNIT_KO[bk]} 보강 · 독주 견제`,'league');}
  return n;}
function aiWinterNews(){const ut=userTeam();const all=compTeams(compOf(ut)).filter(activeT);const ts=all.filter(t=>!t.isUser);if(ts.length<2)return 0;const rid=rivalId();const U={};for(const t of all)U[t.id]=teamUnits(t);
  const weak=t=>{let bk=null,bv=0;for(const k of Object.keys(UNIT_KO)){const r=all.filter(x=>U[x.id][k]>U[t.id][k]).length+1;if(r>bv){bv=r;bk=k;}}return {k:bk,r:bv};};
  const M=(S.faM&&S.faM.m)||{};let n=0;for(const t of ts.slice().sort((a,b)=>(b.id===rid)-(a.id===rid)||(a.lastRank||99)-(b.lastRank||99)).slice(0,3)){const w=weak(t);const tg=Object.keys(M).map(k=>P_(+k)).filter(p=>p&&p.teamId==null&&(M[p.id].bids||[]).some(b=>b.team===t.id)).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];
    news(`[스토브리그] ${t.name} · ${UNIT_KO[w.k]} ${w.r}위 보강${tg?` · FA ${tg.name} 제시`:''}`,'league');n++;}return n;}
/* ---------- 출전 불만(시즌에 2건까지) · 성적 부진 팀의 스타 이적 요청 ---------- */
/* 공인구: 우리 리그의 경기당 득점이 기준(RG0)에서 벗어나면 다음 시즌 반발력(S.ball)을 ±8% 안에서 조정 — 실제 리그가 공인구를 손보는 것처럼. 모든 구단에 똑같이 */
const RG0={KR:4.5,JP:3.55,TW:4.2,US:4.3};   /* v270 (R244): 실제 기준 — 일본 2025 ~ 2026 약 3.3 ~ 3.8 · 대만 2025 약 4.2 */
function ballUpdate(){const ut=userTeam();const L=ut.league;if(!RG0[L])return null;const ts=lrLgTeams(L);const ids=new Set(ts.map(t=>t.id));let G=0,R=0;for(const g of S.schedule||[]){if(g.post||!g.res||!ids.has(g.home)||!ids.has(g.away))continue;G+=2;R+=g.res.hs+g.res.as;}if(G<ts.length*60)return null;   /* 일정표 결과로 셈(해외 리그는 시즌 끝에 구단 전적이 먼저 비워짐) */const rg=R/G;S.ball=S.ball||{};const b0=S.ball[L]||1;
  if(Math.abs(rg-RG0[L])/RG0[L]<LONG_FX.ballDead)return {rg,b:b0};const nb=Math.round(clamp(clamp(b0*Math.pow(RG0[L]/rg,LONG_FX.ballK),b0-LONG_FX.ballStep,b0+LONG_FX.ballStep),LONG_FX.ballLo,LONG_FX.ballHi)*200)/200;if(Math.abs(nb-b0)<0.005)return {rg,b:b0};S.ball[L]=nb;news(`[리그] 공인구 반발력 ${nb<b0?'↓':'↑'} · 경기당 ${rg.toFixed(1)}점(기준 ${RG0[L]})`,'league');return {rg,b:nb};}
/* ======================= v173 (R144): 돈 쓸 곳 — 새 시설(의료센터 · 전력분석실 · 2군 구장) · 구장 증축/새 구장 · 해외 유소년 아카데미 · 팬 마케팅 · 성과 보너스 =======================
   우리 구단만(AI 구단은 기준값). 금액은 한국 기준 × 리그 돈 규모(invF). 수치는 INV 한곳. 1억 = 2000 */
const INV={max:5,fac:{med:{ko:'의료센터',cost:40000,up:6000},lab:{ko:'전력분석실',cost:30000,up:4000},farm:{ko:'2군 구장',cost:40000,up:6000}},medInj:0.05,medRec:0.05,labMul:0.08,labConf:0.03,farmGrow:0.04,
  seat:[{ko:'외야석 증축',cost:300000,tk:0.10,yrs:1,rep:0},{ko:'내야석 · 특별석 증축',cost:500000,tk:0.20,yrs:1,rep:0},{ko:'새 구장',cost:1200000,tk:0.40,yrs:2,rep:5}],
  acad:{set:120000,run:24000,max:3,pot:8,nat:{CB:'도미니카',AU:'호주',MX:'멕시코'}},
  mkt:[{ko:'안 함',cost:0,tk:0,rep:0},{ko:'지역 광고',cost:30000,tk:0.03,rep:1},{ko:'시즌 캠페인',cost:80000,tk:0.06,rep:2},{ko:'전국 캠페인',cost:160000,tk:0.10,rep:3}],
  bonus:{ps:{ko:'가을야구 진출',cost:40000,mor:2},champ:{ko:'우승',cost:120000,mor:4}},bonusDay:20};
function invF(t){return !t||t.league==='KR'?1:(LG_ECON[t.league]||1);}
function invCost(t,c){return Math.max(100,Math.round(c*invF(t)/100)*100);}
function invOf(t){if(!t.inv)t.inv={med:0,lab:0,farm:0,seat:0,build:null,acad:{},mkt:null,bonus:null};if(!t.inv.acad)t.inv.acad={};return t.inv;}
function invLv(t,k){return t&&t.isUser&&t.inv?(t.inv[k]||0):0;}
function invKey(){return S.phase==='offseason'?S.season+1:S.season;}   /* 지금 정하는 예산이 적용되는 시즌 */
function invPay(ut,cost,fk){if(ut.cash<cost)return `자금 부족 (필요 ${money(cost)})`;ut.cash-=cost;ut.fin[fk]=(ut.fin[fk]||0)+cost;return null;}
function invFacRows(k,lv){if(k==='med')return [['부상 확률',lv?`−${Math.round(INV.medInj*lv*100)}%`:'기본'],['부상 기간',lv?`−${Math.round(INV.medRec*lv*100)}%`:'기본']];if(k==='lab')return [['스카우트 관찰 속도',lv?`+${Math.round(INV.labMul*lv*100)}%`:'기본'],['보고서 정확도',lv?`+${Math.round(INV.labConf*lv*100)}%`:'기본']];return [['2군 · 육성군 성장',lv?`+${Math.round(INV.farmGrow*lv*100)}%`:'기본']];}
function invFacUp(k){const ut=userTeam();const f=INV.fac[k];if(!f)return '잘못된 시설';const I=invOf(ut);const lv=I[k]||0;if(lv>=INV.max)return '최대 레벨';const cost=invCost(ut,f.cost*(lv+1));const e=invPay(ut,cost,'facility');if(e)return e;I[k]=lv+1;news(`${f.ko} Lv.${lv+1} · ${money(cost)}`,'fin');return null;}
function seatInfo(t){const I=invOf(t);const cur=I.seat||0;const nx=I.build?null:(INV.seat[cur]||null);return {lv:cur,tk:cur?INV.seat[cur-1].tk:0,ko:cur?INV.seat[cur-1].ko:'기본 구장',build:I.build?{ko:INV.seat[I.build.lv-1].ko,done:I.build.done,tk:INV.seat[I.build.lv-1].tk}:null,next:nx?{ko:nx.ko,cost:invCost(t,nx.cost),tk:nx.tk,yrs:nx.yrs,rep:nx.rep,open:S.season+nx.yrs}:null};}
function seatBuild(){const ut=userTeam();const I=invOf(ut);if(I.build)return '이미 공사 중';const nx=INV.seat[I.seat||0];if(!nx)return '더 지을 것이 없음';const cost=invCost(ut,nx.cost);const e=invPay(ut,cost,'facility');if(e)return e;I.build={lv:(I.seat||0)+1,done:S.season+nx.yrs,cost};news(`[구장] ${nx.ko} 착공 · ${money(cost)} · ${yr(I.build.done)} 완공`,'fin');return null;}
function invTicketF(t){if(!t||!t.isUser||!t.inv)return 1;const I=t.inv;return 1+(I.seat?INV.seat[I.seat-1].tk:0)+(I.mkt&&I.mkt.s===S.season?INV.mkt[I.mkt.lv].tk:0);}
function acadOpen(nat){const ut=userTeam();const I=invOf(ut);if(!INV.acad.nat[nat])return '아카데미를 세울 수 없는 나라';if(I.acad[nat])return '이미 운영 중';if(Object.keys(I.acad).length>=INV.acad.max)return `아카데미는 ${INV.acad.max}곳까지`;const cost=invCost(ut,INV.acad.set);const e=invPay(ut,cost,'facility');if(e)return e;I.acad[nat]={s:S.season,n:0};news(`[아카데미] ${INV.acad.nat[nat]} 설립 · ${money(cost)}`,'fin');return null;}
function acadClose(nat){const ut=userTeam();const I=invOf(ut);if(!I.acad[nat])return '운영 중이 아님';delete I.acad[nat];news(`[아카데미] ${INV.acad.nat[nat]} 닫음`,'fin');return null;}
function acadIntake(ut){const I=invOf(ut);const out=[];for(const nat of Object.keys(I.acad)){const k=idHash(ut.id*7+nat.charCodeAt(0),S.season*19+5);const p=genPlayer({pos:k<0.45?'SP':pick(ROSTER_TEMPLATE),age:17+Math.floor(k*3),lvl:BAL.LEVEL_OVR.ROOKIE+2+ut.fac.youth*1.2+rookOff(ut.league),potBoost:INV.acad.pot+ut.fac.youth*2.5,nat,conf:clamp(0.4+ut.fac.youth*0.05+invLv(ut,'lab')*INV.labConf,0.1,0.85)});p.youth=true;p.acad=ut.id;p.natv=1;registerPlayer(p);S.youth.push(p.id);I.acad[nat].n=(I.acad[nat].n||0)+1;out.push(p);}
  if(out.length)news(`[아카데미] 유망주 ${out.length}명 · ${out.map(p=>`${p.name}(${INV.acad.nat[p.nat]} ${POS_KO[p.pos]||p.pos} ${p.age}세)`).join(' · ')}`,'scout');return out;}
function mktSet(lv){const ut=userTeam();const I=invOf(ut);const k=invKey();lv=clamp(lv|0,0,INV.mkt.length-1);if(I.mkt&&I.mkt.s===k)return `${yr(k)}년 마케팅은 이미 정함 (${INV.mkt[I.mkt.lv].ko})`;if(!lv)return '예산을 고르기';const cost=invCost(ut,INV.mkt[lv].cost);const e=invPay(ut,cost,'other');if(e)return e;I.mkt={s:k,lv,cost};news(`[마케팅] ${yr(k)} ${INV.mkt[lv].ko} · ${money(cost)} · 입장 +${Math.round(INV.mkt[lv].tk*100)}%`,'fin');return null;}
function bonusOpen(){return S.phase==='offseason'||S.day<=INV.bonusDay;}
function bonusSet(kind){const ut=userTeam();const I=invOf(ut);const B=INV.bonus[kind];const k=invKey();if(!B)return '잘못된 보너스';if(!bonusOpen())return `성과 보너스는 개막 ${INV.bonusDay}일차까지만 약속 가능`;if(I.bonus&&I.bonus.s===k)return `${yr(k)}년 보너스는 이미 약속 (${INV.bonus[I.bonus.k].ko})`;const cost=invCost(ut,B.cost);if(ut.cash<cost)return `자금 부족 (약속 금액 ${money(cost)})`;I.bonus={s:k,k:kind,cost,on:0};if(S.phase==='season')bonusMorale(ut);news(`[보너스] ${yr(k)} ${B.ko} ${money(cost)} 약속 · 사기 +${B.mor}`,'fin');return null;}
function bonusMorale(ut){const I=invOf(ut);if(!I.bonus||I.bonus.on||I.bonus.s!==S.season)return;I.bonus.on=1;const m=INV.bonus[I.bonus.k].mor;for(const id of ut.roster){const p=P_(id);if(p)p.morale=clamp((p.morale==null?60:p.morale)+m,0,100);}}
function invUpkeep(t){if(!t||!t.isUser||!t.inv)return 0;const I=t.inv;let u=0;for(const k in INV.fac)u+=invCost(t,INV.fac[k].up)*(I[k]||0);u+=invCost(t,INV.acad.run)*Object.keys(I.acad||{}).length;return u;}
/* 개막: 유지비 · 공사 완공 · 보너스 사기 */
function invSeasonStart(){const ut=userTeam();if(!ut.inv)return;const I=invOf(ut);const u=invUpkeep(ut);if(u){ut.cash-=u;ut.fin.facility=(ut.fin.facility||0)+u;}
  if(I.build&&S.season>=I.build.done){const b=INV.seat[I.build.lv-1];I.seat=I.build.lv;I.build=null;if(b.rep)ut.rep=clamp(ut.rep+b.rep,5,100);news(`[구장] ${b.ko} 완공 · 입장 +${Math.round(b.tk*100)}%${b.rep?` · 평판 +${b.rep}`:''}`,'fin');}
  bonusMorale(ut);}
/* 시즌 끝: 마케팅 평판 · 보너스 지급 */
function invSeasonEnd(rec){const ut=userTeam();if(!ut.inv)return;const I=invOf(ut);const s=S.season;
  if(I.mkt&&I.mkt.s===s&&I.mkt.lv&&!I.mkt.done){const m=INV.mkt[I.mkt.lv];I.mkt.done=1;ut.rep=clamp(ut.rep+m.rep,5,100);news(`[마케팅] ${m.ko} · 평판 +${m.rep}`,'fin');}
  if(I.bonus&&I.bonus.s===s&&!I.bonus.done){const r=rec?(ut.league==='KR'?(rec.post?(rec.post.champ===ut.id?'champ':postReach(rec.post)[ut.id]||null):null):(rec.user_lpost&&rec.user_lpost!=='미진출'?rec.user_lpost:null)):null;const got=I.bonus.k==='champ'?r==='champ':!!r;const B=INV.bonus[I.bonus.k];
    if(got){const pay=Math.min(Math.max(0,ut.cash),I.bonus.cost);ut.cash-=pay;ut.fin.other=(ut.fin.other||0)+pay;for(const id of ut.roster){const p=P_(id);if(p)p.morale=clamp((p.morale==null?60:p.morale)+3,0,100);}news(`[보너스] ${B.ko} 달성 · ${money(pay)} 지급 · 사기 +3`,'fin');}else news(`[보너스] ${B.ko} 실패 · 지급 없음`,'fin');I.bonus.done=got?1:-1;}}
/* v175 (R146): 시즌 중 2주마다, 우리 리그 구단이 자기 약점 자리에 맞는 우리 비주전에게 먼저 제안(시즌 4건까지 · 트레이드 마감 전). 난수 흐름은 그대로 두고 따로 씀 */
function aiPoachTick(d){const ut=userTeam();if(S.phase!=='season'||d%14!==7||d<14||d>tradeDeadline())return null;if(!S.poach||S.poach.s!==S.season)S.poach={s:S.season,n:0};if(S.poach.n>=LONG_FX.poachMax||S.market.offers.filter(o=>o.status==='open').length>=2)return null;
  const core=new Set(ut.lineup.concat(ut.rotation,ut.closer!=null?[ut.closer]:[]));const mine=ut.roster.concat(ut.dev||[]).map(P_).filter(p=>p&&!core.has(p.id)&&!p.inj&&!p.loan&&!p.dispatch&&p.age<=33&&(p.lockUntil||0)<=S.clock&&!(S.pendingFA||[]).includes(p.id)&&!S.market.offers.some(o=>o.pid===p.id)&&!p.fr&&!(p.offNo&&p.offNo.s===S.season)&&!grownKeep(p,ut));   /* v261: 거절한 선수 · 키운 선수는 시즌 중 먼저 제안 대상 밖 */if(!mine.length)return null;
  const rid=rivalId();const ts=lrLgTeams(ut.league).filter(t=>!t.isUser&&activeT(t)).sort((a,b)=>((S.poach.n%2===0&&b.id===rid)-(S.poach.n%2===0&&a.id===rid))||idHash(a.id,S.season*5+d)-idHash(b.id,S.season*5+d));
  for(const t of ts.slice(0,5)){const need=needOf(t);const best=pos=>t.roster.map(P_).filter(x=>x&&x.pos===pos).reduce((m,x)=>Math.max(m,calcOvr(x)),0);const c=mine.filter(p=>need.includes(p.pos)||calcOvr(p)>best(p.pos)+3).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];if(!c)continue;
    const r0=S.rng;S.rng=(Math.imul(c.id*2654435761|0,S.season*97+d)^0x5a17)|0;let o=null;try{o=makeAIOffer(t,c,true);}finally{S.rng=r0;}if(o){S.poach.n++;return o;}}return null;}
function stayOdds(p){return clamp(LONG_FX.stayBase+((S.mgr&&S.mgr.rep)||30)/200+((p.morale==null?60:p.morale)-50)/200,0.2,0.85);}
function complainTick(){const ut=userTeam();if(S.phase!=='season'||!userGameToday()||!ut.lineup||ut.lineup.length<9||!ut.rotation||!ut.rotation.length)return;const G=ut.rec.w+ut.rec.l+(ut.rec.tie||0);if(G<LONG_FX.cmpFrom||G%LONG_FX.cmpEvery||G>userGames(ut)-10)return;
  if(!S.cmp||S.cmp.s!==S.season)S.cmp={s:S.season,n:0};S.grievances=S.grievances||[];if(S.cmp.n>=LONG_FX.cmpMax||S.grievances.length)return;
  const lu=new Set(ut.lineup),rot=new Set(ut.rotation);const ov=id=>{const q=P_(id);return q?calcOvr(q):99;};const minL=Math.min(...ut.lineup.map(ov)),minR=Math.min(...ut.rotation.map(ov));let best=null;
  for(const id of ut.entry||[]){const p=P_(id);if(!p||p.inj||p.promise||p.apology||p.loan||p.cmpS===S.season)continue;let gap;if(isPitcher(p)){if(p.pos!=='SP'||rot.has(p.id))continue;gap=calcOvr(p)-minR;}else{if(lu.has(p.id)||((p.cur&&p.cur.g)||0)>G*0.5)continue;const vOf=(x,pos)=>pos==='DH'?offVal(x)+5:posOvr(x,pos);gap=-99;for(const id of ut.lineup){const pos=ut.pos[id];if(!pos||(pos!=='DH'&&pos!==p.pos&&pos!==p.pos2))continue;const cp=P_(id);if(cp)gap=Math.max(gap,vOf(p,pos)-vOf(cp,pos));}}   /* v232 (R205): 출전 불만 = 자기가 설 수 있는 자리(같은 포지션 · 2포지션 · 지명)의 주전보다 나을 때만 — 종합만 보고 C 60이 CF 57보다 낫다며 면담 → C 72 자리를 꿰차던 것 */
    if(gap<LONG_FX.cmpGap||idHash(p.id,S.season*31+G)>0.6)continue;if(!best||gap>best.gap)best={p,gap,kind:'play'};}
  if(!best&&G>=60){const n=compTeams(compOf(ut)).length;if(rankIn(ut)>=n-2&&(ut.lastRank||0)>=n-2){const c=ut.roster.map(P_).filter(p=>p&&!p.inj&&!p.loan).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,3).filter(p=>p.age>=26&&p.age<=33&&p.cmpS!==S.season&&!p.fr&&idHash(p.id,S.season*37+2)<0.5)[0];if(c)best={p:c,gap:0,kind:'out'};}}
  if(!best)return;const p=best.p;p.cmpS=S.season;S.cmp.n++;p.morale=clamp((p.morale==null?60:p.morale)-LONG_FX.cmpMor,0,100);S.grievances.push({pid:p.id,s:S.season,kind:best.kind,gap:r1(best.gap),on:(p.cur&&p.cur.g)||0,n:G,exp:S.clock+3});
  news(best.kind==='out'?`${p.name} · 이적 요청 · 면담`:`${p.name} · 출전 불만 · 면담`,'contract');}
function idHash(id,k){let x=(id*2654435761+k*40503)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return (x>>>0)/4294967296;}
// 숨은 상한: 선수 id로 정해져 저장이 필요 없고 난수 흐름도 바꾸지 않는다. 잠재력 + 포지션 모양 ± 8, 지금 능력 + 3 이상
function capOf(p){if(p._cap)return p._cap;const keys=isPitcher(p)?PIT_KEYS:BAT_KEYS;const sh=POS_SHAPE[p.pos]||{};const c={};keys.forEach((k,i)=>{c[k]=clamp(Math.round(Math.max(p.attrs[k]+3,(p.pot||60)+(sh[k]||0)*0.6+(idHash(p.id,i+1)-0.5)*16)),20,99);});Object.defineProperty(p,'_cap',{value:c,enumerable:false,writable:true});return c;}
function nearCap(p){const c=capOf(p);return Object.keys(c).filter(k=>p.attrs[k]>=c[k]-2);}
// 생일: id로 정해짐. 나이는 KBO처럼 해가 바뀔 때(시즌 종료 뒤) 한 살씩, 생일은 표시와 축하 소식용
function bdOf(p){const m=1+Math.floor(idHash(p.id,77)*12);const dim=[31,28,31,30,31,30,31,31,30,31,30,31][m-1];return {m,d:1+Math.floor(idHash(p.id,78)*dim)};}
function dateOf(day){const G=BAL.SEASON_GAMES;const start=Date.UTC(2026,2,28),end=Date.UTC(2026,8,30);const t=new Date(start+(end-start)*Math.min(1,Math.max(0,(day-1)/Math.max(1,G-1))));return {m:t.getUTCMonth()+1,d:t.getUTCDate()};}
function bdayTick(day){const a=dateOf(day),b=day>1?dateOf(day-1):{m:a.m,d:a.d-1};const ut=userTeam();for(const id of ut.roster.concat(ut.dev)){const p=P_(id);if(!p)continue;const bd=bdOf(p);const v=bd.m*100+bd.d,lo=b.m*100+b.d,hi=a.m*100+a.d;if(v>lo&&v<=hi){p.morale=Math.min(100,(p.morale||60)+3);if(ut.lineup.includes(id)||ut.rotation.includes(id))news(`[생일] ${p.name} · 사기 +3`,'n');}}}
// ---------- 단기 목표 (2군 집중 육성 선수에게 코치가 주는 주간 목표) ----------
const WGOAL={hits:{t:n=>`2군 안타 ${n}개`,a:'contact',v:st=>st.h},onb:{t:n=>`2군 출루 ${n}번`,a:'eye',v:st=>st.h+st.bb},hr:{t:n=>`2군 홈런 ${n}개`,a:'power',v:st=>st.hr},inn:{t:n=>`2군 ${n}이닝 이상 · 평균자책 4.50 이하`,a:'stamina',v:st=>Math.floor(st.pOuts/3),ok:(st,b)=>((st.pER-b.pER)*27/Math.max(1,st.pOuts-b.pOuts))<=4.5},k:{t:n=>`2군 탈삼진 ${n}개`,a:'stuff',v:st=>st.pSO}};
function wgoalNew(p,d){const per=7*futGames()/BAL.SEASON_GAMES;const isP=isPitcher(p);let kind,n;
  if(isP){kind=p.pos==='SP'?(rnd()<0.5?'inn':'k'):'k';n=kind==='inn'?Math.max(3,Math.round(per*(p.pos==='SP'?1.1:0.45))):Math.max(2,Math.round(per*(p.pos==='SP'?0.9:0.4)*(0.7+(p.attrs.stuff-50)*0.012)));}
  else{const r=rnd();kind=p.attrs.power>=58&&r<0.35?'hr':r<0.7?'hits':'onb';const pa=per*4.3;n=kind==='hr'?1:kind==='hits'?Math.max(2,Math.round(pa*0.27)):Math.max(3,Math.round(pa*0.36));}
  p.wgoal={s:S.season,from:d,kind,n,base:Object.assign(newStat(),p.res||{}),text:WGOAL[kind].t(n)};}
function wgoalTick(d){const ut=userTeam();for(const p of resFocusList()){if(!reserveIds(ut).includes(p.id)){delete p.wgoal;continue;}const g=p.wgoal;
  if(g&&g.s===S.season&&d-g.from>=7){const st=Object.assign(newStat(),p.res||{});const W=WGOAL[g.kind];const got=W.v(st)-W.v(g.base);const ok=got>=g.n&&(!W.ok||W.ok(st,g.base));
    p.wgoals=(p.wgoals||[]).concat({s:S.season,d,text:g.text,got,ok});if(p.wgoals.length>12)p.wgoals.shift();
    if(ok){const k=W.a;const add=0.4;p.attrs[k]=Math.min(99,r1(p.attrs[k]+add));ledgerAdd(p,{s:S.season,l:`${yr(S.season)}시즌 ${d}일차`,d:r1(add/(isPitcher(p)?4:6)),o:r1(calcOvr(p)),c:{[k]:add},f:[`단기 목표 달성 (${g.text})`]});news(`[단기 목표] ${p.name} 「${g.text}」 달성 (${got}) — ${ATTR_KO[k]} +${add}`,'contract');}
    else news(`[단기 목표] ${p.name} 「${g.text}」 미달 (${got})`,'n');delete p.wgoal;}
  if(!p.wgoal&&S.phase==='season'&&d<BAL.SEASON_GAMES-3)wgoalNew(p,d);}}
// ---------- 구단 도전과제 (보상은 칭호·기록실 표시만) ----------
const ACH=[['w1','첫 승','정규 시즌 첫 승리'],['season','한 시즌 완주','정규 시즌을 끝까지 치름'],['st5','5연승','정규 시즌 5연승'],['st10','10연승','정규 시즌 10연승'],['sho','완봉승','상대를 0점으로 막고 승리'],['big','대승','10점 차 이상 승리'],['ouch','대패','10점 차 이상 패배 (기록은 기록)'],['ps','가을야구','포스트시즌 진출'],['ks','한국시리즈','한국시리즈 진출'],['champ','우승','한국시리즈 우승'],['as3','올스타 사관학교','올스타 3명 이상 배출'],['asmvp','별 중의 별','우리 선수가 올스타전 MVP'],['fut','퓨처스 제패','퓨처스 챔피언결정전 우승'],['trade','첫 트레이드','선수 교환 트레이드 성사'],['fgn','외국인 지명','외국인 선수 지명'],['r1','1라운드 계약','드래프트 1라운드 지명 선수와 계약'],['abroad','해외로','우리가 키운 선수가 해외 진출'],['wgoal','작은 목표','단기 목표 5번 달성'],['farmA','팜 A등급','팜 등급 A 달성'],['black','흑자 경영','시즌 결산 흑자'],
  ['mis1','오늘의 미션','경기 미션 첫 성공'],['mis10','미션왕','경기 미션 10번 성공'],['mis50','미션 중독','경기 미션 50번 성공'],['tier2','어려운 걸로 ','미션 고난도 단계 도달'],['comeback4','4점은 점수도 아니다','4점 차 이상 열세를 뒤집고 승리'],['walkoff','끝내기','9회 이후 끝내기 승리'],['ext','밤은 길다','연장 승리'],['lose1','한 끗','1점 차 패배 5번 (기록은 기록)'],['st5l','버티면 된다','정규 시즌 5연패'],['hr3','대포 3방','한 경기 팀 홈런 3개'],['k12','탈삼진 쇼','한 경기 팀 탈삼진 12개'],['sb3','뛰는 야구','한 경기 도루 3개'],['nohit','노히트','선발이 9이닝 무안타'],['cg','혼자 다 던졌다','선발 9이닝 완투'],['sv30','수호신','마무리 시즌 30세이브'],['hd20','7·8회의 사나이','시즌 20홀드'],['sb30','대도','시즌 30도루'],['hr30','거포','시즌 30홈런'],['avg350','타격 기계','300타수 이상 3할5푼'],['coach3','코치진 완성','코치 3명 이상 고용'],['hof1','전설을 키우다','우리 출신 명예의 전당 헌액'],['drive3','감독의 색깔','감독 지시 한 시즌 3번 사용']];
function achGet(k){S.ach=S.ach||{};if(S.ach[k])return;S.ach[k]={s:S.season,d:S.phase==='season'?S.day:'OFF'+S.week};const a=achList().find(x=>x.k===k);if(a){news(`[도전과제] 「${a.t}」 달성 · ${a.d}`,'league');S.achNew=(S.achNew||[]).concat(a.t).slice(-5);}}
function achCheck(){const ut=userTeam();if(!ut||ut.league!=='KR')return;S.ach=S.ach||{};
  if(S.phase==='season'){if(ut.rec.w>=1)achGet('w1');const sk=teamStreak(ut);if(sk.win&&sk.n>=5)achGet('st5');if(sk.win&&sk.n>=10)achGet('st10');
    const g=S.schedule.filter(x=>x.res&&!x.post&&(x.home===ut.id||x.away===ut.id)).sort((a,b)=>b.day-a.day)[0];if(g&&g.day===S.day){const us=g.home===ut.id?g.res.hs:g.res.as,th=g.home===ut.id?g.res.as:g.res.hs;if(us>th&&th===0)achGet('sho');if(us-th>=10)achGet('big');if(th-us>=10)achGet('ouch');}
    if(S.post&&S.post.s===S.season&&postReach(S.post)&&postReach(S.post)[ut.id])achGet('ps');}
  const A=S.allstar;if(A&&A.s===S.season){const mine=['blue','red'].flatMap(k=>A.squads[k].best.concat(A.squads[k].picks)).filter(x=>x.tid===ut.id).length;if(mine>=3)achGet('as3');if(A.game.mvp&&P_(A.game.mvp)&&P_(A.game.mvp).teamId===ut.id)achGet('asmvp');}
  const ws=Object.values(S.players).reduce((a,p)=>a+((p.wgoals||[]).filter(x=>x.ok).length),0);if(ws>=5)achGet('wgoal');if(farmGrade(ut).g==='A')achGet('farmA');}
function achList(){S.ach=S.ach||{};const sr=serKo();return ACH.map(([k,t,d])=>({k,t:k==='ks'?sr:t,d:(k==='ks'||k==='champ')?d.replace('한국시리즈',sr):d,got:S.ach[k]||null}));}   /* v185: 시리즈 이름은 맡은 리그대로 */
// ---------- 팜 등급 (EA: FARM 등급) — 유소년 시설·스카우트 조직·육성 코치를 묶은 등급 ----------
function farmGrade(t){const y=t.fac?t.fac.youth:1,sc=t.fac?t.fac.scout:1;const dv=t.staff?staffP(t,'dev'):0;const pts=(y-1)*14+(sc-1)*9+dv*30+4;const g=pts>=50?'A':pts>=32?'B':pts>=16?'C':pts>=6?'D':'E';return {g,pts:Math.round(pts),parts:[['유소년 시설',`Lv.${y}`],['스카우트 조직',`Lv.${sc}`],['육성 코치',dv>=1.2?'뛰어남':dv>=0.6?'보통':dv>0?'약함':'없음']]};}
// ---------- 재계약 일괄 (EA: 계약 안 한 선수 일괄 계약) ----------
function renewDemandOf(p){const ut=userTeam();let dem=Math.max(salaryFor(p),(p.contract?p.contract.salary:0)*1.05);if(calcOvr(p)>=68&&presOf(ut)<22&&p.age<=29)dem*=1.25;if(p.age>=33)dem*=0.85;if(p.grudge)dem*=1.15;if(isFr(p,ut))dem*=DEV_FX.frRenew;else if(homegrown(p,ut))dem*=DEV_FX.hgRenew;   /* v165: 원클럽 할인 */return Math.round(dem/10)*10;}
function renewYears(p){return isFgn(p)||p.age>=32?1:p.age>=28?2:3;}   /* v256 (평가봇 v255 ③ 계약 절벽): 요구대로 재계약 = 외국인 · 32세 이상 1년 · 28 ~ 31세 2년 · 27세 이하 3년(모두 2년이라 만료가 한 해에 몰려 일본 5년차 25명 · 핵심 11명) */
function renewAll(only){const ut=userTeam();const out=[];const skip=[];const ids=(only?only.filter(x=>S.pendingFA.includes(x)):[...S.pendingFA]).sort((a,b)=>calcValue(P_(b))-calcValue(P_(a)));for(const pid of ids){const p=P_(pid);if(!p||p.teamId!==ut.id||p.grudge)continue;const sal=renewDemandOf(p);if(budgetCheck(p,sal,0)){skip.push(p.name);continue;}const yrs=renewYears(p);p.contract={salary:sal,years:yrs};p.renewed=S.season;S.pendingFA=S.pendingFA.filter(x=>x!==pid);out.push(`${p.name} ${yrs}년 ${money(sal)}`);}
  if(out.length)news(`일괄 재계약 (요구액 그대로): ${out.join(', ')}`,'contract');if(skip.length)news(`연봉 예산이 모자라 일괄 재계약에서 빠진 선수: ${skip.join(', ')}`,'contract');out.skip=skip;return out;}

// ---------- 해외 하부 리그 (미국 2군·3군, 일본 2군) ----------
// 하부 리그는 팀·일정을 따로 만들지 않는다. 해외 구단 안에서 같은 유형(야수/투수) 13위 밖이면 하부로 내려가 하부 수준에서 꾸준히 뛴다
function farmKo(lg,tier){const F=(BAL.FARM[lg]||[]).find(x=>x.t===tier);return tier===1?(lg==='US'?'메이저':BAL.LEAGUES[lg]?BAL.LEAGUES[lg].short+' 1군':'1군'):(F?F.ko:'하부');}
function farmTierOf(p,t){const F=BAL.FARM[t.league];if(!F)return 1;const same=t.roster.map(P_).filter(x=>x&&!x.retired&&isPitcher(x)===isPitcher(p)).sort((a,b)=>calcOvr(b)-calcOvr(a));const k=same.findIndex(x=>x.id===p.id);const rank=k<0?same.filter(x=>calcOvr(x)>calcOvr(p)).length:k;
  if(rank<13)return 1;if(F.length===1)return F[0].t;return calcOvr(p)>=F[0].lvl-3?F[0].t:F[1].t;}
// 시즌 중간·끝에 우리 출신 선수의 승격·강등을 소식으로 알린다
function farmCheck(){for(const t of overseasTeams()){if(!BAL.FARM[t.league])continue;for(const id of t.roster){const p=P_(id);if(!p||p.retired)continue;const nt=farmTierOf(p,t);const old=p.tier||1;
  if(nt!==old&&(p.userLink||p.exUser||t.isUser)){const mv=`${farmKo(t.league,old)} → ${farmKo(t.league,nt)}`;if(t.isUser)news(`[${nt<old?'콜업':'강등'}] ${p.name} · ${mv}`,'contract');else news(`[해외] ${p.name} · ${t.name} · ${mv}${nt<old?' ↑':' ↓'}`,nt<old?'alumni':'overseas');}
  if(nt>1)p.tier=nt;else delete p.tier;}}}

// ---------- 볼 만한 경기 (관전 정지 조건) ----------
// 오늘 우리 경기에 「보고 싶은 순간」이 있으면 이유를 돌려준다. 자동 진행은 설정에 따라 여기서 멈춘다
const WATCH_KO={pin:'관심 선수',rookie:'신인 첫 1군 출전',role:'새 역할 첫 경기',race:'순위 경쟁',alumni:'판매한 선수와 맞대결'};
function watchReasons(){const g=userGameToday();if(!g||g.res||S.phase!=='season')return [];const ut=userTeam();const opp=S.teams[g.home===ut.id?g.away:g.home];const out=[];
  const starters=new Set(ut.lineup.concat([ut.rotation[ut.rotIdx%Math.max(1,ut.rotation.length)]]));
  for(const id of S.pins||[]){const p=P_(id);if(p&&p.teamId===ut.id&&starters.has(id)&&!(isPitcher(p)?p.cur.pGS:p.cur.g)){out.push({k:'pin',text:`관심 선수 ${p.name} 이번 시즌 첫 ${isPitcher(p)?'선발 등판':'선발 출전'}`});break;}}   // 매일 뛰는 주전이면 멈추지 않게: 시즌 첫 선발만
  for(const id of ut.roster){const p=P_(id);if(!p||p.deb||p.age>25)continue;if(starters.has(id)||(isPitcher(p)&&ut.bullpen.slice(0,6).includes(id))){out.push({k:'rookie',text:`${p.name} 1군 데뷔 가능`});break;}}
  for(const id of ut.lineup){const p=P_(id);if(p&&p.posTrain==null&&p.lastPos&&p.lastPos!==ut.pos[id]&&p.lastPos!=='-'){out.push({k:'role',text:`${p.name} ${POS_KO[ut.pos[id]]||ut.pos[id]} 첫 경기`});break;}}
  {const sp=P_(ut.rotation[ut.rotIdx%Math.max(1,ut.rotation.length)]);if(sp&&sp.lastPos==='RP'&&!out.some(x=>x.k==='role'))out.push({k:'role',text:`${sp.name} 불펜 → 선발 첫 등판`});}
  if(S.day>=BAL.SEASON_GAMES*0.6&&!g.post){const st=standings(compOf(ut));const r=st.findIndex(t=>t.id===ut.id),o=st.findIndex(t=>t.id===opp.id);if(r>=0&&o>=0){const gb=Math.abs((st[r].rec.w-st[r].rec.l)-(st[o].rec.w-st[o].rec.l))/2;if((r<=5||o<=5)&&Math.abs(r-o)<=2&&gb<=2)out.push({k:'race',text:`${r+1}위 vs ${o+1}위 (${gb}경기 차)`});}}
  const al=opp.roster.map(P_).find(p=>p&&p.exUser&&opp.lineup.concat(opp.rotation).includes(p.id));if(al)out.push({k:'alumni',text:`옛 제자 ${al.name}(${opp.name.split(' ').pop()})와 맞대결`});
  return out;}
// ---------- 성장 단계 사건: 첫 선발·첫 승·첫 세이브 (우리 선수, 데뷔 이후) ----------
function careerMs(p,b,lg){if(p.teamId!==S.userTeamId)return;{const side=lg.home===S.userTeamId?1:0;const ps=lg.pos&&lg.pos[side]&&lg.pos[side][p.id];p.lastPos=ps||(b.pGS?'SP':b.pG?'RP':p.lastPos);}if(!p.deb)return;p.ms=p.ms||{};const opp=S.teams[lg.home===S.userTeamId?lg.away:lg.home];const vs=opp?opp.name:'';
  if(b.pGS&&!p.ms.gs1){p.ms.gs1={s:S.season,d:S.day};news(`[첫 선발] ${p.name}, ${vs}전 1군 첫 선발 등판 — ${Math.floor(b.pOuts/3)}이닝 ${b.pR}실점`,'growth');}
  if(b.pW&&!p.ms.w1){p.ms.w1={s:S.season,d:S.day};news(`[첫 승] ${p.name} · ${vs}전 · 1군 첫 승`,'growth');}
  if(b.pSV&&!p.ms.sv1){p.ms.sv1={s:S.season,d:S.day};news(`[첫 세이브] ${p.name}, ${vs}전 1군 첫 세이브`,'growth');}}
// ---------- 첫 관심 선수 고르기 (처음 10분: 고르고 → 훈련 정하고 → 지켜보고 → 첫 점검에서 결과 확인) ----------
function firstPickCands(){const ut=userTeam();const L0=ut.roster.concat(ut.dev).map(P_).filter(p=>p&&p.age<=25&&!isFgn(p)).map(p=>{const dg=diagnose(p);return {p,dg,room:(p.scout?p.scout.est:p.pot)-calcOvr(p)};}).sort((a,b)=>b.room-a.room);/* v96: 투수·야수 가장 큰 성장 여지 한 명씩은 꼭 넣고 나머지 한 자리 (예전 필터는 위 3명이 같은 쪽이면 섞이지 않았음) */const out=[L0.find(x=>isPitcher(x.p)),L0.find(x=>!isPitcher(x.p))].filter(Boolean);for(const x of L0){if(out.length>=3)break;if(!out.includes(x))out.push(x);}return out.sort((a,b)=>b.room-a.room);}
function firstPick(pid,focus){const ut=userTeam();const p=P_(pid);if(!p||(!ut.roster.includes(pid)&&!ut.dev.includes(pid)))return '우리 선수가 아님';p.focus=focus||'balance';S.pins=S.pins||[];if(!S.pins.includes(pid))S.pins.unshift(pid);
  if(reserveIds(ut).includes(pid)&&resFocusList().length<3)setResFocus(pid,true);S.firstPick={pid,s:S.season,d:S.day,focus:p.focus,ovr:r1(calcOvr(p)),attrs:JSON.parse(JSON.stringify(p.attrs)),seen:false};return null;}
function firstPickResult(){const F=S.firstPick;if(!F)return null;const p=P_(F.pid);if(!p)return null;const L=(p.ledger||[]).filter(e=>e.s===F.s&&!/동계|겨울/.test(e.l));if(!L.length)return {p,F,pending:true,next:nextCheck()};const e=L[0];
  const fk=F.focus!=='balance'?F.focus:null;const fd=fk?r1(p.attrs[fk]-F.attrs[fk]):null;return {p,F,e,fk,fd,d:r1(calcOvr(p)-F.ovr)};}
// ---------- 선수 교환 트레이드 (EA 2011의 「가치 비교 + 거절 이유」를 우리 식으로) ----------
// 유저가 한국 AI 구단에 제안 → AI는 운영 목표(우승 도전·리빌딩 등)에 맞춰 가치를 따지고, 포지션 공백·인원·외국인 정원도 확인. 거절하면 이유를 문장으로 알려 준다
function tradeDeadline(){const R=LR(userTeam().league);return dayAt(R?R.tdl:0.7);}   /* v155: 리그마다 (한국 70% · 일본 68% · 미국 65%) */
function tradeOpen(){return S.phase==='offseason'||S.day<=tradeDeadline();}
/* v251 (R224 — 광우: 「트레이드할 때 신인 지명권 넣는 건 어떰 · 실존하기도 함」): 신인 지명권 — 다음 두 드래프트의 1 ~ 3라운드를 주고받음. S.pk['연|라운드|원래 구단'] = 지금 가진 구단(없으면 원래 구단) */
const PICK_FX={rounds:3,years:2,base:[9000,3500,2800],pos:[1.4,0.7],fut:0.9,aim:{rebuild:1.25,contend:0.8,money:0.9,race:1}};
function pickYear0(){return S.phase==='offseason'?S.season+1:S.season;}
function pickKey(y,r,tid){return y+'|'+r+'|'+tid;}
function pickParse(k){const a=String(k).split('|').map(Number);return {y:a[0],r:a[1],t:a[2]};}
function pickOwner(k){S.pk=S.pk||{};const o=S.pk[k];return o!=null&&S.teams[o]?o:pickParse(k).t;}
function pickTeams(lg){return draftLeagueTeams(lg);}
function pickOrderEst(y,lg){const T=pickTeams(lg).slice();const wp=t=>{const n=(t.rec&&t.rec.w||0)+(t.rec&&t.rec.l||0);return n?t.rec.w/n:0.5;};if(y===S.season&&S.phase==='season'){const g=T.reduce((a,t)=>a+((t.rec&&t.rec.w||0)+(t.rec&&t.rec.l||0)),0)/Math.max(1,T.length);if(g>=10)return T.sort((a,b)=>wp(a)-wp(b)||a.id-b.id);}
  if(y<=S.season+1&&T.some(t=>t.lastRank))return T.sort((a,b)=>(b.lastRank||5)-(a.lastRank||5)||a.id-b.id);return null;}   /* 첫 시즌 개막 전(지난 순위 없음)은 순번 미정 */   /* 시즌 10경기부터 지금 승률 · 그 전엔 지난 시즌 순위 · 그 뒤 해는 모름 */
function pickProj(k){const {y,t}=pickParse(k);const T=S.teams[t];if(!T)return null;const O=pickOrderEst(y,T.league);if(!O)return null;const i=O.findIndex(x=>x.id===t);return i<0?null:{no:i+1,n:O.length,est:!(y===S.season&&S.phase==='season')};}
function pickVal(k,forT){const {y,r}=pickParse(k);if(!(r>=1&&r<=PICK_FX.rounds))return 0;const P=pickProj(k);let f=P?PICK_FX.pos[0]-(PICK_FX.pos[0]-PICK_FX.pos[1])*(P.no-1)/Math.max(1,P.n-1):1;if(!P||P.est)f*=PICK_FX.fut;let v=PICK_FX.base[r-1]*f;const a=forT?aimOf(forT):null;if(a)v*=PICK_FX.aim[a]||1;return Math.round(v);}
function pickList(tid){const T=S.teams[tid];if(!T)return [];const y0=pickYear0();const L=pickTeams(T.league);const out=[];for(let y=y0;y<y0+PICK_FX.years;y++)for(let r=1;r<=PICK_FX.rounds;r++)for(const o of L){const k=pickKey(y,r,o.id);if(pickOwner(k)===tid)out.push(k);}return out;}
function pickInfo(k,forT){const {y,r,t}=pickParse(k);const P=pickProj(k);return {k,y,r,orig:t,owner:pickOwner(k),no:P?P.no:null,est:P?P.est:true,v:pickVal(k,forT)};}
function pickBoard(y,lg){const O=pickOrderEst(y,lg);if(!O)return [];const out=[];let no=0;for(let r=1;r<=PICK_FX.rounds;r++)for(const t of O){no++;out.push({no,r,orig:t.id,owner:pickOwner(pickKey(y,r,t.id))});}return out;}
function pickClean(){if(!S.pk)return;const y0=pickYear0();for(const k of Object.keys(S.pk))if(pickParse(k).y<y0)delete S.pk[k];}
function tradeVal(t,p){const a=aimOf(t)||'race';let v=calcValue(p);const ovr=calcOvr(p);const lvl=levelOf(t);
  if(a==='contend')v*=ovr>=lvl?1.15:0.9;else if(a==='rebuild')v*=p.age<=24?1.25:p.age>=30?0.75:1;else if(a==='money')v*=p.contract?clamp(1.1-p.contract.salary/Math.max(1,calcValue(p))*0.8,0.7,1.1):1;
  if(p.age<=23&&a!=='contend')v*=1.08;return v;}   // 도움말: 연차가 적은 유망주는 트레이드 시장에서 환영받는다
/* v259 (R232 — 속도: 노랑이 AI 구단의 22세 A73 · 21세 A74 주전을 트레이드로 사 와 3년차 1위 · 우승): AI도 키운 유망주를 지킴 — 25세 이하 · 잠재 ≥ 리그 수준 +4 · 종합 ≥ 리그 수준 −4(1군급)면 재건 구단이라도 트레이드 불가 · 매물 · 젊은 후보에서 빠짐. 우리 쪽 「키운 선수 지키기」(v258 grownKeep)와 같은 생각 — 약팀은 남이 키운 유망주를 사 오지 않고 드래프트 · 육성 · FA · 외국인으로 큼 */
function aiKeep(p,t){if(!p||!t||t.isUser||p.teamId!==t.id||p.age>25||p.loan||isFgnIn(p,t.league))return false;const lv=levelOf(t);return (p.pot||0)>=lv+8&&calcOvr(p)>=lv-4;}   /* v262 (R235): 잠재 +4 → +8(리그 수준) — 일본에서 젊은 보강 길이 거의 막혀 해마다 오름이 깨지던 것(첫 1위 없음 · 5 · 없음 → 5 · 5 · 5) */
function tradeCore(t){const top=t.roster.map(P_).filter(Boolean).sort((a,b)=>calcValue(b)-calcValue(a)).slice(0,2).map(p=>p.id);if(!t.isUser)for(const id of t.roster){if(!top.includes(id)&&aiKeep(P_(id),t))top.push(id);}return top;}
function tradeEval(tid,give,get,cash,pk){const t=S.teams[tid];const ut=userTeam();cash=Math.max(0,Math.round(+cash||0));const G=give.map(P_).filter(Boolean),R=get.map(P_).filter(Boolean);const why=[];const GP=((pk&&pk.give)||[]).filter(k=>t&&pickOwner(k)===ut.id),RP=((pk&&pk.get)||[]).filter(k=>t&&pickOwner(k)===tid);   /* v251: 지명권 */
  if(!t||t.isUser||t.league!==ut.league||!lrLiveLg(t.league))return {ok:false,why:['같은 리그 AI 구단과만 트레이드 가능']};
  if(!tradeOpen())return {ok:false,why:[`트레이드 마감(${tradeDeadline()}일차)이 지남 · 시즌이 끝나면 다시 열림`]};
  if((!G.length&&!GP.length)||(!R.length&&!RP.length))return {ok:false,why:['주고받을 선수 · 지명권을 하나 이상씩 고르기']};if(!G.length&&!R.length)return {ok:false,why:['선수가 한 명 이상 오가야 함 · 지명권끼리는 안 됨']};if(G.length>3||R.length>3)return {ok:false,why:['한 번에 3명까지 주고받을 수 있음']};if(GP.length>3||RP.length>3)return {ok:false,why:['지명권은 한 번에 3장까지']};
  if(G.some(p=>p.teamId!==ut.id||p.loan)||R.some(p=>p.teamId!==tid||p.loan))return {ok:false,why:['임대 중이거나 소속이 맞지 않는 선수가 있음']};
  if(cash>ut.cash)return {ok:false,why:['얹어 줄 현금이 부족함']};
  const key='trade'+tid+':'+S.clock;const used=(S.market.attempts[key]||0);if(used>=3)return {ok:false,why:[`${t.name}: 오늘은 더 이상 트레이드 이야기를 하지 않겠다고 함 (하루 3번)`]};
  // 인원·포지션·외국인 정원 (EA: 타자 9명·투수 6명 미만, 포지션 공백이면 실패 → 우리는 1군 최소 인원 규칙으로)
  const after=(team,out,inn)=>{const ids=team.roster.filter(id=>!out.some(p=>p.id===id)).concat(inn.map(p=>p.id));const ps=ids.map(P_);const pit=ps.filter(isPitcher).length;return {n:ids.length,pit,bat:ids.length-pit,c:ps.filter(p=>p.pos==='C').length,ps};};
  const A=after(t,R,G),U=after(ut,G,R);
  if(A.pit<BAL.MIN_PITCHERS)why.push(`${t.name}의 투수가 ${A.pit}명이 되어 모자람 (최소 ${BAL.MIN_PITCHERS}명)`);if(A.bat<10)why.push(`${t.name}의 야수가 ${A.bat}명이 되어 모자람 (최소 10명)`);if(A.c<1)why.push(`${t.name}에 포수가 없어짐 — 포지션 문제로 불가능`);
  if(A.n>BAL.MAX_ROSTER)why.push(`${t.name}의 선수단 정원(${BAL.MAX_ROSTER}명)을 넘음`);
  if(U.pit<BAL.MIN_PITCHERS||U.bat<10||U.c<1)why.push(`우리 팀이 ${U.c<1?'포수 없이':U.pit<BAL.MIN_PITCHERS?`투수 ${U.pit}명으로`:`야수 ${U.bat}명으로`} 남게 됨`);if(U.n>BAL.MAX_ROSTER)why.push(`우리 1군 정원(${BAL.MAX_ROSTER}명)을 넘음`);
  {const tf=fgnList(t).filter(p=>!R.includes(p)).map(p=>({p,sal:p.contract?p.contract.salary:0})).concat(G.filter(isFgn).map(p=>({p,sal:p.contract?p.contract.salary:0})));if(G.some(isFgn)&&!fgnFits(tf))why.push(`${t.name}의 외국인 정원이 넘침`);
    const uf=fgnList(ut).filter(p=>!G.includes(p)).map(p=>({p,sal:p.contract?p.contract.salary:0})).concat(R.filter(isFgn).map(p=>({p,sal:p.contract?p.contract.salary:0})));if(R.some(isFgn)&&!fgnFits(uf))why.push('우리 외국인 정원이 넘침');}
  // 받는 쪽 포지션 공백: 그 포지션 선수를 다 내주고 받는 선수 중 대체가 없으면
  for(const p of R){if(isPitcher(p))continue;const left=A.ps.filter(x=>x.pos===p.pos).length;if(left===0&&!['DH'].includes(p.pos))why.push(`${t.name}에 ${POS_KO[p.pos]||p.pos}가 남지 않음 — 포지션 문제로 어렵다고 함`);}
  {const kp=R.filter(p=>aiKeep(p,t));if(kp.length)why.push(`${kp.map(p=>p.name).join('·')} · 키운 유망주라 내줄 수 없다고 함`);}const core=tradeCore(t);const cp=R.filter(p=>core.includes(p.id)&&!aiKeep(p,t));if(cp.length&&aimOf(t)!=='rebuild')why.push(`${cp.map(p=>p.name).join('·')}${josa(cp[cp.length-1].name,'은','는').slice(cp[cp.length-1].name.length)} 팀의 핵심 선수라 내줄 수 없다고 함`);
  const vGet=G.reduce((a,p)=>a+tradeVal(t,p),0)+GP.reduce((a,k)=>a+pickVal(k,t),0)+cash*(aimOf(t)==='money'?1.3:1),vGive=R.reduce((a,p)=>a+tradeVal(t,p),0)+RP.reduce((a,k)=>a+pickVal(k,t),0);   /* v251: 지명권 가치(라운드 · 예상 순번 · 상대 운영 목표) */const need=vGive*(1.08+DIFF_TRADE[diffNow()]+(R.length>G.length?0.04:0)-(ddlRush(t)?0.05:0));   /* v102: 마감 직전 정리하려는 구단은 5% 덜 받아도 응함 */
  {const ci=capInfo(t);const d=G.reduce((a,p)=>a+capPayOf(p,ut),0)-R.reduce((a,p)=>a+capPayOf(p,t),0);if(ci&&d>0&&ci.use+d>ci.lim)why.push(`${josa(t.name,'이','가')} 샐러리캡(상한 ${money(ci.lim)})을 넘게 됨 — 지금 ${money(ci.use)}, 받으면 약 ${money(ci.use+d)}.`);}
  const ratio=vGive?vGet/vGive:9;if(vGet<need)why.push(`손해를 본다고 생각함 — 그쪽 판단으로 받는 가치가 내주는 가치의 ${Math.round(ratio*100)}% (${Math.round(need/Math.max(1,vGive)*100)}% 이상이어야 응함). ${ratio<0.8?'가치 차이가 큼':'조금만 더 얹으면 됨'}.`);
  const hard=why.some(w=>!/손해를 본다고/.test(w));const chance=hard?0:Math.round(clamp(vGive?vGet/need:1,0,1)*100);
  // v69: 거절 이유 한 줄 — 상대가 원하는 자리 · 모자란 가치(현금 환산). 계산은 위 판정과 같은 값
  const wants=tradeWants(t);const fit=G.filter(p=>wants.includes(p.pos));const short=Math.max(0,Math.round(need-vGet));const cashNeed=short?Math.ceil(short/(aimOf(t)==='money'?1.3:1)/1000)*1000:0;
  const posWhy=why.find(w=>/포지션|포수가|투수가|야수가|남게 됨/.test(w));const kind=!why.length?null:posWhy?'포지션':why.some(w=>/핵심 선수/.test(w))?'핵심':why.some(w=>/정원/.test(w))?'정원':short?'손해':'규정';
  const hint=[];if(wants.length)hint.push(`${josa(t.name,'이','가')} 원하는 자리: ${wants.map(x=>POS_KO[x]||x).join('·')}${G.length?(fit.length?` — 우리 제안의 ${fit.map(p=>p.name).join('·')} 해당`:' — 우리 제안엔 없음'):''}`);
  {const am=aimOf(t);const AH={contend:'우승 도전 중 — 지금 1군에서 통할 선수(종합 '+Math.round(levelOf(t))+' 이상)를 15% 더 쳐주고, 아직 아닌 선수는 10% 덜 쳐줌',rebuild:'리빌딩 중 — 24세 이하는 25% 더, 30세 이상은 25% 덜 쳐줌',money:'재정 회복 중 — 현금은 30% 더, 연봉이 비싼 선수는 덜 쳐줌',race:'가을야구 경쟁 중 — 23세 이하 유망주를 8% 더 쳐줌'};if(am&&AH[am])hint.unshift(`${t.name} 사정: ${AH[am]}`);}
  if(ddlRush(t))hint.push(`트레이드 마감 ${ddlLeft()?'D-'+ddlLeft():'당일'} — ${josa(t.name,'은','는')} 선수를 정리하려 해서 기준을 5% 낮춤`);
  if(short&&!hard)hint.push(`가치 ${money(short)} 부족 — 현금 ${josa(money(cashNeed),'을','를')} 얹거나 비슷한 가치의 선수를 더하면 응함`);
  if(short&&!hard){const pkFit=pickList(ut.id).filter(k=>!GP.includes(k)).map(k=>({k,v:pickVal(k,t)})).filter(x=>x.v>=short).sort((a,b)=>a.v-b.v)[0];if(pkFit){const I=pickParse(pkFit.k);hint.push(`지명권 · ${yr(I.y)} ${I.r}라운드(가치 ${money(pkFit.v)})를 얹어도 응함`);}}   /* v251 */
  return {ok:!why.length,why,ratio,vGet,vGive,need,chance,hard,needPct:vGive?Math.round(need/vGive*100):0,aim:aimOf(t),tid,give:G.map(p=>p.id),get:R.map(p=>p.id),gpk:GP,rpk:RP,cash,wants,fit:fit.map(p=>p.id),short,cashNeed,kind,hint};}
function tradeWants(t){const nc=needCats(t);return [...new Set(nc.short.concat(nc.upgrade))].filter(x=>x!=='DH').slice(0,3);}
function tradePropose(tid,give,get,cash,pk){const e=tradeEval(tid,give,get,cash,pk);const t=S.teams[tid];if(t&&e.why&&!/하루 3번|마감|같은 리그|한국 AI|한국 AI|고르기|3명까지|소속|현금/.test(e.why.join(''))){const key='trade'+tid+':'+S.clock;S.market.attempts[key]=(S.market.attempts[key]||0)+1;}
  if(!e.ok)return {ok:false,msg:`${t?t.name:'상대'} 거절: ${e.why[0]}`,why:e.why,ev:e};const ut=userTeam();
  for(const id of e.give){const p=P_(id);const c={...p.contract};S.market.listed=S.market.listed.filter(x=>x!==id);removeFromTeam(ut,p);addToTeam(p,t,c);p.transfers.push({s:S.season,from:ut.name,to:t.name,fee:0,kind:'트레이드'});p.exUser=true;p.coached=true;}
  for(const id of e.get){const p=P_(id);const c={...p.contract};removeFromTeam(t,p);addToTeam(p,ut,c);p.transfers.push({s:S.season,from:t.name,to:ut.name,fee:0,kind:'트레이드'});p.userLink=true;p.joinClock=S.clock;p.joinSnap={s:S.season,c:S.clock,ovr:r1(calcOvr(p)),val:calcValue(p),attrs:JSON.parse(JSON.stringify(p.attrs)),role:'트레이드 영입'};p.base=JSON.parse(JSON.stringify(p.attrs));p.valHist=p.valHist||[];p.valHist.push([S.season,calcValue(p)]);}
  if(e.cash){ut.cash-=e.cash;ut.fin.buys+=e.cash;t.cash+=e.cash;t.fin.sales+=e.cash;}
  S.pk=S.pk||{};for(const k of e.gpk)S.pk[k]=t.id;for(const k of e.rpk)S.pk[k]=ut.id;   /* v251: 지명권 넘김 */
  const pkT=k=>{const I=pickParse(k);return `${yr(I.y)} ${I.r}라운드 지명권`;};
  achGet('trade');autoLineup(t);fixLineup(ut);const gn=e.give.map(id=>P_(id).name).concat(e.gpk.map(pkT)).join('·'),rn=e.get.map(id=>P_(id).name).concat(e.rpk.map(pkT)).join('·');
  news(`[트레이드] ${ut.name} ${gn}${e.cash?` + 현금 ${money(e.cash)}`:''} ↔ ${t.name} ${rn}`,'contract');return {ok:true,msg:`트레이드 성사: ${gn} ↔ ${rn}`,ev:e};}
// ---------- 포지션·역할 전환 ----------
// 새 포지션을 훈련하는 동안(경기일·겨울 주 단위로 줄어듦) 수비 불이익이 점점 줄고, 끝나면 주 포지션이 바뀌고 예전 포지션은 부포지션(불이익 3)
function convDays(p,to){if(isPitcher(p))return p.pos==='SP'&&to==='RP'?5:14;return Math.max(5,posPenalty({...p,pos2:null,posTrain:null},to)+2);}
function convOpts(p){if(isPitcher(p))return [p.pos==='SP'?'RP':'SP'].map(to=>({to,days:convDays(p,to),warn:to==='SP'&&p.attrs.stamina<50?`체력 ${Math.round(p.attrs.stamina)} — 선발로는 긴 이닝이 어려움`:null}));
  return ['C','1B','2B','3B','SS','LF','CF','RF','DH'].filter(x=>x!==p.pos).map(to=>({to,days:convDays(p,to),warn:to==='C'&&p.attrs.defense<55?'수비력이 낮아 포수 전환 뒤에도 실책이 잦을 수 있음':(['SS','CF'].includes(to)&&p.attrs.speed<50?'발이 느려 수비 범위가 좁음':null)}));}
function startConv(pid,to){const p=P_(pid);const ut=userTeam();if(!p||(!ut.roster.includes(pid)&&!ut.dev.includes(pid)))return '우리 선수가 아님';if(to===p.pos)return '이미 그 포지션';
  if(isPitcher(p)!==['SP','RP'].includes(to))return '투수는 투수 역할끼리, 야수는 야수 포지션끼리만 바꿀 수 있음';const days=convDays(p,to);p.posTrain={from:p.pos,to,left:days,total:days,s:S.season};news(`${p.name} ${POS_KO[to]||to} 전환 훈련 시작 (약 ${days}일)`,'contract');return null;}
function cancelConv(pid){const p=P_(pid);if(p&&p.posTrain){delete p.posTrain;return null;}return '전환 훈련 중이 아님';}
function convTick(days){for(const t of krTeams()){if(!t.isUser)continue;for(const id of t.roster.concat(t.dev)){const p=P_(id);if(!p||!p.posTrain)continue;p.posTrain.left-=days;
  if(p.posTrain.left<=0){const T=p.posTrain;delete p.posTrain;if(!isPitcher(p))p.pos2=T.from;p.pos=T.to;if(t.pos&&t.pos[id]===T.from&&!isPitcher(p))t.pos[id]=T.to;if(T.to==='RP')p.rpLock=S.season;if(T.to==='SP')delete p.rpLock;if(T.to==='RP'&&t.rotation.includes(id)){t.rotation=t.rotation.filter(x=>x!==id);if(!t.bullpen.includes(id))t.bullpen.push(id);}if(T.to==='SP'&&t.rotation.length<5&&!t.rotation.includes(id)){t.bullpen=t.bullpen.filter(x=>x!==id);if(t.closer===id)t.closer=null;t.rotation.push(id);}fixLineup(t);news(`${p.name} ${POS_KO[T.to]||T.to} 전환 완료${!isPitcher(p)?` — ${POS_KO[T.from]||T.from}는 부포지션으로 남음`:''}`,'contract');}}}}
// ---------- 외국인 선수 (KBO 2026 규정: 외국인 3명 + 아시아쿼터 1명, 넷 다 출전 가능) ----------
// 아시아쿼터 = 일본·대만·호주 국적, 연봉 20만 달러(약 2.8억) 이하. 외국인 계약은 1년. 겨울 3주차에 「외국인 선수 지명」(하위 팀부터)
const ASIA_NAT=['JP','TW','AU','CN'];   // v160: 중국도 아시아쿼터
function isFgn(p){return !!(p&&p.nat&&p.nat!=='KR'&&!p.natv);}   /* v173: 우리 아카데미 출신(natv)은 외국인 정원 밖 */
// 리그별 외국인 규정 — 한국: 외국인 3명 + 아시아쿼터 1명 / 일본: 1군 등록 4명까지(투수·야수 어느 한쪽만 4명은 안 됨, 2군은 제한 없음) / 대만: 구단당 4명 / 미국: 제한 없음
const LG_NAT={KR:'KR',JP:'JP',TW:'TW',US:'US'};
function isFgnIn(p,lg){return !!(p&&p.nat&&LG_NAT[lg]&&p.nat!==LG_NAT[lg]&&!p.natv&&!(lg==='JP'&&p.jpLocal));}   /* v155: 일본 1군 8시즌(일본 FA 자격)을 채운 외국인은 외국인 수에서 빠짐 */
function fgnRuleText(lg){return lg==='JP'?'1군 등록 외국인 5명까지 (투수 · 야수 각 4명까지) · 한 경기 4명 · 선수단은 제한 없음':lg==='TW'?'1군 등록 외국인 4명 · 한 경기 3명':lg==='US'?'외국인 제한 없음':`외국인 ${BAL.FGN.max}명 + 아시아쿼터 1명`;}
// 일본 1군 외국인 4명 규정: 넘치면 실력이 낮은 쪽부터 2군(육성군)으로
function fgnActiveFix(t){if(t.league!=='JP')return [];const moved=[];const on=()=>t.roster.map(P_).filter(p=>p&&isFgnIn(p,'JP'));
  for(let g=0;g<10;g++){const L=on();const np=L.filter(isPitcher).length,nb=L.length-np;if(L.length<=4&&np<=3&&nb<=3)break;const pool=L.length>4?L:np>3?L.filter(isPitcher):L.filter(p=>!isPitcher(p));const w=pool.sort((a,b)=>calcOvr(a)-calcOvr(b))[0];if(!w)break;
    t.roster=t.roster.filter(x=>x!==w.id);t.dev=t.dev||[];t.dev.push(w.id);moved.push(w.name);}
  return moved;}
function fgnList(t){return t.roster.concat(t.dev||[]).map(P_).filter(isFgn);}
function asiaOk(p,sal){return ASIA_NAT.includes(p.nat)&&(sal!=null?sal:(p.contract?p.contract.salary:0))<=BAL.FGN.asiaCap;}
function fgnFits(list){if(list.length<=BAL.FGN.max)return true;if(list.length>BAL.FGN.max+1)return false;return list.some(x=>asiaOk(x.p,x.sal));}
function fgnBlock(t,p,sal,skip){if(t&&t.league==='TW'&&isFgnIn(p,'TW')&&!(t.isUser||t.league===playLg())){const n=t.roster.concat(t.dev||[]).map(P_).filter(x=>x&&x.id!==p.id&&isFgnIn(x,'TW')).length;return n>=4?'대만 프로야구는 구단당 외국인 4명까지':null;}if(!t||t.league!=='KR'||!isFgn(p))return null;const cur=fgnList(t).filter(x=>x.id!==p.id&&x.id!==skip).map(x=>({p:x,sal:x.contract?x.contract.salary:0}));if(t.isUser&&S.faM&&S.faM.m)for(const k in S.faM.m){const F=S.faM.m[k],q=P_(+k);if(q&&q.id!==p.id&&q.teamId==null&&F&&F.mine&&F.mine.swap==null&&isFgn(q))cur.push({p:q,sal:F.mine.sal||0});}   /* v249 (평가봇 v248 ④: 노랑대로 낸 외국인 FA 제시가 선수가 고른 뒤 「정원 초과」로 깨짐 3건) — 걸어 둔 외국인 FA 제시도 자리를 차지함 */if(fgnFits(cur.concat({p,sal:sal||0})))return null;
  {const n=cur.length+1,mx=BAL.FGN.max;return n>mx+1?`외국인 정원 초과 · ${n}/${mx+1}명 · ${n-mx-1}명 더 방출`:`외국인 정원 초과 · 일반 ${n}/${mx}명 (아시아쿼터: 일본·대만·호주 · 연봉 ${money(BAL.FGN.asiaCap)} 이하)`;}}   /* v171 (R142): 어느 자리가 몇 명 넘는지 */
// 정원 현황: 아시아쿼터 자격자 중 연봉이 가장 낮은 1명을 쿼터로 본다
function fgnStatus(t){if(t&&t.league&&t.league!=='KR'){const lg=t.league;const L=t.roster.concat(t.dev||[]).map(P_).filter(p=>p&&!p.retired&&(p.tier||1)===1&&isFgnIn(p,lg));const cap=lg==='TW'?((LR(lg)||{}).fgn||{}).ent||4:lg==='JP'?4:0;return {list:L,gen:L,quota:null,genFree:Math.max(0,cap-L.length),quotaFree:false,over:false,cap};}   /* v198 (R170): 해외 구단은 그 리그 외국인(isFgnIn) · 대만 보유 4 · 일본 1군 4 — 예전엔 자국 선수를 외국인으로 세어 빈자리가 늘 0 */
  const L=fgnList(t);const q=L.filter(p=>asiaOk(p)).sort((a,b)=>(a.contract?a.contract.salary:0)-(b.contract?b.contract.salary:0));const quota=q[0]||null;
  const gen=L.filter(p=>p!==quota);return {list:L,gen,quota,genFree:Math.max(0,BAL.FGN.max-gen.length),quotaFree:!quota,over:!fgnFits(L.map(p=>({p,sal:p.contract?p.contract.salary:0})))};}
function fgnGen(lg,o){const nat=o.asia?pick(ASIA_NAT):pick(['US','US','US','MX','CB']);const p=genPlayer({pos:o.pos,lvl:lg,nat,age:o.age||ri(25,31),conf:o.conf});return p;}
function fgnSalary(p,asia){return asia?Math.min(BAL.FGN.asiaCap,Math.max(minSal()*2,Math.round(salaryFor(p,'KR')*0.9/10)*10)):clamp(Math.round(salaryFor(p,'KR')*BAL.FGN.genMul/100)*100,BAL.FGN.genMin,BAL.FGN.genMax);}
function createFDraft(){const ut=userTeam();const pool=[];const sfx=staffFx(ut);const conf=clamp(0.25+ut.fac.scout*0.05+sfx.conf,0.1,0.8);const L=BAL.LEVEL_OVR.KR1;
  for(let i=0;i<BAL.FGN.poolGen;i++){const pos=rnd()<0.6?'SP':pick(['1B','LF','RF','DH','3B','CF']);const p=fgnGen(L+ri(0,6),{pos,conf});p.fask=fgnSalary(p,false);p.fdraft=true;registerPlayer(p);pool.push(p.id);}
  for(let i=0;i<BAL.FGN.poolAsia;i++){const pos=pick(['RP','RP','SP','2B','SS','CF']);const p=fgnGen(L-ri(0,4),{pos,conf,asia:true,age:ri(22,30)});p.fask=fgnSalary(p,true);p.fdraft=true;p.fasia=true;registerPlayer(p);pool.push(p.id);}
  const order=krTeams().sort((a,b)=>(b.lastRank||BAL.KR_TEAMS)-(a.lastRank||BAL.KR_TEAMS)||a.id-b.id).map(t=>t.id);
  S.fdraft={s:S.season,pool,order,round:0,idx:0,picks:[],done:false};news(`${yr(S.season)}시즌 외국인 선수 지명 시작 — 하위 순위 구단부터, 빈 외국인·아시아쿼터 자리가 있는 구단만 지명함`,'sys');}
function fdAvail(){return S.fdraft?S.fdraft.pool.map(P_).filter(p=>p&&p.teamId==null):[];}
function fdNeeds(t){const st=fgnStatus(t);return st.list.length<BAL.FGN.max+1&&!st.over&&(st.genFree>0||st.quotaFree);}
function fdFits(t,p){return !fgnBlock(t,p,p.fask)&&t.roster.length<BAL.MAX_ROSTER;}
function fdCur(){const D=S.fdraft;if(!D||D.done)return null;return S.teams[D.order[D.idx]]||null;}
function fdNext(){const D=S.fdraft;D.idx++;if(D.idx>=D.order.length){D.idx=0;D.round++;}if(D.round>=BAL.FGN.rounds)fdEnd();}
function fdEnd(){const D=S.fdraft;D.done=true;for(const id of D.pool){const p=P_(id);if(p&&p.teamId==null&&!S.fa.includes(id))delete S.players[id];}const mine=D.picks.filter(x=>x.team===S.userTeamId&&x.pid);
  news(`외국인 선수 지명 종료. 우리 구단: ${mine.map(x=>{const p=P_(x.pid);return p?`${p.name}(${NAT_KO[p.nat]||p.nat}${p.fasia?' · 아시아쿼터':''})`:'';}).filter(Boolean).join(', ')||'지명 없음'}`,'sys');}
function fdSign(t,p){const sal=p.fask;addToTeam(p,t,{salary:sal,years:1});p.fdraft=false;const no=S.fdraft.picks.length+1;p.transfers.push({s:S.season,from:`${NAT_KO[p.nat]||p.nat} 리그`,to:t.name,fee:0,kind:`외국인 선수 지명${p.fasia?' (아시아쿼터)':''}`});
  if(t.isUser){p.userLink=true;p.joinClock=S.clock;p.joinSnap={s:S.season,c:S.clock,ovr:r1(calcOvr(p)),val:calcValue(p),attrs:JSON.parse(JSON.stringify(p.attrs)),role:p.fasia?'아시아쿼터 외국인':'외국인 선수'};p.base=JSON.parse(JSON.stringify(p.attrs));p.valHist.push([S.season,calcValue(p)]);}
  S.fdraft.picks.push({team:t.id,pid:p.id,no,round:S.fdraft.round+1});return no;}
// AI: 빈자리가 있고 감당할 수 있으면 예상 실력이 리그 수준 이상인 선수를 지명, 아니면 넘김
function fdStep(){const D=S.fdraft;if(!D||D.done)return 'done';let guard=0;
  while(!D.done&&guard++<200){const t=fdCur();if(!t){fdEnd();break;}if(!fdNeeds(t)){fdNext();continue;}if(t.isUser)return 'user';
    const need=needOf(t);const c=fdAvail().filter(p=>fdFits(t,p)&&t.cash>p.fask*1.3).sort((a,b)=>(b.scout.est*0.6+calcOvr(b)*0.4+(need.includes(b.pos)?3:0)+rnd()*3)-(a.scout.est*0.6+calcOvr(a)*0.4+(need.includes(a.pos)?3:0)+rnd()*3));
    const p=c[0];if(p&&calcOvr(p)>=levelOf(t)-4){fdSign(t,p);t.cash-=0;autoLineup(t);}fdNext();}
  return D.done?'done':'ai';}
function fdPick(pid){const D=S.fdraft;const t=fdCur();if(!D||D.done||!t||!t.isUser)return {ok:false,msg:'우리 구단 차례가 아님'};
  if(pid==null){D.picks.push({team:t.id,pid:null,no:D.picks.length+1,pass:true,round:D.round+1});fdNext();fdStep();return {ok:true,msg:'이번 차례는 넘김'};}
  const p=P_(pid);if(!p||p.teamId!=null||!D.pool.includes(pid))return {ok:false,msg:'지명할 수 없는 선수'};
  const fb=fgnBlock(t,p,p.fask);if(fb)return {ok:false,msg:fb};if(t.roster.length>=BAL.MAX_ROSTER)return {ok:false,msg:`1군 선수단이 가득 참 (최대 ${BAL.MAX_ROSTER}명)`};
  fdSign(t,p);fixLineup(t);achGet('fgn');news(`외국인 선수 지명: ${p.name} (${NAT_KO[p.nat]||p.nat} · ${POS_KO[p.pos]||p.pos}${p.fasia?' · 아시아쿼터':''}) 1년 ${money(p.fask)}`,'contract');fdNext();fdStep();return {ok:true,pid,msg:`${p.name} 선수를 지명 · (1년, 연봉 ${money(p.fask)})`};}
function fdAuto(){const t=userTeam();let g=0;while(fdCur()===t&&g++<6){const c=fdAvail().filter(p=>fdFits(t,p)).sort((a,b)=>b.scout.est-a.scout.est)[0];if(c&&c.scout.est>=levelOf(t)-1&&t.cash>c.fask*2)fdPick(c.id);else fdPick(null);}}
function fdTurn(){const t=fdCur();return !!(t&&t.isUser&&fdNeeds(t));}
// ---------- 올스타전 ----------
// 시즌 55% 지점. 청팀·홍팀(한국 5개 구단씩). 베스트 12 = 팬 투표 70% + 선수단 투표 30% (KBO 방식), 이어 감독 추천 13명씩. 퓨처스 올스타전(북부 vs 남부)도 같은 날
const AS_SQUAD={blue:{name:'청팀',idx:[0,2,4,5,6]},red:{name:'홍팀',idx:[1,3,7,8,9]}};
const AS_SLOTS=[['SP','선발투수'],['RP','중간투수'],['CL','마무리투수'],['C','포수'],['1B','1루수'],['2B','2루수'],['3B','3루수'],['SS','유격수'],['OF','외야수'],['OF','외야수'],['OF','외야수'],['DH','지명타자']];
function asDay(){return dayAt(0.55);}
function asLg(){const pl=playLg();return pl&&['JP','US','TW'].includes(pl)?pl:'KR';}
function asTeams(lg){return lg==='KR'?krTeams():Object.values(S.teams).filter(t=>t.league===lg&&activeT(t));}
function asNames(lg){return lg==='JP'?{blue:'센트럴리그',red:'퍼시픽리그'}:lg==='US'?{blue:BAL.LEAGUES.US.conf[0],red:BAL.LEAGUES.US.conf[1]}:{blue:AS_SQUAD.blue.name,red:AS_SQUAD.red.name};}
function asSquadOf(t){if(t.league==='JP')return t.sub===0?'blue':'red';if(t.league==='US')return t.sub<3?'blue':'red';if(t.league==='TW'){const ids=asTeams('TW').map(x=>x.id).sort((a,b)=>a-b);return ids.indexOf(t.id)%2?'red':'blue';}const i=TEAM_NAMES.KR.findIndex(x=>x[0]===(t.orig||t.name));return AS_SQUAD.blue.idx.includes(i)?'blue':'red';}
function asPerf(p,ctx){return isPitcher(p)?pitWar(p.cur,ctx).war:batWar(p,p.cur,ctx).war;}
function asSlotOk(p,t,slot){if(slot==='SP')return p.pos==='SP'&&t.rotation.includes(p.id);if(slot==='CL')return t.closer===p.id;if(slot==='RP')return isPitcher(p)&&t.closer!==p.id&&!t.rotation.includes(p.id);
  if(isPitcher(p))return false;const fp=t.pos[p.id]||p.pos;if(slot==='OF')return ['LF','CF','RF'].includes(fp);if(slot==='DH')return true;return fp===slot;}
function allStar(){const d=S.day;const LG=asLg();const ctx=lgCtx(LG==='KR'?'KR1':LG);const gp=Math.max(1,Math.round(d*lgGames(LG)/BAL.SEASON_GAMES));const out={s:S.season,d,lg:LG,names:asNames(LG),squads:{},game:null,fut:null};
  const qual=p=>isPitcher(p)?(p.cur.pOuts||0)>=gp*0.5:(p.cur.pa||0)>=gp*1.6;
  for(const k of ['blue','red']){const teams=asTeams(LG).filter(t=>asSquadOf(t)===k);const pool=[];
    for(const t of teams)for(const id of t.roster){const p=P_(id);if(!p||p.loan&&p.loan.from===t.id)continue;const perf=asPerf(p,ctx);const fan=starScore(p,t)+(t.league==='KR'?presOf(t):60)*0.06+t.rep*0.04+perf*1.6+(p.age<=24?1.2:0)+gauss()*1.2;pool.push({p,t,perf,fan,q:qual(p)});}
    const used=new Set();const best=[];
    for(const [slot,ko] of AS_SLOTS){const c=pool.filter(x=>!used.has(x.p.id)&&asSlotOk(x.p,x.t,slot));const cq=c.filter(x=>x.q);const cs=(cq.length?cq:c);if(!cs.length)continue;
      const fMax=Math.max(...cs.map(x=>x.fan)),fMin=Math.min(...cs.map(x=>x.fan)),pMax=Math.max(...cs.map(x=>x.perf)),pMin=Math.min(...cs.map(x=>x.perf));
      const nz=(v,a,b)=>b>a?(v-a)/(b-a):0.5;for(const x of cs)x.tot=0.7*nz(x.fan,fMin,fMax)+0.3*nz(x.perf,pMin,pMax);cs.sort((a,b)=>b.tot-a.tot);const w=cs[0];used.add(w.p.id);
      best.push({slot,ko,pid:w.p.id,tid:w.t.id,fv:Math.round(Math.max(0.5,w.fan+8)*52000+rnd()*9000),pv:Math.round(40+nz(w.perf,pMin,pMax)*220+rnd()*20)});}
    // 감독 추천 13명: 기록 순 (투수 6 · 야수 7), 5개 구단 모두 1명 이상
    const rest=pool.filter(x=>!used.has(x.p.id)&&x.q).sort((a,b)=>(b.perf+b.fan*0.15)-(a.perf+a.fan*0.15));const picks=[];
    for(const t of teams)if(![...best.map(b=>b.tid),...picks.map(x=>x.t.id)].includes(t.id)){const x=rest.find(y=>y.t.id===t.id&&!picks.includes(y));if(x)picks.push(x);}
    for(const want of [[true,6],[false,7]]){for(const x of rest){if(picks.length>=13)break;if(picks.includes(x)||isPitcher(x.p)!==want[0])continue;if(picks.filter(y=>isPitcher(y.p)===want[0]).length>=want[1])continue;picks.push(x);}}
    for(const x of rest){if(picks.length>=13)break;if(!picks.includes(x))picks.push(x);}
    out.squads[k]={best,picks:picks.map(x=>({pid:x.p.id,tid:x.t.id}))};}
  // 경기: 두 팀 평균 실력 차이 + 축제 경기 특유의 큰 점수 변동. 결과·MVP 기록은 서로 맞게 만든다
  const sq=k=>out.squads[k].best.map(b=>b.pid).concat(out.squads[k].picks.map(x=>x.pid)).map(P_).filter(Boolean);const pw=k=>{const a=sq(k);return a.length?a.reduce((x,p)=>x+calcOvr(p),0)/a.length:60;};
  const db=pw('blue')-pw('red');let b=Math.max(0,Math.round(5+db*0.25+gauss()*2.6)),r=Math.max(0,Math.round(5-db*0.25+gauss()*2.6));if(b===r){if(rnd()<0.5)b++;else r++;}
  const win=b>r?'blue':'red';const runs=Math.max(b,r);const bats=sq(win).filter(p=>!isPitcher(p));const wt=bats.map(p=>Math.max(1,p.attrs.power*0.6+p.attrs.contact*0.4-40+rnd()*25));
  let mvp=bats[0];{let x=rnd()*wt.reduce((a,c)=>a+c,0);for(let i=0;i<bats.length;i++){x-=wt[i];if(x<=0){mvp=bats[i];break;}}}
  let line=null;if(mvp){const hr=runs>=2&&rnd()<0.6?(runs>=6&&rnd()<0.2?2:1):0;const h=Math.max(hr,ri(2,3));const ab=Math.max(h,ri(3,4));const rbi=Math.min(runs,hr+ri(hr?0:1,2));line={ab,h,hr,rbi,text:`${ab}타수 ${h}안타${hr?` ${hr}홈런`:''} ${rbi}타점`};}
  out.game={blue:b,red:r,win,mvp:mvp?mvp.id:null,mvpTid:mvp?mvp.teamId:null,line};
  // 퓨처스 올스타전: 북부 vs 남부, 2군 기록 상위 선수 (시민·군 팀은 이름 없는 선수라 제외)
  if(LG==='KR'&&S.res&&S.res.sched){const fp={N:[],S:[]};for(const t of krTeams()){const dv=futDivOf(t.id);for(const id of reserveIds(t)){const p=P_(id);if(!p||!p.res)continue;const v=isPitcher(p)?(p.res.pOuts>=9?(4.5-p.res.pER*27/p.res.pOuts)*Math.min(1,p.res.pOuts/60)+calcOvr(p)*0.03:-9):(p.res.pa>=12?(ops_(p.res)-0.7)*4*Math.min(1,p.res.pa/60)+calcOvr(p)*0.03:-9);if(v>-9)fp[dv].push({p,v});}}
    for(const k in fp)fp[k]=fp[k].sort((a,b)=>b.v-a.v).slice(0,14).map(x=>x.p.id);let n=Math.max(0,Math.round(4.5+gauss()*2.2)),so=Math.max(0,Math.round(4.5+gauss()*2.2));if(n===so){if(rnd()<0.5)n++;else so++;}
    const fw=n>so?'N':'S';const fb=fp[fw].map(P_).filter(p=>p&&!isPitcher(p));out.fut={N:fp.N,S:fp.S,n,s:so,mvp:fb.length?pick(fb).id:null};}
  S.allstar=out;const all=new Set([...sq('blue'),...sq('red')].map(p=>p.id));
  for(const id of all){const p=P_(id);p.as=(p.as||[]).concat(S.season);p.ms=p.ms||{};p.ms.as={s:S.season,d,n:p.as.length};}
  for(const pid in S.players){const p=S.players[pid];if(p.teamId!=null&&S.teams[p.teamId]&&S.teams[p.teamId].league===(LG==='KR'?'KR':LG))p.fatigue=Math.max(0,(p.fatigue||0)-25);}   // 올스타 휴식기
  for(const k of ['blue','red']){for(const b of out.squads[k].best){const q=P_(b.pid);if(q)q.asel=(q.asel||[]).concat([{s:S.season,b:1,lg:LG,ko:b.ko}]).slice(-25);}for(const x of out.squads[k].picks){const q=P_(x.pid);if(q)q.asel=(q.asel||[]).concat([{s:S.season,lg:LG}]).slice(-25);}}
  const ut=userTeam();const mine=[...all].map(P_).filter(p=>p.teamId===ut.id);const bestMine=['blue','red'].flatMap(k=>out.squads[k].best).filter(b=>b.tid===ut.id);
  if(ut.league===LG||(LG==='KR'&&ut.league==='KR'))ut.rep=clamp(ut.rep+Math.min(2,bestMine.length*0.5),5,100);
  const nm=k=>out.names[k];const mv=out.game.mvp?P_(out.game.mvp):null;
  news(`[올스타] 베스트 12 발표 (팬 투표 70% + 선수단 투표 30%) — 우리 구단 ${bestMine.length?bestMine.map(b=>`${P_(b.pid).name}(${b.ko})`).join(', '):'선정자 없음'}${mine.length>bestMine.length?` · 감독 추천 ${mine.length-bestMine.length}명`:''}`,mine.length?'league':'sys');
  news(`[올스타전] ${nm('blue')} ${b}:${r} ${nm('red')} — MVP ${mv?`${mv.name}(${S.teams[mv.teamId].name}) ${out.game.line.text}`:'-'}`,mv&&mv.teamId===ut.id?'league':'sys');
  if(out.fut){const fm=out.fut.mvp?P_(out.fut.mvp):null;const um=[...out.fut.N,...out.fut.S].map(P_).filter(p=>p&&p.teamId===ut.id);news(`[퓨처스 올스타전] 북부 ${out.fut.n}:${out.fut.s} 남부 — MVP ${fm?`${fm.name}(${S.teams[fm.teamId].name})`:'-'}${um.length?` · 우리 2군 ${um.map(p=>p.name).join(', ')} 출전`:''}`,um.length?'league':'sys');}
  S.asHist=(S.asHist||[]).concat({s:S.season,b,r,win,nb:out.names.blue,nr:out.names.red,best:['blue','red'].map(k=>out.squads[k].best.map(x=>{const q=P_(x.pid);return q?[x.ko,q.name,(S.teams[x.tid]||{name:''}).name,x.pid]:null;}).filter(Boolean)),mvp:mv?mv.name:null,mvpTeam:mv?S.teams[mv.teamId].name:null,mine:mine.length});if(S.asHist.length>20)S.asHist.shift();
  return out;}
// ---------- 임대 ----------
// 시즌 단위로 한국 구단에 보낸다. 소유·계약은 우리, 연봉은 역할에 따라 임대 구단이 부담. 시즌 끝에 기록과 함께 돌아온다.
function loanCheck(p){const ut=userTeam();if(!p||p.retired)return '선수를 찾을 수 없음';if(!ut.roster.includes(p.id)&&!ut.dev.includes(p.id))return '우리 구단 선수만 임대 보낼 수 있음';
  if(S.phase==='season'&&S.day>loanDeadline())return `시즌 중 임대는 ${loanDeadline()}일차까지 · 스토브리그에 다음 시즌 임대를 보낼 수 있음`;
  if(p.age>BAL.LOAN.maxAge)return `${BAL.LOAN.maxAge}세 이하만 임대 보낼 수 있음`;if(p.dispatch)return '겨울리그 파견 중인 선수';if(S.pendingFA.includes(p.id))return '계약 만료 선수는 먼저 재계약';
  if(p.promise||p.apology)return '주전 약속(또는 기회 약속) 중인 선수는 임대 보낼 수 없음';
  if(ut.roster.includes(p.id)){if(ut.roster.length-1<BAL.MIN_ROSTER)return `1군 최소 인원(${BAL.MIN_ROSTER}명) 밑으로 줄일 수 없음`;if(isPitcher(p)&&ut.roster.map(P_).filter(isPitcher).length-1<BAL.MIN_PITCHERS)return `투수 최소 인원(${BAL.MIN_PITCHERS}명)이 부족해짐`;if(p.pos==='C'&&ut.roster.map(P_).filter(x=>x.pos==='C').length<=1)return '포수가 한 명뿐';}
  return null;}
function loanOptions(pid){const p=P_(pid);if(!p)return [];return lrLgTeams(userTeam().league).filter(t=>!t.isUser&&t.roster.length<aiCap(t)+4).map(t=>{const role=expectedRole(p,t);const pay=BAL.LOAN.payShare[role];const share=BAL.DISPATCH.share[role];const lvlF=clamp(1+(levelOf(t)-calcOvr(p))*0.02,0.8,1.25);const exp=0.4+0.6*share*lvlF;
    return {team:t,role,pay,share,growth:exp>=0.85?'2군보다 높음':exp>=BAL.RES_EXP?'2군과 비슷':'2군보다 낮음',gcls:exp>=0.85?'g':exp>=BAL.RES_EXP?'':'r'};}).filter(o=>o.pay!=null).sort((a,b)=>b.share-a.share||a.team.div-b.team.div).slice(0,12);}
function loanPlayer(pid,tid){const p=P_(pid);const ut=userTeam();const e=loanCheck(p);if(e)return e;const o=loanOptions(pid).find(x=>x.team.id===tid);if(!o)return '이 구단은 임대를 받지 않음 (자리 없음)';const t=o.team;
  S.market.listed=S.market.listed.filter(x=>x!==pid);S.market.offers=S.market.offers.filter(x=>x.pid!==pid);removeFromTeam(ut,p);t.roster.push(pid);p.teamId=t.id;
  p.loan={from:ut.id,to:t.id,s:S.phase==='season'?S.season:S.season+1,pay:o.pay,role:o.role,ovr0:r1(calcOvr(p)),start:S.phase==='season'?S.day:0};ut.loaned=(ut.loaned||[]).concat(pid);autoLineup(t);fixLineup(ut);
  news(`${josa(p.name,'을','를')} ${t.name}에 ${S.phase==='season'?'이번':'다음'} 시즌 임대 보냄 — 예상 역할 ${o.role}, 연봉 ${Math.round(o.pay*100)}% 임대 구단 부담`,'contract');return null;}
function returnLoans(s){for(const t of Object.values(S.teams)){for(const pid of [...(t.loaned||[])]){const p=P_(pid);if(!p||p.retired||!p.loan){t.loaned=t.loaned.filter(x=>x!==pid);if(p)p.loan=null;continue;}if(p.loan.s>s)continue;
    const b=S.teams[p.loan.to];if(b){removeFromTeam(b,p);if(!b.isUser)autoLineup(b);}const toDev=t.roster.length>=BAL.MAX_ROSTER;(toDev?t.dev:t.roster).push(pid);p.teamId=t.id;
    const h=(p.hist||[]).slice(-1)[0];const st=h&&h.s===s&&h.team===(b&&b.id)?h.st:null;p.loanDone={s,tn:b?b.name:'',div:b?b.div:null,role:p.loan.role,from:p.loan.ovr0,to:r1(calcOvr(p)),st};
    const line=st?(isPitcher(p)?(st.pOuts?`${Math.floor(st.pOuts/3)}이닝 ERA ${(st.pER*27/st.pOuts).toFixed(2)}`:'출장 없음'):(st.ab?`${st.g}경기 타율 ${(st.h/st.ab).toFixed(3).replace(/^0/,'')} ${st.hr}홈런`:'출장 없음')):'기록 없음';
    if(t.isUser)news(`임대 복귀: ${p.name} — ${b?b.name:''}에서 ${line}, 종합 ${Math.round(p.loan.ovr0)} → ${Math.round(calcOvr(p))}`,'contract');p.loan=null;t.loaned=t.loaned.filter(x=>x!==pid);}}}


// ---------- 우리 리그(해외) 가을야구 — 리그마다 실제 방식 ----------
//  일본: 리그별 클라이맥스 시리즈(1st 스테이지 2위 vs 3위 3전 2선승, 비기면 2위 진출 / 파이널 스테이지 1위가 1승 안고 4선승, 6경기까지 승부 안 나면 1위) → 일본시리즈 4선승
//  미국: 리그별 6팀(지구 1위 3팀 + 와일드카드 3팀) — 와일드카드 시리즈 3전 2선승(3·6번, 4·5번 시드, 상위 시드 홈) → 디비전 시리즈 5전 3선승 → 리그 챔피언십 7전 4선승 → 월드시리즈 7전 4선승
//  대만: 전·후반기 우승팀. 서로 다르면 승률이 높은 쪽이 대만시리즈 직행, 다른 쪽은 두 우승팀 외 최고 승률 팀과 5전 3선승 플레이오프 / 같은 팀이면 그 팀이 1승 안고 대만시리즈, 상대는 다음 두 팀의 플레이오프 승자
//  우리 리그가 해외면 한국 가을야구는 정규 시즌이 끝나는 날 결과만 바로 낸다(그 사이 우리 경기는 없음)
const HOST={h:'hhhhhhhhh','232':'hhaaahhaa','221':'hhaah','hha':'hha'};
function twHalf(h){const T=compTeams('TW');const r={};for(const t of T)r[t.id]={id:t.id,w:0,l:0};for(const g of S.schedule){if(g.div!=='TW'||g.half!==h||!g.res||g.post)continue;const hw=g.res.hs>g.res.as,aw=g.res.as>g.res.hs;if(r[g.home]){if(hw)r[g.home].w++;else if(aw)r[g.home].l++;}if(r[g.away]){if(aw)r[g.away].w++;else if(hw)r[g.away].l++;}}
  return Object.values(r).sort((a,b)=>(b.w-b.l)-(a.w-a.l)||b.w-a.w).map(x=>({...x,t:S.teams[x.id]}));}
function wpOf(t){const n=t.rec.w+t.rec.l;return n?t.rec.w/n:0;}
function lser(k,name,hi,lo,need,max,host,start){return {k,name,hi,lo,w:(start||[0,0]).slice(),start:(start||[0,0]).slice(),need,max,host,winner:null,loser:null,games:0};}
const LPOST_LG=['JP','US','TW'];
function lpostCreate(lg){const R=[];const st=c=>standings(c);let seedsTxt='';
  if(lg==='JP'){const cs=[];for(let i=0;i<2;i++){const s=st('JP/'+i);cs.push(s);}
    R.push({name:'클라이맥스 시리즈 퍼스트 스테이지',ser:cs.map((s,i)=>lser(`JP:cs1-${i}`,`${BAL.LEAGUES.JP.subs[i]} 퍼스트 스테이지`,s[1].id,s[2].id,[2,2],3,'h'))});
    seedsTxt=cs.map((s,i)=>`${BAL.LEAGUES.JP.subs[i]} ${s.slice(0,3).map(t=>t.name).join('·')}`).join(' / ');
    return {lg,s:S.season,rounds:R,ri:0,done:false,ctx:{top:cs.map(s=>s[0].id)},seedsTxt};}
  if(lg==='US'){const L=BAL.LEAGUES.US;const confs=[[0,1,2],[3,4,5]];const seeds=confs.map(subs=>{const winners=subs.map(i=>st('US/'+i)[0]).sort((a,b)=>wpOf(b)-wpOf(a));const others=subs.flatMap(i=>st('US/'+i).slice(1)).sort((a,b)=>wpOf(b)-wpOf(a)).slice(0,3);return winners.concat(others).map(t=>t.id);});
    R.push({name:'와일드카드 시리즈',ser:seeds.flatMap((sd,ci)=>[lser(`US:wc${ci}a`,`${L.conf[ci]} 와일드카드 (3번 vs 6번)`,sd[2],sd[5],[2,2],3,'h'),lser(`US:wc${ci}b`,`${L.conf[ci]} 와일드카드 (4번 vs 5번)`,sd[3],sd[4],[2,2],3,'h')])});
    seedsTxt=seeds.map((sd,ci)=>`${L.conf[ci]} ${sd.map(id=>S.teams[id].name).join('·')}`).join(' / ');
    return {lg,s:S.season,rounds:R,ri:0,done:false,ctx:{seeds},seedsTxt};}
  if(lg==='TW'){const all=st('TW');const h1=twHalf(1)[0].t,h2=twHalf(2)[0].t;let ctx;
    if(h1.id!==h2.id){const A=wpOf(h1)>=wpOf(h2)?h1:h2,B=A===h1?h2:h1;const C=all.find(t=>t.id!==h1.id&&t.id!==h2.id);ctx={direct:A.id,adv:false};R.push({name:'플레이오프',ser:[lser('TW:po','플레이오프 (5전 3선승)',B.id,C.id,[3,3],5,'221')]});}
    else{const rest=all.filter(t=>t.id!==h1.id);ctx={direct:h1.id,adv:true};R.push({name:'플레이오프',ser:[lser('TW:po','플레이오프 (5전 3선승)',rest[0].id,rest[1].id,[3,3],5,'221')]});}
    seedsTxt=`전반기 ${h1.name} · 후반기 ${h2.name}`;
    return {lg,s:S.season,rounds:R,ri:0,done:false,ctx,seedsTxt};}
  return null;}
function lpostNext(P){const lg=P.lg;const prev=P.rounds[P.ri].ser;const W=k=>prev.find(x=>x.k===k).winner;const better=(a,b)=>wpOf(S.teams[a])>=wpOf(S.teams[b])?[a,b]:[b,a];
  if(lg==='JP'){if(P.ri===0)return {name:'클라이맥스 시리즈 파이널 스테이지',ser:[0,1].map(i=>lser(`JP:cs2-${i}`,`${BAL.LEAGUES.JP.subs[i]} 파이널 스테이지 (1위 1승 안고 시작)`,P.ctx.top[i],W(`JP:cs1-${i}`),[4,4],6,'h',[1,0]))};
    if(P.ri===1){const [a,b]=better(W('JP:cs2-0'),W('JP:cs2-1'));return {name:'일본시리즈',ser:[lser('JP:js','일본시리즈 (7전 4선승)',a,b,[4,4],8,'232')]};}return null;}
  if(lg==='US'){const L=BAL.LEAGUES.US;const sd=P.ctx.seeds;
    if(P.ri===0)return {name:'디비전 시리즈',ser:[0,1].flatMap(ci=>[lser(`US:ds${ci}a`,`${L.conf[ci]} 디비전 시리즈 (5전 3선승)`,sd[ci][0],W(`US:wc${ci}b`),[3,3],5,'221'),lser(`US:ds${ci}b`,`${L.conf[ci]} 디비전 시리즈 (5전 3선승)`,sd[ci][1],W(`US:wc${ci}a`),[3,3],5,'221')])};
    if(P.ri===1)return {name:'리그 챔피언십 시리즈',ser:[0,1].map(ci=>{const a=W(`US:ds${ci}a`),b=W(`US:ds${ci}b`);const ia=sd[ci].indexOf(a),ib=sd[ci].indexOf(b);const [hi,lo]=ia<=ib?[a,b]:[b,a];return lser(`US:lcs${ci}`,`${L.conf[ci]} 챔피언십 (7전 4선승)`,hi,lo,[4,4],7,'232');})};
    if(P.ri===2){const [a,b]=better(W('US:lcs0'),W('US:lcs1'));return {name:'월드시리즈',ser:[lser('US:ws','월드시리즈 (7전 4선승)',a,b,[4,4],7,'232')]};}return null;}
  if(lg==='TW'){if(P.ri===0){const w=W('TW:po');return {name:'대만시리즈',ser:[lser('TW:ts',`대만시리즈 (7전 4선승${P.ctx.adv?' · 상·하반기 통합 우승팀 1승 안고 시작':''})`,P.ctx.direct,w,[4,4],7,P.ctx.adv?'232':'232',P.ctx.adv?[1,0]:[0,0])]};}return null;}
  return null;}
function lpostSchedule(){const P=S.lpost;if(!P||P.done)return;for(const c of P.rounds[P.ri].ser){if(c.winner!=null)continue;if(S.schedule.some(g=>g.post===c.k&&!g.res&&g.day===S.day))continue;const n=c.games;const hh=(HOST[c.host]||HOST.h)[n]!=='a';S.schedule.push({day:S.day,div:P.lg,home:hh?c.hi:c.lo,away:hh?c.lo:c.hi,res:null,post:c.k,lpost:1,gn:n+1});}}
function lpostAdvance(){const P=S.lpost;if(!P||P.done)return;const Rd=P.rounds[P.ri];
  for(const c of Rd.ser){if(c.winner!=null)continue;const gs=S.schedule.filter(g=>g.post===c.k&&g.res);c.games=gs.length;c.w=c.start.slice();for(const g of gs){if(g.res.hs===g.res.as)continue;const win=g.res.hs>g.res.as?g.home:g.away;c.w[win===c.hi?0:1]++;}
    let done=c.w[0]>=c.need[0]?c.hi:c.w[1]>=c.need[1]?c.lo:null;if(!done&&c.games>=c.max)done=c.w[1]>c.w[0]?c.lo:c.hi;   // 정해진 경기 수 안에 못 끝나면 상위 시드
    if(done){c.winner=done;c.loser=done===c.hi?c.lo:c.hi;const W=S.teams[c.winner],L=S.teams[c.loser];news(`${c.name.replace(/ \(.*\)$/,'')}: ${W.name}, ${L.name}에 ${Math.max(c.w[0],c.w[1])}승 ${Math.min(c.w[0],c.w[1])}패${c.start[0]?' (1승 어드밴티지 포함)':''}`,'league');}}
  if(Rd.ser.every(c=>c.winner!=null)){const nx=lpostNext(P);if(!nx){const f=Rd.ser[0];P.done=true;P.champ=f.winner;P.runner=f.loser;news(`${S.teams[f.winner].name}, ${yr(S.season)}시즌 ${BAL.LEAGUES[P.lg].name} 우승`,'league');return;}
    P.rounds.push(nx);P.ri++;const ut=userTeam();for(const c of nx.ser)news(`${c.name.replace(/ \(.*\)$/,'')} 대진: ${S.teams[c.hi].name} vs ${S.teams[c.lo].name}${c.hi===ut.id||c.lo===ut.id?' · 우리 출전':''}`,'league');}
  lpostSchedule();}
// 우리 구단이 어디까지 갔는지 (탈락한 시리즈 이름 / 우승)
function lpostReach(P,id){if(!P)return null;if(P.champ===id)return 'champ';for(const R of P.rounds)for(const c of R.ser)if(c.loser===id)return c.name.replace(/ \(.*\)$/,'')+' 탈락';const inAny=P.rounds.some(R=>R.ser.some(c=>c.hi===id||c.lo===id));return inAny?null:'미진출';}
// 한국 가을야구를 하루 안에 끝냄 (우리 리그가 해외일 때)
function krPostInstant(){createPost();let guard=0;while(S.post&&!S.post.done&&guard++<60){S.schedule.forEach((g,i)=>{if(g.day!==S.day||g.res||!g.post||g.lpost)return;const lg=createGame(g.home,g.away,false);lg.gameRef=i;stepGame(lg);finalizeGame(lg);});postAdvance();}}
function lpostInfo(g){const P=S.lpost;if(!P||!g||!g.lpost)return null;const ut=userTeam();let c=null;for(const R of P.rounds)for(const x of R.ser)if(x.k===g.post)c=x;if(!c)return null;
  const mine=c.hi===ut.id?0:c.lo===ut.id?1:null;const nm=c.name.replace(/ \(.*\)$/,'');const last=!lpostNextName(P);let stake;
  if(mine!=null){const left=c.need[mine]-c.w[mine],oleft=c.need[1-mine]-c.w[1-mine];stake=left===1?(last?`이기면 ${BAL.LEAGUES[P.lg].name} 우승`:`이기면 ${lpostNextName(P)} 진출`):oleft===1?'지면 탈락':`${last?'우승':lpostNextName(P)+' 진출'}까지 ${left}승 · 상대는 ${oleft}승 남음`;}else stake=c.name;
  return {title:`${nm} ${g.gn||1}차전`,rule:lpostRule(c),stake,me:mine==null?null:(g.home===ut.id?'home':'away'),series:`${S.teams[c.hi].name} ${c.w[0]} : ${c.w[1]} ${S.teams[c.lo].name}`,k:c.k};}
// 탈락 단계 → 한국식 단계 키 (감독 평판·배당금 계산용): 결승 패배 ks, 그 앞 po, 그 앞 semi, 나머지 wc
function lpostKey(P,ri){const last=P.rounds.length-1;const d=last-ri;return d<=0?'ks':d===1?'po':d===2?'semi':'wc';}
function lpostText(P,id){const r=lpostReach(P,id);return r==='champ'?`${BAL.LEAGUES[P.lg].name} 우승`:r==='미진출'?'가을야구 진출 실패':r;}
function lpostRule(c){const n=c.need[0];return `${c.max<=3&&n===2?'3전 2선승':`${2*n-1}전 ${n}선승`}${c.start&&c.start[0]?' · 상위 팀 1승 안고 시작':''}${c.max<2*n-1||c.max===3?' · 승부가 안 나면 상위 팀 진출':''}`;}
function lpostNextName(P){const lg=P.lg;const names={JP:['클라이맥스 파이널 스테이지','일본시리즈'],US:['디비전 시리즈','리그 챔피언십 시리즈','월드시리즈'],TW:['대만시리즈']}[lg]||[];return names[P.ri]||null;}
// ---------- 포스트시즌 (5팀 계단식) ----------
// 정규 시즌 뒤 하루 1경기씩: 와일드카드(4위 vs 5위, 4위는 1승 안고 시작) → 준플레이오프(3위) → 플레이오프(2위) → 한국시리즈(1위).
// 포스트시즌 경기는 정규 순위·시즌 기록에 넣지 않는다(선수 기록은 p.ps에 따로).
const POST_TEXT={champ:'한국시리즈 우승',ks:'한국시리즈 준우승',po:'플레이오프 탈락',semi:'준플레이오프 탈락',wc:'와일드카드 결정전 탈락'};
function postTx(k,lg){const t=POST_TEXT[k];return t?t.replace('한국시리즈',serKo(lg)):'';}   /* v253: 해외 구단 「한국시리즈 준우승」 */
function createPost(){const st=standings(1);if(st.length<5)return;const seeds=st.slice(0,5).map(t=>t.id);
  S.post={s:S.season,day:BAL.SEASON_GAMES+1,seeds,stage:0,ser:[],done:false};postNextSeries();postSchedule();
  const ut=userTeam();const sd=seeds.indexOf(ut.id);
  news(`정규 시즌 종료 — 가을야구 진출: ${seeds.map((id,i)=>`${i+1}위 ${S.teams[id].name}`).join(' · ')}${sd>=0?` (우리 구단 ${sd+1}위)`:''}`,'league');}
function postDef(i){return BAL.POST[i];}
function postNextSeries(){const P=S.post;const i=P.stage;const D=postDef(i);const hi=P.seeds[D.hiSeed-1];const lo=i===0?P.seeds[4]:P.ser[i-1].winner;{const H=S.teams[hi];if(H&&H.rotation&&H.rotation.length){H.rotIdx=0;}}   /* v261 (R234 — 평가봇 v260 ①: 가을야구 우승 30시즌 중 정규 1위 43% · 2 ~ 5위가 자주 우승): 기다린 상위 시드는 쉬고 나와 1선발부터 — 밑에서 올라온 팀은 로테이션 이어서 */
  P.ser.push({k:D.k,hi,lo,w:[0,0],winner:null,loser:null});const ut=userTeam();
  if(i>0)news(`${D.name} 대진: ${S.teams[hi].name}(${D.hiSeed}위) vs ${S.teams[lo].name}${hi===ut.id||lo===ut.id?' · 우리 출전':''}`,'league');}
function postCur(){const P=S.post;return P&&!P.done?P.ser[P.stage]:null;}
function postSchedule(){const P=S.post;const c=postCur();if(!c)return;const D=postDef(P.stage);const n=c.w[0]+c.w[1];const hh=(D.host[n]||'h')==='h';
  if(S.schedule.some(g=>g.post===c.k&&!g.res&&g.day===S.day))return;
  S.schedule.push({day:S.day,div:1,home:hh?c.hi:c.lo,away:hh?c.lo:c.hi,res:null,post:c.k,gn:n+1});}
// 어제 경기 결과 반영 → 시리즈가 끝나면 다음 단계, 한국시리즈가 끝나면 done
function postAdvance(){const P=S.post;const c=postCur();if(!c)return;const D=postDef(P.stage);const gs=S.schedule.filter(g=>g.post===c.k&&g.res);
  c.w=[0,0];for(const g of gs){const hw=g.res.hs>g.res.as;const win=hw?g.home:g.away;c.w[win===c.hi?0:1]++;}
  const done=c.w[0]>=D.need[0]?c.hi:c.w[1]>=D.need[1]?c.lo:null;
  if(done){c.winner=done;c.loser=done===c.hi?c.lo:c.hi;const W=S.teams[c.winner],L=S.teams[c.loser];const sc=`${Math.max(...c.w)}승 ${Math.min(...c.w)}패`;
    if(c.k==='wc')news(`와일드카드 결정전: ${W.name} 승리 — 준플레이오프 진출`,'league');
    else if(c.k!=='ks')news(`${D.name}: ${W.name}, ${L.name}에 ${sc} — ${postDef(P.stage+1).name} 진출`,'league');
    else news(`한국시리즈: ${W.name}, ${L.name}에 ${sc} — ${yr(S.season)}시즌 챔피언`,'league');
    if(P.stage>=BAL.POST.length-1){P.done=true;P.champ=c.winner;P.runner=c.loser;return;}
    P.stage++;postNextSeries();}
  postSchedule();}
// 이 시즌 포스트시즌 기록 (history용)
function postRecord(){const P=S.post;if(!P||P.s!==S.season||!P.ser.length)return null;
  return {seeds:P.seeds.slice(),ser:P.ser.map(c=>({k:c.k,hi:c.hi,lo:c.lo,w:c.w.slice(),winner:c.winner,loser:c.loser})),champ:P.champ||null,runner:P.runner||null};}
// 구단별 도달 단계: champ·ks(준우승)·po·semi·wc(그 단계에서 탈락)
function postReach(R){const out={};if(!R)return out;for(const c of R.ser){if(c.loser!=null)out[c.loser]=c.k;}if(R.champ!=null)out[R.champ]='champ';return out;}
// 화면용: 지금 경기의 의미
function postInfo(g){if(!g||!g.post)return null;if(g.lpost)return lpostInfo(g);const ut=userTeam();const me=g.home===ut.id?'home':g.away===ut.id?'away':null;const P=S.post;
  const i=BAL.POST.findIndex(d=>d.k===g.post);const D=BAL.POST[i];const c=P&&P.s===S.season?P.ser[i]:null;
  const mine=c?(c.hi===ut.id?0:c.lo===ut.id?1:null):null;const w=c?c.w:[0,0];
  const need=c?D.need:[0,0];const series=c?`${S.teams[c.hi].name} ${w[0]} : ${w[1]} ${S.teams[c.lo].name}`:'';
  let stake;if(mine!=null){const left=need[mine]-w[mine],oleft=need[1-mine]-w[1-mine];stake=left===1?(D.k==='ks'?'이기면 한국시리즈 우승':`이기면 ${BAL.POST[i+1].name} 진출`):oleft===1?'지면 탈락':`${D.k==='ks'?'우승':BAL.POST[i+1].name+' 진출'}까지 ${left}승 · 상대는 ${oleft}승 남음`;}
  else stake=D.k==='wc'?'4위가 1승 안고 시작 (5위는 2연승해야 진출)':`${D.need[0]*2-1}전 ${D.need[0]}선승제`;
  return {title:`${D.name} ${g.gn||1}차전`,stake,me,series,k:D.k};}

// ---------- 구단 위상 (명문도) ----------
// 명성(rep)은 그해 인기, 위상(pres)은 쌓아 온 전통. 시즌마다 「시즌 점수」(정규 순위·가을야구·한국시리즈) 쪽으로 20%씩 다가가고,
// 한국시리즈 우승은 바닥(전통)을 올린다. 명문은 선수·코치가 오고 싶어 하고, 시장(관중·스폰서)이 크고, 하위권 위기에 모기업이 긴급 투자한다.
function presOf(t){return t?(t.league==='KR'?(t.pres!=null?t.pres:30):t.rep):30;}
function presTierIdx(t){const v=presOf(t);return BAL.PRES_TIER.findIndex(x=>v>=x[0]);}
function presTier(t){return BAL.PRES_TIER[presTierIdx(t)][1];}
function presTierOf(v){return BAL.PRES_TIER.find(x=>v>=x[0])[1];}
// 시작 위상은 지역 기본 위상(BAL.PRES0). 우승 기록은 0에서 시작하고, 명문·강호는 전통 바닥(그 아래로 안 떨어짐)이 있다
function presInit(t,i){t.pres=BAL.PRES0[i]!=null?BAL.PRES0[i]:BAL.PRES_NORM[1];t.titles=0;t.presFloor=t.pres>=80?60:t.pres>=70?45:0;t.presLog=[];}
// 시장 크기: 위상에 따라 관중·스폰서·운영비가 달라진다 (리그 평균 위상 66 = 1.0)
function presIncome(t){if(t.league!=='KR'||t.pres==null)return 1;return clamp(1+(t.pres-BAL.PRES_NORM[1])*0.0065,0.68,1.16);}
function presPull(p,t){if(t.league!=='KR')return {d:0};const from=p.teamId!=null?S.teams[p.teamId]:null;if(from&&from.id===t.id)return {d:0};
  const pf=from?(from.league==='KR'?presOf(from):Math.min(60,from.rep)):30;const pt=presOf(t);const d=clamp((pt-pf)*0.004,-0.12,0.15);
  let why='';if(pt>=80&&d>0)why='명문 구단 입단 희망';else if(d>=0.06)why=`${presTierOf(pt)} 구단으로 옮기는 데 긍정적`;else if(d<=-0.06)why=`구단 위상 차이 (${presTierOf(pf)} → ${presTierOf(pt)})`;
  return {d,why};}
function presSeasonEnd(s,tables,rec){const out={};const reach=postReach(rec.post);const PP=BAL.PRES_POST;
  tables[1].forEach((t,i)=>{if(t.pres==null)return;const parts=[[`정규 ${i+1}위`,BAL.PRES_BASE[1]+(BAL.PRES_RANK[i]!=null?BAL.PRES_RANK[i]:-12)]];const k=reach[t.id];
    if(k)parts.push(['가을야구',PP.ps]);if(k==='ks'||k==='champ')parts.push([serKo()+' 진출',PP.ks]);if(k==='champ')parts.push([serKo()+' 우승',PP.champ]);
    const score=parts.reduce((a,x)=>a+x[1],0);const from=t.pres;let to=from+(score-from)*BAL.PRES_RATE;
    if(k==='champ'){t.titles=(t.titles||0)+1;to+=3;t.presFloor=Math.min(BAL.PRES_FLOOR_MAX,Math.max(t.presFloor||0,(t.presFloor||0)+BAL.PRES_FLOOR_TITLE));}
    to=r1(clamp(Math.max(to,t.presFloor||0),5,99));t.pres=to;t.presLog=(t.presLog||[]).concat([{s,from:r1(from),to,score,parts}]).slice(-8);
    const tf=presTierOf(from),tt=presTierOf(to);out[t.id]={from:r1(from),to,tierFrom:tf,tierTo:tt,score,parts};
    if(tf!==tt){const up=presTierIdx({league:'KR',pres:to})<presTierIdx({league:'KR',pres:from});if(t.isUser)news(up?`${t.name}, 이제 「${tt}」 구단으로 불림 (위상 ${Math.round(from)} → ${Math.round(to)})`:`${t.name}의 위상이 「${tt}」(으)로 내려감`,'league');
      else if(tt==='명문'||tf==='명문')news(up?`${t.name}, 명문 구단 반열에`:`한때의 명문 ${t.name}, 「${tt}」로 내려앉다`,'league');}});
  return out;}
// 명문의 저력: 시즌 중 하위권(8위 이하)이면 모기업 긴급 투자 + 보강, 하위권으로 끝난 명가는 스토브리그에 재건 투자
function presCrisis(t){if(t.league!=='KR'||presOf(t)<60)return;const key=S.phase==='season'?'c'+S.season:'r'+S.season;if(t._presAct===key)return;
  let why=null;const NK=krTeams().length;if(S.phase==='season'&&S.day>=dayAt(0.28)&&S.day<=BAL.SEASON_GAMES){const r=standings(1).findIndex(x=>x.id===t.id)+1;if(r>=NK-2)why='하위권 위기';}
  else if(S.phase==='offseason'&&(t.lastRank||0)>=NK-2&&S.week<=3)why='재건';
  if(!why)return;t._presAct=key;const inj=Math.round(econ(t).sponsor*0.3*(presOf(t)-50)/40/100)*100;t.cash+=inj;t.fin.sponsor+=inj;
  if(t.isUser){news(`모기업이 ${why==='재건'?'명가 재건을 위해':'하위권으로 처진'} ${presTier(t)} 구단 ${t.name}에 긴급 지원금 ${money(inj)}을 보냄`,'league');return;}
  const got=[];for(let k=0;k<2;k++){const ps=t.roster.map(P_);let worst=null,wv=999;for(const pos of POS_BAT.concat(['SP','SP','RP'])){const best=ps.filter(p=>p.pos===pos).sort((a,b)=>calcOvr(b)-calcOvr(a))[k===1&&pos==='SP'?1:0];const v=best?calcOvr(best):0;if(v<wv){wv=v;worst=pos;}}
    const cands=krTeams().filter(x=>!x.isUser&&x.id!==t.id&&presOf(x)<presOf(t)).flatMap(x=>x.roster.map(P_)).filter(p=>p&&!p.loan&&p.pos===worst&&calcOvr(p)>=wv+3&&(p.lockUntil||0)<=S.clock&&!got.includes(p.id)).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,4);
    for(const p of cands){const seller=S.teams[p.teamId];const fee=aiAsk(seller,p);if(fee>t.cash*0.6)continue;if(seller.roster.length<=BAL.MIN_ROSTER+1)continue;
      if(capBlock(t,p.id,Math.round(salaryFor(p,t.league)*1.1/10)*10))continue;transferPlayer(p.id,t.id,fee,{salary:Math.round(salaryFor(p,t.league)*1.1/10)*10,years:ri(2,3)},'이적');got.push(p.id);break;}}
  if(t.roster.length>aiCap(t)+4){while(t.roster.length>aiCap(t)+4){const ps=t.roster.map(P_).filter(x=>!x.loan).sort((a,b)=>calcValue(a)-calcValue(b));const p=ps[0];if(!p)break;removeFromTeam(t,p);S.fa.push(p.id);p.transfers.push({s:S.season,from:t.name,to:'FA',fee:0,kind:'방출'});}}
  autoLineup(t);news(`${presTier(t)} ${t.name}, ${why==='재건'?'명가 재건 투자':'하위권 위기에 모기업 긴급 투자'} (${money(inj)})${got.length?' — '+got.map(id=>P_(id).name).join(', ')+' 영입':''}`,'league');}
function presMigrate(){const idx={};TEAM_NAMES.KR.forEach(([n],i)=>idx[n]=i);for(const t of krTeams()){if(t.pres!=null)continue;const i=idx[t.orig||t.name];presInit(t,i!=null?i:99);}}
function presTable(){return krTeams().map(t=>({t,v:presOf(t),tier:presTier(t)})).sort((a,b)=>b.v-a.v);}

// ---------- 스폰서 · 광고 ----------
// 메인 스폰서(3~4가지 계약 유형 중 선택) + 광고판(고정형/관중 연동형) + 선수 개인 광고(구단 수수료). 유저 구단만 — AI는 기존 자동 수입.
// 기대 총액은 예전 자동 스폰서와 비슷하게(메인 0.8 + 광고판 약 0.15), 선택에 따라 위험과 보상이 달라진다.
function sponBase(t){return econ(t).sponsor*(0.7+t.rep/100*0.6)*presIncome(t);}
function sponTier(t){const v=presOf(t);return v>=80?'big':v>=40?'mid':'local';}
function sponPick(pool,used){const c=pool.filter(x=>!used.has(x[0]));const x=c.length?pick(c):pick(pool);used.add(x[0]);return x;}
function boardSlots(t){const SP=BAL.SPON;return t.league==='KR'?SP.boards[1]+(presOf(t)>=80?1:0):SP.boards.os;}
function ensureSpon(t){if(!t||t.spon)return;t.spon={main:null,offers:[],boards:[],boardOffers:[]};const B=sponBase(t);
  if(S.phase==='season'){const [co,sec]=pick(BAL.SPON.co[sponTier(t)==='big'?'mid':'local']);t.spon.main={co,sector:sec,kind:'base',years:1,base:Math.round(B*0.85/10)*10,since:S.season,first:true};
    sponGenBoards(t);t.spon.boards=t.spon.boardOffers.filter(o=>o.type==='fixed').slice(0,boardSlots(t)).map(o=>({...o,auto:true}));t.spon.boardOffers=[];}
  else{sponGenOffers(t);sponGenBoards(t);}}
function sponGenOffers(t){const SP=BAL.SPON;const B=sponBase(t);const used=new Set();const tier=sponTier(t);const n=compTeams(compOf(t)).length||8;const tgt=t.league==='KR'?5:Math.ceil(n/2);
  const O=[];const mk=(kind,coTier)=>{const K=SP.kinds[kind];const [co,sector]=sponPick(SP.co[coTier],used);const o={id:S.nextOfferId++,co,sector,kind,years:K.years,base:Math.round(B*K.base*(0.95+rnd()*0.1)/10)*10};
    if(kind==='perf')o.bonus=Object.fromEntries(Object.entries(SP.perfBonus).map(([k,v])=>[k,Math.round(B*v/10)*10]));if(kind==='short'){o.target=tgt;o.penalty=Math.round(B*K.miss/10)*10;}if(kind==='big')o.clause='bottom';return o;};
  if(tier==='big')O.push(mk('big','big'));const ct=tier==='big'?'mid':tier==='mid'?'mid':'local';O.push(mk('stable',ct),mk('perf',tier==='local'?'local':'mid'),mk('short',ct));t.spon.offers=O;}
function sponGenBoards(t){const SP=BAL.SPON;const B=sponBase(t);const n=boardSlots(t)+2;const used=new Set();const estT=econ(t).ticket*(0.7+t.rep/100*0.6)*presIncome(t)*BAL.SEASON_GAMES/2;const O=[];
  const pool=SP.co.local.concat(SP.co.mid);for(let i=0;i<n;i++){const [co,sector]=sponPick(pool,used);const val=Math.round(B*SP.boardShare*(0.8+rnd()*0.4)/10)*10;
    if(i%3===2)O.push({id:S.nextOfferId++,co,sector,type:'gate',rate:r1(Math.min(0.4,val*(0.95+rnd()*0.35)/Math.max(1,estT))*100)/100,est:Math.round(val*1.1/10)*10});
    else O.push({id:S.nextOfferId++,co,sector,type:'fixed',val});}
  t.spon.boardOffers=O;}
function sponSign(oid){const t=userTeam();ensureSpon(t);const sp=t.spon;if(S.phase!=='offseason')return '스폰서 계약은 스토브리그에만 할 수 있음';if(sp.main)return `이미 ${sp.main.co}와 계약 중 (${sp.main.years}년 남음)`;
  const o=sp.offers.find(x=>x.id===oid);if(!o)return '제안이 없음';sp.main={...o,since:S.season+1};sp.offers=[];
  sp.boards=sp.boards.filter(b=>b.sector!==o.sector);news(`메인 스폰서 계약: ${o.co} — ${BAL.SPON.kinds[o.kind].name} ${o.years}년, 시즌당 ${money(o.base)}`,'fin');return null;}
function boardSign(oid){const t=userTeam();ensureSpon(t);const sp=t.spon;if(S.phase!=='offseason')return '광고판 계약은 스토브리그에만 할 수 있음';const o=sp.boardOffers.find(x=>x.id===oid);if(!o)return '제안이 없음';
  if(sp.boards.length>=boardSlots(t))return `광고판 자리가 모두 참 (${boardSlots(t)}자리)`;if(sp.main&&sp.main.sector===o.sector)return `메인 스폰서(${sp.main.co})와 같은 업종(${o.sector})은 받을 수 없음`;if(sp.boards.some(b=>b.sector===o.sector))return `같은 업종(${o.sector}) 광고가 이미 있음`;
  sp.boards.push({...o});sp.boardOffers=sp.boardOffers.filter(x=>x.id!==oid);return null;}
function boardDrop(oid){const sp=userTeam().spon;if(S.phase!=='offseason')return '시즌 중에는 뺄 수 없음';const b=sp.boards.find(x=>x.id===oid);if(!b)return '없는 광고';sp.boards=sp.boards.filter(x=>x.id!==oid);sp.boardOffers.push(b);return null;}
function sponAutoPick(){const t=userTeam();ensureSpon(t);const sp=t.spon;
  if(!sp.main&&sp.offers.length){const o=sp.offers.find(x=>x.kind==='stable')||sp.offers[0];sp.main={...o,since:S.season+1,auto:true};sp.offers=[];news(`메인 스폰서를 고르지 않아 ${josa(o.co,'과','와')} 자동 계약 (${BAL.SPON.kinds[o.kind].name})`,'fin');}
  const free=boardSlots(t)-sp.boards.length;if(free>0){const c=sp.boardOffers.filter(o=>o.type==='fixed'&&!(sp.main&&sp.main.sector===o.sector)&&!sp.boards.some(b=>b.sector===o.sector)).sort((a,b)=>b.val-a.val);let k=0;
    for(const o of c){if(k>=free)break;if(sp.boards.some(b=>b.sector===o.sector))continue;sp.boards.push({...o,val:Math.round(o.val*0.8/10)*10,auto:true});k++;}if(k)news(`빈 광고판 ${k}자리는 대행사가 기본 단가(80%)로 채움`,'fin');}
  sp.boardOffers=[];}
function sponPay(t){ensureSpon(t);try{if(t.isUser&&S.phase==='season'){const L=sponLadder(t);if(!S.sl0||S.sl0.s!==S.season)S.sl0={s:S.season,i:L.i,v:L.v};sponGift(t);}}catch(e){}const sp=t.spon;let inc=0;if(sp.main){inc+=sp.main.base;}else inc+=Math.round(sponBase(t)*0.6);inc=Math.round(inc*scenSponMul(t));t.cash+=inc;t.fin.sponsor+=inc;
  let ads=0;for(const b of sp.boards)if(b.type==='fixed')ads+=b.val;t.cash+=ads;t.fin.ads=(t.fin.ads||0)+ads;
  let com=0;for(const id of t.roster.concat(t.dev)){const p=P_(id);if(p&&p.endorse&&p.endorse.years>0&&p.endorse.paid!==S.season){const c=Math.round(p.endorse.fee*BAL.SPON.endorse.comm/10)*10;com+=c;p.endorse.paid=S.season;}}t.cash+=com;t.fin.endorse=(t.fin.endorse||0)+com;}
function boardGate(t,ticket){const sp=t.spon;if(!sp)return;let a=0;for(const b of sp.boards)if(b.type==='gate')a+=Math.round(ticket*b.rate);if(a){t.cash+=a;t.fin.ads=(t.fin.ads||0)+a;}}
function sponStatus(t){t=t||userTeam();ensureSpon(t);const m=t.spon.main;if(!m)return null;const n=compTeams(compOf(t)).length||8;const r=standings(compOf(t)).findIndex(x=>x.id===t.id)+1;const played=t.rec.w+t.rec.l>0;
  if(m.kind==='perf'){const b=m.bonus;const now=!played?0:perfRankBonus(b,r);return {text:played?`지금 ${r}위 → 순위 보너스 ${money(now)}${b.ks?` (+${serKo()} 진출 ${money(b.ks)} · 우승 ${money(b.champ)})`:''}`:'개막 전',ok:now>0};}
  if(m.kind==='short')return {text:played?`목표 ${m.target}위 이내 · 지금 ${r}위${r<=m.target?' (달성 중)':` — 이대로면 위약금 ${money(m.penalty)}`}`:`목표 ${m.target}위 이내`,ok:played?r<=m.target:null};
  if(m.kind==='big')return {text:`${n-1}위 이하로 끝나면 계약 해지`,ok:played?r<n-1:null};return null;}
/* v207 (R179): 성적 → 스폰서 → 돈 → 재투자 — 우리 구단만(AI는 기준값). 수치 SPON_FX 한곳 · 회사 · 장비 고르기는 idHash(게임 난수 그대로)
   사다리: 위상(해외 구단은 평판) 지역 0 · 전국 40 · 대기업 80 = sponTier와 같은 경계. 장비 후원 = 개막 때 보관함으로. 반짝 광고 = 시즌 중 성적이 좋은 순간 한 번씩 */
const SPON_FX={ladder:[[0,'지역','local'],[40,'전국','mid'],[80,'대기업','big']],gift:{local:0,mid:1,big:2},wageU:1,   /* v210: 단계마다 연봉 여유 +1묶음 */
  flash:{share:0.08,streak:6,halfUp:1,half3:3},flashKo:{streak:'연승',half:'후반기',post:'가을야구',rival:'라이벌전',first:'첫 기록'}};
function sponLadder(t){t=t||userTeam();const v=presOf(t);const L=SPON_FX.ladder;let i=0;for(let k=0;k<L.length;k++)if(v>=L[k][0])i=k;const nx=L[i+1];
  const U=bsUnit().w*SPON_FX.wageU;return {v:r1(v),i,name:L[i][1],tier:L[i][2],next:nx?{name:nx[1],at:nx[0],gap:r1(nx[0]-v)}:null,gift:SPON_FX.gift[L[i][2]],wage:i*U,steps:L.map((x,j)=>({name:x[1],at:x[0],gift:SPON_FX.gift[x[2]],wage:j*U})),pres:t.league==='KR'&&t.pres!=null};}
// 지금 순위로 시즌이 끝나면 위상이 얼마가 되나(presSeasonEnd와 같은 식 · 가을야구는 순위 5위 안이면 넣음 — 시리즈 결과는 빼고)
function presProj(t){t=t||userTeam();if(t.league!=='KR'||t.pres==null)return null;const r=standings(1).findIndex(x=>x.id===t.id)+1;if(!r)return null;const ps=r<=5;
  const score=BAL.PRES_BASE[1]+(BAL.PRES_RANK[r-1]!=null?BAL.PRES_RANK[r-1]:-12)+(ps?BAL.PRES_POST.ps:0);const to=r1(clamp(Math.max(t.pres+(score-t.pres)*BAL.PRES_RATE,t.presFloor||0),5,99));return {r,ps,from:r1(t.pres),to};}
function sponCoOf(t,k){const tier=sponTier(t);const pool=BAL.SPON.co[tier==='big'?'big':tier==='mid'?'mid':'local'];return pool[Math.floor(idHash(t.id*31+S.season,k)*pool.length)%pool.length];}
// 장비 후원: 개막(sponPay) 때 단계만큼 보관함으로 — 같은 시즌 한 번
function sponGift(t){const L=sponLadder(t);if(!L.gift||(S.sgift&&S.sgift.s===S.season))return null;const keys=Object.keys(EQUIP);const got=[];for(let i=0;got.length<L.gift&&i<20;i++){const k=keys[Math.floor(idHash(t.id*97+S.season,i+11)*keys.length)%keys.length];if(!got.includes(k))got.push(k);}
  const I=eqState();for(const k of got)I[k]=(I[k]||0)+1;const co=t.spon&&t.spon.main?t.spon.main.co:sponCoOf(t,1)[0];S.sgift={s:S.season,co,items:got,tier:L.name};news(`[스폰서] ${co} · 장비 후원 ${got.length}개 · ${got.map(k=>EQUIP[k].name).join(' · ')}`,'fin');return S.sgift;}
// 반짝 광고: 연승 6 · 올스타 브레이크에 예상보다 2계단 위(또는 3위 안) · 가을야구 진출 — 시즌마다 한 번씩
function sponFlash(kind,why){const t=userTeam();if(!t)return null;S.sflash=S.sflash&&S.sflash.s===S.season?S.sflash:{s:S.season,got:[]};const F=S.sflash;if(F.got.some(x=>x.k===kind))return null;
  const ki=Object.keys(SPON_FX.flashKo).indexOf(kind)+2;const [co]=sponCoOf(t,ki);const amt=Math.round(sponBase(t)*SPON_FX.flash.share/10)*10;t.cash+=amt;t.fin.sponsor+=amt;try{const B=budget();if(B&&B.s===S.season)B.wage+=amt;}catch(e){}   /* v210: 스폰서 돈 = 이번 시즌 연봉 여유로도 */
  const x={k:kind,co,amt,why,d:S.day};F.got.push(x);news(`[스폰서] ${co} · ${SPON_FX.flashKo[kind]} 광고 · +${money(amt)} · 연봉 여유 +${money(amt)} · ${why}`,'fin');return x;}
function sponFlashDay(d){const t=userTeam();if(!t||S.phase!=='season')return;try{const H=rivalH2H();const all=H.w+H.l+H.t+H.left;if(all>=4&&H.w>all/2){const rv=S.teams[rivalId()];sponFlash('rival',`${rv?rv.name:'라이벌'} 상대 ${H.w}승 ${H.l}패 · 시즌 우세 확정`);}}catch(e){}if(S.post&&(S.post.seeds||[]).includes(t.id)||S.lpost&&S.lpost.lg===t.league&&lpostReach(S.lpost,t.id)!=='미진출')sponFlash('post','가을야구 진출');if(d>lgGames(t.league))return;const st=teamStreak(t);if(st.win&&st.n>=SPON_FX.flash.streak)sponFlash('streak',`${st.n}연승`);
  if(S.half&&S.half.s===S.season&&S.half.d===d){const r=standings(compOf(t)).findIndex(x=>x.id===t.id)+1;const er=S.mgr&&S.mgr.cur&&S.mgr.cur.s===S.season?S.mgr.cur.expRank:null;if(r&&(r<=SPON_FX.flash.half3||er!=null&&r<=er-SPON_FX.flash.halfUp))sponFlash('half',`전반기 ${r}위${er!=null?` · 예상 ${er}위`:''}`);}}
// 결산 「성적이 번 돈」: 순위 배당 · 가을야구 상금(fin.dividend) + 스폰서 성적 보너스 + 반짝 광고 / 스폰서 단계 개막 → 지금
function moneyRecap(s){const ut=userTeam();const F=S.sflash&&S.sflash.s===s?S.sflash.got:[];const perf=ut.spon&&ut.spon.lastPerf&&ut.spon.lastPerf.s===s?ut.spon.lastPerf.amt:0;const L=sponLadder(ut);const i0=S.sl0&&S.sl0.s===s?S.sl0.i:L.i;
  const div=ut.fin.dividend||0,flash=F.reduce((a,x)=>a+x.amt,0);return {s,div,perf,flash,flashN:F.length,earned:div+perf+flash,spon:ut.fin.sponsor||0,tickets:ut.fin.tickets||0,v0:S.sl0&&S.sl0.s===s?S.sl0.v:null,v:L.v,from:SPON_FX.ladder[i0][1],to:L.name,up:L.i>i0,gift:L.gift,next:L.next,kw:L.pres?'위상':'평판'};}
// 성적 연동형 보너스: 정규 1위 · 2~3위 · 4~5위(가을야구). 예전 키(r2·r4)도 읽는다
function perfRankBonus(b,r){return r===1?b.r1:r<=3?(b.r3!=null?b.r3:b.r2||0):r<=5?(b.r5!=null?b.r5:r<=4?b.r4||0:0):0;}
function sponSettle(s,rec){const t=userTeam();if(!t.spon)return;const sp=t.spon;const m=sp.main;const L=S.lastSummary||{};const out=[];const n=compTeams(L.div!=null?L.div:compOf(t)).length||8;const r=L.rank||t.lastRank||n;
  const k=postReach(rec.post)[t.id];const champ=k==='champ';
  if(m&&m.since<=s){if(m.kind==='perf'){const b=m.bonus;let x=perfRankBonus(b,r);if((k==='ks'||champ)&&b.ks)x+=b.ks;if(champ)x+=b.champ||0;if(x){t.cash+=x;t.fin.sponsor+=x;sp.lastPerf={s,amt:x};out.push(`${m.co} 성적 보너스 +${money(x)}`);}else out.push(`${m.co} 성적 보너스 없음 (${r}위)`);}
    if(m.kind==='short'){if(r>m.target){t.cash-=m.penalty;t.fin.other+=m.penalty;out.push(`${m.co} 목표(${m.target}위) 미달 위약금 −${money(m.penalty)}`);}else out.push(`${m.co} 목표(${m.target}위 이내) 달성`);}
    m.years--;if((m.clause==='bottom'||m.clause==='relegate')&&r>=n-1&&m.years>0){out.push(`${r}위로 끝나 ${m.co} 계약 해지 (남은 ${m.years}년 소멸)`);m.years=0;}
    if(m.years<=0){if(!out.some(x=>/해지/.test(x)))out.push(`${m.co} 계약 만료 — 새 스폰서 제안 도착`);sp.main=null;}}
  sp.boards=[];sponGenBoards(t);if(!sp.main)sponGenOffers(t);
  for(const id of t.roster.concat(t.dev)){const p=P_(id);if(p&&p.endorse){p.endorse.years--;if(p.endorse.years<=0){out.push(`${p.name} 개인 광고(${p.endorse.co}) 계약 종료`);p.endorse=null;}}}
  if(out.length){for(const x of out)news(x,'fin');if(S.lastSummary)S.lastSummary.spon=out;}}
// 선수 개인 광고: 실력·성적·나이로 「인기 점수」를 매겨 제안. 수락하면 사기↑·재계약 요구↑, 구단은 광고료의 30%를 시즌마다 수수료로 받음(판매하면 끊김)
function starScore(p,t){const st=p.cur&&(p.cur.pa||p.cur.pOuts)?p.cur:((p.hist||[]).slice(-1)[0]||{}).st||{};let sc=calcOvr(p)-levelOf(t)+(p.age<=25?2:0);
  const G=gf();if(isPitcher(p)){if((st.pW||0)>=5*G)sc+=2;if((st.pSV||0)>=5*G)sc+=1.5;if(st.pOuts>=60*G&&st.pER*27/st.pOuts<3)sc+=2;}else{if((st.hr||0)>=6*G)sc+=2;if(st.ab>=60*G&&st.h/st.ab>=0.32)sc+=2;}return r1(sc);}
function endorseOffers(){const t=userTeam();S.endorseOffers=S.endorseOffers||[];const E=BAL.SPON.endorse;if(S.endorseOffers.length>=2)return;
  const c=t.roster.map(P_).filter(p=>p&&!p.endorse&&!S.endorseOffers.some(o=>o.pid===p.id)&&!p.loan).map(p=>({p,sc:starScore(p,t)})).filter(x=>x.sc>=E.minScore).sort((a,b)=>b.sc-a.sc).slice(0,2);
  const used=new Set();for(const {p,sc} of c){if(rnd()>clamp(0.4+(sc-BAL.SPON.endorse.minScore)*0.05,0.4,0.9))continue;const [co,sector]=sponPick(BAL.SPON.co[sc>=14&&presOf(t)>=60?'mid':'local'].concat(sc>=16?BAL.SPON.co.mid:[]),used);
    const fee=Math.round(econ(t).sponsor*E.feeShare*(1+(sc-E.minScore)*0.1)*(0.9+rnd()*0.2)/10)*10;S.endorseOffers.push({id:S.nextOfferId++,pid:p.id,co,sector,fee,years:rnd()<0.5?1:2,sc,exp:S.clock+7});
    news(`${p.name}에게 개인 광고 제안: ${co} (연 ${money(fee)})`,'contract');}}
function endorseTick(){S.endorseOffers=(S.endorseOffers||[]).filter(o=>{const p=P_(o.pid);if(!p||p.teamId!==S.userTeamId)return false;if(o.exp<=S.clock){news(`${p.name}의 ${o.co} 광고 제안이 기간 만료`,'contract');return false;}return true;});}
function endorseAnswer(oid,yes){const o=(S.endorseOffers||[]).find(x=>x.id===oid);if(!o)return '제안이 없음';const p=P_(o.pid);const t=userTeam();const E=BAL.SPON.endorse;S.endorseOffers=S.endorseOffers.filter(x=>x.id!==oid);if(!p||p.teamId!==t.id)return '선수가 팀에 없음';
  if(yes){p.endorse={co:o.co,sector:o.sector,fee:o.fee,years:o.years,since:S.season,paid:S.phase==='season'?S.season:null};p.morale=clamp(p.morale+E.morale,0,100);
    let com=0;if(S.phase==='season'){com=Math.round(o.fee*E.comm/10)*10;t.cash+=com;t.fin.endorse=(t.fin.endorse||0)+com;}
    news(`${p.name}, ${o.co} 광고 모델 계약 (${o.years}년, 연 ${money(o.fee)}) — 구단 수수료 ${Math.round(E.comm*100)}%${com?` ${money(com)} 입금`:' (개막 때 입금)'}`,'contract');}
  else{p.morale=clamp(p.morale+E.decline,0,100);news(`${p.name}의 ${o.co} 광고 제안을 거절 (선수 실망)`,'contract');}return null;}

// ---------- 세부 지표 (세이버메트릭스) ----------
// 타자: 타율·출루율·장타율·OPS·wOBA·ISO·BABIP·BB%·K%·OPS+·WAR / 투수: ERA·WHIP·FIP·K/9·BB/9·HR/9·K%·BB%·ERA+·WAR
// WAR = (타격 득점 + 포지션 보정 + 수비 보정 + 대체 선수 보정) ÷ 10. 리그 평균은 같은 리그·같은 시즌 기준.
const LWT={bb:0.69,b1:0.89,b2:1.27,b3:1.62,hr:2.10},POS_ADJ={C:12.5,SS:7.5,'2B':2.5,'3B':2.5,CF:2.5,LF:-7.5,RF:-7.5,'1B':-12.5,DH:-17.5};
const CTX0={woba:0.32,obp:0.325,slg:0.4,avg:0.26,era:4.3,ra9:4.6,fipC:3.2,babip:0.3,bbp:0.075,kp:0.21,whip:1.38,k9:7.5,bb9:3.2,hr9:0.9,n:0};
function batLine(st){const pa=st.pa||0,ab=st.ab||0,h=st.h||0,bb=st.bb||0,so=st.so||0,hr=st.hr||0,d2=st.d2||0,d3=st.d3||0;const b1=h-d2-d3-hr;const tb=b1+2*d2+3*d3+4*hr;
  const den=ab+bb;return {pa,ab,h,bb,so,hr,avg:ab?h/ab:0,obp:den?(h+bb)/den:0,slg:ab?tb/ab:0,ops:(den?(h+bb)/den:0)+(ab?tb/ab:0),iso:ab?(tb-h)/ab:0,babip:(ab-so-hr)>0?(h-hr)/(ab-so-hr):0,bbp:pa?bb/pa:0,kp:pa?so/pa:0,
    woba:den?(LWT.bb*bb+LWT.b1*b1+LWT.b2*d2+LWT.b3*d3+LWT.hr*hr)/den:0};}
function pitLine(st){const o=st.pOuts||0,ip=o/3;const bf=o+(st.pH||0)+(st.pBB||0);const hr=st.pHR||0;return {ip,outs:o,era:ip?st.pER*9/ip:0,ra9:ip?st.pR*9/ip:0,whip:ip?(st.pH+st.pBB)/ip:0,k9:ip?st.pSO*9/ip:0,bb9:ip?st.pBB*9/ip:0,hr9:ip?hr*9/ip:0,kp:bf?st.pSO/bf:0,bbp:bf?st.pBB/bf:0,fipRaw:ip?(13*hr+3*st.pBB-2*st.pSO)/ip:0,so:st.pSO||0,bbx:st.pBB||0,hr};}
function ctxFrom(rows){const T=newStat();for(const st of rows)for(const k in T)T[k]+=st[k]||0;if(T.pa<200||T.pOuts<300)return {...CTX0};const b=batLine(T),q=pitLine(T);
  return {woba:r3(b.woba),obp:r3(b.obp),slg:r3(b.slg),avg:r3(b.avg),babip:r3(b.babip),bbp:r3(b.bbp),kp:r3(b.kp),era:r2(q.era),ra9:r2(q.ra9),fipC:r2(q.era-q.fipRaw),whip:r2(q.whip),k9:r2(q.k9),bb9:r2(q.bb9),hr9:r2(q.hr9),n:T.pa};}
function r2(x){return Math.round(x*100)/100;}function r3(x){return Math.round(x*1000)/1000;}
function compKeyOf(t){return t?leagueKey(t):null;}
let CTX_MEMO={stamp:null,map:{}};
function lgCtxAll(force){const stamp=S.season+':'+S.clock+':'+S.day;if(!force&&CTX_MEMO.stamp===stamp)return CTX_MEMO.map;const rows={};
  for(const id in S.players){const p=S.players[id];if(p.retired||p.teamId==null||!(p.cur.pa||p.cur.pOuts))continue;const k=compKeyOf(S.teams[p.teamId]);(rows[k]=rows[k]||[]).push(p.cur);}
  const map={};for(const k in rows)map[k]=ctxFrom(rows[k]);CTX_MEMO={stamp,map};return map;}
function lgCtx(key,s){if(s!=null&&s!==S.season&&S.lgCtx&&S.lgCtx[s]&&S.lgCtx[s][key])return S.lgCtx[s][key];if(s==null||s===S.season){const m=lgCtxAll();if(m[key])return m[key];}return {...CTX0};}
function batWar(p,st,ctx,pos){const b=batLine(st);const wraa=(b.woba-ctx.woba)/1.15*b.pa;const g=st.g||Math.round(b.pa/4.1);pos=pos||p.pos;const posR=(POS_ADJ[pos]||0)*g/162;
  const def=pos==='DH'?0:(p.attrs.defense-50)*0.25*g/162;const repl=20/600*b.pa;return {war:r1((wraa+posR+def+repl)/10),wraa:r1(wraa),posR:r1(posR),def:r1(def),repl:r1(repl)};}
function pitWar(st,ctx){const q=pitLine(st);if(!q.ip)return {war:0,fip:0};const fip=q.fipRaw+ctx.fipC;const war=((ctx.ra9*1.2)-(fip*0.92+0.08*q.era))*q.ip/9/10;return {war:r1(war),fip:r2(fip)};}
// 한 선수의 시즌 세부 지표 + 리그 평균 + 같은 리그 내 백분위
function advStats(p,src){const t=p.teamId!=null?S.teams[p.teamId]:null;let st,s,key;
  if(src&&src.st){st=src.st;s=src.s;key=src.lg||compKeyOf(t);}else{const cur=p.cur&&(p.cur.pa||p.cur.pOuts);if(cur&&S.phase==='season'){st=p.cur;s=S.season;key=compKeyOf(t);}else{const h=(p.hist||[]).slice().reverse().find(x=>!x.w&&(x.st.pa||x.st.pOuts));if(!h)return null;st=h.st;s=h.s;key=h.lg;}}
  const ctx=lgCtx(key,s);const pit=isPitcher(p);const live=s===S.season&&S.phase==='season';
  let pct=null;if(live){const peers=Object.values(S.players).filter(x=>x.teamId!=null&&!x.retired&&compKeyOf(S.teams[x.teamId])===key&&isPitcher(x)===pit&&(pit?x.cur.pOuts>=24:x.cur.pa>=30));
    if(peers.length>=12){const rank=(f,hi)=>{const v=f(p);const n=peers.filter(x=>hi?f(x)>v:f(x)<v).length;return Math.max(1,Math.round((n+1)/peers.length*100));};
      if(!pit){const L=x=>batLine(x.cur);pct={avg:rank(x=>L(x).avg,1),obp:rank(x=>L(x).obp,1),slg:rank(x=>L(x).slg,1),ops:rank(x=>L(x).ops,1),bbp:rank(x=>L(x).bbp,1),kp:rank(x=>L(x).kp,0),iso:rank(x=>L(x).iso,1),war:rank(x=>batWar(x,x.cur,ctx).war,1),n:peers.length};}
      else{const L=x=>pitLine(x.cur);pct={era:rank(x=>L(x).era,0),whip:rank(x=>L(x).whip,0),kp:rank(x=>L(x).kp,1),bbp:rank(x=>L(x).bbp,0),k9:rank(x=>L(x).k9,1),fip:rank(x=>pitWar(x.cur,ctx).fip,0),war:rank(x=>pitWar(x.cur,ctx).war,1),n:peers.length};}}}
  const G=BAL.LEAGUES[key]?BAL.LEAGUES[key].games||BAL.SEASON_GAMES:BAL.SEASON_GAMES;
  if(!pit){const b=batLine(st);const w=batWar(p,st,ctx);return {kind:'bat',s,key,live,st,b,ctx,war:w,war144:r1(w.war*144/Math.max(1,lgGames(BAL.LEAGUES[key]?key:'KR'))),opsPlus:Math.round(100*((b.obp/ctx.obp)+(b.slg/ctx.slg)-1)),pct};}
  const q=pitLine(st);const w=pitWar(st,ctx);return {kind:'pit',s,key,live,st,q,ctx,fip:w.fip,war:w,war144:r1(w.war*144/Math.max(1,lgGames(BAL.LEAGUES[key]?key:'KR'))),eraPlus:q.era?Math.round(100*ctx.era/q.era):null,pct};}
// 리그 기록 순위 (기록실)
// 기록실에서 볼 수 있는 시즌: 한국·우리 리그는 시즌 중이면 지금 기록, 아니면(또는 다른 리그) 선수 시즌 기록에 남은 가장 최근 시즌
function recSeason(key){const live=key==='KR1'||(playLg()&&key===playLg());if(live&&S.phase==='season'&&Object.values(S.players).some(p=>p.teamId!=null&&!p.retired&&S.teams[p.teamId]&&leagueKey(S.teams[p.teamId])===key&&(p.cur.pa||p.cur.pOuts)))return {live:true,s:S.season};
  let s=null;for(const id in S.players){for(const h of S.players[id].hist||[])if(h.lg===key&&(s==null||h.s>s))s=h.s;}return s==null?null:{live:false,s};}
function leadersPast(key,cat,n,s){const pit=['era','whip','pso','pwar','fip','pw','sv','hd'].includes(cat);const ctx=lgCtx(key,s);const rows=[];
  for(const id in S.players){const x=S.players[id];if(isPitcher(x)!==pit)continue;const h=(x.hist||[]).find(e=>e.s===s&&e.lg===key);if(h)rows.push({p:x,st:h.st,tn:h.tn});}
  let G=1;for(const id in S.players){const x=S.players[id];if(isPitcher(x))continue;for(const e of x.hist||[])if(e.s===s&&e.lg===key&&e.st.g>G)G=e.st.g;}const qPA=G*2.6,qIP=G*0.8*3;
  const val={avg:x=>batLine(x.st).avg,obp:x=>batLine(x.st).obp,ops:x=>batLine(x.st).ops,hr:x=>x.st.hr,rbi:x=>x.st.rbi,war:x=>batWar(x.p,x.st,ctx).war,era:x=>pitLine(x.st).era,whip:x=>pitLine(x.st).whip,fip:x=>pitWar(x.st,ctx).fip,pso:x=>x.st.pSO,pw:x=>x.st.pW,sv:x=>x.st.pSV,hd:x=>x.st.pHD||0,sb:x=>x.st.sb||0,pwar:x=>pitWar(x.st,ctx).war}[cat];
  const rate=['avg','obp','ops','era','whip','fip'].includes(cat);const low=['era','whip','fip'].includes(cat);
  return rows.filter(x=>pit?(rate?x.st.pOuts>=qIP:x.st.pOuts>0):(rate?x.st.pa>=qPA:x.st.pa>0)).map(x=>({p:x.p,v:val(x),tn:x.tn})).sort((a,b)=>low?a.v-b.v:b.v-a.v).slice(0,n||10);}
function leaders(key,cat,n){const pit=['era','whip','pso','pwar','fip','pw','sv','hd'].includes(cat);const ctx=lgCtx(key);
  const all=Object.values(S.players).filter(x=>x.teamId!=null&&!x.retired&&compKeyOf(S.teams[x.teamId])===key&&isPitcher(x)===pit);
  const games=Math.max(1,...krTeams().concat(overseasTeams()).filter(t=>compKeyOf(t)===key).map(t=>t.rec.w+t.rec.l));const qPA=games*2.6,qIP=games*0.8*3;
  const val={avg:x=>batLine(x.cur).avg,obp:x=>batLine(x.cur).obp,ops:x=>batLine(x.cur).ops,hr:x=>x.cur.hr,rbi:x=>x.cur.rbi,war:x=>batWar(x,x.cur,ctx).war,era:x=>pitLine(x.cur).era,whip:x=>pitLine(x.cur).whip,fip:x=>pitWar(x.cur,ctx).fip,pso:x=>x.cur.pSO,pw:x=>x.cur.pW,sv:x=>x.cur.pSV,hd:x=>x.cur.pHD||0,sb:x=>x.cur.sb||0,pwar:x=>pitWar(x.cur,ctx).war}[cat];
  const rate=['avg','obp','ops','era','whip','fip'].includes(cat);const low=['era','whip','fip'].includes(cat);
  const pool=all.filter(x=>pit?(rate?x.cur.pOuts>=qIP:x.cur.pOuts>0):(rate?x.cur.pa>=qPA:x.cur.pa>0));
  return pool.map(x=>({p:x,v:val(x)})).sort((a,b)=>low?a.v-b.v:b.v-a.v).slice(0,n||10).map(o=>({...o,t:S.teams[o.p.teamId]}));}

// 등번호: 처음 볼 때 정해 저장. 투수는 11~69, 야수는 1~59 선호, 같은 팀 안에서는 겹치지 않게
function jerseyOf(p){if(!p)return null;const t=p.teamId!=null?S.teams[p.teamId]:null;const taken=new Set();if(t&&t.retNo)for(const x of t.retNo)if(x.pid!==p.id)taken.add(x.no);   /* v165: 영구결번 */if(t)for(const id of t.roster.concat(t.dev||[])){if(id===p.id)continue;const q=P_(id);if(q&&q.no)taken.add(q.no);}
  if(p.no&&!taken.has(p.no))return p.no;let h=(p.id*2654435761)>>>0;const lo=isPitcher(p)?11:1,span=isPitcher(p)?59:59;let n=lo+(h%span);for(let k=0;k<99&&taken.has(n);k++)n=n%99+1;p.no=n;return n;}
// ---------- 시즌 시상식 ----------
// 리그(부)별: MVP·신인왕·타이틀(타율·홈런·타점·최다안타·출루율 / 다승·평균자책·탈삼진·세이브)·골든글러브(포지션별 WAR 1위)
const AWARD_LABEL={mvp:'MVP',roy:'신인왕',gg:'골든글러브',avg:'타격왕',hr:'홈런왕',rbi:'타점왕',h:'최다안타',obp:'출루율 1위',pw:'다승왕',era:'평균자책 1위',pso:'탈삼진왕',sv:'세이브왕',hd:'홀드왕',sb:'도루왕'};
function seasonAwards(s,preKey){S.awards=S.awards||{};const res={};const keyOf=t=>t?(preKey[t.id]||compKeyOf(t)):null;let G=BAL.SEASON_GAMES,qPA=3.1*G,qOut=G*3;
  const keys=new Set(krTeams().map(keyOf));const pl=playLg();if(pl)keys.add(pl);const mine=[];
  for(const key of keys){G=lgGames(key.startsWith('KR')?'KR':key);qPA=3.1*G;qOut=G*3;const ctx=(S.lgCtx&&S.lgCtx[s]&&S.lgCtx[s][key])||lgCtx(key);const ps=Object.values(S.players).filter(p=>!p.retired&&p.teamId!=null&&keyOf(S.teams[p.teamId])===key&&(p.cur.pa||p.cur.pOuts));
    const bats=ps.filter(p=>!isPitcher(p)),pits=ps.filter(isPitcher);const W=p=>isPitcher(p)?pitWar(p.cur,ctx).war:batWar(p,p.cur,ctx).war;
    const ent=(p,k,v)=>{const t=S.teams[p.teamId];return {k,pid:p.id,name:p.name,tid:t.id,tn:t.name,v:Math.round(v*1000)/1000,line:k!=='mvp'&&k!=='roy'?undefined:isPitcher(p)?`${p.cur.pW}승 ${p.cur.pL}패 ${p.cur.pSV?p.cur.pSV+'세이브 ':''}ERA ${(p.cur.pER*27/Math.max(1,p.cur.pOuts)).toFixed(2)} · ${p.cur.pSO}삼진 · WAR ${W(p)}`:`타율 ${batLine(p.cur).avg.toFixed(3).replace(/^0/,'')} · ${p.cur.hr}홈런 · ${p.cur.rbi}타점 · OPS ${batLine(p.cur).ops.toFixed(3).replace(/^0/,'')} · WAR ${W(p)}`};};
    const top=(arr,f,low)=>arr.slice().sort((a,b)=>low?f(a)-f(b):f(b)-f(a))[0];const R={titles:[],gg:[]};
    const mv=top(ps.filter(p=>p.cur.pa>=qPA*0.6||p.cur.pOuts>=qOut*0.6),W);if(mv)R.mvp=ent(mv,'mvp',W(mv));
    const rookAge=s===1?21:23;const rook=ps.filter(p=>p.age<=rookAge&&!(p.hist||[]).some(h=>!h.w&&(h.st.pa>=60||h.st.pOuts>=60))&&(p.cur.pa>=qPA*0.4||p.cur.pOuts>=qOut*0.4));const ro=top(rook,W);if(ro&&W(ro)>0)R.roy=ent(ro,'roy',W(ro));
    const qb=bats.filter(p=>p.cur.pa>=qPA),qp=pits.filter(p=>p.cur.pOuts>=qOut);
    const T=[['avg',qb,p=>batLine(p.cur).avg,0,x=>x.toFixed(3).replace(/^0/,'')],['hr',bats,p=>p.cur.hr,0,x=>x+'개'],['rbi',bats,p=>p.cur.rbi,0,x=>x+'타점'],['h',bats,p=>p.cur.h,0,x=>x+'안타'],['obp',qb,p=>batLine(p.cur).obp,0,x=>x.toFixed(3).replace(/^0/,'')],
      ['pw',pits,p=>p.cur.pW,0,x=>x+'승'],['era',qp,p=>p.cur.pER*27/Math.max(1,p.cur.pOuts),1,x=>x.toFixed(2)],['pso',pits,p=>p.cur.pSO,0,x=>x+'개'],['sv',pits,p=>p.cur.pSV,0,x=>x+'세이브'],['hd',pits,p=>p.cur.pHD||0,0,x=>x+'홀드'],['sb',bats,p=>p.cur.sb||0,0,x=>x+'개']];
    for(const [k,arr,f,low,fmt] of T){const w=top(arr,f,low);if(w&&(low||f(w)>0)){const e=ent(w,k,f(w));e.vs=fmt(f(w));R.titles.push(e);}}
    const gq=bats.filter(p=>p.cur.pa>=2*G);const slot=[['C',['C']],['1B',['1B']],['2B',['2B']],['3B',['3B']],['SS',['SS']],['OF',['LF','CF','RF']],['DH',['DH']]];
    for(const [lab,poss] of slot){const c=gq.filter(p=>poss.includes(p.pos)).sort((a,b)=>W(b)-W(a));const n=lab==='OF'?3:1;c.slice(0,n).forEach(p=>{const e=ent(p,'gg',W(p));e.slot=lab;R.gg.push(e);});}
    const gp=top(pits.filter(p=>p.cur.pOuts>=qOut*1.2||p.cur.pSV>=G/5),W);if(gp){const e=ent(gp,'gg',W(gp));e.slot='P';R.gg.unshift(e);}
    res[key]=R;
    const give=(e,k,lab)=>{const p=P_(e.pid);if(!p)return;{const keep=p.userLink||p.exUser;p.awards=(p.awards||[]).concat([keep?{s,k,lab,tn:e.tn}:{s,k,lab}]).slice(keep?-30:-15);}p.morale=clamp(p.morale+(k==='mvp'?10:5),0,100);if(p.teamId===S.userTeamId){mine.push(`${p.name} ${lab}`);S.awardLog=(S.awardLog||[]).concat([{s,k,lab,pid:p.id,name:p.name,tid:e.tid,tn:e.tn,vs:e.vs||null}]).slice(-300);}};
    if(R.mvp)give(R.mvp,'mvp',`${compLabel(key)} MVP`);if(R.roy)give(R.roy,'roy',`${compLabel(key)} 신인왕`);for(const e of R.titles)give(e,'title',`${compLabel(key)} ${AWARD_LABEL[e.k]}`);for(const e of R.gg)give(e,'gg',`${compLabel(key)} 골든글러브(${e.slot==='OF'?'외야수':e.slot==='P'?'투수':POS_KO[e.slot]||e.slot})`);
    if(R.mvp&&(key==='KR1'||key===pl))news(`${yr(s)}시즌 ${key==='KR1'?'':BAL.LEAGUES[key].short+' '}MVP: ${R.mvp.name} (${R.mvp.tn}) — ${R.mvp.line}`,'league');}
  S.awards[s]=res;for(const k in S.awards)if(+k<s-10)delete S.awards[k];
  if(S.lastSummary)S.lastSummary.awards=mine;if(mine.length)news(`시상식: 우리 선수 수상 — ${mine.slice(0,4).join(', ')}${mine.length>4?' 외 '+(mine.length-4)+'건':''}`,'contract');}
function compLabel(key){return key&&key.startsWith('KR')?'한국':(BAL.LEAGUES[key]?BAL.LEAGUES[key].short||BAL.LEAGUES[key].name:key);}
// ---------- 아시아 클럽 챔피언십 ----------
// 시즌이 끝나면 한국시리즈 우승팀·일본·대만·호주 리그 우승팀이 모여 풀리그(3경기) 뒤 1·2위 결승. 상금·명성·위상이 걸려 있다.
function lgChamp(lg,winter){const H=(winter?S.overseas.whist:S.overseas.hist)||[];const last=H[H.length-1];if(!last||!last.tables||!last.tables[lg])return null;const rows=last.tables[lg].slice().sort((a,b)=>b.w-a.w);const t=rows[0]&&S.teams[rows[0].id];return t||null;}
function asiaSeries(s,rec){const k1=rec.post&&rec.post.champ!=null?S.teams[rec.post.champ]:null;const kr=k1||S.teams[(rec.tables[1][0]||{}).id];
  const pl=playLg();const champOf=lg=>{if(pl===lg&&rec.lpost&&rec.lpost.lg===lg&&S.teams[rec.lpost.champ])return S.teams[rec.lpost.champ];if(pl===lg){const r=(rec.tables[lg]||[]).slice().sort((a,b)=>a.rank-b.rank||b.w-a.w)[0];return r?S.teams[r.id]:null;}return lgChamp(lg,BAL.LEAGUES[lg]&&BAL.LEAGUES[lg].winter);};
  const teams=[kr,champOf('JP'),champOf('TW'),champOf('AU')].filter(Boolean);if(teams.length<3)return;
  const games=[];const tab={};for(const t of teams)tab[t.id]={w:0,l:0,rs:0,ra:0};const host=['KR','JP','TW'][s%3];
  const play=(a,b)=>{const h=a.league===host?a:b.league===host?b:a,aw=h===a?b:a;for(const t of [h,aw]){if(!t.isUser||!t.lineup.length)autoLineup(t);}const lg=createGame(h.id,aw.id,false);stepGame(lg);const r={h:h.id,a:aw.id,hs:lg.score[1],as:lg.score[0]};games.push(r);return r;};
  for(let i=0;i<teams.length;i++)for(let j=i+1;j<teams.length;j++){const r=play(teams[i],teams[j]);const hw=r.hs>r.as;const H=tab[r.h],A=tab[r.a];H.rs+=r.hs;H.ra+=r.as;A.rs+=r.as;A.ra+=r.hs;if(hw){H.w++;A.l++;}else{A.w++;H.l++;}}
  const order=teams.slice().sort((a,b)=>tab[b.id].w-tab[a.id].w||(tab[b.id].rs-tab[b.id].ra)-(tab[a.id].rs-tab[a.id].ra));const f=play(order[0],order[1]);const W=f.hs>f.as?S.teams[f.h]:S.teams[f.a],L=W.id===f.h?S.teams[f.a]:S.teams[f.h];
  const prize={1:50000,2:20000};if(W.league==='KR'){W.cash+=prize[1];W.fin.dividend+=prize[1];if(W.pres!=null)W.pres=r1(Math.min(99,W.pres+2));}if(L.league==='KR'){L.cash+=prize[2];L.fin.dividend+=prize[2];}W.rep=clamp(W.rep+4,5,100);W.asia=(W.asia||[]).concat(s);
  S.asia=S.asia||{};S.asia[s]={host,teams:teams.map(t=>t.id),table:order.map(t=>({id:t.id,name:t.name,lg:t.league,...tab[t.id]})),games,final:{w:W.id,l:L.id,score:`${Math.max(f.hs,f.as)}:${Math.min(f.hs,f.as)}`,wn:W.name,ln:L.name}};for(const k in S.asia)if(+k<s-10)delete S.asia[k];
  const ut=userTeam();const mine=teams.some(t=>t.id===ut.id);S.asia[s].mine=mine;
  news(`아시아 클럽 챔피언십 (${({KR:'한국',JP:'일본',TW:'대만'})[host]} 개최): ${W.name} 우승 · 결승 ${L.name}에 ${S.asia[s].final.score}${W.league==='KR'?` — 상금 ${money(prize[1])}`:''}`,'league');
  if(mine&&S.lastSummary)S.lastSummary.asia=W.id===ut.id?'아시아 클럽 챔피언십 우승':L.id===ut.id?'아시아 클럽 챔피언십 준우승':`아시아 클럽 챔피언십 ${order.findIndex(t=>t.id===ut.id)+1}위`;}

// ---------- 코치진 ----------
// 부서 역량 P: 상위 코치부터 가중 합산(1, .7, .5, .35, .25) × (평점-40)/40. 효과는 포화형 곡선, 기준 역량(STAFF_REF) 대비 상대값.
// AI 구단은 코치 목록이 없고 기준 역량(효과 ±0)으로 간주 → 기존 밸런스 유지, 유저만 투자에 따라 차이가 생김.
const CW=[1,0.7,0.5,0.35,0.25];const sat=(P,k)=>1-Math.exp(-P/k);
function staffP(t,d){if(!t||!t.staff)return BAL.STAFF_REF[d];const rs=t.staff.filter(c=>c.dept===d&&(c.years>0||c.expiring)).map(c=>c.rating).sort((a,b)=>b-a);return rs.reduce((s,r,i)=>s+(CW[i]||0.2)*Math.max(0,(r-40)/40),0);}
function staffTrait(t,d,key){return !!(t&&t.staff&&t.staff.some(c=>c.dept===d&&(c.years>0||c.expiring)&&c.trait&&BAL.STAFF_TRAITS[d][c.trait]===key));}
function growMul(P,ref){const f=x=>0.9+0.3*sat(x,1.2);return f(P)/f(ref);}
function staffFx(t){const R=BAL.STAFF_REF;const P={};for(const d in BAL.STAFF)P[d]=staffP(t,d);
  const devF=x=>0.94+0.25*sat(x,1.0);const recF=x=>Math.round(8*sat(x,1.5));const ageF=x=>1-0.3*sat(x,1.5);const scF=x=>0.15*sat(x,1.5);
  return {P,bat:growMul(P.bat,R.bat),pit:growMul(P.pit,R.pit),def:growMul(P.def,R.def),dev:devF(P.dev)/devF(R.dev),
    inj:(1-0.25*sat(P.med,1.5))/(1-0.25*sat(R.med,1.5))*(staffTrait(t,'med','fatigue')?0.92:1),
    rec:recF(P.med)-recF(R.med)+(staffTrait(t,'med','fatigue')?2:0),aging:ageF(P.med)/ageF(R.med)*(staffTrait(t,'med','aging')?0.9:1),
    conf:Math.round((scF(P.scout)-scF(R.scout))*100)/100,watch:Math.floor(P.scout*1.5)+(staffTrait(t,'scout','watch')?1:0),scoutN:P.scout>=3?2:P.scout>=1.5?1:0,devCapUp:P.dev>=1.2?1:0};}
function attrMul(t,p,k,fx){if(!t||!t.staff)return 1;const isP=isPitcher(p);let m=isP?fx.pit:(['speed','defense','arm'].includes(k)?fx.def:fx.bat);const d=isP?'pit':(['speed','defense','arm'].includes(k)?'def':'bat');if(staffTrait(t,d,k))m*=1.2;return m;}
const COACH_BIO={bat:['전 1군 4번 타자 출신','전 2군 타격코치','독립리그 감독 출신','타격 분석원 출신','전 해외리그 타격코치'],pit:['전 1군 에이스 출신','전 2군 투수코치','불펜 포수 출신','전 해외리그 투수코치','투구 분석원 출신'],def:['전 골든글러브 유격수','전 2부 수비코치','전 도루왕 출신','전 대표팀 주루코치'],
  dev:['전 고교 감독','전 대학 감독','전 2군 감독','유소년 아카데미 원장 출신'],scout:['전 스카우트 팀장','전 고교 감독','전력분석원 출신','전 해외 스카우트'],med:['전 대표팀 트레이너','재활센터 출신','스포츠의학 전공','전 1부 수석 트레이너']};
function genCoach(dept,grade){const R={S:[80,92],A:[70,79],B:[60,69],C:[50,59],D:[38,49]};if(!grade){const x=rnd();grade=x<0.04?'S':x<0.17?'A':x<0.45?'B':x<0.8?'C':'D';}
  const rating=ri(R[grade][0],R[grade][1]);const nat=rating>=70&&rnd()<0.25?pick(['JP','US']):'KR';const tr=Object.keys(BAL.STAFF_TRAITS[dept]);const trait=rnd()<(rating>=70?0.7:0.35)?pick(tr):null;
  S.nextCoachId=(S.nextCoachId||1);const c={id:S.nextCoachId++,name:genName(nat),nat,age:ri(36,63),dept,rating,trait,salary:Math.round(BAL.STAFF_PAY[gradeOf(rating)]*(0.85+rnd()*0.3)/10)*10,years:0,bio:pick(COACH_BIO[dept])};
  // v118 (R100): 은퇴 선수가 코치 후보로 — 타자는 타격·수비, 투수는 투수 코치 (은퇴 명단이 있을 때만 · 3명 중 1명꼴)
  {const fit=x=>!x.used&&(dept==='pit'?(x.pos==='SP'||x.pos==='RP'):dept==='bat'||dept==='def'?!(x.pos==='SP'||x.pos==='RP'):dept==='dev');const pool=(S.exPool||[]).filter(fit);if(c.nat==='KR'&&pool.length&&rnd()<0.34){const x=pool[Math.floor(rnd()*pool.length)];x.used=1;c.name=x.name;c.age=Math.max(34,x.age+(S.season-x.s));c.bio=`선수 출신 · 前 ${x.team} ${POS_KO[x.pos]||x.pos}${x.link?' · 옛 제자':''}`;c.ex=true;}}
  return c;}
// 우리와 인연 있는 선수가 은퇴하면 코치 후보로 시장에 나온다
function alumniRetire(p){if(!(p.exUser||p.coached||p.userLink)||p.age<31)return;const isP=isPitcher(p);const a=p.attrs;const dept=isP?'pit':(Math.max(a.defense,a.speed)>Math.max(a.contact,a.power)?'def':'bat');
  const best=Math.max(calcOvr(p),...(p.hist||[]).map(h=>0));const rating=clamp(Math.round(42+(calcOvr(p)-45)*0.6+ri(-3,5)),40,78);const abroad=(p.transfers||[]).some(t=>/해외/.test(t.kind));
  S.alumniCoach=(S.alumniCoach||[]);S.nextCoachId=S.nextCoachId||1;S.alumniCoach.push({id:S.nextCoachId++,name:p.name,nat:p.nat,age:p.age+1,dept,rating,trait:null,salary:Math.round(BAL.STAFF_PAY[gradeOf(rating)]*0.85/10)*10,years:0,bio:`우리 구단 출신 · ${abroad?'해외 무대 경험':'현역 '+(p.hist||[]).length+'시즌'}`,alumni:p.id});
  news(`[출신] ${p.name} 은퇴 · 코치 시장에`,'alumni');}
function refreshStaffPool(){S.staffPool=[];for(const d in BAL.STAFF){const n=d==='scout'||d==='med'?5:4;for(let i=0;i<n;i++)S.staffPool.push(genCoach(d));}
  // 등급 다양성 보장: 부서마다 B 이상 1명
  for(const d in BAL.STAFF)if(!S.staffPool.some(c=>c.dept===d&&c.rating>=60))S.staffPool.push(genCoach(d,'B'));
  if(S.alumniCoach&&S.alumniCoach.length){S.staffPool.unshift(...S.alumniCoach);S.alumniCoach=[];}}
// 코치 영입 등급: 한국은 위상(신흥 이하 3 · 중견 2 · 강호 이상 1)
function staffTier(t){return t.league==='KR'?(presOf(t)>=60?1:presOf(t)>=22?2:3):(t.league==='JP'||t.league==='US'?1:2);}
// 부임 시 기본 코치진: 기준 역량 수준(효과 ±0 근처). 상위 무대일수록 조금 더 탄탄
// 새 게임 시작 코치진은 어느 구단이든 리그 평균(중립). 이직한 구단은 그 구단 위상 등급의 기본 코치진
function starterStaff(t,neutral){const lv=neutral?3:staffTier(t);const R={1:[64,58],2:[58,55],3:[54,52]}[lv];const st=[];
  for(const d of ['bat','pit','scout','med']){const c=genCoach(d,'C');c.rating=clamp((d==='bat'||d==='pit'?R[0]:R[1])+ri(-1,1),40,90);c.trait=null;c.salary=Math.round(BAL.STAFF_PAY[gradeOf(c.rating)]*0.9/10)*10;c.years=d==='bat'||d==='pit'?2:1;c.since=S.season;st.push(c);}
  if(lv===1){const c=genCoach('def','C');c.rating=55;c.trait=null;c.salary=1800;c.years=2;c.since=S.season;st.push(c);}return st;}
function coachTerms(c,t){t=t||userTeam();const tier=staffTier(t);const g=gradeOf(c.rating);let mult=1,ok=true,why='';
  if(g==='S'||g==='SS'||g==='SSS'){if(tier>=3){ok=false;why='위상이 낮은 구단 제의는 받지 않음';}else if(tier===2){mult=1.4;why='중견 구단이라 연봉 40% 더 요구';}}
  else if(g==='A'&&tier===3){mult=1.25;why='신생·약소 구단이라 연봉 25% 더 요구';}
  if(!ok&&(g==='S'||g==='SS'||g==='SSS')&&presOf(t)>=60){ok=true;mult=1.5;why=`${presTier(t)} 구단이라 수락 (연봉 50% 더)`;}
  if(ok&&t.league==='KR'&&presOf(t)>=80){mult*=0.93;why=why?why+' (명문 구단이라 일부 할인)':'명문 구단 지도 경력 — 7% 할인';}
  else if(ok&&t.rep>=70){mult*=0.95;why=why?why+' (구단 명성으로 일부 할인)':'구단 명성 덕분에 5% 할인';}
  return {ok,salary:Math.round(c.salary*mult/10)*10,why};}
function deptCount(t,d){return (t.staff||[]).filter(c=>c.dept===d&&c.years>0).length;}
function hireCoach(cid,years){const ut=userTeam();ut.staff=ut.staff||[];const c=(S.staffPool||[]).find(x=>x.id===cid);if(!c)return '이미 다른 곳과 계약했거나 없는 코치';years=clamp(years|0,1,3);
  if(deptCount(ut,c.dept)>=BAL.STAFF[c.dept].max)return `${BAL.STAFF[c.dept].name} 정원(${BAL.STAFF[c.dept].max}명)이 참 · 기존 코치를 해임한 뒤 영입`;
  const tm=coachTerms(c,ut);if(!tm.ok)return `${c.name}: ${tm.why}`;if(ut.cash<tm.salary*0.25)return `자금 부족 — 최소 첫 분기 연봉(${money(Math.round(tm.salary*0.25))})은 있어야 함`;
  c.salary=tm.salary;c.years=years;c.since=S.season;c.hiredFor=S.phase==='offseason'?S.season+1:S.season;S.staffPool=S.staffPool.filter(x=>x!==c);ut.staff.push(c);
  news(`${BAL.STAFF[c.dept].name} ${c.name}(${gradeOf(c.rating)}급) 영입 — 연봉 ${money(c.salary)}, ${years}년 계약`,'contract');return null;}
function fireCoach(cid){const ut=userTeam();const c=(ut.staff||[]).find(x=>x.id===cid);if(!c)return '없는 코치';const sev=severanceOf(c);ut.cash-=sev;ut.fin.other+=sev;ut.staff=ut.staff.filter(x=>x!==c);
  news(`${BAL.STAFF[c.dept].name} ${josa(c.name,'을','를')} 해임${sev?` (잔여 연봉 보상 ${money(sev)})`:''}.`,'contract');return null;}
function severanceOf(c){if(c.years<=0)return 0;const left=c.years-(S.phase==='season'?(S.day-1)/BAL.SEASON_GAMES:0);return Math.round(c.salary*0.5*Math.max(0,left)/10)*10;}
function renewDemand(c){return Math.round(BAL.STAFF_PAY[gradeOf(c.rating)]*(c.rating>=70?1.05:1)/10)*10;}
function renewCoach(cid,years){const ut=userTeam();const c=(ut.staff||[]).find(x=>x.id===cid);if(!c)return '없는 코치';if(c.years>0)return '아직 계약 기간이 남았음';
  if(c.age>=67)return `${c.name}: 은퇴를 결심`;years=clamp(years|0,1,3);c.salary=renewDemand(c);c.years=years;c.expiring=false;news(`${c.name} 코치와 ${years}년 재계약 (연봉 ${money(c.salary)})`,'contract');return null;}
function staffPay(t){return (t.staff||[]).filter(c=>c.years>0).reduce((s,c)=>s+c.salary,0);}
function staffSeasonEnd(){const ut=userTeam();for(const t of Object.values(S.teams)){if(!t.staff)continue;for(const c of t.staff){c.age++;c.rating=clamp(c.rating+(c.age<46?ri(0,2):c.age>60?-ri(0,2):ri(-1,1)),30,95);if(t===ut&&c.years>0){c.years--;if(c.years<=0){c.expiring=true;news(`${BAL.STAFF[c.dept].name} ${c.name} 계약 만료 — 스토브리그 2주차까지 재계약 가능`,'contract');}}}}
  refreshStaffPool();}
function staffWeek3(){const ut=userTeam();if(!ut.staff)return;const gone=ut.staff.filter(c=>c.years<=0);for(const c of gone)news(`${BAL.STAFF[c.dept].name} ${josa(c.name,'이','가')} 계약 만료로 팀을 떠남`,'contract');ut.staff=ut.staff.filter(c=>c.years>0);}
// 스카우트 상시 관찰: 매주 역량만큼 우리 선수·육성군·유망주·드래프트 후보의 잠재력 판별을 정밀화
function scoutWatch(){const ut=userTeam();if(!ut.staff)return;const fx=staffFx(ut);if(fx.watch<=0)return;
  const pool=ut.roster.concat(ut.dev,S.youth||[],(S.draft&&!S.draft.done?S.draft.pool:[])).map(P_).filter(p=>p&&p.scout&&p.scout.conf<0.9);shuffle(pool);
  for(const p of pool.slice(0,fx.watch))improveScout(p,0.05);}
function staffSummary(t){const fx=staffFx(t);const pct=m=>{const v=Math.round((m-1)*100);return (v>0?'+':'')+v+'%';};const out={};
  for(const d in BAL.STAFF){const n=deptCount(t,d);let eff;
    if(d==='bat')eff=`컨택·파워·선구안 성장 ${pct(fx.bat)}`;else if(d==='pit')eff=`투수 성장 ${pct(fx.pit)}`;else if(d==='def')eff=`주력·수비·송구 성장 ${pct(fx.def)}`;
    else if(d==='dev')eff=`23세 이하·육성군 성장 ${pct(fx.dev)}${fx.devCapUp?' · 육성군 정원 +1':''}`;
    else if(d==='scout')eff=`정확도 ${fx.conf>=0?'+':''}${Math.round(fx.conf*100)}%p · 관찰 ${fx.watch}명/주${fx.scoutN?` · 탐색 후보 +${fx.scoutN}`:''}`;
    else eff=`피로 회복 ${fx.rec>=0?'+':''}${fx.rec}/일 · 노화 속도 ${pct(fx.aging)}`;
    const sc=d==='scout'?fx.conf*100+fx.watch:d==='med'?fx.rec+(1-fx.aging)*20:(fx[d]-1)*100;const tone=sc>0.5?'up':sc<-0.5?'dn':'';
    out[d]={name:BAL.STAFF[d].name,n,exp:(t.staff||[]).filter(c=>c.dept===d&&c.years<=0).length,tone,max:BAL.STAFF[d].max,P:r1(fx.P[d]),ref:BAL.STAFF_REF[d],eff,what:BAL.STAFF[d].what,pay:(t.staff||[]).filter(c=>c.dept===d&&c.years>0).reduce((s,c)=>s+c.salary,0)};}
  return out;}

// ---------- 저장/불러오기 ----------
const STAT_KEYS=['cur','st'];
function serialize(){return JSON.stringify(S,function(k,v){if((k==='cur'||k==='st'||k==='res')&&v&&typeof v==='object'&&!Array.isArray(v)){const o={};for(const kk in v)if(v[kk])o[kk]=v[kk];return o;}if(k==='hist'&&Array.isArray(v)&&v.length&&v[0]&&v[0].st)return v.map(h=>Object.assign({},h,{tn:h.team!=null&&h.tn&&S.teams[h.team]&&S.teams[h.team].name===h.tn?undefined:h.tn,st:stArr(h.st)}));return v;});}
// 시즌 기록은 저장할 때 값만 순서대로 (키 이름 생략, 끝의 0 생략) — 불러올 때 hydrate가 되돌림
const ST_KEYS=Object.keys(newStat());function stArr(st){if(!st||Array.isArray(st))return st;const a=ST_KEYS.map(k=>st[k]||0);while(a.length&&!a[a.length-1])a.pop();return a;}function stObj(a){if(!Array.isArray(a))return a;const o={};ST_KEYS.forEach((k,i)=>{if(a[i])o[k]=a[i];});return o;}
// v28(저장 형식 5) 10구단 단일 리그, v29(형식 6) 실제 연고 도시 10개 구단. 구조가 달라 이전 저장은 불러오지 않는다 (광우 결정, R015·R016)
const OLD_SAVE_MSG='한국 리그 개편(연고 도시 10개 구단 · 1군·2군) · v29 이전 저장 파일 불러오기 불가 · 새 게임 필요';
function validateSave(o){const e=[];if(!o||typeof o!=='object')return ['JSON 객체가 아님'];if(typeof o.version==='number'&&o.version<VERSION){return [OLD_SAVE_MSG];}if(o.version!==VERSION)e.push(`지원하지 않는 버전(${o.version})`);if(!o.teams||typeof o.teams!=='object')e.push('구단 데이터 없음');if(!o.players||typeof o.players!=='object')e.push('선수 데이터 없음');
  if(o.teams&&!o.teams[o.userTeamId])e.push('유저 구단 정보 없음');if(!Array.isArray(o.schedule))e.push('일정 데이터 없음');if(typeof o.rng!=='number')e.push('난수 상태 없음');return e;}
function hydrate(){const fill=st=>Object.assign(newStat(),st||{});
  /* v67: 저장 압축이 0점을 빼므로 경기 결과 점수 복원 (0:N 경기가 「N:undefined」로 보이던 문제) */for(const g of (S.schedule||[]))if(g.res&&g.res.hs!=null||g.res&&g.res.as!=null){g.res.hs=g.res.hs||0;g.res.as=g.res.as||0;}for(const g of ((S.post&&S.post.games)||[]))if(g&&g.res){g.res.hs=g.res.hs||0;g.res.as=g.res.as||0;}
  for(const id in S.players){const p=S.players[id];p.cur=fill(p.cur);if(p.res)p.res=fill(p.res);for(const h of p.rhist||[])h.st=fill(h.st);for(const h of p.hist||[]){h.st=fill(stObj(h.st));if(!h.tn)h.tn=h.team!=null&&S.teams[h.team]?S.teams[h.team].name:'-';}for(const w of p.winter||[])w.st=fill(w.st);p.log=p.log||[];p.transfers=p.transfers||[];p.valHist=p.valHist||[];}
  if(S.liveGame&&S.liveGame.box)for(const id in S.liveGame.box)S.liveGame.box[id]=fill(S.liveGame.box[id]);}
function migrate(){const from=S.version;if(S.pid0==null){let m=Infinity;for(const id in S.players){const q=S.players[id];if((q.transfers||[]).some(x=>/^드래프트/.test(x.kind||'')&&x.s>=1))m=Math.min(m,+id);}S.pid0=m===Infinity?S.nextId:m;}   /* v158 (R129): 게임 시작 때 있던 선수 = id가 이보다 작음 (게임 전 경력 대상) */for(const id in S.players)carFromHist(S.players[id]);if(!S.hof)S.hof=[];if(S.kg==null)S.kg=BAL.SEASON_OPTIONS.includes(S.games)?S.games:144;if(!(S.games>=S.kg))S.games=S.kg;setGames(S.games);
  for(const id in S.teams){const t=S.teams[id];t.dev=t.dev||[];t.rpRole=t.rpRole||{};t.fin=Object.assign(newFin(),t.fin||{});if(!t.entry||!t.entry.length){if(t.league==='KR'&&t.roster.length<=28){addFarmDepth(t);if(t.isUser)news('1군 엔트리 26명 제도가 생김 · 2군 선수 10명이 합류했고, 엔트리 밖 선수는 2군(퓨처스)에서 뜀','sys');}autoEntry(t);}else applyEntry(t);}
  if(S.draft===undefined)S.draft=null;S.settings=S.settings||{stopOnOffer:true};S.pins=S.pins||[];if(S.dispatch===undefined)S.dispatch=null;S.overseas=S.overseas||{hist:[]};
  const added=[],renamed=[];
  // v4: 실존 구단명과 겹치던 해외 구단 개명 + 소속 리그/지구 배정 + 실제 리그 규모로 구단 추가
  for(const id in S.teams){const t=S.teams[id];if(t.league==='KR'){const d=TEAM_NAMES.KR.find(x=>x[0]===(t.orig||t.name));if(d&&!t.cc)t.color=d[1];continue;}const nn=t.orig?null:TEAM_RENAME[t.name];if(nn){renamed.push(t.name+'→'+nn);t.name=nn;}
    const def=(TEAM_NAMES[t.league]||[]).find(x=>x[0]===(t.orig||t.name));if(def){if(!t.cc)t.color=def[1];if(def[2]!=null)t.sub=def[2];}}
  const pl0=playLg();
  for(const lg in BAL.LEAGUES){const L=BAL.LEAGUES[lg];const mine=Object.values(S.teams).filter(t=>t.league===lg);const names=new Set(mine.map(t=>t.name));
    if(L.subs)for(const t of mine)if(t.sub==null){const cnt=L.subs.map((_,i)=>mine.filter(x=>x.sub===i).length);t.sub=cnt.indexOf(Math.min(...cnt));}
    const fresh=TEAM_NAMES[lg].filter(x=>!names.has(x[0]));if(!fresh.length)continue;const midUser=pl0===lg&&S.phase==='season';
    for(const [n,c,sub] of fresh){const t=genTeam(n,c,lg,0,false);if(sub!=null)t.sub=sub;if(midUser)t.since=S.season+1;S.teams[t.id]=t;fillRoster(t);autoLineup(t);for(const pid of t.roster){const p=S.players[pid];p.snap={s:S.season,ovr:r1(calcOvr(p)),val:calcValue(p)};}}
    if(midUser&&L.subs)S.compLegacy={s:S.season,lg};
    added.push(`${L.name} ${fresh.length}개 구단`);}
  if(!S.mgr){S.mgr={seasons:(S.history||[]).map(r=>({s:r.s,div:r.user.div,expRank:null,rank:r.user.rank,ps:null,powerStart:null,powerEnd:null,sales:0,salesFee:0,salesProfit:0,devHits:0,abroad:0,legacy:true})),cur:null};
    if(S.phase==='season'){const ut=userTeam();S.mgr.cur={s:S.season,div:ut.div,expRank:null,powerStart:teamPower(ut).power,sales:[]};}}
  const ut=userTeam();for(const id of ut.roster.concat(ut.dev)){const p=S.players[id];if(p&&p.devStart==null&&p.age<=24&&p.base){const b={...p,attrs:p.base};p.devStart=r1(calcOvr(b));}}
  {const u=userTeam();if(!u.staff)u.staff=starterStaff(u);for(const c of u.staff)if(c.years==null)c.years=1;if(!S.staffPool)refreshStaffPool();}
  if(!S.awardLog&&S.awards){const u=userTeam();S.awardLog=[];for(const sn of Object.keys(S.awards).map(Number).sort((a,b)=>a-b))for(const key in S.awards[sn]){const R=S.awards[sn][key];const lab=(e,l)=>`${compLabel(key)} ${l}`;const add=(e,k,l)=>{if(e&&e.tid===u.id)S.awardLog.push({s:sn,k,lab:lab(e,l),pid:e.pid,name:e.name,tid:e.tid,tn:e.tn,vs:e.vs||null});};
    add(R.mvp,'mvp','MVP');add(R.roy,'roy','신인왕');for(const e of R.titles||[])add(e,'title',AWARD_LABEL[e.k]);for(const e of R.gg||[])add(e,'gg',`골든글러브(${e.slot==='OF'?'외야수':e.slot==='P'?'투수':POS_KO[e.slot]||e.slot})`);}}
  if(krTeams().some(t=>!t.isUser&&!t.aim))aiAims(true);   // v29 저장: AI 운영 목표가 없으면 지금 정함
  if(S.phase==='season'&&(!S.res||!S.res.sched||S.res.s!==S.season))futMigrate();
  if((S.lvlV||1)===2&&BAL.LVL_VER>=3){const O=BAL.LVL_OLD3;for(const t of overseasTeams().filter(x=>x.league==='US')){for(const id of t.roster.concat(t.dev||[])){const p=P_(id);if(!p||(!t.isUser&&(p.userLink||p.exUser)))continue;const tr=p.tier||1;const key=tr===3?'US3':tr===2?'US2':'US';const d=BAL.LEVEL_OVR[key]-O[key];if(!d)continue;for(const k in p.attrs)p.attrs[k]=clamp(r1(p.attrs[k]+d),10,99);p.pot=Math.min(99,(p.pot||0)+d);if(p.base)for(const k in p.base)p.base[k]=clamp(r1(p.base[k]+d),10,99);}autoLineup(t);}S.lvlV=BAL.LVL_VER;news('[리그 수준] 미국 프로야구 수준 상승 — 1군 +5 · 2군 +3 · 3군 +2','sys');}   /* v157 (R128) */
  if((S.lvlV||1)<BAL.LVL_VER){for(const t of overseasTeams()){const d=(BAL.LEVEL_OVR[t.league]||0)-(BAL.LVL_OLD[t.league]!=null?BAL.LVL_OLD[t.league]:BAL.LEVEL_OVR[t.league]);if(!d)continue;for(const id of t.roster){const p=P_(id);if(!p||p.userLink||p.exUser)continue;for(const k in p.attrs)p.attrs[k]=clamp(r1(p.attrs[k]+d),10,99);p.pot=Math.min(99,(p.pot||0)+d);}if(!t.isUser)autoLineup(t);}S.lvlV=BAL.LVL_VER;}
  presMigrate();ensureSpon(userTeam());S.endorseOffers=S.endorseOffers||[];
  S.jobOffers=S.jobOffers||[];S.grievances=S.grievances||[];if(S.mgr){S.mgr.loyalty=S.mgr.loyalty||0;if(S.mgr.rep==null)S.mgr.rep=calcRep();S.mgr.repHist=S.mgr.repHist||[];ensureCareer();if(S.mgr.cur&&!S.mgr.cur.goal){const o=teamOutlook(userTeam());S.mgr.cur.goal=o.goal;}}
  for(const id of userTeam().roster.concat(userTeam().dev)){const p=S.players[id];if(p)p.coached=true;}for(const id in S.players){const p=S.players[id];if(p.exUser)p.coached=true;}
  // 구버전 기록 복원: 판매 이력·옛 제자를 선수 이적 기록에서 다시 연결
  {const ut0=userTeam();const nm=ut0.name;for(const id in S.players){const p=S.players[id];if(p.teamId!==ut0.id&&(p.transfers||[]).some(t=>t.from===nm)){p.coached=true;if(!p.retired&&p.teamId!=null)p.exUser=true;}}
    for(const m of (S.mgr&&S.mgr.seasons)||[])if(m.legacy&&!m.sales){const tr=[];for(const id in S.players)for(const t of S.players[id].transfers||[])if(t.s===m.s&&t.from===nm&&t.fee>0)tr.push(t);if(tr.length){m.sales=tr.length;m.salesFee=tr.reduce((a,t)=>a+t.fee,0);}}}
  if(!S.osv){for(const t of overseasTeams())if(!t.isUser&&osFarmFill(t))autoLineup(t);S.osv=1;}try{const P=S.mgr&&S.mgr.plan;if(P&&!P.m2){const t=S.teams[P.team];if(t){const y=planYear(P);if(y===1&&S.phase==='season'){P.gap0=lgGap(t);if(S.mgr.cur&&S.mgr.cur.goal&&S.mgr.cur.goal.kind==='plan')S.mgr.cur.goal=planGoal(P,t);}}P.m2=1;}}catch(e){}   /* v212: 주전 평균 기준이 바뀜(상위 9 + 5) — 1년차 시즌 중 저장은 시작값을 지금 값으로 */
  if(!S.budget)makeBudget();if(S.phase==='offseason'&&!S.faM)faMarketOpen();if(S.phase==='offseason'&&!S.wplan)try{winterPlanStart(S.season);}catch(e){}
  moneyMigrate();if(S.mgr&&!S.mgr.titles)titleCheck();
  for(const n of S.news||[])if(n&&typeof n.text==='string'&&/KBO|메이저리그|싱글A/.test(n.text))n.text=n.text.replace('금액이 실제 KBO 규모로 바뀌었습니다','금액 단위 바뀜').replace('금액 단위가 바뀌었습니다','금액 단위 바뀜').replace(/KBO/g,'리그').replace(/미국 메이저리그/g,'미국 1군').replace(/메이저리그/g,'미국 프로야구').replace(/(하이 )?싱글A/g,'하위 리그');   /* v162: 메이저 · 트리플A · 더블A는 단계 이름으로 씀(광우 승인) */   // v106·v108: 우리 게임 소식에 실제 리그 이름 안 씀(예전 저장의 소식도) — 메이저리그 → 미국 프로야구
  if(!S.tierV){const R=[[/ · (트리플A|미국 2군)$/,' · 챌린저스'],[/ · (더블A|미국 3군)$/,' · 루키스']];for(const id in S.players){const q=S.players[id];for(const h of (q.hist||[]).concat(q.rhist||[]))if(h&&typeof h.tn==='string')for(const [a,b] of R)h.tn=h.tn.replace(a,b);}S.tierV=1;}   /* v163 (R134): 예전 기록 줄의 미국 하부 이름 → 챌린저스 · 루키스 */
  if(!S.frV&&S.userTeamId!=null)try{devSave();}catch(e){}   /* v165 (R136) */
  if(!S.payV){   /* v159 (R130): 미국 · 일본 · 대만 연봉 · 수입을 실제 금액 수준으로 — 1군 계약은 PAY_LG배(하부는 그대로, 그 리그 최저 연봉 이상), 구단 자금 · 올해 장부는 ECON_R배 */
    const sc=(x,f)=>Math.round((x||0)*f/10)*10;
    for(const id in S.players){const p=S.players[id];if(p.retired)continue;const lg=lgOfP(p);if(!PAY_LG[lg])continue;const f=lvlPay(p,lg);
      if(p.contract&&p.teamId!=null){p.contract.salary=Math.max(salFloor(p,lg),sc(p.contract.salary,f));}if(p.lastSal)p.lastSal=sc(p.lastSal,f);delete p.pre;
      for(const h of p.hist||[])if(h.sal!=null&&PAY_LG[String(h.lg||'').replace(/\d$/,'')]&&!/\d$/.test(h.lg||''))h.sal=sc(h.sal,PAY_LG[h.lg]);}
    for(const t of Object.values(S.teams)){const f=ECON_R[t.league];if(!f)continue;t.cash=sc(t.cash,f);if(t.fin)for(const k in t.fin)if(typeof t.fin[k]==='number')t.fin[k]=sc(t.fin[k],f);}
    if(S.faM&&S.faM.m)for(const id in S.faM.m){const p=P_(+id);const e=S.faM.m[id];if(!p||!PAY_LG[faMktLg(p)])continue;const f=lvlPay(p,faMktLg(p));e.ask=faAskOf(p);for(const b of e.bids||[]){if(b.sal)b.sal=sc(b.sal,f);if(b.bonus)b.bonus=sc(b.bonus,f);}if(e.mine){if(e.mine.sal)e.mine.sal=sc(e.mine.sal,f);if(e.mine.bonus)e.mine.bonus=sc(e.mine.bonus,f);}}
    const u=userTeam();if(u&&PAY_LG[u.league]){delete S.budget;news(`[리그 연봉] ${BAL.LEAGUES[u.league].name} 연봉 · 수입 실제 금액 수준으로 바뀜 — 1군 연봉 ${PAY_LG[u.league]}배 · 구단 살림 ${ECON_R[u.league]}배`,'contract');}
    S.payV=1;}
  if(!S.lrV){svcAll();const u=userTeam();if(u&&u.league!=='KR'){const n=userFarmFill(u);if(n){autoLineup(u);news(`[리그 제도] ${BAL.LR[u.league].name} 규정에 맞춰 1군 ${BAL.LR[u.league].entry}명 · 2군이 생김 — 2군 선수 ${n}명 합류`,'sys');}}S.lrV=1;}   /* v155 (R126): 서비스 시즌 어림 · 해외 리그 2군 */
  for(const t of Object.values(S.teams))if(t.arch)delete t.arch;   // v103 (R085): 구단 유형 삭제 (예전 저장의 유형 목표·이야기도 사라짐)
  if(from!==VERSION){S.version=VERSION;if(added.length)news(`해외 리그가 실제 규모로 개편: ${added.join(', ')} 추가`,'sys');if(renamed.length)news(`해외 구단 명칭 변경: ${renamed.join(', ')}`,'sys');}}
// v32: 다른 게임의 가상 구단명과 겹치던 한국 구단 2곳 개명 — v29~v31 저장의 이름·이적 기록·소식까지 함께 바꾼다
const KR_RENAME=[['서울 팰컨스','서울 머스탱스'],['팰컨스 야구장','머스탱스 야구장'],['부산 시걸스','부산 돌핀스']];
function renameKR(json){if(typeof json!=='string')return json;for(const [a,b] of KR_RENAME)if(json.includes(a))json=json.split(a).join(b);return json;}
function load(json){json=renameKR(json);let o;try{o=JSON.parse(json);}catch(err){throw new Error('JSON 형식이 아님');}const e=validateSave(o);if(e.length)throw new Error(e.join(', '));const prev=S;S=o;try{hydrate();migrate();}catch(err){S=prev;throw new Error('세이브 변환 실패: '+err.message);}return S;}
function state(){return S;}
function setState(o){S=o;if(S){if(S.kg==null)S.kg=S.games||144;setGames(S.games||S.kg);}}

// ---------- 표시 보조 ----------
function statLine(p,st){st=st||p.cur;if(isPitcher(p)){const ip=st.pOuts/3;return {ip:Math.floor(ip)+'.'+(st.pOuts%3),era:st.pOuts?(st.pER*27/st.pOuts).toFixed(2):'-',w:st.pW,l:st.pL,sv:st.pSV,hd:st.pHD||0,bs:st.pBS||0,so:st.pSO,bb:st.pBB,h:st.pH,g:st.pG,gs:st.pGS};}
  const avg=st.ab?(st.h/st.ab):0;return {avg:st.ab?avg.toFixed(3).replace(/^0/,''):'-',hr:st.hr,rbi:st.rbi,ops:st.pa?ops_(st).toFixed(3).replace(/^0/,''):'-',g:st.g,pa:st.pa,h:st.h,bb:st.bb,so:st.so,r:st.r,d2:st.d2,d3:st.d3,sb:st.sb||0,cs:st.cs||0};}
function potText(p){const sc=p.scout;const o=calcOvr(p);if(p.age>=30)return gradeOf(o);   /* v264 (평가봇 v263 ⑤: 34세 「B 64 · 잠재 A」 · 「B 65 · 잠재 D~B」) — 30세 이상 = 지금 등급 · 아래 끝 ≥ 지금 */   /* v261 (R234 — 평가봇 v260 ⑤: 34세 「A~SS」 · 미국 신인 「S~SSS」만): 30세 이상 = 성장 끝 한 등급 · 범위는 두 칸까지(우리 평가 가운데로) */
  const G=['D','C','B','A','S','SS','SSS'];let ia=G.indexOf(gradeOf(Math.max(sc.lo,o))),ib=G.indexOf(gradeOf(Math.max(sc.hi,o)));if(ib-ia>1){const ic=G.indexOf(gradeOf(sc.est!=null?sc.est:(sc.lo+sc.hi)/2));const lo=ia,hi=ib;ia=Math.max(lo,Math.min(ic,hi-1));ib=Math.min(hi,ia+1);}   /* v264 (평가봇 v262: 미국 신인 10명 모두 「S~SSS」) — 범위는 이웃한 두 등급까지(우리 평가 등급과 그 위) */return ia===ib?G[ia]:`${G[ia]}~${G[ib]}`;}   /* v112 (R094): 같은 등급이면 한 글자 (S~S → S) */
function contractText(p){const t=contractText0(p);const c=p.contract;return c&&(c.raise||c.buy)?t+(c.raise?` · 해마다 연봉 +${Math.round(c.raise*100)}%`:'')+(c.buy?` · 바이아웃 ${money(c.buy)}`:''):t;}   // v102: 계약 조항
function contractText0(p){if(!p.contract)return '계약 없음';const y=p.contract.years;if(S.phase==='season'){if(y<=1)return `이번 시즌(${S.season}) 종료 후 FA`;return `${S.season+y-1}시즌 종료 후 FA`;}if(y<=0)return `계약 만료 — 스토브리그 2주차까지 우선협상`;return `${S.season+y}시즌 종료 후 FA`;}
function diagnose(p){
  const isP=isPitcher(p);const a=p.attrs;const ut=userTeam();const mine=p.teamId===S.userTeamId;
  const bestTxtM={contact:'정확한 타격',power:'장타력',eye:'선구안',speed:'주력',defense:'수비 범위',arm:'송구',stuff:'구위',control:'제구',movement:'변화구 구사',stamina:'체력'};
  const fk=k=>({contact:'contact',power:'power',eye:'eye',speed:'speed',defense:'defense',arm:'defense',stuff:'stuff',control:'control',movement:'movement',stamina:'stamina'}[k]);
  let arch,core,weak=null,lines=[],best,fieldWeak=[];
  if(isP){core=['stuff','control','movement'];if(p.pos==='SP')core.push('stamina');best=[...core].sort((x,y)=>a[y]-a[x])[0];
    arch=p.pos==='SP'?(best==='stuff'?'파워형 선발':best==='control'?'제구형 선발':best==='movement'?'변화구형 선발':'이닝이터'):(best==='stuff'?'파워 불펜':best==='control'?'제구형 불펜':'변화구형 불펜');
    const lo=[...core].sort((x,y)=>a[x]-a[y])[0];if(a[lo]<=a[best]-12||a[lo]<40)weak=lo;}
  else{core=['contact','power','eye'];const off=[...core].sort((x,y)=>a[y]-a[x]);best=off[0];
    const prem=['C','SS','2B','CF'].includes(p.pos);if(prem&&a.defense>=Math.max(a.contact,a.power))best='defense';else if(a.speed>a[off[0]]+5)best='speed';
    arch={contact:'교타형',power:'장타형',eye:'선구안형',speed:'주루형',defense:'수비형'}[best]+' '+(POS_KO[p.pos]||p.pos);
    const lo=[...core].sort((x,y)=>a[x]-a[y])[0];if(a[lo]<=a[off[0]]-12)weak=lo;if(!weak&&prem&&a.defense<45)weak='defense';
    fieldWeak=['speed','defense','arm'].filter(k=>a[k]<35&&k!==weak);}
  const young=p.age<=24;const est=p.scout?p.scout.est:p.pot;const ovr=calcOvr(p);
  const target=isP?(p.pos==='SP'?'1~3선발':'필승조·마무리'):(best==='power'?'주전 중심타자':best==='contact'||best==='eye'?'주전 테이블세터':best==='speed'?'주전 리드오프':'주전 '+(POS_KO[p.pos]||''));
  const goal=young&&est-ovr>=5?`${arch.split(' ')[0]} 유망주 → ${target}`:ovr>=65?`${target} (전성기 유지)`:`${arch} → ${target} 경쟁`;
  // 타격/투구 진단
  const st=(p.cur.pa>0||p.cur.pOuts>0)&&S.phase==='season'?p.cur:(p.hist.length?p.hist[p.hist.length-1].st:null);
  const small=!st||(isP?st.pOuts<30:st.pa<40);const mid=!small&&(isP?st.pOuts<90:st.pa<100);const n=st?(isP?Math.floor(st.pOuts/3)+'이닝':st.pa+'타석'):'0';
  // 실제 성적의 좋고 나쁨(표본이 있을 때만): 성적과 능력치 진단이 서로 모순되지 않게 문장을 고른다
  const perf=(!st||small)?0:isP?(()=>{const era=st.pER*27/st.pOuts;return era<=3.2?1:era>=5.2?-1:0;})():(()=>{const avg=st.ab?st.h/st.ab:0;const ops=ops_(st);return (avg>=.300||ops>=.850)?1:(avg<=.230&&ops<=.650)?-1:0;})();
  const wk=isP?{control:['제구','볼넷'],movement:['변화구','장타 허용'],stuff:['구위','피안타'],stamina:['체력','긴 이닝 소화']}:{contact:['컨택','타율'],power:['장타력','타점 생산'],eye:['선구안','삼진·볼넷'],defense:['수비','실점']};
  const weakLine=()=>{const w=wk[weak];if(!w)return isP?'구종·제구가 고르게 갖춰져 있음':'타격 능력이 고르게 갖춰져 있음';
    if(perf>0)return `지금 성적은 좋지만 능력치상 ${josa(w[0],'이','가')} 약점이라, 상대 수준이 오르면 ${w[1]} 쪽에서 흔들릴 수 있음`;
    if(perf<0)return `${w[0]} 약점이 ${w[1]}에서 그대로 드러나고 있음`;
    return `능력치상 ${josa(w[0],'이','가')} 상대적 약점 (${w[1]}에 영향)`;};
  if(isP){let t=weakLine();
    if(st&&!small){const era=st.pER*27/st.pOuts;t=`ERA ${era.toFixed(2)} — `+t;}lines.push({k:'투구',t});}
  else{let t=weak==='defense'?`${POS_KO[p.pos]}에 필요한 수비력이 부족함`:weakLine();
    if(st&&!small){const avg=st.ab?(st.h/st.ab):0;t=`타율 ${avg.toFixed(3).replace(/^0/,'')} ${st.hr}홈런 — `+t;}lines.push({k:'타격',t});
    if(fieldWeak.length){const dw=fieldWeak.includes('defense')||fieldWeak.includes('arm');lines.push({k:'수비·주루',t:`${fieldWeak.map(k=>ATTR_KO[k]+' '+Math.round(a[k])).join(' · ')} — ${dw?'수비에서 실점 위험이 크고':''}${dw&&fieldWeak.includes('speed')?', ':''}${fieldWeak.includes('speed')?'주루·병살에서 손해가 큼':'지명타자·1루 기용이 현실적'}`,warn:true});}
    const cur=mine?ut.pos[p.id]:null;if(cur&&cur!=='DH'&&cur!==p.pos){const pen=posPenalty(p,cur);lines.push({k:'수비',t:`현재 ${POS_KO[cur]} 배치는 적성 밖이라 수비가 ${pen} 낮아짐 → ${POS_KO[p.pos]} 복귀 검토`,warn:true});}
    else if(mine&&cur)lines.push({k:'수비',t:`${POS_KO[cur]} 배치 — 적성에 맞음`});}
  const tm=p.teamId!=null?S.teams[p.teamId]:null;if(tm){const ls=leagueStanding(p,leagueKey(tm));if(ls.label!=='-')lines.push({k:'리그 내 위상',t:`${tm.league==='KR'?'한국 리그':compName(tm.league)}에서는 ${ls.label.replace('리그 ','')}`+(weak&&ls.cls==='g'?` — 더 높은 무대를 노린다면 ${(wk[weak]||[ATTR_KO[weak]])[0]} 보완이 필요함`:'')});}
  lines.push({k:'판단 신뢰도',t:small?`표본 부족 (${n}) — 성적보다 능력치로 판단`:mid?`참고 수준 (${n}) — 성적과 능력치를 함께 보기`:`표본 충분 (${n})`,warn:small});
  const rec=weak?fk(weak):young&&est-ovr>=5?fk(best==='arm'?'defense':best):'balance';
  const F=isP?FOCUS_PIT:FOCUS_BAT;const recText=rec==='balance'?'균형 훈련 유지':`${F[rec]} 훈련 추천`+(weak?` (${ATTR_KO[weak]} 보완)`:` (강점 강화)`);
  return {arch,goal,weak,fieldWeak,best,bestTxt:bestTxtM[best],lines,rec,recText,small};
}
function advice(p){const d=diagnose(p);return {text:d.lines.map(l=>l.t).join(' '),goal:d.rec==='balance'?null:d.rec,goalKo:d.rec==='balance'?null:(isPitcher(p)?FOCUS_PIT:FOCUS_BAT)[d.rec]};}
function nextCheck(){return S.phase==='season'?(7-((S.day-1)%7)):null;}
// 화면의 종합은 반올림 값 → 변화량도 반올림 값끼리 빼되, 실제 차이가 0.5 미만이면 0 (스냅숏 반올림 때문에 생기던 「-1」 방지)
function ovrD(now,base){return Math.abs(now-base)<0.5?0:Math.round(now)-Math.round(base);}
function seasonDelta(p){const b=growthBase(p);if(!b)return null;return {d:ovrD(calcOvr(p),b.ovr),v:b.val?calcValue(p)-b.val:null};}
// 판매 영향: 실제 편성 기준으로 역할을 판정하고, 그 자리를 누가 메우는지 표시
function rosterRole(t,pid){const p=P_(pid);if(!p)return {key:'none',text:'-'};if((t.dev||[]).includes(pid))return {key:'dev',text:'육성군'};if(p.tier>1&&BAL.FARM[t.league])return {key:'farm',text:farmKo(t.league,p.tier)};
  if(isPitcher(p)){const ri=t.rotation.indexOf(pid);if(ri>=0)return {key:'sp',text:`선발 ${ri+1}번`,slot:ri};if(t.closer===pid)return {key:'cl',text:'마무리'};
    const bi=t.bullpen.indexOf(pid);if(bi>=0&&bi<4)return {key:'rp',text:'필승조 불펜'};return {key:'bp',text:'추격조·대기 투수'};}
  if(t.lineup.includes(pid))return {key:'bat',text:`주전 ${POS_KO[t.pos[pid]]||t.pos[pid]}`,pos:t.pos[pid]};return {key:'bench',text:'벤치 야수'};}
function saleImpact(pid){const ut=userTeam();const p=P_(pid);if(!p||p.teamId!==ut.id)return null;const before=teamPower(ut),after=teamPower(ut,pid);
  const role=rosterRole(ut,pid);const res={before:before.power,after:after.power,delta:r1(after.power-before.power),newcomers:[],role:role.text,roleKey:role.key};
  const pool=ut.roster.filter(id=>id!==pid).map(P_).filter(x=>x&&!x.retired);
  if(role.key==='sp'){const cand=pool.filter(x=>isPitcher(x)&&!ut.rotation.includes(x.id)).sort((a,b)=>(b.pos==='SP')-(a.pos==='SP')||calcOvr(b)-calcOvr(a))[0];if(cand)res.newcomers.push({p:cand,pos:`선발 로테이션${cand.pos==='RP'?' (불펜에서 전환)':''}`});}
  else if(role.key==='cl'){const cand=pool.filter(x=>isPitcher(x)&&!ut.rotation.includes(x.id)).sort((a,b)=>(b.pos==='RP')-(a.pos==='RP')||calcOvr(b)-calcOvr(a))[0];if(cand)res.newcomers.push({p:cand,pos:'마무리'});}
  else if(role.key==='rp'){const cand=pool.filter(x=>isPitcher(x)&&!ut.rotation.includes(x.id)&&ut.closer!==x.id&&ut.bullpen.indexOf(x.id)>=4||(isPitcher(x)&&!ut.rotation.includes(x.id)&&!ut.bullpen.includes(x.id)&&ut.closer!==x.id)).sort((a,b)=>calcOvr(b)-calcOvr(a))[0];if(cand)res.newcomers.push({p:cand,pos:'필승조 불펜'});}
  else if(role.key==='bat'){const bl=before.lineup.pos,al=after.lineup.pos;const soldPos=bl[pid]||role.pos;
    // 연쇄 이동: 판 선수 자리를 누가 맡고, 그 선수의 원래 자리는 누가 맡는지
    res.chain=[];for(const id in al){if(+id===pid)continue;const from=bl[id]||null,to=al[id];if(from!==to)res.chain.push({p:P_(+id),from,to});}
    res.chain.sort((a,b)=>(b.to===soldPos)-(a.to===soldPos)||(a.from==null)-(b.from==null));const dir=Object.keys(al).find(id=>al[id]===soldPos&&+id!==pid);res.direct=dir!=null?P_(+dir):null;res.soldPos=soldPos;
    if(res.direct){const pen=posPenalty(res.direct,soldPos);const dd=Math.round((p.attrs.defense-posPenalty(p,soldPos))-(res.direct.attrs.defense-pen));if(pen>=5||dd>=8)res.defNote=`${POS_KO[soldPos]||soldPos} 수비가 약해짐 (${res.direct.name}${pen?` · 본래 ${POS_KO[res.direct.pos]||res.direct.pos}, 이 자리 불이익 −${pen}`:''}${dd>=8?` · 수비 ${dd} 낮음`:''})`;}
    for(const id in al)if(bl[id]==null&&+id!==pid)res.newcomers.push({p:P_(+id),pos:POS_KO[al[id]]||al[id]});
    if(!res.newcomers.length){const cand=pool.filter(x=>!isPitcher(x)&&!ut.lineup.includes(x.id)).sort((a,b)=>posOvr(b,role.pos)-posOvr(a,role.pos))[0];if(cand)res.newcomers.push({p:cand,pos:POS_KO[role.pos]||role.pos});}}
  res.gap=['sp','cl','rp','bat'].includes(role.key)&&!res.newcomers.length;
  return res;}
// v110 (R092): 시설 효과 전후 비교용 [이름, 값] — 「성장 보너스 0 → 12%」처럼 쓰려고
// v110 (R092): 화면에 보일 특성 — 투수는 타석에 서지 않으니 타격 특성(장타본능·빠른발)은 효과가 없어 빼고 보임
function traitsShown(p){const bat=['장타본능','빠른발'];return (p.traits||[]).filter(t=>!(isPitcher(p)&&bat.includes(t)));}
function facRows(k,lv){if(k==='train')return [['성장 보너스',`${(lv-1)*12}%`],['일일 회복',`${BAL.FATIGUE_RECOVER+(lv-1)*2}`]];if(k==='youth')return [['유소년 후보',`${2+lv}명/시즌`],['육성군 정원',`${BAL.DEV_BASE+lv}명`],['유망주 잠재 보너스',`+${(lv*2.5).toFixed(1)}`]];return [['보고서 정확도',`+${(lv-1)*5}%`],['후보 수',lv>=3?'+1':'기본']];}
function facEffect(k,lv){if(k==='train')return [`성장 속도 +${(lv-1)*12}%`,`피로 회복 ${BAL.FATIGUE_RECOVER+(lv-1)*2}/일`];if(k==='youth')return [`유소년 후보 ${2+lv}명/시즌`,`육성군 정원 ${BAL.DEV_BASE+lv}명`,`유망주 잠재 보너스 +${(lv*2.5).toFixed(1)}`];return [`보고서 정확도 +${(lv-1)*5}%`,`후보 수 ${lv>=3?'+1':'기본'}`];}
function growthTop(n){const ut=userTeam();const label=S.phase==='season'?null:null;const rows=[];for(const pid of ut.roster.concat(ut.dev)){const p=P_(pid);if(!p||!p.log.length)continue;const l=p.log[0];let d=0;for(const k in l.ch)d+=l.ch[k];const since=p.ovrStart!=null?r1(calcOvr(p)-p.ovrStart):0;rows.push({p,d:r1(d),since,label:l.label});}rows.sort((a,b)=>b.d-a.d);return rows.slice(0,n||3);}
// 기록 보관 시즌 수: 우리와 인연 있는 선수는 길게, 나머지는 최근 5시즌
// 통산(1군) 기록: 시즌 기록은 최근 몇 시즌만 남기므로, 명예의 전당·통산 표시는 이것으로 본다
const CAR_B=['g','pa','ab','h','d2','d3','hr','bb','so','rbi','sb'],CAR_P=['pG','pGS','pOuts','pH','pER','pBB','pSO','pW','pL','pSV','pHD'];
function addCar(p,st,tn){if(!st||!(st.g||st.pG))return;const c=p.car=p.car||{n:0,tm:{}};c.n++;for(const k of (isPitcher(p)?CAR_P:CAR_B))if(st[k])c[k]=(c[k]||0)+st[k];if(tn){c.tm[tn]=(c.tm[tn]||0)+1;const ks=Object.keys(c.tm);if(ks.length>4){const lo=ks.sort((a,b)=>c.tm[a]-c.tm[b])[0];delete c.tm[lo];}}}
function carFromHist(p){if(p.car)return;for(const h of (p.hist||[]))if(!h.w&&(h.lg==='KR1'||!/\d$/.test(h.lg||'')))addCar(p,h.st,(h.tn||'').split(' · ')[0]);if(!p.car)p.car={n:0,tm:{}};p.car.old=1;}
function mainTeam(p){const tm=(p.car&&p.car.tm)||{};const k=Object.keys(tm).sort((a,b)=>tm[b]-tm[a])[0];return k||(p.teamId!=null&&S.teams[p.teamId]?S.teams[p.teamId].name:'-');}
// ---------- 명예의 전당: 게임 안에서 쌓은 1군 통산 기록 · 수상 · 올스타 선정으로 점수를 매겨 은퇴할 때 헌액 ----------
const HOF_MIN=12,HOF_SEASONS=5;   // 한국·우리 리그 1군 5시즌 이상 + 점수
function hofParts(p){const c=p.car||{};const f=144/Math.max(36,(S&&S.kg)||144);const A=p.awards||[];const n=k=>A.filter(a=>a.k===k).length;const out=[];
  const add=(v,t)=>{if(v>0)out.push({v,t});};
  add(n('mvp')*4,`MVP ${n('mvp')}회`);add(n('gg'),`골든글러브 ${n('gg')}회`);add(n('roy'),'신인왕');add(n('title')*0.5,`타이틀 ${n('title')}회`);
  const as=(p.asel||[]).length;add(as*0.5,`올스타 ${as}회`);
  if(!isPitcher(p)){const H=(c.h||0)*f,HR=(c.hr||0)*f;add(H>=2000?5:H>=1500?3:0,`통산 ${c.h||0}안타`);add(HR>=350?5:HR>=250?3:0,`통산 ${c.hr||0}홈런`);}
  else{const W=(c.pW||0)*f,SV=(c.pSV||0)*f,SO=(c.pSO||0)*f;add(W>=150?5:W>=120?3:0,`통산 ${c.pW||0}승`);add(SV>=300?5:SV>=200?3:0,`통산 ${c.pSV||0}세이브`);add(SO>=1500?2:0,`통산 ${c.pSO||0}탈삼진`);}
  add((c.n||0)>=10?1:0,`1군 ${c.n}시즌`);return out;}
function hofScore(p){return Math.round(hofParts(p).reduce((a,x)=>a+x.v,0)*10)/10;}
function carLine(p){const c=p.car||{};if(!c.n)return '1군 기록 없음';if(isPitcher(p)){const ip=Math.floor((c.pOuts||0)/3);return `${c.n}시즌 ${c.pG||0}경기 ${c.pW||0}승 ${c.pL||0}패 ${c.pSV||0}세이브${c.pHD?' '+c.pHD+'홀드':''} · ${ip}이닝 ERA ${c.pOuts?((c.pER||0)*27/c.pOuts).toFixed(2):'-'} · ${c.pSO||0}탈삼진`;}
  return `${c.n}시즌 ${c.g||0}경기 타율 ${c.ab?((c.h||0)/c.ab).toFixed(3).replace(/^0/,''):'-'} · ${c.h||0}안타 ${c.hr||0}홈런 ${c.rbi||0}타점${c.sb?' '+c.sb+'도루':''}`;}
function hofRetire(p,s){if(!p.car||(p.car.n||0)<HOF_SEASONS)return false;const sc=hofScore(p);if(sc<HOF_MIN)return false;p.retired=true;p.retiredSeason=s;p.teamId=null;
  p.hof={s,age:p.age,score:sc,tn:mainTeam(p),why:hofParts(p).sort((a,b)=>b.v-a.v).map(x=>x.t).slice(0,4),line:carLine(p)};S.hof=(S.hof||[]).concat([p.id]);
  news(`[명예의 전당] ${josa(p.name,'이','가')} 은퇴와 함께 명예의 전당에 헌액됨 — ${p.hof.why.join(' · ')}`,p.userLink||p.exUser?'alumni':'league');return true;}
function hofList(){return (S.hof||[]).map(P_).filter(p=>p&&p.hof).sort((a,b)=>b.hof.s-a.hof.s||b.hof.score-a.hof.score);}
function hofCands(n){const live=new Set(['KR1',playLg()?leagueKey({league:playLg()}):null]);return Object.values(S.players).filter(p=>!p.retired&&p.teamId!=null&&S.teams[p.teamId]&&live.has(leagueKey(S.teams[p.teamId]))&&p.car&&p.car.n>=1).map(p=>({p,sc:hofScore(p)})).filter(x=>x.sc>=3).sort((a,b)=>b.sc-a.sc).slice(0,n||8);}
function histCap(p){if(p.userLink||p.exUser||p.coached||(S.pins||[]).includes(p.id))return 15;const t=p.teamId!=null?S.teams[p.teamId]:null;return !t||t.league==='KR'||(p.hist||[]).some(h=>String(h.lg||'').startsWith('KR'))?5:3;}   // v62: 해외 선수는 최근 3시즌(하부·1군 나뉜 시즌은 2줄)
function snapOf(p){return {s:S.season,c:S.clock,ovr:r1(calcOvr(p)),val:calcValue(p),attrs:JSON.parse(JSON.stringify(p.attrs))};}
function baseSnap(p){return growthBase(p);}
// 성장 비교 기준: 시즌 시작 스냅숏. 그 뒤에 우리 팀에 합류한 선수는 합류(입단) 시점 기준 — 홈·상세·보고서 공통
function joinedAfterSnap(p){const sn=p.snap;if(!sn||p.teamId!==S.userTeamId)return false;if(p.joinClock!=null)return sn.c==null||sn.c<p.joinClock;return !!sn.join||(S.phase==='offseason'&&sn.s===S.season&&(p.transfers||[]).some(t=>t.s===S.season&&/드래프트/.test(t.kind)));}
function growthBase(p){if(joinedAfterSnap(p)){const j=p.joinSnap;if(j)return {s:j.s,ovr:j.ovr,val:j.val,attrs:j.attrs,join:true,label:'입단 대비'};if(p.base){return {s:S.season,ovr:r1(calcOvr({...p,attrs:p.base})),val:null,attrs:p.base,join:true,label:'입단 대비'};}return null;}
  return p.snap?{...p.snap,label:S.phase==='season'?'시즌 시작 대비':p.snap.s+'시즌 시작 대비'}:null;}
function report(p){const b=baseSnap(p);if(!b||!b.attrs)return null;const now=calcOvr(p);const ch={};let bestK=null,bestD=-99;for(const k in p.attrs){const d=r1(p.attrs[k]-(b.attrs[k]!=null?b.attrs[k]:p.attrs[k]));ch[k]=d;if(d>bestD){bestD=d;bestK=k;}}
  const dd=ovrD(now,b.ovr);return {s:b.s,from:Math.round(now)-dd,to:Math.round(now),d:dd,valFrom:b.val||null,valTo:calcValue(p),ch,bestK,bestD,bestFrom:b.attrs[bestK]};}
// 콜업 후보: 2군·육성군에서 뛰는 우리 선수 중 1군 같은 자리 주전과 종합 3 이내이거나 앞서는 선수 (2군 기록 함께)
function callupCands(n){const ut=userTeam();const res=new Set(reserveIds(ut));const out=[];
  for(const id of res){const p=P_(id);if(!p||p.loan||p.dispatch||p.inj)continue;const ov=calcOvr(p);let rival=null;   /* v137 (R108): 부상자는 추천하지 않음 */
    if(isPitcher(p)){const pool=(p.pos==='SP'?ut.rotation:ut.bullpen.filter(x=>x!==ut.closer)).filter(x=>x!==p.id);const w=pool.map(P_).filter(Boolean).sort((a,b)=>calcOvr(a)-calcOvr(b))[0];rival=w;}   // 불펜은 마무리가 아니라 가장 약한 불펜(추격조)과 비교
    else{const sid=ut.lineup.find(x=>ut.pos[x]===p.pos);rival=sid!=null?P_(sid):null;}
    if(!rival)continue;const gap=ov-calcOvr(rival);if(gap<-3)continue;const st=p.res;const good=st&&(isPitcher(p)?(st.pOuts>=9&&st.pER*27/st.pOuts<4.2):(st.pa>=12&&ops_(st)>=0.75));
    const rrole=isPitcher(p)?(p.pos==='SP'?'선발 5번':'추격조'):(POS_KO[p.pos]||p.pos)+' 주전';out.push({p,rival,rrole,gap:r1(gap),good,score:gap+(good?2:0)+(p.age<=24?1:0)});}
  return out.sort((a,b)=>b.score-a.score).slice(0,n||2);}
// 정체 주의: 성장 여지가 있는데 최근 성장 점검 두 번 이상 거의 오르지 않은 선수와 그 원인 (실제 성장 로그 기준)
function stallList(n){const ut=userTeam();const out=[];for(const id of ut.roster.concat(ut.dev)){const p=P_(id);if(!p||!p.log||p.log.length<2||p.age>29)continue;const L=p.log.slice(0,2);if(L.some(x=>x.d>=0.3))continue;if((p.pot-calcOvr(p))<3)continue;
    const fs=L.flatMap(x=>x.f);const why=fs.includes('출장 기회 부족')?{t:'출장 기회 부족',a:'2군 집중 육성 지정 또는 임대'}:fs.some(x=>/2군 벤치/.test(x))?{t:'2군에서도 벤치',a:'2군 집중 육성 지정'}:fs.includes('피로 누적')||fs.includes('과도한 출장(피로)')?{t:'피로 누적',a:'휴식·로테이션 조정'}:fs.includes('훈련 태만')?{t:'훈련 태도',a:'훈련 방향 점검'}:{t:'성장 시기 정체',a:'훈련 방향 바꾸기·출장 늘리기'};
    out.push({p,why,pot:p.pot});}
  return out.slice(0,n||2);}
// 1군·2군 맞바꾸기: 올릴 선수가 내려갈 선수의 자리(타순·수비 위치·선발 순번·필승조)를 그대로 맡는다. 이적·계약 변화 없음
function callupPlan(upId,downId){const ut=userTeam();const up=P_(upId),dn=P_(downId);if(!up||!dn)return {ok:false,msg:'선수를 찾을 수 없음'};
  const inDev=ut.dev.includes(upId);if(!inDev&&!ut.roster.includes(upId))return {ok:false,msg:'우리 구단 선수가 아님'};const notes=[];let slot=null,ok=true;
  if(isPitcher(up)!==isPitcher(dn))return {ok:false,msg:'투수는 투수와, 야수는 야수와 바꿀 수 있음'};if(up.inj)return {ok:false,msg:`${up.name} 부상 중 — 복귀까지 ${up.inj.left}일`};if(up.dispatch||up.loan)return {ok:false,msg:`${up.name} 지금 등록 불가`};
  if(isPitcher(up)){const ri=ut.rotation.indexOf(downId),bi=ut.bullpen.indexOf(downId);if(ri>=0)slot={k:'sp',i:ri,text:`선발 ${ri+1}번`};else if(bi>=0&&bi<4)slot={k:'rp',i:bi,text:'필승조 불펜'};else if(ut.closer===downId)slot={k:'cl',text:'마무리'};else return {ok:false,msg:'내려갈 선수가 1군 주요 투수가 아님'};
    if(slot.k==='sp'&&up.pos!=='SP')notes.push({ok:up.attrs.stamina>=55,text:up.attrs.stamina>=55?`불펜 투수지만 체력 ${Math.round(up.attrs.stamina)}로 선발 가능`:`체력 ${Math.round(up.attrs.stamina)} — 긴 이닝은 어려움`});}
  else{const pos=ut.pos[downId];if(!ut.lineup.includes(downId)||!pos)return {ok:false,msg:'내려갈 선수가 1군 주전이 아님'};const po=posOvr(up,pos),ov=calcOvr(up);slot={k:'bat',pos,i:ut.lineup.indexOf(downId),text:`주전 ${POS_KO[pos]||pos} (${ut.lineup.indexOf(downId)+1}번 타순)`};
    const fit=pos==='DH'||po>=ov-4;notes.push({ok:fit,text:fit?`변경 후 ${POS_KO[pos]||pos} 수비 가능`:`${POS_KO[pos]||pos} 수비 적응 부족 (그 자리 평가 ${Math.round(po)}, 본래 ${Math.round(ov)})`});
    if(pos==='C'&&up.pos!=='C')notes.push({ok:false,text:'포수가 아닌 선수가 포수를 맡음'});}
  if(inDev){if(ut.roster.length<BAL.MAX_ROSTER)notes.push({ok:true,text:`육성군 → 1군 등록 (1군 ${ut.roster.length+1}/${BAL.MAX_ROSTER}명)`});
    else if(ut.dev.length<devCap(ut)&&!S.market.listed.includes(downId))notes.push({ok:true,text:`1군 정원이 차서 ${josa(dn.name,'은','는')} 육성군으로 내려감`});else{ok=false;notes.push({ok:false,text:'1군·육성군 정원이 모두 참'});}}
  else notes.push({ok:true,text:`1군 정원 유지 (${ut.roster.length}/${BAL.MAX_ROSTER}명)`});
  const fat=Math.round(dn.fatigue||0);const downRole=inDev&&ut.roster.length>=BAL.MAX_ROSTER?'육성군 (2군 경기 출장)':'2군 (퓨처스 경기 출장)';
  return {ok,up,dn,slot,notes,inDev,upRole:slot.text,downRole,downWhy:fat>=60?`피로 ${fat} — 휴식`:isPitcher(dn)?'투구 점검':'타격 점검'};}
function callupSwap(upId,downId){const pl=callupPlan(upId,downId);if(!pl.ok)return pl.msg||pl.notes.filter(x=>!x.ok).map(x=>x.text).join(', ');const ut=userTeam();
  if(pl.inDev){if(ut.roster.length>=BAL.MAX_ROSTER){const e=demoteDev(downId);if(e)return e;}ut.dev=ut.dev.filter(x=>x!==upId);ut.roster.push(upId);}
  const sl=pl.slot;
  if(sl.k==='bat'){if(ut.lineup.includes(downId)){ut.lineup[sl.i]=upId;ut.pos[upId]=sl.pos;delete ut.pos[downId];}}
  else if(sl.k==='sp'){ut.rotation[ut.rotation.indexOf(downId)]=upId;ut.bullpen=ut.bullpen.filter(x=>x!==upId);if(ut.roster.includes(downId))ut.bullpen.push(downId);}
  else if(sl.k==='rp'){const bi=ut.bullpen.indexOf(downId);ut.bullpen=ut.bullpen.filter(x=>x!==upId);const j=ut.bullpen.indexOf(downId);ut.bullpen[j]=upId;if(ut.roster.includes(downId))ut.bullpen.push(downId);}
  else if(sl.k==='cl'){ut.closer=upId;ut.bullpen=ut.bullpen.filter(x=>x!==upId);if(ut.roster.includes(downId))ut.bullpen.push(downId);}
  ut.entry=(ut.entry||[]).filter(x=>x!==downId);if(!ut.entry.includes(upId))ut.entry.push(upId);applyEntry(ut);
  delete pl.up.resFocus;fixLineup(ut,{noFill:true});news(`[1군 등록] ${pl.up.name} → ${sl.text} · ${pl.dn.name} → 2군`,'contract');return null;}
function growthReport(n){const ut=userTeam();const rows=[];for(const pid of ut.roster.concat(ut.dev)){const p=P_(pid);if(!p)continue;const r=report(p);if(r&&r.d>0)rows.push({p,r});}rows.sort((a,b)=>b.r.d-a.r.d||b.r.bestD-a.r.bestD);return rows.slice(0,n||3);}
function togglePin(pid){if(S.pins.includes(pid))S.pins=S.pins.filter(x=>x!==pid);else{S.pins.unshift(pid);if(S.pins.length>5)S.pins.length=5;}}
function interestText(p){if(!p.interest)return null;const t=S.teams[p.interest.team];if(!t)return null;const st=['관심 없음','관찰 중','영입 검토','공식 제안'][p.interest.stage]||'관찰 중';return `${t.name} — ${st}`;}

// ===================== v58: 경기 미션 · 감독 지시 · 성과 지원금 · 커리어 · 오늘의 결정 · 도전과제 확장 =====================
// ---------- 경기 미션 (EA 2011 방식: 경기마다 타자·투수 미션, 단계별로 어려워짐) ----------
function uBox(lg,side){const t=teamSide(lg,side);const ids=new Set([...lg.lineup[side],...lg.subbed[side],...t.roster]);const out=[];for(const id of ids){const b=lg.box[id];if(b)out.push({id,b,p:S.players[id]});}return out;}
function sumB(rows,k){return rows.reduce((a,r)=>a+(r.b[k]||0),0);}
function starterOf(lg,side){const r=uBox(lg,side).find(x=>x.b.pGS);return r?r.b:null;}
function ourHalfLogs(lg,side,att){return lg.log.filter(l=>l.half!=null&&(att?l.half===side:l.half===1-side));}
function behindAt(lg,side){let mx=0;for(const l of lg.log){if(!l.sc0)continue;const d=l.sc0[1-side]-l.sc0[side];if(d>mx)mx=d;}return mx;}
const MISSIONS=[
  // tier 0
  {k:'hit8',t:'팀 안타 8개 이상',side:'bat',tier:0,chk:(lg,s)=>sumB(uBox(lg,s),'h')>=8},
  {k:'bb3',t:'얻은 사사구 3개 이상',side:'bat',tier:0,chk:(lg,s)=>sumB(uBox(lg,s),'bb')>=3},
  {k:'lead1',t:'선취점 뽑기',side:'bat',tier:0,chk:(lg,s)=>{const f=lg.log.find(l=>l.sc0&&(l.sc1[0]+l.sc1[1]>0));return !!f&&f.sc1[s]>0;}},
  {k:'sp5',t:'선발 5이닝 이상',side:'pit',tier:0,chk:(lg,s)=>{const b=starterOf(lg,s);return !!b&&b.pOuts>=15;}},
  {k:'firstk',t:'선발이 첫 타자를 삼진으로',side:'pit',tier:0,chk:(lg,s)=>{const l=ourHalfLogs(lg,s,false).find(x=>['1b','2b','3b','hr','so','walk','bb','dp','fo','go','hbp','sf','e'].includes(x.type));return !!l&&l.type==='so';}},
  {k:'nobb3',t:'내준 사사구 3개 이하',side:'pit',tier:0,chk:(lg,s)=>sumB(uBox(lg,s),'pBB')<=3},
  // tier 1
  {k:'hr1',t:'홈런 1개 이상',side:'bat',tier:1,chk:(lg,s)=>sumB(uBox(lg,s),'hr')>=1},
  {k:'sb2',t:'도루 2개 이상',side:'bat',tier:1,chk:(lg,s)=>sumB(uBox(lg,s),'sb')>=2},
  {k:'run5',t:'5득점 이상',side:'bat',tier:1,chk:(lg,s)=>lg.score[s]>=5},
  {k:'qs',t:'선발 6이닝 3실점 이하 (QS)',side:'pit',tier:1,chk:(lg,s)=>{const b=starterOf(lg,s);return !!b&&b.pOuts>=18&&b.pER<=3;}},
  {k:'k7',t:'팀 탈삼진 7개 이상',side:'pit',tier:1,chk:(lg,s)=>sumB(uBox(lg,s),'pSO')>=7},
  {k:'nohr',t:'피홈런 없이 막기',side:'pit',tier:1,chk:(lg,s)=>sumB(uBox(lg,s),'pHR')===0},
  // tier 2
  {k:'hr2',t:'홈런 2개 이상',side:'bat',tier:2,chk:(lg,s)=>sumB(uBox(lg,s),'hr')>=2},
  {k:'h3one',t:'한 선수 3안타',side:'bat',tier:2,chk:(lg,s)=>uBox(lg,s).some(x=>x.b.h>=3)},
  {k:'comeback',t:'역전승',side:'bat',tier:2,chk:(lg,s)=>lg.score[s]>lg.score[1-s]&&behindAt(lg,s)>=1},
  {k:'sp7',t:'선발 7이닝 이상',side:'pit',tier:2,chk:(lg,s)=>{const b=starterOf(lg,s);return !!b&&b.pOuts>=21;}},
  {k:'r2',t:'2실점 이하로 막기',side:'pit',tier:2,chk:(lg,s)=>lg.score[1-s]<=2},
  {k:'k10',t:'팀 탈삼진 10개 이상',side:'pit',tier:2,chk:(lg,s)=>sumB(uBox(lg,s),'pSO')>=10},
];
function misState(){S.mis=S.mis||{tier:0,ok:0,n:0,streak:0,today:null,hist:[]};return S.mis;}
function missionsToday(){const M=misState();const g=userGameToday();if(!g||g.post)return null;if(M.today&&M.today.d===S.day&&M.today.s===S.season)return M.today;
  const pool=t=>MISSIONS.filter(m=>m.tier===t);const pick=(side)=>{const c=pool(M.tier).filter(m=>m.side===side);const used=new Set(M.hist.slice(-4).map(x=>x.k));const fresh=c.filter(m=>!used.has(m.k));const arr=fresh.length?fresh:c;return arr[Math.floor(rnd()*arr.length)];};
  M.today={d:S.day,s:S.season,tier:M.tier,list:[pick('bat'),pick('pit')].map(m=>({k:m.k,t:m.t,side:m.side,ok:null}))};return M.today;}
function missionsResolve(lg){const M=misState();const T=M.today;if(!T||T.d!==S.day||T.s!==S.season||T.done)return null;const ut=userTeam();const side=lg.home===ut.id?1:0;
  let okN=0;for(const it of T.list){const m=MISSIONS.find(x=>x.k===it.k);it.ok=!!(m&&m.chk(lg,side));if(it.ok)okN++;M.hist.push({k:it.k,ok:it.ok,d:S.day,s:S.season});}
  if(M.hist.length>40)M.hist=M.hist.slice(-40);M.n+=T.list.length;M.ok+=okN;T.done=true;
  M.pt=(M.pt||0)+(okN===2?2:okN===1?0:-1);if(M.pt>=4){M.pt=0;if(M.tier<2){M.tier++;T.up=true;}}else if(M.pt<=-3){M.pt=0;if(M.tier>0){M.tier--;T.down=true;}}
  const bonus=Math.round(okN*(T.tier+1)*500*grantF(ut));if(bonus){ut.cash+=bonus;ut.fin.grant=(ut.fin.grant||0)+bonus;}T.bonus=bonus;
  if(okN)achGet('mis1');if(M.ok>=10)achGet('mis10');if(M.ok>=50)achGet('mis50');if(M.tier>=2)achGet('tier2');
  return T;}
const MIS_TIER_KO=['기본','숙련','고난도'];
// ---------- 감독 지시 (EA 2011 코치 스킬: 걸어 두면 30경기 동안 효과) ----------
const DRIVES={bat:{name:'타격 집중',dept:'bat',what:'타자 컨택 +3 · 파워 +2',fx:{contact:3,power:2}},eye:{name:'출루·주루',dept:'def',what:'선구안 +4 · 주력 +3 (도루 시도 증가)',fx:{eye:4,speed:3}},pit:{name:'투수 안정',dept:'pit',what:'투수 제구 +3 · 구위 +2',fx:{control:3,stuff:2}},rest:{name:'체력 관리',dept:'med',what:'매일 피로 회복 +5 (능력 −1)',fx:{rec:5,contact:-1,power:-1,control:-1}}};
const DRIVE_DAYS=30,DRIVE_USES=3;
function driveNow(t){const d=t&&t.drive;if(!d||S.phase!=='season'||d.s!==S.season||S.day>d.until)return null;return d;}
function driveFx(t){const d=driveNow(t);if(!d)return null;const D=DRIVES[d.k];const has=(t.staff||[]).some(c=>c.dept===D.dept&&c.years>0);const m=has?1:0.5;const fx={};for(const k in D.fx)fx[k]=D.fx[k]*m;fx.half=!has;return fx;}
function driveUsesLeft(t){const u=t.driveUses&&t.driveUses.s===S.season?t.driveUses.n:0;return DRIVE_USES-u;}
function setDrive(k){const ut=userTeam();if(!DRIVES[k])return '없는 지시';if(S.phase!=='season')return '시즌 중에만 걸 수 있음';if(driveNow(ut))return `지금 「${DRIVES[driveNow(ut).k].name}」이 ${driveNow(ut).until-S.day+1}경기 남았음`;if(driveUsesLeft(ut)<=0)return `감독 지시는 한 시즌에 ${DRIVE_USES}번까지`;
  ut.drive={k,s:S.season,from:S.day,until:S.day+DRIVE_DAYS-1};ut.driveUses={s:S.season,n:DRIVE_USES-driveUsesLeft(ut)+1};const fx=driveFx(ut);news(`감독 지시 「${DRIVES[k].name}」 — 앞으로 ${DRIVE_DAYS}경기 ${DRIVES[k].what}${fx.half?' (담당 코치가 없어 효과 절반)':''}`,'team');if(ut.driveUses.n>=3)achGet('drive3');return null;}
function driveInfo(t){const d=driveNow(t);return {cur:d?{k:d.k,name:DRIVES[d.k].name,what:DRIVES[d.k].what,left:d.until-S.day+1,half:driveFx(t).half}:null,left:driveUsesLeft(t),list:Object.entries(DRIVES).map(([k,v])=>({k,name:v.name,what:v.what,dept:BAL.STAFF[v.dept]?BAL.STAFF[v.dept].name:'의료',has:(t.staff||[]).some(c=>c.dept===v.dept&&c.years>0)}))};}
// ---------- 성적 연동 지원금 (EA 2011: 시즌 성적이 좋으면 예산이 늘어난다) ----------
/* v181: 지원금 배율 = min(ECON_R, LG_ECON) — 대만은 ECON_R(2.35)이 한국 대비 살림(0.82)보다 커서 지원금이 연봉의 5.8배 → 10시즌 현금 8배. 일본 · 미국은 그대로 */
function grantF(t){const lg=t&&t.league;const w=wfx(t,'grant');if(!lg||lg==='KR')return w;return Math.min(ECON_R[lg]||1,LG_ECON[lg]||1)*w;}   /* v183: × 재력 */
function grantFor(t,w,l,rank,n){const G=lgGames(t);const over=Math.max(0,w-l);const rankB=[20,15,12,9,7,5,3,2][rank-1]||0;const base=Math.round(over*(144/Math.max(1,G))*0.6);const f=grantF(t);const bv=Math.round(base*10000*f),rv=Math.round(rankB*10000*f);return {total:bv+rv,parts:[['승패 마진',`+${over}승 → ${money(bv)}`],['순위',`${rank}위 → ${money(rv)}`]]};}   /* v159: 해외 리그는 그 리그 살림 크기(ECON_R)로 */
function grantProjection(t){t=t||userTeam();const cp=compOf(t);const st=standings(cp);const rank=Math.max(1,st.findIndex(x=>x.id===t.id)+1);const n=st.length;const G=lgGames(t);const g=t.rec.w+t.rec.l;
  if(!g)return {total:0,parts:[],rank,n,proj:true};const w=Math.round(t.rec.w*G/g),l=G-w;const r=grantFor(t,w,l,rank,n);r.rank=rank;r.n=n;r.proj=g<G;r.now=grantFor(t,t.rec.w,t.rec.l,rank,n).total;return r;}
function ownerGrantSettle(t){const cp=compOf(t);const n=compTeams(cp).length;const r=grantFor(t,t.rec.w,t.rec.l,t.lastRank||n,n);t.cash+=r.total;t.fin.grant=(t.fin.grant||0)+r.total;S.lastSummary&&(S.lastSummary.grant=r.total);news(`모기업 성과 지원금 ${money(r.total)} — ${r.parts.map(x=>x[1]).join(' · ')}. 내년 살림에 보탬`,'team');return r;}
// ---------- 커리어 띠 ----------
function careerStages(){const ut=userTeam();const Ss=(S.mgr&&S.mgr.seasons)||[];const champs=Ss.filter(x=>x.ps==='champ').length;const ks=Ss.filter(x=>['champ','ks','final'].includes(x.ps)).length;const ps=Ss.filter(x=>x.ps).length;
  const hofMine=(S.hof||[]).map(id=>S.players[id]).filter(p=>p&&p.hof&&p.hof.tn===ut.name).length;
  const L=[{k:'s1',t:'첫 시즌 완주',cur:Math.min(1,Ss.length),need:1},{k:'ps',t:'가을야구 진출',cur:Math.min(1,ps),need:1},{k:'ks',t:'결승 시리즈 진출',cur:Math.min(1,ks),need:1},{k:'champ',t:'우승',cur:Math.min(1,champs),need:1},{k:'ps3',t:'가을야구 3회',cur:Math.min(3,ps),need:3},{k:'hof',t:'명예의 전당 선수 배출',cur:Math.min(1,hofMine),need:1},{k:'legend',t:'왕조 (우승 3회)',cur:Math.min(3,champs),need:3}];
  let next=null;for(const x of L){x.done=x.cur>=x.need;if(!x.done&&!next)next=x;}return {list:L,done:L.filter(x=>x.done).length,next};}
// ---------- 오늘의 결정 (하루에 하나는 결정할 게 있게) ----------
function dailyDecision(){if(S.phase!=='season')return null;const ut=userTeam();S.dd=S.dd||{};if(S.dd.d===S.day&&S.dd.s===S.season)return S.dd.item;
  let item=null;const g=userGameToday();
  // 1) 선발 피로
  if(g&&!g.post&&ut.rotation.length>=4){const sp=P_(ut.rotation[ut.rotIdx%ut.rotation.length]);const nx=P_(ut.rotation[(ut.rotIdx+1)%ut.rotation.length]);if(sp&&nx&&((sp.cond||0)<=-3&&(nx.cond||0)>=1||sp.fatigue>=40&&nx.fatigue<sp.fatigue-15))item={k:'skipsp',title:`선발 ${sp.name} 컨디션 난조`,sub:`투수코치 · ${sp.name} 하루 미룸 → ${nx.name} 선발`,yes:`${nx.name} 선발`,no:'예정대로',pid:sp.id,alt:nx.id};}
  // 2) 2군에서 뜨거운 선수 콜업
  if(!item&&S.day%4===1){const locks=ut.locks||{};const hot=ut.roster.map(P_).filter(p=>p&&!p.inj&&!isPitcher(p)&&!ut.lineup.includes(p.id)&&p.res&&p.res.pa>=40).map(p=>({p,v:p.res.ab?p.res.h/p.res.ab:0,ops:ops_(p.res)})).filter(x=>x.v>=0.30).sort((a,b)=>b.ops-a.ops)[0];
    if(hot){const cold=ut.lineup.map(P_).filter(p=>p&&!locks[p.id]&&p.cur.ab>=40&&(ut.pos[p.id]==='DH'||ut.pos[p.id]===hot.p.pos||!posPenalty(hot.p,ut.pos[p.id]))).map(p=>({p,ops:ops_(p.cur)})).sort((a,b)=>a.ops-b.ops)[0];if(cold&&cold.ops<hot.ops-0.08)item={k:'swapbat',altPos:ut.pos[cold.p.id],title:`2군에서 ${hot.p.name} 타율 ${hot.v.toFixed(3).replace(/^0/,'')} · OPS ${hot.ops.toFixed(3)} (${hot.p.res.pa}타석)`,sub:`타격코치 · ${ut.pos[cold.p.id]} ${hot.p.name} ↑ ${cold.p.name} ↓ (OPS ${cold.ops.toFixed(3)} · ${cold.p.cur.pa||cold.p.cur.ab}타석)`,yes:`${hot.p.name} 선발`,no:'그대로',pid:hot.p.id,alt:cold.p.id};}}
  // 3) 감독 지시
  if(!item&&!driveNow(ut)&&driveUsesLeft(ut)>0&&(ut.rec.w+ut.rec.l)>=10&&S.day%6===0){const sk=teamStreak(ut);const k=sk.n>=3&&!sk.win?'bat':'pit';item={k:'drive',title:`감독 지시 · ${driveUsesLeft(ut)}번 남음`,sub:`${sk.n>=3&&!sk.win?sk.n+'연패 · ':''}「${DRIVES[k].name}」 · ${DRIVES[k].what} · ${DRIVE_DAYS}경기`,yes:`「${DRIVES[k].name}」 걸기`,no:'아끼기',drive:k};}
  // 4) 코치 건의
  /* v68: 선택지가 없는 코치 보고는 「결정」이 아니라 코치 한마디(소식)로만 보여 준다 */
  S.dd={d:S.day,s:S.season,item,done:false};return item;}
function dailyAnswer(yes){const D=S.dd;if(!D||D.d!==S.day||!D.item||D.done)return null;const it=D.item;const ut=userTeam();D.done=true;D.yes=yes;if(!yes)return '넘김';
  if(it.k==='skipsp'){const i=ut.rotation.indexOf(it.alt);if(i>=0){ut.rotIdx=i;return `${josa(P_(it.alt).name,'이','가')} 오늘 선발로 나섬`;}}
  if(it.k==='swapbat'){const i=ut.lineup.indexOf(it.alt);if(i>=0&&!ut.lineup.includes(it.pid)){if(!inEntry(ut,it.pid)){if(ut.entry.length>=entryCap(ut)){entryDown(it.alt,true);}ut.entry.push(it.pid);applyEntry(ut);}const j=ut.lineup.indexOf(it.alt);if(j>=0){ut.lineup[j]=it.pid;ut.pos[it.pid]=ut.pos[it.alt];delete ut.pos[it.alt];}else{ut.lineup.splice(Math.min(i,ut.lineup.length),0,it.pid);ut.pos[it.pid]=it.altPos||'DH';}fixLineup(ut,{noFill:true});return `${josa(P_(it.pid).name,'이','가')} ${ut.pos[it.pid]}로 선발 출장함`;}return '라인업이 바뀌어 적용하지 못함';}
  if(it.k==='drive'){const e=setDrive(it.drive);return e||`「${DRIVES[it.drive].name}」을 걸었음`;}
  return '확인';}
// ---------- 도전과제 확장 (경기 단위는 missionsResolve에서, 시즌 단위는 achCheck에서) ----------
function achGame(lg){const ut=userTeam();const s=lg.home===ut.id?1:0;const rows=uBox(lg,s);const win=lg.score[s]>lg.score[1-s];S.achN=S.achN||{};
  if(win&&behindAt(lg,s)>=4)achGet('comeback4');if(win&&lg.inn>=10)achGet('ext');if(win&&s===1&&lg.inn>=9){const L=[...lg.log].reverse().find(l=>l.sc0);if(L&&L.half===1&&L.sc1[1]>L.sc0[1]&&L.sc0[1]<=L.sc0[0])achGet('walkoff');}
  if(sumB(rows,'hr')>=3)achGet('hr3');if(sumB(rows,'pSO')>=12)achGet('k12');if(sumB(rows,'sb')>=3)achGet('sb3');const st=starterOf(lg,s);if(st&&st.pOuts>=27)achGet('cg');if(st&&st.pOuts>=27&&st.pH===0)achGet('nohit');
  if(!win&&lg.score[1-s]-lg.score[s]===1){S.achN.lose1=(S.achN.lose1||0)+1;if(S.achN.lose1>=5)achGet('lose1');}
  const sk=teamStreak(ut);if(!sk.win&&sk.n>=5)achGet('st5l');}
function achSeason(){const ut=userTeam();const ps=ut.roster.map(P_).filter(Boolean);for(const p of ps){const c=p.cur||{};if(c.pSV>=30)achGet('sv30');if((c.pHD||0)>=20)achGet('hd20');if((c.sb||0)>=30)achGet('sb30');if(c.hr>=30)achGet('hr30');if(c.ab>=300&&c.h/c.ab>=0.35)achGet('avg350');}
  if((ut.staff||[]).filter(c=>c.years>0).length>=3)achGet('coach3');if((S.hof||[]).some(id=>S.players[id]&&S.players[id].hof&&S.players[id].hof.tn===ut.name))achGet('hof1');}

// ======================= v62: 겨울 설계 (FM 방식 예산 · FA 경쟁 · 해외 스카우트 · 신인 관찰 · 겨울 과제) =======================
// ---------- 구단주 예산 (FM: 연봉 예산 · 이적 예산) — 현금이 많아도 구단주가 허락한 만큼만 쓴다. AI 구단은 그대로 ----------
function lgAvgPayroll(){const u=userTeam();const ts=u&&u.league!=='KR'?lrLgTeams(u.league):krTeams();return ts.reduce((a,t)=>a+payroll(t),0)/Math.max(1,ts.length);}
// 확정 연봉 총액: 겨울엔 재계약 대기(계약 만료) 선수는 빼고 셈 — 다시 잡으면 그때 새 연봉이 들어간다
function payCommitted(t){t=t||userTeam();let s=0;for(const pid of t.roster.concat(t.dev||[])){const p=P_(pid);if(!p||!p.contract)continue;if(t.isUser&&S.phase==='offseason'&&S.pendingFA.includes(pid))continue;const rv=t.isUser&&S.resv&&S.resv[pid]?resvPreview(pid):null;s+=(rv!=null?Math.max(p.contract.salary,rv):p.contract.salary)*(p.loan&&p.loan.to===t.id?p.loan.pay:1);}return s;}   /* v263 (평가봇 v262 ④: 겨울 4 → 5주 연봉 여유가 창 없이 −58억) — 보류 선수는 마감 때 정해질 연봉(resvPreview)으로 미리 셈 */
function makeBudget(){const ut=userTeam();if(!ut)return null;const avg=lgAvgPayroll();const pay=payroll(ut);const ti=presTierIdx(ut);const lr=ut.lastRank||5;
  let mult=1.12+(ut.cash>pay*4?0.06:ut.cash>pay*2?0.03:ut.cash<0?-0.12:0)+(lr<=3?0.05:lr>=8?-0.03:0)+(ti===0?0.05:ti===1?0.03:0);
  const renew=S.phase==='offseason'?S.pendingFA.map(P_).filter(Boolean).reduce((a,p)=>a+renewDemandOf(p),0):0;
  const bS=S.phase==='offseason'?S.season+1:S.season;const pb=S.mgr&&S.mgr.plan&&S.mgr.plan.team===ut.id&&S.mgr.plan.bonus&&S.mgr.plan.bonus.s===bS?S.mgr.plan.bonus.w:0;   /* v209: 재건 목표 달성 보너스 */
  let sb=0;try{sb=sponLadder(ut).wage||0;}catch(e){}   /* v210 (R183): 스폰서 단계 = 연봉 여유(전국 +1묶음 · 대기업 +2묶음) */
  const wage=Math.round(Math.max(avg*mult,(payCommitted(ut)+renew)*1.05,pay*1.03)/1000)*1000+pb+sb;
  const ef=ut.league==='KR'?1:(LG_ECON[ut.league]||1);const xfer=Math.round(clamp(ut.cash*0.15+(lr<=3?20000*ef:0),20000*ef,400000*ef)/1000)*1000;   /* v159: 해외 리그는 그 리그 살림 크기로 */
  S.budget={s:S.phase==='offseason'?S.season+1:S.season,wage,xfer,used:0,shift:0,why:{avg:Math.round(avg),mult:r1(mult*100)/100,cash:ut.cash,rank:lr}};return S.budget;}
function budget(){if(!S.budget)makeBudget();return S.budget;}
/* v218 (R191): 입찰 예약 — 걸어 둔 FA 제시(결정 주 전)의 연봉 · 계약금은 다른 계약 · 2차 드래프트에 쓰지 않게 여유에서 먼저 뺌(평가봇 v217 ① 「조건 우세」 입찰이 2차 드래프트 지명 한 번에 깨짐). ex = 그 선수 자신의 제시는 빼지 않음 */
function bidRsv(ex){const M=S.faM;let w=0,x=0,n=0;if(M&&M.m&&S.phase==='offseason'){const ut=userTeam();for(const id in M.m){if(+id===ex)continue;const F=M.m[id];const p=P_(+id);if(!F||!F.mine||!p||p.teamId!=null)continue;w+=Math.max(0,(F.mine.sal||0)-(F.mine.swap!=null?swapPayCredit(ut,F.mine.swap):0));x+=F.mine.bonus||0;n++;}}return {w,x,n};}
function budgetInfo(ex){const B=budget();const ut=userTeam();const pay=payCommitted(ut);const R=bidRsv(ex);return {wage:B.wage,pay,wageLeft:B.wage-pay-R.w,xfer:B.xfer,xferLeft:B.xfer-B.used-R.x,shift:B.shift,why:B.why,rsv:R.w,rsvX:R.x,rsvN:R.n};}
// 연봉 1억 ↔ 이적 3억 (FM의 예산 조정 비율)
function bsUnit(){const u=userTeam();const ef=u&&u.league!=='KR'?(LG_ECON[u.league]||1):1;return {x:Math.round(30000*ef/1000)*1000,w:Math.round(10000*ef/1000)*1000};}   /* v159: 예산 전환 한 묶음 — 해외 리그는 그 리그 살림 크기 */
function budgetShift(dir){const B=budget();const U=bsUnit();if(dir>0){if(B.xfer-B.used<U.x)return '예산 전환 불가 · 남은 이적 예산 '+money(U.x)+' 이상 필요';if(B.shift>=3)return '이번 겨울 조정 한도(3번)를 다 씀';B.xfer-=U.x;B.wage+=U.w;B.shift++;return null;}
  if(B.shift<=-3)return '이번 겨울 조정 한도(3번)를 다 씀';if(B.wage-U.w<payCommitted(userTeam()))return '연봉 예산을 지금 연봉 총액 밑으로 줄일 수 없음';B.wage-=U.w;B.xfer+=U.x;B.shift--;return null;}
/* v203 (R175): 현금 → 연봉 한도 — 쌓인 현금으로 연봉 한도를 늘리는 길. 구단주 승인 조건 = 늘린 뒤 연봉 한도 2시즌치가 현금에 있음 · 시즌 3번. 현금은 바로 줄지 않고 늘어난 한도만큼 연봉으로 나감 */
/* v259 (R232 — 광우: 「현금 쓸 곳 · 연봉 지급」): 구단주 승인 = 현금 선지급 — 승인하면 현금이 바로 빠져 적립(t.wres 연봉 · t.xres 영입)되고 그 시즌 연봉 · 이적료가 적립에서 먼저 나감(두 번 빠지지 않음) · 남으면 시즌 끝에 현금으로(resRefund). 횟수 = 3 + 남는 현금(현금 − 연봉 예산 2시즌치 − 200억) 연봉 예산 1시즌치마다 1번(최대 +3) — 돈 많은 구단은 현금으로 연봉을 더 줄 수 있음 · 첫해 약팀은 그대로 3번 */
function cashMax(){const B=budget();const ut=userTeam();if(!ut)return 3;const k=bsUnit().w/10000;return 3+clamp(Math.floor((ut.cash-B.wage*2-400000*k)/Math.max(1,B.wage)),0,3);}
function cashLeft(){const B=budget();return Math.max(0,cashMax()-(B.cash||0));}
function resRefund(t){t=t||userTeam();if(!t)return 0;const r=(t.wres||0)+(t.xres||0);if(r>0){t.cash+=r;news(`[예산] 남은 선지급 ${money(r)} · 현금으로 돌아옴`,'fin');}t.wres=0;t.xres=0;return r;}
function budgetCashOk(n){n=n||1;const B=budget();const U=bsUnit();const ut=userTeam();const mx=cashMax();const left=Math.max(0,mx-(B.cash||0));if(n>left)return left?`이번 시즌 구단주 승인 ${left}번 남음`:`이번 시즌 구단주 승인 ${mx}번 다 씀`;const need=(B.wage+n*U.w)*2+n*U.w;if(ut.cash<need)return `구단주 반대 · 현금 ${money(ut.cash)} < 선지급 ${money(n*U.w)} + 연봉 예산 2시즌치 ${money((B.wage+n*U.w)*2)}`;return null;}
/* v228 (R201): 현금 → 영입 예산 — 연봉 한도 승인과 같은 횟수(시즌 3번) · 조건 = 연봉 예산 2시즌치 + 늘릴 영입 예산이 현금에 있음 */
function budgetCashXOk(n){n=n||1;const B=budget();const U=bsUnit();const ut=userTeam();const mx=cashMax();const left=Math.max(0,mx-(B.cash||0));if(n>left)return left?`이번 시즌 구단주 승인 ${left}번 남음`:`이번 시즌 구단주 승인 ${mx}번 다 씀`;const need=B.wage*2+U.x*n;if(ut.cash<need)return `구단주 반대 · 현금 ${money(ut.cash)} < 연봉 예산 2시즌치 + 영입 ${money(need)}`;return null;}
function budgetCashX(n){n=n||1;const e=budgetCashXOk(n);if(e)return e;const B=budget();const U=bsUnit();const ut=userTeam();B.xfer+=U.x*n;B.cash=(B.cash||0)+n;ut.cash-=U.x*n;ut.xres=(ut.xres||0)+U.x*n;news(`[예산] 구단주 승인 · 현금 ${money(U.x*n)} 선지급 · 영입 예산 +${money(U.x*n)}`,'fin');return null;}
function budgetCashN(need){const U=bsUnit();const n=Math.ceil(Math.max(0,need||0)/U.w);return n&&!budgetCashOk(n)?n:0;}
function budgetCash(n){n=n||1;const e=budgetCashOk(n);if(e)return e;const B=budget();const U=bsUnit();const ut=userTeam();B.wage+=U.w*n;B.cash=(B.cash||0)+n;ut.cash-=U.w*n;ut.wres=(ut.wres||0)+U.w*n;news(`[예산] 구단주 승인 · 현금 ${money(U.w*n)} 연봉 선지급 · 연봉 여유 +${money(U.w*n)}`,'fin');return null;}
// 계약 가능 여부: 새 연봉(재계약이면 옛 연봉 대신)과 즉시 지출(이적료·계약금)
/* v182 (R153): 외국인 교체는 나가는 선수 연봉만큼 여유가 늘어난 것으로 본다(후보 목록 「연봉 −n」 · 확인 창 · 계약 승인이 같은 계산) */
function swapPayCredit(ut,sid){const q=swapOk(ut,sid);if(!q||!q.contract)return 0;return S.phase==='offseason'&&S.pendingFA.includes(q.id)?0:q.contract.salary;}
function budgetCheck(p,salary,cashOut,credit){const ut=userTeam();if(!ut)return null;const I=budgetInfo(p?p.id:undefined);const counted=(p&&p.teamId===ut.id&&!(S.phase==='offseason'&&S.pendingFA.includes(p.id))&&p.contract?p.contract.salary:0)+(credit||0);
  const np=I.pay-counted+(salary||0);if(salary&&np>I.wage-I.rsv)return `연봉 예산 초과 — 계약하면 연봉 총액 ${money(np)} / 예산 ${money(I.wage)}${I.rsv?` − 입찰 예약 ${money(I.rsv)}`:''} (여유 ${money(Math.max(0,I.wageLeft+counted))}) · 선수 정리 또는 예산 전환`;
  if(cashOut>0&&cashOut>I.xferLeft)return `이적 예산 초과 — 이적료 · 계약금 ${money(cashOut)} / 남은 이적 예산 ${money(Math.max(0,I.xferLeft))}${I.rsvX?` (입찰 예약 ${money(I.rsvX)} 뺌)`:''}`;return null;}
/* v218 (R191): 선수가 우리 조건을 고른 날 연봉 여유가 모자라면 실패 대신 예산 전환 → 구단주 승인 순서로 메움(되돌릴 수 있게 하나씩). 메우지 못하면 되돌리고 null */
function wageAutoFix(p,sal,credit){const B=budget();const U=bsUnit();const done=[];for(let i=0;i<6;i++){const e=budgetCheck(p,sal,0,credit);if(!e||!/연봉 예산 초과/.test(e))break;if(!budgetShift(1)){done.push('s');continue;}if(!budgetCashOk(1)){B.wage+=U.w;B.cash=(B.cash||0)+1;done.push('c');continue;}break;}
  const e=budgetCheck(p,sal,0,credit);if(e&&/연봉 예산 초과/.test(e)){for(const d of done.reverse()){if(d==='s'){B.xfer+=U.x;B.wage-=U.w;B.shift--;}else{B.wage-=U.w;B.cash--;}}return null;}
  const ns=done.filter(d=>d==='s').length,nc=done.length-ns;return done.length?[ns?`예산 전환 ${ns}번`:'',nc?`구단주 승인 ${nc}번`:''].filter(Boolean).join(' · '):'';}
function budgetSpend(n){const B=budget();const v=Math.max(0,Math.round(n||0));B.used+=v;const ut=userTeam();if(ut&&ut.xres>0&&v>0){const r=Math.min(ut.xres,v);ut.xres-=r;ut.cash+=r;}}   /* v259: 영입 선지급(xres)이 있으면 이적료 · 계약금은 거기서 먼저(현금에서 이미 빠진 몫) */

// ---------- 주요 FA 시장: 검증된 선수를 놓고 구단들이 경쟁. 선수는 정해진 주에 가장 좋은 조건을 고른다 ----------
function faM(pid){const M=S.faM;return M&&M.m&&M.m[pid]||null;}
function faIsMajor(p){return !!(p&&p.teamId==null&&!p.retired&&!p.youth&&!p.scouted&&!p.draft&&!p.college&&calcOvr(p)>=BAL.LEVEL_OVR.KR1-5&&p.age<=35);}
function faAskOf(p){const o=calcOvr(p);let prem=Math.min(clamp(1.3+(o-58)*0.09,1.3,1.9),clamp(1.9-(o-74)*0.06,1.3,1.9))*(p.age>=33?0.8:1);   /* v118 (R100): 요구액 최대 2.6배 → 1.9배, 종합 74부터 줄어 84 이상은 1.3배 — 대형 FA 요구가 샐러리캡 절반을 넘어 아무도 못 사던 문제 */let sal=Math.round(salaryFor(p,faMktLg(p))*prem/10)*10;if(isFgn(p)&&faMktLg(p)==='KR')sal=Math.min(sal,BAL.FGN.genMax);
  const yrs=isFgn(p)?1:p.age<=29?4:p.age<=32?3:p.age<=34?2:1;const bonus=isFgn(p)?0:Math.round(sal*yrs*0.35/100)*100;return {sal,yrs,bonus,tot:sal*yrs+bonus};}
function faOfferTot(o){return o.sal*o.yrs+(o.bonus||0);}
// 선수가 보는 조건 점수: 총액 + 연봉 수준 + 출장(주전 약속) + 친정
/* v248 (R221 — 광우 2026-12-03: 「우승하고 싶은 선수들은 강팀 고르니깐 · 고향팀을 고르는 사람도」 · 「1위까지 4 ~ 5년」): FA 성향 = 우승 · 고향 · 돈
   선수마다 하나로 고정(idHash · 게임 난수 안 씀) · 모든 구단 같은 규칙. 우승 = 지난 시즌 순위(그 리그 · 지구 안 비율)로 평가 ×0.92 ~ ×1.06(리그 승률 폭이 v247보다 크게 벌어지지 않게 — 6시드 표준편차 .071 → .076) · 우승 원함 스타는 8 ~ 10위 구단과 협상 안 함(gate) · 고향 = 연고 도시 구단 ×1.12 · 조건 우선 = 돈만 */
const FA_PREF={win:[[0.2,1.06],[0.4,1.03],[0.6,1],[0.8,0.96],[1.01,0.92]],home:1.12,moneySal:0.6,winWill:[0.08,-0.12],homeWill:0.10,gate:0.7,star:4,gateMul:0.5,tiers:[[8,0.25],[4,0.5]],winCap:1.15};   /* v250 (R223 — 평가봇 v248 ① 「2년차 점프」): 우승 원함 스타 문턱 두 단계 — 1군 수준 +8 이상 = 지난 시즌 상위 25%(한국 3위 이내) · +4 이상 = 상위 절반(5위 이내) · 우승 원함 선수는 요구 총액 ×1.15를 넘는 돈은 평가에 안 들어감(winCap — 돈으로 순위를 못 메움) */   /* gate: 지난 시즌 순위 비율 0.7 이상(한국 10구단 8 ~ 10위) 구단엔 우승 원함 스타(1군 수준 +4)가 협상 안 함 · 친정 · 고향 구단은 예외 */
const HS_CITY={경북고:'대구',부산고:'부산',광주일고:'광주',대구상원고:'대구',서울고:'서울',덕수고:'서울',천안북일고:'대전',유신고:'수원',마산용마고:'창원',인천고:'인천',청주고:'대전',군산상고:'광주',세광고:'대전',장충고:'서울',휘문고:'서울',성남고:'서울',북일고:'대전',야탑고:'수원'};
const _faHome={};
function faHome(p){if(!p)return null;if(_faHome[p.id]!==undefined)return _faHome[p.id];let c=null;const lg=['KR','JP','TW','US'].includes(p.nat)?p.nat:null;
  if(lg){if(lg==='KR'&&p.school&&HS_CITY[p.school])c=HS_CITY[p.school];else if(idHash(p.id,79)<0.70){const cs=[...new Set(Object.values(S.teams).filter(t=>t.league===lg).map(t=>t.name.split(' ')[0]))].sort();if(cs.length)c=cs[Math.floor(idHash(p.id,77)*cs.length)];}}
  return (_faHome[p.id]=c);}
function faHomeTeam(p,t){const c=faHome(p);return !!(c&&t&&t.name.split(' ')[0]===c);}
function faPref(p){if(!p)return 'money';const h=Math.floor(idHash(p.id,78)*100);const lv=BAL.LEVEL_OVR[faMktLg(p)==='KR'?'KR1':faMktLg(p)]||BAL.LEVEL_OVR.KR1;const star=calcOvr(p)>=lv+6;
  const win=25+(p.age>=31?20:0)+(star?10:0);const home=faHome(p)?20:0;return h<win?'win':h<win+home?'home':'money';}
function faStar(p){const L=faMktLg(p);const lv=BAL.LEVEL_OVR[L==='KR'?'KR1':L]||BAL.LEVEL_OVR.KR1;return calcOvr(p)>=lv+FA_PREF.star;}
function faNeedFrac(p,t){if(!p||faPref(p)!=='win')return null;const L=faMktLg(p);const lv=t?levelOf(t):(BAL.LEVEL_OVR[L==='KR'?'KR1':L]||BAL.LEVEL_OVR.KR1);   /* v252: 스타 기준 = 그 구단 리그 수준(미국 구단에 한국 시장 79가 「스타」로 막히던 것) */const o=calcOvr(p);for(const [d,f] of FA_PREF.tiers)if(o>=lv+d)return f;return null;}
/* v252 (평가봇 v248 · pace v251 대만 3/3 2년차 1위 · .842): 리그 눈높이 — 리그 수준보다 훨씬 강한 FA는 낮은 리그에 안 감(그 나라 선수 · 친정 예외 · 모든 구단 같은 규칙) */
const LG_FIT={pot:6,gap:{TW:9,KR:18,JP:16},nat:{TW:'TW',KR:'KR',JP:'JP',US:'US'}};
function faLgFit(p,t){if(!p||!t||p.homecoming===t.id)return null;const g=LG_FIT.gap[t.league];if(g==null||p.nat===LG_FIT.nat[t.league])return null;const lv=levelOf(t);const o=calcOvr(p);const pt=p.pot!=null?p.pot:o;const young=p.age<=27&&pt>lv+g+LG_FIT.pot;if(o<=lv+g&&!young)return null;return `${t.league==='KR'?'한국':BAL.LEAGUES[t.league].short} 리그 안 감 · ${young&&o<=lv+g?'더 큰 무대 노림':'더 높은 리그 원함'}(종합 ${Math.round(o)} · 리그 수준 ${lv})`;}   /* 27세 이하 잠재 높은 선수는 더 큰 무대를 노림 */
function faGate(p,t){if(!p||!t)return null;{const lf=faLgFit(p,t);if(lf)return lf;}if(p.homecoming===t.id||faHomeTeam(p,t)||faLoyalMul(p,t)>1)return null;   /* v251: 충성하는 원소속 구단은 문턱 밖 */const need=faNeedFrac(p,t);if(need==null)return null;const f=faWinFrac(t);if(f==null||f<need)return null;const n=faRankN(t);const top=Math.floor(need*(n-1)-1e-9)+1;return `우승 원함 · 지난 시즌 ${faLgRank(t)}위 구단과 협상 안 함 · ${top}위 이내면 열림`;}
function faGateTop(p,t){const need=faNeedFrac(p,t);if(need==null||!t)return null;const n=faRankN(t);return Math.floor(need*(n-1)-1e-9)+1;}
function faTierTops(t){t=t||userTeam();if(!t)return [];const n=faRankN(t);return FA_PREF.tiers.map(([d,f])=>({d,top:Math.floor(f*(n-1)-1e-9)+1})).sort((a,b)=>a.top-b.top);}   /* v250 (R223): 순위 사다리 — 우승 원함 FA 문턱(리그 수준 +8 · +4)이 열리는 순위 */
function faRankN(t){return t&&t.league==='US'&&lrLiveLg('US')?lrLgTeams('US').length:Math.max(2,compTeams(compOf(t)).length);}
function faLgRank(t){if(!t)return null;if(t.league==='US'&&lrLiveLg('US')){const L=lrLgTeams('US');const wp=x=>{const n=(x.rec.w||0)+(x.rec.l||0);return n?x.rec.w/n:0.5;};if(!L.some(x=>(x.rec.w||0)+(x.rec.l||0)>0))return null;return L.slice().sort((a,b)=>wp(b)-wp(a)||a.id-b.id).findIndex(x=>x.id===t.id)+1;}return t.lastRank||null;}   /* v252: 미국은 지구(5구단)가 아니라 리그 30구단 승률 순위 */
function faWinFrac(t){const r=faLgRank(t);if(!r)return null;const n=faRankN(t);return (r-1)/(n-1);}
function faWinMul(t){const f=faWinFrac(t);if(f==null)return 1;for(const [x,m] of FA_PREF.win)if(f<x)return m;return 1;}
/* v251 (R224 — 광우: 「압도적인 돈엔 장사 없음 · 대신 충성심 높은 선수는 어느 정도 돈 차이면 프랜차이즈 스타로 남기도」): 원소속 충성 — 원소속 구단 제시에만 곱함(모든 구단 같은 규칙 · idHash) */
const FA_LOYAL={min:4,base:0.04,perS:0.012,maxS:12,fr:0.08,hg:0.04,hi:1.5,lo:0.5,money:0.5,max:0.35,big:[1.3,1.5],bigBonus:1.6,bigP:0.45,bigTop:3,test:0.2};
function faOrgSeasons(p,tid){const ss=new Set();const had=p.pre!=null;try{for(const r of careerRows(p))if(r&&r.team===tid&&r.s!=null)ss.add(r.s);}catch(e){}if(!had&&!p.userLink)delete p.pre;for(const h of (p.hist||[]))if(h&&h.team===tid&&h.s!=null)ss.add(h.s);return ss.size;}   /* 게임 전 경력(preRows)까지 — 프랜차이즈 판정(frStat)과 같은 기록 */
function faLoyal(p,any){if(!p||(p.teamId!=null&&!any)||p.faOrg==null)return null;const t=S.teams[p.faOrg];if(!t||isFgn(p))return null;const n=faOrgSeasons(p,t.id);if(n<FA_LOYAL.min)return null;
  const h=idHash(p.id,81);const kind=h>=0.7?'hi':h<0.3?'lo':'mid';const fr=!!(p.fr&&p.fr.team===t.id);const hg=homegrown(p,t);
  let f=FA_LOYAL.base+FA_LOYAL.perS*Math.min(FA_LOYAL.maxS,n)+(fr?FA_LOYAL.fr:0)+(hg?FA_LOYAL.hg:0);f*=kind==='hi'?FA_LOYAL.hi:kind==='lo'?FA_LOYAL.lo:1;if(faPref(p)==='money')f*=FA_LOYAL.money;f=Math.min(FA_LOYAL.max,f);
  return {team:t.id,n,fr,hg,kind,f:Math.round(f*100)/100};}
function faLoyalMul(p,t){const L=faLoyal(p);return L&&t&&L.team===t.id?1+L.f:1;}
function faPrefKo(p){const k=faPref(p);return k==='win'?'우승 원함':k==='home'?`고향 ${faHome(p)}`:'조건 우선';}
function faScore(p,o){const k=faPref(p);let v=faOfferTot(o)+o.sal*(k==='money'?FA_PREF.moneySal:0.6);if(k==='win'){const F=S.faM&&S.faM.m&&S.faM.m[p.id];if(F&&F.ask)v=Math.min(v,(faOfferTot(F.ask)+F.ask.sal*0.6)*FA_PREF.winCap);}if(o.promise)v*=1.04;const t=S.teams[o.team];if(t&&p.homecoming===t.id)v*=1.1;if(t)v*=faLoyalMul(p,t);   /* v251: 원소속 충성 */if(t&&t.lastRank&&t.lastRank<=3)v*=1.03;
  if(t&&k==='win')v*=faWinMul(t);if(t&&k==='home'&&faHomeTeam(p,t))v*=FA_PREF.home;if(t&&faGate(p,t))v*=FA_PREF.gateMul;return v;}
function faMarketAdd(p,wk){S.faM=S.faM||{s:S.season,m:{}};if(S.faM.m[p.id])return;const ask=faAskOf(p);const o=calcOvr(p);S.faM.m[p.id]={ask,bids:[],dec:Math.min(BAL.OFFSEASON_WEEKS-1,(wk||1)+(o>=BAL.LEVEL_OVR.KR1+2?2:1)),mine:null,w0:wk||1};}
function faMarketOpen(){S.faM={s:S.season,m:{}};const A=S.fa.map(P_).filter(faIsMajor).sort((a,b)=>calcOvr(b)-calcOvr(a));const pl=playLg();const L=pl?A.filter(p=>p.faLg===pl).slice(0,BAL.FA_MAJOR_N).concat(A.filter(p=>p.faLg!==pl).slice(0,BAL.FA_MAJOR_N)):A.slice(0,BAL.FA_MAJOR_N);for(const p of L)faMarketAdd(p,1);faBidsWeek();const n=Object.keys(S.faM.m).length;if(n)news(`FA 시장 개장 · 주요 FA ${n}명`,'contract');}
function faNeedFit(t,p){const need=needOf(t);if(need.includes(p.pos))return true;const best=t.roster.map(P_).filter(x=>x&&x.pos===p.pos&&!x.retired).sort((a,b)=>calcOvr(b)-calcOvr(a));if(p.pos==='SP'){const r=t.rotation.map(P_).filter(Boolean).sort((a,b)=>calcOvr(a)-calcOvr(b))[0];return !r||calcOvr(p)>calcOvr(r)+2;}return !best[0]||calcOvr(p)>calcOvr(best[0])+1;}
function faMktLg(p){const L=p&&p.faLg;return L&&L!=='KR'&&lrLiveLg(L)?L:'KR';}   /* v159: FA가 계약할 시장(그 시장 연봉 수준으로 요구) */
function faBidTeams(p){const L=p&&p.faLg;const base=L&&L!=='KR'&&lrLiveLg(L)?lrLgTeams(L):krTeams();const pl=playLg();if(pl&&pl!==L&&lrLiveLg(pl)){const ex=lrLgTeams(pl).filter(t=>!t.isUser&&activeT(t)&&!faLgFit(p,t));if(ex.length)return [...new Set(base.concat(ex))];}return base;}   /* v252: 맡은 리그 AI도 우리 FA 시장(다른 리그에서 풀린 자국 선수 · 수준 안쪽 외국 선수)에 입찰 — 대만에서 돌아온 79짜리를 우리만 데려가던 것 */   /* v155: 해외 리그를 맡으면 그 리그 FA는 그 리그 구단끼리 경쟁 */
/* v251 (R224): 압도적인 돈 — 부자 구단(재력 3)이 스타 FA(리그 수준 +4)에게 요구 ×1.3 ~ 1.5 연봉 · 계약금 ×1.6(구단 · 선수 · 시즌마다 idHash로 정함 · 원소속 제외 · 현금이 될 때만) */
function faBigOf(p,t,F){if(!p||!t||!F||!F.ask||t.isUser||wealthOf(t)<3||!faStar(p)||isFgn(p)||faLoyalMul(p,t)>1||(t.lastRank&&t.lastRank<=FA_LOYAL.bigTop))return null;   /* 지난 시즌 상위 3위 안 부자 구단은 거액을 안 씀(반등하려는 부자 구단만 — 강팀 쏠림 막기) */if(idHash(p.id,t.id,S.season,83)>=FA_LOYAL.bigP)return null;const k=FA_LOYAL.big[0]+(FA_LOYAL.big[1]-FA_LOYAL.big[0])*idHash(p.id,t.id,84);const sal=Math.round(F.ask.sal*k/10)*10,bonus=Math.round((F.ask.bonus||0)*FA_LOYAL.bigBonus/100)*100;if(t.cash<bonus+sal*1.5+faCompMax(p,t))return null;return {sal,bonus};}
function faBidsWeek(){const M=S.faM;if(!M||S.phase!=='offseason')return;
  for(const id in M.m){const p=P_(+id);const F=M.m[id];if(!p||p.teamId!=null){delete M.m[id];continue;}
    const nb=[];
    for(const t of faBidTeams(p)){if(t.isUser)continue;const org=faLoyalMul(p,t)>1;if(F.bids.some(b=>b.team===t.id)&&rnd()<0.6)continue;if((!faNeedFit(t,p)&&!org)||fgnBlock(t,p,F.ask.sal))continue;if(t.cash<F.ask.bonus+F.ask.sal*1.5+faCompMax(p,t))continue;if(rnd()>wfx(t,'bidP')&&!org)continue;   /* v251: 충성 선수의 원소속 구단은 늘 제시(난수는 그대로 씀) */   /* v183: 부자 구단이 더 자주 · 더 세게 */   /* v118: 총액×1.4 현금 → 계약금+연봉 1.5년치 (대형 FA에도 제시가 붙게) */
      let sal=Math.round(F.ask.sal*(0.9+rnd()*0.2)*wfx(t,'bidSal')/10)*10,yrs=F.ask.yrs,bonus=Math.round(F.ask.bonus*(0.75+rnd()*0.55)/100)*100;const bg=faBigOf(p,t,F);if(bg&&!capBlock(t,p.id,bg.sal+Math.round(bg.bonus/Math.max(1,yrs)))){sal=bg.sal;bonus=bg.bonus;}if(capBlock(t,p.id,sal+Math.round(bonus/Math.max(1,yrs))))continue;if(faGate(p,t))continue;   /* v248: 난수를 다 쓴 뒤 거름(흐름 그대로) */const b={team:t.id,sal,yrs,bonus,w:S.week};if(bg&&sal===bg.sal)b.big=1;F.bids=F.bids.filter(x=>x.team!==t.id);F.bids.push(b);
      nb.push({t,b});}
    if(nb.length&&(F.mine||(S.pins||[]).includes(p.id)||calcOvr(p)>=BAL.LEVEL_OVR.KR1+2&&faMktLg(p)===userTeam().league)){   /* v177: 다른 리그 FA 소식은 빼기 */   /* v174: 한 선수에게 온 제시는 한 줄로(예전에는 구단마다 한 줄 — 개장 주에 열 줄 넘게) */
      if(nb.length===1){const b=nb[0].b;news(`[FA] ${p.name} · ${nb[0].t.name} 제시 · ${b.yrs}년 ${money(faOfferTot(b))}${b.big?' · 거액':''}`,'contract');}
      else{const top=nb.slice().sort((x,y)=>faOfferTot(y.b)-faOfferTot(x.b))[0];news(`[FA] ${p.name} · ${nb.length}구단 제시 · 최고 ${top.t.name} ${top.b.yrs}년 ${money(faOfferTot(top.b))}${top.b.big?' · 거액':''}`,'contract');}}
    F.bids.sort((a,b)=>faScore(p,b)-faScore(p,a));F.bids=F.bids.slice(0,4);}}
function faBest(p){const F=faM(p.id);if(!F)return null;return F.bids.slice().sort((a,b)=>faScore(p,b)-faScore(p,a))[0]||null;}
function faSignUser(p,o){const ut=userTeam();const e=budgetCheck(p,o.sal,o.bonus,o.swap!=null?swapPayCredit(ut,o.swap):0);if(e)return e;if(ut.cash<(o.bonus||0))return '현금 부족';const sw=swapOk(ut,o.swap);faSignUser.sw='';if(ut.cash<(o.bonus||0)+faCompMax(p,ut)+(sw?swapSev(sw):0))return `현금 부족 — FA 보상금(최대 ${money(faCompMax(p,ut))})${sw?' · 위약금':''} 포함`;const fb=fgnBlock(ut,p,o.sal,sw?sw.id:undefined);if(fb)return fb;
  if(o.promise){p.promise={s:S.season+1,n:0,on:0};}transferPlayer(p.id,ut.id,o.bonus||0,{salary:o.sal,years:o.yrs},'FA 영입');capSetCb(p,o.bonus,o.yrs);budgetSpend(o.bonus);userSigned(p,{kind:'fa',bonus:o.bonus||0,fee:0});faSignUser.sw=swapDo(p.id,o.swap);return null;}
// 결정 주가 되면 가장 좋은 조건을 고른다 (우리 제시가 이기면 우리와 계약)
/* v243 (R216): AI 구단이 이 선수에게 낼 수 있는 가장 높은 평가(제시 연봉 ×1.1 × 재력 · 계약금 ×1.3 · 연고 · 상위권 덤) — 「경쟁 넘는 조건」이 새 제시 한 번에 뒤집히던 것(예상 102 : 100 → 결과 100 : 101) */
function faMaxBid(p){const F=S.faM&&S.faM.m&&S.faM.m[p.id];if(!F)return 0;let mx=0;for(const t of faBidTeams(p)){if(t.isUser||faGate(p,t))continue;if((!faNeedFit(t,p)&&faLoyalMul(p,t)<=1)||fgnBlock(t,p,F.ask.sal))continue;if(t.cash<F.ask.bonus+F.ask.sal*1.5+faCompMax(p,t))continue;const bg=faBigOf(p,t,F);const o=bg?{team:t.id,sal:bg.sal,yrs:F.ask.yrs,bonus:bg.bonus}:{team:t.id,sal:Math.round(F.ask.sal*1.1*wfx(t,'bidSal')/10)*10,yrs:F.ask.yrs,bonus:Math.round(F.ask.bonus*1.3/100)*100};mx=Math.max(mx,faScore(p,o));}   /* v251: 거액 제시도 */for(const b of F.bids)mx=Math.max(mx,faScore(p,b));return mx;}
function faDecideWeek(){const M=S.faM;if(!M||S.phase!=='offseason')return;
  for(const id in M.m){const p=P_(+id);const F=M.m[id];if(!p||p.teamId!=null){delete M.m[id];continue;}if(S.week<F.dec)continue;
    const opts=F.bids.slice();if(F.mine)opts.push(Object.assign({team:S.userTeamId},F.mine));
    if(!opts.length){if(S.week>=BAL.OFFSEASON_WEEKS-1){delete M.m[id];continue;}F.dec++;F.ask={...F.ask,sal:Math.round(F.ask.sal*0.88/10)*10,bonus:Math.round(F.ask.bonus*0.8/100)*100};F.ask.tot=faOfferTot(F.ask);continue;}
    opts.sort((a,b)=>faScore(p,b)-faScore(p,a));let done=false;const L0=faLoyal(p);   /* v251: 원소속 충성 — 잔류 · 떠남 소식 */
    if(F.mine&&!F.late&&opts[0]&&opts[0].team!==S.userTeamId&&opts[0].w===S.week&&S.week<BAL.OFFSEASON_WEEKS-1&&faScore(p,opts[0])>faScore(p,Object.assign({team:S.userTeamId},F.mine))){const t0=S.teams[opts[0].team];F.late={team:opts[0].team,w:S.week};F.dec=S.week+1;news(`[FA] ${p.name} · ${t0?t0.name:'다른 구단'} 새 제시 ${money(faOfferTot(opts[0]))} · 결정 한 주 미룸 · 조건 올리기 가능`,'contract');continue;}   /* v236 (R209): 결정 주에 새로 들어온 입찰이 우리보다 높으면 한 주 미룸(보지도 못하고 지던 것) — 우리가 제시한 선수만 · 한 번만 */
    for(const o of opts){if(o.team===S.userTeamId){let fx='';{const e0=budgetCheck(p,o.sal,0,o.swap!=null?swapPayCredit(userTeam(),o.swap):0);if(e0&&/연봉 예산 초과/.test(e0)){const r=wageAutoFix(p,o.sal,o.swap!=null?swapPayCredit(userTeam(),o.swap):0);if(r)fx=r;}}const e=faSignUser(p,o);if(!e){news(`[FA] ${p.name} ${L0&&L0.team===S.userTeamId?'잔류':'영입'} · ${o.yrs}년 ${money(faOfferTot(o))}${F.bids.length?` · 경쟁 ${F.bids.length}구단`:''}${fx?` · ${fx} 자동`:''}`,'contract');myResult(p.id,true,`${p.name} 영입 — 우리를 선택`,`${o.yrs}년 총액 ${money(faOfferTot(o))}${F.bids.length?` · 경쟁 ${F.bids.length}개 구단을 제침`:''}. 배치를 정하기`);done=true;break;}news(`[FA] ${josa(p.name,'이','가')} 우리 조건을 골랐지만 계약하지 못함 — ${e}`,'contract');myResult(p.id,false,`${p.name} — 우리 조건을 골랐지만 계약 실패`,e);F.mine=null;continue;}   /* v141: 계약하지 못한 우리 제시는 지움 — 전에는 남아서 매주 같은 실패가 되풀이되고 선수가 시장에 묶임 */
      const t=S.teams[o.team];if(!t||t.cash<(o.bonus||0)+faCompMax(p,t)||fgnBlock(t,p,o.sal)||capBlock(t,p.id,o.sal+Math.round((o.bonus||0)/Math.max(1,o.yrs))))continue;transferPlayer(p.id,t.id,o.bonus||0,{salary:o.sal,years:o.yrs},'FA 영입');capSetCb(p,o.bonus,o.yrs);autoLineup(t);
      const lyN=L0&&(L0.fr||L0.n>=7)&&t.league===userTeam().league&&S.teams[L0.team]?(()=>{const T0=S.teams[L0.team];if(t.id!==L0.team){const ob=opts.find(x=>x.team===L0.team);const why=o.big?' · 거액':ob&&faOfferTot(ob)>=faOfferTot(o)?(faPref(p)==='home'&&faHomeTeam(p,t)?' · 고향':faPref(p)==='win'?' · 우승 원함':''):'';return `[FA] ${p.name} · ${T0.name} ${L0.n}시즌 떠남 → ${t.name} · ${o.yrs}년 ${money(faOfferTot(o))}${why}${ob?` · 원소속 제시 ${money(faOfferTot(ob))}`:''}`;}const hi=opts.filter(x=>x.team!==t.id).sort((x,y)=>faOfferTot(y)-faOfferTot(x))[0];return `[FA] ${p.name} · ${t.name} 잔류 · ${o.yrs}년 ${money(faOfferTot(o))}${hi&&faOfferTot(hi)>faOfferTot(o)&&S.teams[hi.team]?` · ${S.teams[hi.team].name} ${money(faOfferTot(hi))} 두고 남음`:''}${L0.fr?' · 프랜차이즈':''}`;})():null;   /* v251 (R224) */
      if(lyN&&!F.mine)news(lyN,'contract');else if(F.mine){const W=faWhy(p,o,F.mine);news(`[FA] ${p.name} → ${t.name} · ${o.yrs}년 ${money(faOfferTot(o))} · 평가 ${W.sw} : 우리 ${W.sm}`,'contract');myResult(p.id,false,`${p.name} — ${t.name} 선택`,`${o.yrs}년 총액 ${money(faOfferTot(o))} (우리 ${F.mine.yrs}년 ${money(faOfferTot(F.mine))}). 선수 평가 ${W.sw} : ${W.sm} — ${W.reasons.join(' · ')}`);}
      else if(!lyN&&(t.league===userTeam().league||(S.pins||[]).includes(p.id)||p.exUser))news(`[FA] ${p.name} → ${t.name} · ${o.yrs}년 ${money(faOfferTot(o))}`,'contract');done=true;break;}
    if(done)delete M.m[id];else if(S.week>=BAL.OFFSEASON_WEEKS-1)delete M.m[id];else F.dec=S.week+1;}}

// ---------- v132 (R106): FA 보상(등급제) · 2차 드래프트 ----------
// 등급: 원 소속 구단 연봉 1~3위이면서 리그 30위 안 = A / 구단 4~10위이면서 리그 60위 안 = B / 그 밖·35세 이상 = C. 외국인은 보상 없음.
// 보상: A 보호 20명 밖 1명 + 전년 연봉 200%, 또는 300% / B 보호 25명 밖 1명 + 100%, 또는 200% / C 150%(선수 없음). 원 소속 구단이 고른다.
function faUse(p,lg){p.faUsed=p.faUsed||{};p.faUsed[lg]=svcOf(p,lg);}
function faMark(p,t){if(p&&t){p.faLg=t.league;p.faOrg=t.id;}if(p&&t&&t.league!=='KR'){faMarkLg(p,t);return;}if(!p||!t||t.league!=='KR'||isFgn(p))return;const sal=(p.contract&&p.contract.salary)||p.lastSal||0;if(!sal)return;const up=x=>x&&x.id!==p.id&&!isFgn(x)&&x.contract&&x.contract.salary>sal;const rT=1+t.roster.map(P_).filter(up).length;let rL=1;for(const k of krTeams())rL+=k.roster.map(P_).filter(up).length;
  const g=p.age>=35?'C':rT<=3&&rL<=30?'A':rT<=10&&rL<=60?'B':'C';p.faFrom={t:t.id,sal,s:S.season,g};}
function faCompOf(p){const F=p&&p.faFrom;if(!BAL.FA_COMP.on||!F||F.s!==S.season||!S.teams[F.t])return null;const R=compRule({lg:F.lg,g:F.g});if(!R||!(R.c>0))return null;return {g:F.g,lg:F.lg||'KR',from:F.t,sal:F.sal,prot:R.prot,withP:Math.round(F.sal*R.p/10)*10,cashOnly:Math.round(F.sal*R.c/10)*10};}
function faCompMax(p,t){const c=faCompOf(p);return c&&t&&t.id!==c.from&&t.league===c.lg?c.cashOnly:0;}
/* v234 (R207): FA 영입 전에 보이는 보상 — 자동 보호 명단 밖에서 원 소속 구단이 데려갈 만한 선수(compResolve 'auto'와 같은 고르기) */
function faCompPreview(p,t){t=t||userTeam();const c=faCompOf(p);if(!c||!t||c.from===t.id||t.league!==c.lg)return null;if(!c.prot)return Object.assign({q:null},c);const pr=new Set(compAutoProtect(t,c.prot,p.id));const q=t.roster.concat(t.dev||[]).map(P_).filter(x=>compElig(x,p.id)&&!pr.has(x.id)).sort((a,b)=>compKeep(b)-compKeep(a))[0]||null;return Object.assign({q},c);}
function compKeep(q){return calcValue(q)*(q.age<=24?1.15:q.age>=34?0.8:1);}
function compElig(q,exId){if(!q||q.retired||q.id===exId||isFgn(q)||q.drafted||q.dispatch)return false;const l=q.transfers&&q.transfers[q.transfers.length-1];if(l&&l.s===S.season&&(l.kind==='FA 영입'||l.kind==='보상 선수'||l.kind==='2차 드래프트'))return false;if(S.phase==='offseason'&&q.join&&q.join.s===S.season&&q.join.ph==='offseason'&&q.join.t===q.teamId)return false;return true;}   /* v236 (R209): 올겨울 들어온 선수는 어떤 길(이적료 · 트레이드 · 웨이버 · 신인)이든 보호 — 규정 문구 「올겨울 영입 선수 자동 보호」와 같게(이적료로 다시 사 온 FA가 같은 주 2차 드래프트로 돌아가던 것) */
function compAutoProtect(t,n,exId){return t.roster.concat(t.dev||[]).map(P_).filter(q=>compElig(q,exId)).sort((a,b)=>compKeep(b)-compKeep(a)).slice(0,n).map(q=>q.id);}
function compPool(c){const t=S.teams[c.to];if(!t)return [];const pr=new Set(c.prot||[]);return t.roster.concat(t.dev||[]).map(P_).filter(q=>compElig(q,c.pid)&&!pr.has(q.id)).sort((a,b)=>calcOvr(b)-calcOvr(a));}
function compQ(){return (S.compQ||[]).filter(c=>!c.done&&c.s===S.season);}
function compLog(){return S.compLog||[];}
// pick: 선수 id(선수+돈) · null(돈만) · 'auto'(원 소속 구단 판단 — 보호 밖 최고 선수가 우리 22번째 선수 이상이거나, 가치가 덜 받는 돈의 절반을 넘으면 선수)
function compResolve(c,pick){const fa=P_(c.pid);const fromT=S.teams[c.from],toT=S.teams[c.to];if(!fa||!fromT||!toT||c.done)return null;const R=compRule(c);const withP=Math.round(c.sal*R.p/10)*10,cashOnly=Math.round(c.sal*R.c/10)*10;
  let q=null;if(R.prot){const pool=compPool(c);if(pick==='auto'){const best=pool.slice().sort((a,b)=>compKeep(b)-compKeep(a))[0];const ov=fromT.roster.map(P_).filter(Boolean).map(calcOvr).sort((a,b)=>b-a);if(best&&(compKeep(best)>(cashOnly-withP)*0.5||calcOvr(best)>=(ov[Math.min(ov.length-1,21)]||99)))q=best;}else if(pick!=null)q=pool.find(x=>x.id===pick)||null;}
  const amt=q?withP:cashOnly;toT.cash-=amt;toT.fin.buys+=amt;fromT.cash+=amt;fromT.fin.sales+=amt;if(toT.isUser)budgetSpend(amt);
  if(q){const k={...(q.contract||{salary:minSal(),years:1})};removeFromTeam(toT,q);addToTeam(q,fromT,k);q.transfers.push({s:S.season,from:toT.name,to:fromT.name,fee:0,kind:'보상 선수'});if(fromT.isUser)try{actAdd(q,'sign');}catch(e){}if(!toT.isUser)autoLineup(toT);if(!fromT.isUser)autoLineup(fromT);}
  c.done=true;c.out={q:q?q.id:null,amt};S.compLog=S.compLog||[];S.compLog.unshift({s:S.season,w:S.week,pid:c.pid,g:c.g,from:c.from,to:c.to,q:q?q.id:null,amt});if(S.compLog.length>60)S.compLog.length=60;
  const txt=`[FA 보상] ${fa.name}(${c.g}등급) — ${toT.name} → ${fromT.name}: ${q?`보상 선수 ${q.name}(${q.pos}) + `:''}보상금 ${money(amt)}`;if(toT.isUser||fromT.isUser||c.g!=='C')news(txt,'contract');
  if(toT.isUser)myResult(c.pid,null,`FA 보상 — ${fa.name} (${c.g}등급)`,`${fromT.name}에 ${q?`보상 선수 ${q.name}(${q.pos}) + `:''}보상금 ${money(amt)} 지급`);
  if(fromT.isUser)myResult(q?q.id:c.pid,true,`FA 보상 — ${fa.name} (${c.g}등급)`,`${toT.name}에서 ${q?`보상 선수 ${q.name}(${q.pos}) + `:''}보상금 ${money(amt)} 받음`);return c.out;}
function faComp(p,toT){if(toT&&toT.league==='US'){qoComp(p,toT);}if(toT&&BAL.LR[toT.league]&&!isFgnIn(p,toT.league))faUse(p,toT.league);const F=p.faFrom;const info=faCompOf(p);delete p.faFrom;if(!info||!toT||toT.league!==info.lg||toT.id===info.from)return;const fromT=S.teams[info.from];
  const c={pid:p.id,from:fromT.id,to:toT.id,g:info.g,lg:info.lg,sal:info.sal,s:S.season,w:S.week,done:false};S.compQ=S.compQ||[];
  if(!info.prot||(!toT.isUser&&!fromT.isUser)){c.prot=info.prot?compAutoProtect(toT,info.prot,p.id):[];compResolve(c,'auto');return;}
  c.prot=compAutoProtect(toT,info.prot,p.id);c.kind=toT.isUser?'protect':'pick';S.compQ.push(c);if(S.compQ.length>30)S.compQ=S.compQ.slice(-30);
  if(toT.isUser)news(`[FA 보상] ${josa(p.name,'은','는')} ${info.g}등급 — 이번 주 안에 보호 선수 ${info.prot}명을 정하기 · ${josa(fromT.name,'이','가')} 그 밖에서 1명을 데려가거나 보상금만 받음`,'contract');
  else news(`[FA 보상] ${p.name}(${info.g}등급) → ${toT.name} — 이번 주 안에 보상(선수 1명 + ${money(info.withP)}, 또는 ${money(info.cashOnly)})을 고르기`,'contract');}
function compProtect(i,ids){const c=compQ()[i];const ut=userTeam();if(!c||c.kind!=='protect'||c.to!==ut.id)return {ok:false,msg:'보호 명단을 낼 FA 보상이 없음'};const n=compRule(c).prot;const ok=new Set(ut.roster.concat(ut.dev||[]).map(P_).filter(q=>compElig(q,c.pid)).map(q=>q.id));const L=[...new Set(ids)].filter(id=>ok.has(id));if(L.length>n)return {ok:false,msg:`보호 선수는 ${n}명까지`};c.prot=L;const out=compResolve(c,'auto');return {ok:true,out};}
function compPick(i,pid){const c=compQ()[i];const ut=userTeam();if(!c||c.kind!=='pick'||c.from!==ut.id)return {ok:false,msg:'고를 FA 보상이 없음'};if(pid!=null&&!compPool(c).some(q=>q.id===pid))return {ok:false,msg:'보호 명단 밖 선수만 고를 수 있음'};const out=compResolve(c,pid);return {ok:true,out};}
function rookSign(){const out=[];if(!(S.auto&&S.auto.rook))return out;for(const q of draftPending()){if(!q.drafted)continue;const k=diagnose(q).rec;const ask=q.drafted.ask;const r=draftContract(q.id,true);if(r.ok!==false){if(k){q.focus=k;q.focusBy='auto';}out.push({pid:q.id,ask});}}return out;}   /* v137 (R108): 신인 계약 맡기기 — 한 명 지명이든 남은 자동 지명이든 똑같이 */
function compTick(){for(const c of (S.compQ||[]).filter(c=>!c.done))compResolve(c,'auto');rookSign();}   /* v134: 신인 계약 맡기기 — 자동 지명으로 남은 계약도 주가 넘어갈 때 추천 훈련으로 */
// 2차 드래프트: 짝수 시즌 스토브리그 3주차. 구단마다 35명 보호 → 그 밖의 선수를 성적 역순으로 3라운드 지명. 양도금 4억/3억/2억. 한 구단에서 최대 4명까지.
function sdFee(r){return Math.round(BAL.SD.fee[Math.min(r,BAL.SD.fee.length-1)]*1e4/BAL.WON);}
function sdElig(q){return compElig(q,-1)&&q.age>=BAL.SD.minAge&&!S.pendingFA.includes(q.id)&&!q.loan;}
function sd(){return S.sdraft&&S.sdraft.s===S.season?S.sdraft:null;}
function sdOpen(){const ts=krTeams();const D={s:S.season,done:false,phase:'protect',prot:{},order:ts.slice().sort((a,b)=>(b.lastRank||5)-(a.lastRank||5)).map(t=>t.id),idx:0,picks:[],lost:{}};for(const t of ts)D.prot[t.id]=compAutoProtectSD(t);S.sdraft=D;const ut=userTeam();
  if(ut.league!=='KR'){D.phase='pick';sdRun();return;}news(`[2차 드래프트] 이번 주에 열림 — 보호 선수 ${BAL.SD.prot}명을 확인하고, 다른 구단의 보호 밖 선수를 지명 · 양도금 1라운드 ${money(sdFee(0))}.`,'contract');}
function compAutoProtectSD(t){return t.roster.concat(t.dev||[]).map(P_).filter(sdElig).sort((a,b)=>compKeep(b)-compKeep(a)).slice(0,BAL.SD.prot).map(q=>q.id);}
function sdPool(forId){const D=sd();if(!D)return [];const out=[];for(const t of krTeams()){if(t.id===forId||(D.lost[t.id]||0)>=BAL.SD.maxLost)continue;const pr=new Set(D.prot[t.id]||[]);for(const q of t.roster.concat(t.dev||[]).map(P_))if(sdElig(q)&&!pr.has(q.id))out.push(q);}return out.sort((a,b)=>calcOvr(b)-calcOvr(a));}
function sdTurn(){const D=sd();if(!D||D.done||D.phase!=='pick')return false;return D.order[D.idx%D.order.length]===S.userTeamId;}
function sdTake(t,q,r){const from=S.teams[q.teamId];const fee=sdFee(r);const k={...(q.contract||{salary:minSal(),years:1})};removeFromTeam(from,q);addToTeam(q,t,k);q.transfers.push({s:S.season,from:from.name,to:t.name,fee,kind:'2차 드래프트'});if(t.isUser){try{actAdd(q,'sign');}catch(e){}if(S.phase==='offseason'){S.wlog=S.wlog&&S.wlog.s===S.season?S.wlog:{s:S.season,in:[],out:[]};if(!S.wlog.in.includes(q.id))S.wlog.in.push(q.id);}}t.cash-=fee;t.fin.buys+=fee;from.cash+=fee;from.fin.sales+=fee;if(t.isUser)budgetSpend(fee);const D=sd();D.lost[from.id]=(D.lost[from.id]||0)+1;D.picks.push({r:r+1,team:t.id,pid:q.id,from:from.id,fee});if(!from.isUser)autoLineup(from);if(!t.isUser)autoLineup(t);
  if(t.isUser||from.isUser)news(`[2차 드래프트] ${r+1}라운드 — ${t.name}, ${from.name}의 ${q.name}(${q.pos}) 지명 · 양도금 ${money(fee)}`,'contract');if(from.isUser)myResult(q.id,null,`2차 드래프트 — ${q.name} 이적`,`${josa(t.name,'이','가')} ${r+1}라운드에 지명 · 양도금 ${money(fee)} 받음`);return fee;}
function sdAiPick(t,r){if(t.cash<sdFee(r)*2||t.roster.length>=BAL.AI_ROSTER+3)return null;const ov=t.roster.map(P_).filter(Boolean).map(calcOvr).sort((a,b)=>b-a);const bar=(ov[Math.min(ov.length-1,29)]||0);const c=sdPool(t.id).find(q=>calcOvr(q)>=bar&&q.age<=33&&!capBlock(t,q.id,(q.contract&&q.contract.salary)||0)&&(faNeedFit(t,q)||calcOvr(q)>=bar+2));return c||null;}
function sdRun(){const D=sd();if(!D||D.done)return;const n=D.order.length;const tot=n*BAL.SD.rounds;while(D.idx<tot){const t=S.teams[D.order[D.idx%n]];const r=Math.floor(D.idx/n);if(t.isUser&&D.phase==='pick'&&!D.auto)return;if(!t.isUser){const q=sdAiPick(t,r);if(q)sdTake(t,q,r);else D.picks.push({r:r+1,team:t.id,pid:null});}else D.picks.push({r:r+1,team:t.id,pid:null});D.idx++;}
  D.done=true;const got=D.picks.filter(x=>x.pid);news(`[2차 드래프트] 종료 — ${got.length}명 이적${got.length?': '+got.slice(0,6).map(x=>`${P_(x.pid).name}(${S.teams[x.from].name}→${S.teams[x.team].name})`).join(', ')+(got.length>6?' …':''):''}`,'contract');}
function sdProtectSet(ids){const D=sd();const ut=userTeam();if(!D||D.done||D.phase!=='protect')return {ok:false,msg:'보호 명단을 낼 때가 아님'};const ok=new Set(ut.roster.concat(ut.dev||[]).map(P_).filter(sdElig).map(q=>q.id));const L=[...new Set(ids)].filter(id=>ok.has(id));if(L.length>BAL.SD.prot)return {ok:false,msg:`보호 선수는 ${BAL.SD.prot}명까지`};D.prot[ut.id]=L;D.phase='pick';sdRun();return {ok:true};}
function sdPick(pid){const D=sd();const ut=userTeam();if(!sdTurn())return {ok:false,msg:'우리 지명 차례가 아님'};const r=Math.floor(D.idx/D.order.length);if(pid!=null){const q=sdPool(ut.id).find(x=>x.id===pid);if(!q)return {ok:false,msg:'지명할 수 없는 선수'};if(ut.cash<sdFee(r))return {ok:false,msg:'양도금을 낼 현금이 모자람'};{const e=budgetCheck(q,(q.contract&&q.contract.salary)||0,sdFee(r));if(e)return {ok:false,msg:e};}   /* v204: 확정 전에 막기 — 연봉 · 이적 예산 */sdTake(ut,q,r);}else D.picks.push({r:r+1,team:ut.id,pid:null});D.idx++;sdRun();return {ok:true};}
// v201: 겨울 하락 경고 — 겨울 시작(S.wu0)보다 단위 순위가 떨어졌는데 들어온 선수가 없으면(4주차부터)
function winterDrop(){const ut=userTeam();const W=S.wu0;if(!ut||!W||W.s!==S.season||S.phase!=='offseason'||S.week<4)return null;const im=unitImpact(ut,[]);if(!im)return null;
  const down=im.rows.filter(r=>W.r[r.k]!=null&&r.rb>W.r[r.k]).map(r=>({k:r.k,ko:r.ko,r0:W.r[r.k],r1:r.rb})).sort((a,b)=>(b.r1-b.r0)-(a.r1-a.r0));const ins=(S.wlog&&S.wlog.s===S.season?S.wlog.in:[]).length;
  const sum=down.reduce((a,x)=>a+x.r1-x.r0,0);const inN=(S.wlog&&S.wlog.s===S.season?S.wlog.in:[]).map(x=>P_(x.pid||x)).filter(Boolean).map(p=>`${p.name}(${p.pos})`);return down.length>=2&&sum>=3?{down,ins,sum,inN}:null;}   /* v222 (R195): 들어온 선수가 있어도 하락 합 3 이상이면 경고(2차 드래프트 하나가 경고를 끄던 것) */
// v201: 2차 드래프트 추천 — 데려오면 우리 단위 전력이 실제로 오르는 선수(teamUnits 그대로 · 양도금 · 연봉 한도 · 33세 이하)
function sdRec(){const ut=userTeam();const D=sd();if(!D||D.done||D.phase!=='pick')return [];const r=Math.floor(D.idx/D.order.length);if(ut.cash<sdFee(r))return [];const base=teamUnits(ut);
  const I=budgetInfo();const UR=unitRanks()[ut.id];const weak=Object.keys(UNIT_KO).sort((a,b)=>UR[b].rank-UR[a].rank).slice(0,2);   /* v222 (R195): 추천은 약한 단위 둘 · 연봉 여유 절반까지(6.8억으로 여유를 거의 다 쓰던 것) */
  const out=[];for(const q of sdPool(ut.id).filter(q=>q.age<=33&&!budgetCheck(q,(q.contract&&q.contract.salary)||0,sdFee(r))&&((q.contract&&q.contract.salary)||0)<=Math.max(0,I.wageLeft)*0.5).slice(0,40)){   /* v204: 우리 연봉 예산 · 이적 예산 안에서만 추천(capBlock은 우리 구단이면 늘 통과 — 평가봇 v203) */const a=teamUnits(ut,null,[q]);let g=0,best=null;for(const k of Object.keys(UNIT_KO)){const d=a[k]-base[k];if(d>0){g+=d;if(!best||d>best.d)best={k,d};}}if(g>=0.3&&weak.includes(best.k))out.push({p:q,g:r1(g),k:best.k,ko:UNIT_KO[best.k],d:r1(best.d)});}
  return out.sort((a,b)=>b.g-a.g);}
function sdAuto(){const D=sd();if(!D||D.done)return;if(D.phase==='protect'){D.prot[userTeam().id]=compAutoProtectSD(userTeam());D.phase='pick';}D.auto=true;sdRun();}   /* v236: 맡김 · 마감 넘김 보호 명단 = 그 순간 다시 추천(3주차 시작 때 계산한 명단이 그 뒤 영입을 빠뜨리던 것) */
function sdAutoProt(){return compAutoProtectSD(userTeam());}
function sdWeek(){if(!BAL.SD.on)return;const D=sd();if(D&&!D.done){sdAuto();return;}if(!D&&S.week+1===BAL.SD.week&&S.season%2===1)sdOpen();   /* 첫 스토브리그(1시즌 뒤)부터 2년에 한 번 */}

// ---------- v136: 올스타 브레이크 — 시즌을 전반기 · 후반기로 ----------
// 올스타전 날(시즌 55%) 끝에 전반기 기록을 떼어 두고(구단 승패·득실·순위, 우리 선수 시즌 누계), 모든 구단 선수 피로를 BAL.HALF.rest만큼 회복.
const ARRIVE={'FA 영입':1,'트레이드':1,'보상 선수':1,'2차 드래프트':1,'영입':1,'이적':1,'임대':1,'외국인 영입':1};
function arrivedThisYear(p){const ut=userTeam();const L=(p.transfers||[]).filter(x=>x.s===S.season&&x.to===ut.name);return L.length?L[L.length-1]:null;}
function halfStat(p){const c=p.cur||{};return isPitcher(p)?{o:c.pOuts||0,er:c.pER||0,so:c.pSO||0,w:c.pW||0,l:c.pL||0,sv:c.pSV||0,g:c.pG||0}:{pa:c.pa||0,ab:c.ab||0,h:c.h||0,hr:c.hr||0,rbi:c.rbi||0,bb:c.bb||0,d2:c.d2||0,d3:c.d3||0,hbp:c.hbp||0,sf:c.sf||0};}
function halfBreak(){const ut=userTeam();const T={};for(const t of liveTeams())T[t.id]={w:t.rec.w,l:t.rec.l,rs:t.rec.rs||0,ra:t.rec.ra||0,rk:rankOf(t)};
  const P={};for(const id of ut.roster.concat(ut.dev||[])){const q=P_(id);if(q)P[id]=halfStat(q);}
  let t0=0,t1=0;for(const t of liveTeams())for(const id of t.roster){const q=P_(id);if(!q)continue;const f=q.fatigue||0;if(t===ut&&f>=40)t0++;q.fatigue=Math.max(0,f-BAL.HALF.rest);if(t===ut&&q.fatigue>=40)t1++;}
  S.half={s:S.season,d:S.day,T,P,tired:t0?[t0,t1]:null,seen:false};
  try{awakenHalf();}catch(e){}
  news(`[올스타 브레이크] 전반기 종료 — ${ut.name} ${ut.rec.w}승 ${ut.rec.l}패 · ${rankOf(ut)}위 · 모든 구단이 올스타 휴식으로 피로를 품`,'sys');}
function halfOf(t){const H=S.half;if(!H||H.s!==S.season||!H.T[t.id])return null;const a=H.T[t.id];return {first:{w:a.w,l:a.l,rs:a.rs,ra:a.ra,rk:a.rk},second:{w:t.rec.w-a.w,l:t.rec.l-a.l,rs:(t.rec.rs||0)-a.rs,ra:(t.rec.ra||0)-a.ra}};}
// 선수 기록 나누기: which = 'first'|'second'. 스냅숏이 없으면 null
function halfLine(p,which){const H=S.half;if(!H||H.s!==S.season)return null;const b=H.P[p.id]||(isPitcher(p)?{o:0,er:0,so:0,w:0,l:0,sv:0,g:0}:{pa:0,ab:0,h:0,hr:0,rbi:0,bb:0,d2:0,d3:0,hbp:0,sf:0});if(which==='first')return b;const c=halfStat(p);const o={};for(const k of Object.keys(c))o[k]=c[k]-(b[k]||0);return o;}
function halfSeen(){if(S.half)S.half.seen=true;}

// ---------- v135: 맡기기(스태프 위임) · 진행 전 필수 할 일 ----------
// S.auto[k]가 켜진 일은 코치진이 처리하고 결과만 소식으로 남긴다. 꺼진 일이 「이번 주 마감」이면 다음 주로 넘어가지 않는다(그 화면으로 보냄).
const AUTO_KEYS={draft:'드래프트 지명',rook:'신인 계약',coach:'코치 재계약',disp:'겨울리그 파견',comp:'FA 보상',sd:'2차 드래프트'};
function autoOn(k){return !!(S.auto&&S.auto[k]);}
function expCoaches(){const ut=userTeam();return (ut.staff||[]).filter(c=>c.years<=0&&c.age<67);}
function autoRun(){const ut=userTeam();const out=[];if(!ut)return out;
  if(autoOn('draft')&&S.phase==='offseason'){let g=0;while(draftTurn()&&g++<12){const r=draftAutoOne();if(r&&r.pid)out.push(`드래프트 ${P_(r.pid).name} 지명`);else break;}}
  if(autoOn('rook')){for(const q of draftPending()){const k=diagnose(q).rec;const r=draftContract(q.id,true);if(r.ok!==false){if(k){q.focus=k;q.focusBy='auto';}out.push(`신인 ${q.name} 계약`);}}}
  if(autoOn('coach')&&S.phase==='offseason'){for(const c of expCoaches()){if(c.rating>=BAL.AUTO.coachKeep){const e=renewCoach(c.id,2);if(!e)out.push(`${c.name} 코치 재계약`);}else if(!c.letGo){c.letGo=true;news(`${c.name} 코치(평가 ${c.rating})와는 재계약하지 않기로 함 — 3주차에 떠남`,'contract');out.push(`${c.name} 코치 보냄`);}}}
  if(autoOn('disp'))out.push(...dispByRule());
  if(autoOn('comp')&&(S.compQ||[]).some(c=>!c.done)){const n=(S.compQ||[]).filter(c=>!c.done).length;compTick();out.push(`FA 보상 ${n}건 처리`);}
  if(autoOn('sd')){const D=sd();if(D&&!D.done){sdAuto();out.push('2차 드래프트 처리');}}
  return out;}
// 넘어가면 놓치는 일 — 맡기지 않았고 이번 주가 마감인 것만. ack = 「이번엔 넘기기」를 누른 주
function mustItems(toSeason){const ut=userTeam();const out=[];if(!ut||S.phase!=='offseason'||!S.auto)return out;   /* S.auto가 없는 게임(검사용 SL.newGame)은 예전처럼 막지 않음 — 화면에서 만든 새 게임·이어 하기는 S.auto가 있음 */const ak=S.season*100+S.week;const ack=k=>S.mustAck&&S.mustAck[k]===ak;
  if(!autoOn('draft')&&draftTurn()&&!ack('draft'))out.push({k:'draft',t:'드래프트 — 우리 지명 차례',d:'넘기면 코치진 지명'});
  if(!autoOn('comp')&&(S.compQ||[]).some(c=>!c.done&&(c.to===ut.id||c.from===ut.id))&&!ack('comp'))out.push({k:'comp',t:'FA 보상 — 이번 주 마감',d:'넘기면 코치진 판단(자동 추천 보호 명단 · 가치 큰 쪽)'});
  {const D=sd();if(!autoOn('sd')&&D&&!D.done&&(D.phase==='protect'||sdTurn())&&!ack('sd'))out.push({k:'sd',t:`2차 드래프트 — ${D.phase==='protect'?'보호 명단':'우리 지명 차례'}`,d:'넘기면 자동 추천 보호 명단 · 지명 안 함'});}
  if(!autoOn('coach')&&(toSeason||S.week>=2)&&expCoaches().some(c=>!c.letGo)&&!ack('coach'))out.push({k:'coach',t:`코치 재계약 ${expCoaches().filter(c=>!c.letGo).length}명 — 이번 주 마감`,d:'넘기면 계약이 끝난 코치는 떠남'});
  if(!autoOn('disp')&&S.dispatch&&S.dispatch.phase==='open'&&S.dispatch.reqs.length&&(toSeason||S.week>=2)&&!ack('disp'))out.push({k:'disp',t:`겨울리그 파견 요청 ${S.dispatch.reqs.length}건 — 이번 주 마감`,d:'넘기면 모두 거절함'});
  if(!autoOn('rook')&&toSeason&&draftPending().length&&!ack('rook'))out.push({k:'rook',t:`신인 계약 ${draftPending().length}명 — 개막 전 마감`,d:'넘기면 계약하지 않은 신인은 대학에 감'});
  return out;}
function mustAck(k){S.mustAck=S.mustAck||{};S.mustAck[k]=S.season*100+S.week;if(k==='disp'&&S.dispatch)for(const r of S.dispatch.reqs.slice())declineDispatch(r.pid);if(k==='coach')for(const c of expCoaches())c.letGo=true;if(k==='comp')compTick();if(k==='sd')sdAuto();}
function dispByRule(){const ut=userTeam();const out=[];if(!ut||!S.dispatch||S.dispatch.phase!=='open')return out;for(const r of S.dispatch.reqs.slice()){const q=P_(r.pid);if(q&&q.age<=BAL.AUTO.dispAge&&!ut.lineup.includes(q.id)&&!ut.rotation.includes(q.id)){const e=dispatchPlayer(r.pid,r.team);if(!e){if(q.dispatch)q.dispatch.auto=1;out.push(`${q.name} 겨울리그 파견`);continue;}}declineDispatch(r.pid);}return out;}   /* v200 (R172): 맡김 규칙 그대로 한 번 — 묶음 창 「기준대로 처리」도 같은 함수 */
/* v271 (R245): 맡김 · 「기준대로 처리」를 누르면 바로 나갈 파견비 — 단추에 미리 적음(5억이 말없이 나가던 것) */
function dispRuleFee(){const ut=userTeam();if(!ut||!S.dispatch||S.dispatch.phase!=='open')return 0;let c=0,n=S.dispatch.list.length;for(const r of S.dispatch.reqs){const q=P_(r.pid),t=S.teams[r.team];if(q&&t&&n<BAL.DISPATCH.max&&q.age<=BAL.AUTO.dispAge&&!ut.lineup.includes(q.id)&&!ut.rotation.includes(q.id)){c+=dispatchFee(t);n++;}}return c;}
function setAuto(k,on){S.auto=S.auto||{};S.auto[k]=!!on;return autoRun();}

// ---------- v68: 진행 보호 · 결과 설명 · 비용 미리 보기 ----------
// 우리가 직접 협상한 일의 결과 — 감독실 우편함 맨 위에 고정 (FM: 중요한 회신은 받은편지함 맨 위)
function myResult(pid,ok,title,detail){S.myRes=(S.myRes||[]).filter(x=>!(x.pid===pid&&x.c===S.clock));S.myRes.unshift({pid,ok:ok==null?null:!!ok,title,detail,c:S.clock,s:S.season,w:S.week,seen:false});if(S.myRes.length>10)S.myRes.length=10;}
function myResSeen(){for(const x of (S.myRes||[]))x.seen=true;}
// 선수가 FA 제안을 비교하는 기준 (faScore)과 같은 계산으로 이유를 설명한다
function faWhy(p,o,mine){const sw=faScore(p,o),sm=faScore(p,mine);const t=S.teams[o.team];const r=[];const tw=faOfferTot(o),tm=faOfferTot(mine);{const L=faLoyal(p,true);if(L&&L.team===o.team)r.push(`원소속 충성 +${Math.round(L.f*100)}%`);else if(L&&L.team===S.userTeamId)r.push(`우리 = 원소속 · 충성 +${Math.round(L.f*100)}%로도 못 넘음`);if(o.big)r.push('거액 제시');}   /* v251 */
  r.push(tw>=tm?`총액 ${money(tw)} vs 우리 ${money(tm)}`:`총액은 우리가 높았음 (${money(tm)} vs ${money(tw)})`);
  if(o.sal!==mine.sal)r.push(`연봉 ${money(o.sal)} vs 우리 ${money(mine.sal)}${o.sal>mine.sal?' — 선수는 해마다 받는 연봉을 총액보다 더 무겁게 봄(연봉×0.6 가산)':''}`);
  if((o.bonus||0)!==(mine.bonus||0))r.push(`계약금 ${money(o.bonus||0)} vs 우리 ${money(mine.bonus||0)}`);
  if(o.promise&&!mine.promise)r.push(`${t?t.name:'상대'} 주전 약속 (+4%)`);if(mine.promise&&!o.promise)r.push('우리 주전 약속 (+4%)');
  if(t&&p.homecoming===t.id)r.push('친정 팀 (+10%)');if(t&&t.lastRank&&t.lastRank<=3)r.push(`${t.name} 지난 시즌 ${t.lastRank}위 — 우승 전력 (+3%)`);
  const ut=userTeam();if(ut.lastRank&&ut.lastRank<=3)r.push(`우리 지난 시즌 ${ut.lastRank}위 (+3%)`);
  {const k=faPref(p);if(k==='win'){const mt=faWinMul(t),mu=faWinMul(ut);if(mt!==mu)r.push(`우승 원함 · ${t?t.name:'상대'} ${t&&t.lastRank?t.lastRank+'위':''} ${Math.round((mt-1)*100)>=0?'+':''}${Math.round((mt-1)*100)}% · 우리 ${ut.lastRank?ut.lastRank+'위':''} ${Math.round((mu-1)*100)>=0?'+':''}${Math.round((mu-1)*100)}%`);}
   else if(k==='home'){if(faHomeTeam(p,t))r.push(`고향 ${faHome(p)} 구단 (+12%)`);if(faHomeTeam(p,ut))r.push(`우리 = 고향 ${faHome(p)} (+12%)`);}
   else r.push('조건 우선 · 돈만 봄');}
  return {sw:Math.round(sw/sm*100),sm:100,reasons:r};}
// 지금 우리 제시가 몇 등인지 · 개인 요구를 채웠는지 (OOTP의 Ask for response)
function faStanding(pid){const p=P_(pid);const F=faM(pid);if(!p||!F)return null;const ut=userTeam();const mine=F.mine;const opts=F.bids.map(b=>({o:b,sc:faScore(p,b)}));if(mine)opts.push({o:Object.assign({team:ut.id},mine),sc:faScore(p,Object.assign({team:ut.id},mine)),me:true});opts.sort((a,b)=>b.sc-a.sc);
  const rank=mine?opts.findIndex(x=>x.me)+1:0;const best=opts.find(x=>!x.me)||null;const askOk=mine?(mine.sal>=F.ask.sal*0.85&&faOfferTot(mine)>=F.ask.tot*0.93):false;
  return {rank,n:opts.length,dec:F.dec,ask:F.ask,mine,askOk,best:best?{team:best.o.team,tot:faOfferTot(best.o),sal:best.o.sal,yrs:best.o.yrs,score:mine?Math.round(best.sc/opts.find(x=>x.me).sc*100):null}:null,lead:rank===1};}
// 핵심 선수 판정: 주전·로테이션·마무리·핵심 유망주·팀 상위 가치
function keyReason(p){const ut=userTeam();if(!p)return null;if(ut.lineup.includes(p.id))return `주전 ${POS_KO[ut.pos[p.id]]||p.pos}`;if(ut.rotation.includes(p.id))return `${ut.rotation.indexOf(p.id)+1}선발`;if(ut.closer===p.id)return '마무리';
  if(p.age<=24&&p.scout&&p.scout.est>=BAL.LEVEL_OVR.KR1+4)return '핵심 유망주';const vals=ut.roster.map(P_).filter(Boolean).map(calcValue).sort((a,b)=>b-a);if(calcValue(p)>=(vals[7]||Infinity))return '팀 상위 가치';return null;}
// 다음 진행(주 넘김·개막)이 만드는 큰 손해 — 이때만 진행 전에 확인한다 (FM: Must Respond)
function advancePreview(toSeason){const ut=userTeam();const out={loss:[],auto:[]};if(S.phase!=='offseason')return out;const W=S.week;
  const pf=S.pendingFA.map(P_).filter(p=>p&&p.teamId===ut.id);
  if(pf.length&&(toSeason||W>=2)){const list=pf.map(p=>({p,key:keyReason(p),dem:renewDemandOf(p),grudge:!!p.grudge})).sort((a,b)=>(b.key?1:0)-(a.key?1:0)||calcValue(b.p)-calcValue(a.p));out.loss.push({kind:'fa',n:list.length,keyN:list.filter(x=>x.key).length,list,text:`재계약하지 않은 ${list.length}명이 FA로 떠남`});}
  if(toSeason){const pd=draftPending();if(pd.length)out.loss.push({kind:'draft',n:pd.length,keyN:pd.filter(p=>p.drafted.round<=2).length,list:pd.map(p=>({p,key:`${p.drafted.round}라운드`,dem:p.drafted.ask})),text:`계약하지 않은 지명 신인 ${pd.length}명이 대학에 진학함`});}
  if(S.faM)for(const id in S.faM.m){const F=S.faM.m[id];const p=P_(+id);if(p&&F.mine&&F.dec<=W)out.auto.push(`${p.name} FA 결정 발표 (우리 제시 ${F.mine.yrs}년 ${money(faOfferTot(F.mine))})`);}
  if(S.draft&&!S.draft.done&&draftTurn())out.auto.push('우리 신인 지명 차례는 자동 지명');
  if((S.jobOffers||[]).length&&W>=2)out.auto.push(`받은 감독 제의 ${S.jobOffers.length}건 만료`);
  return out;}
// 계약 만료 선수와 지금 결별 (재계약 명단에서 「결별」)
function releaseExpiring(ids){const ut=userTeam();const out=[];for(const pid of ids){const p=P_(pid);if(!p||p.teamId!==ut.id||!S.pendingFA.includes(pid))continue;removeFromTeam(ut,p);S.fa.push(pid);S.pendingFA=S.pendingFA.filter(x=>x!==pid);faMark(p,ut);p.transfers.push({s:S.season,from:ut.name,to:'FA',fee:0,kind:'계약 만료 (결별)'});if(faIsMajor(p)&&S.faM)faMarketAdd(p,S.week);out.push(p.name);}
  if(out.length){news(`[계약] 결별 — ${out.join(', ')} (FA 시장으로)`,'contract');fixLineup(ut);}return out;}
// 외국인 영입 비용: 목록·보고서·협상이 모두 같은 숫자를 쓴다
function fgnCost(p){const ut=userTeam();const t=p.teamId!=null?S.teams[p.teamId]:null;const st=fgnStatus(ut);const fgnNew=isFgn(p)&&!(p.hist||[]).some(h=>String(h.lg||'').startsWith('KR'));const ng=(S.market.negs||[]).find(n=>n.pid===p.id);const asia=fgnNew&&ASIA_NAT.includes(p.nat)&&st.quotaFree&&(!st.genFree||!!(ng&&ng.asia));
  const base=fgnSalary(p,asia);const cur=p.contract&&fgnNew?Math.min(BAL.FGN.genMax,Math.round(p.contract.salary*1.3/10)*10):0;const sal=fgnNew?Math.max(base,cur):playerDemand(p,ut);
  const pr=t?postRule(p,t):null;const fee=pr&&pr.ok?postFee(sal*3):t&&t.league!=='KR'&&!t.isUser?osAsk(p,t):0;const why=pr&&pr.ok?'해외 진출 이적료 = 3년 계약 총액 기준 20% · 17.5% · 15%':fgnNew&&cur>base?`현 소속 연봉 ${money(p.contract.salary)}의 1.3배 (해외 선수는 지금 받는 돈보다 많이 원함)`:asia?'아시아쿼터 상한 안':'능력 기준 시세';
  const block=pr&&!pr.ok?pr.why:ut.league==='KR'?fgnBlock(ut,p,sal):null;const kn=knOf(p);
  return {sal,fee,first:sal+fee,why,asia,block,sure:kn>=60,kn,focusCost:scRegOf(p)?Math.round(SC_REG[scRegOf(p)].cost*0.8)*2:0,focusWeeks:2,full:kn>=100};}
// v137 (R108): 외국인 자리별 — 일반 1~3 · 아시아. 후보는 그 자리 조건(아시아 가능 · 연봉 · 이적료)으로 미리 계산
function fgnSlots(t){t=t||userTeam();const st=fgnStatus(t);const sal=p=>p.contract?p.contract.salary:0;const gen=st.gen.slice().sort((a,b)=>sal(b)-sal(a));const R=[];for(let i=0;i<BAL.FGN.max;i++)R.push({k:'gen',i,p:gen[i]||null});R.push({k:'asia',i:0,p:st.quota||null});for(const x of gen.slice(BAL.FGN.max))R.push({k:'gen',i:R.length,p:x,over:true});return R;}
function fgnSlotCost(p,slot){const ut=userTeam();const t=p.teamId!=null?S.teams[p.teamId]:null;const fgnNew=isFgn(p)&&!(p.hist||[]).some(h=>String(h.lg||'').startsWith('KR'));
  const cur=p.contract&&fgnNew&&t&&t.league!=='KR'?Math.min(BAL.FGN.genMax,Math.round(p.contract.salary*1.3/10)*10):0;const dem=fgnNew?0:playerDemand(p,ut);
  const aSal=fgnNew?Math.max(fgnSalary(p,true),cur):dem;const asia=ASIA_NAT.includes(p.nat)&&aSal<=BAL.FGN.asiaCap;const sal=slot==='asia'?aSal:(fgnNew?Math.max(fgnSalary(p,false),cur):dem);
  const fee=t&&t.league!=='KR'&&!t.isUser?osAsk(p,t):0;return {sal,fee,first:sal+fee,asia,aSal};}
function fgnCands(slot,side){const pool=[];const seen=new Set();const un=userTeam().name;const add=p=>{if(p&&!seen.has(p.id)&&!p.retired&&isFgn(p)&&!p.loan&&!p.drafted){const l=(p.transfers||[])[p.transfers.length-1];if(l&&l.s===S.season&&l.from===un&&l.kind==='방출')return;seen.add(p.id);pool.push(p);}};   /* 방금 내보낸 선수는 후보에서 뺌 */
  for(const id of S.fa||[])add(P_(id));for(const t of overseasTeams()){if(t.isUser)continue;for(const id of t.roster){const p=P_(id);if(p&&!osWill(p,t).no)add(p);}}
  return pool.filter(p=>!side||(side==='P')===isPitcher(p)).map(p=>Object.assign({p},fgnSlotCost(p,slot))).filter(x=>slot!=='asia'||x.asia);}
// ======================= v69 (R053): EA 프로야구 2011 비교 반영 (구조만 참고, 문구·그림은 우리 것) =======================
// 협상 규칙을 미리 보여 준다 — tableOffer0과 같은 계산 (선수 단계는 난수가 없어 결과가 그대로 맞는다)
/* v153 (R124): 선수가 실제로 받아들이는 연봉 — 기간(1년 +8% · 3년 이상 −5%) · 분위기 · 주전 약속까지 넣은 값. 협상 계산 · 미리 보기 · 화면의 「선수 요구」가 같은 함수 */
function negDem(neg,years,promise){const d=neg.demand*(years>=3?0.95:years===1&&!neg.fgn1?1.08:1)*(neg.mood<35?1.08:neg.mood>=75?0.96:1)*(promise&&neg.wantPromise?0.92:1);return Math.round(d/10)*10;}
function negAsk(pid,o){const neg=S.market.negs.find(n=>n.pid===pid);const p=P_(pid);if(!neg||!p||neg.stage!=='player')return null;o=o||{};
  if(neg.major&&S.phase==='offseason'&&faM(pid)){const F=faM(pid);const k=neg.mood<35?1.06:neg.mood>=75?0.97:1;const sal=k>1?Math.ceil((F.ask.tot*k-(F.ask.bonus||0))/F.ask.yrs/10)*10:F.ask.sal;return {sal,yrs:F.ask.yrs,bonus:F.ask.bonus,major:true,comp:!!faBest(p)};}
  const yrs=clamp(Math.round(+o.years||neg.yrsAsk||(neg.fgn1?1:neg.mode==='renew'?renewYears(p):p.age>=32?1:2)),1,4);return {sal:negDem(neg,yrs,!!o.promise),yrs,bonus:neg.bonusAsk||0,major:false,comp:false};}
function negPreview(pid,offer){const neg=S.market.negs.find(n=>n.pid===pid);const p=P_(pid);if(!neg||!p||neg.stage!=='player')return null;const ut=userTeam();
  const salary=Math.round(+offer.salary||0),years=clamp(Math.round(+offer.years||1),1,4),bonus=Math.max(0,Math.round(+offer.bonus||0)),promise=!!offer.promise;
  const out={left:Math.max(0,neg.maxRounds-neg.rounds),tables:tableLeft(neg),mood:neg.mood,major:false};
  if(neg.major&&S.phase==='offseason'&&faM(pid)){const F=faM(pid);out.major=true;out.dec=F.dec;const mine={team:ut.id,sal:salary,yrs:years,bonus,promise};const tot=faOfferTot(mine);const askTot=F.ask.tot*(neg.mood<35?1.06:neg.mood>=75?0.97:1);const best=faBest(p);const ms=faScore(p,mine),bs=best?faScore(p,best):0;
    if(salary>=F.ask.sal*0.9&&tot>=askTot&&(!best||ms>=bs*1.08))out.zone='sure';else if(tot>=askTot*0.93&&salary>=F.ask.sal*0.85&&(!best||ms>=bs*0.96))out.zone='wait';else{out.zone=tot>=askTot*0.85?'close':'low';out.dMood=tot>=askTot*0.85?-5:-15;out.comp=!!best&&tot>=askTot*0.93&&salary>=F.ask.sal*0.85&&ms<bs*0.96;}}
  else{const CV=neg.fgn1?{raiseEq:0,buyF:0}:clauseVal(p,{salary,years,raise:offer.raise,buy:offer.buy});const eff=(salary+(years?bonus/years*0.8:0)+CV.raiseEq)*(1+(CV.buyF||0));const dem=negDem(neg,years,promise);
    if(eff>=dem)out.zone='sure';else if(eff>=dem*0.85){out.zone='close';out.dMood=-4;}else{out.zone='low';out.dMood=-18;}}
  if(out.dMood){out.mood1=clamp(neg.mood+out.dMood,0,100);out.leave=out.mood1<20;out.walk=out.leave&&!out.major;out.close=out.leave||out.left<=1;out.up8=!out.major&&neg.mood>=35&&out.mood1<35;}
  return out;}
// 비용을 둘로: 계약 때 바로 나가는 돈(이적 예산) · 해마다 나가는 연봉(연봉 예산). 총보장액과 첫해 지급액
function negCost(pid,offer){const neg=S.market.negs.find(n=>n.pid===pid);const p=P_(pid);if(!neg||!p)return null;const salary=Math.round(+offer.salary||0),years=clamp(Math.round(+offer.years||1),1,4),bonus=Math.max(0,Math.round(+offer.bonus||0));
  const major=!!(neg.major&&S.phase==='offseason'&&faM(pid));const signFee=!major&&neg.mode==='sign'?Math.round(calcValue(p)*0.1):0;const fee=neg.mode==='renew'?0:(neg.fee||0);const now=fee+bonus+signFee;
  const off=S.phase==='offseason';const frac=off?1:clamp((BAL.SEASON_GAMES-(S.day-1))/BAL.SEASON_GAMES,0,1);const thisYr=Math.round(salary*frac/10)*10;
  return {salary,years,bonus,fee,signFee,now,total:salary*years+bonus+signFee,year1:now+thisYr,thisYr,off,season:off?S.season+1:S.season};}
// 확정 직전 재검사: 예산·현금·정원·외국인 자리. 문제마다 「정리해 줄까요?」 방법을 붙인다
/* v242 (R215): 상한 때문에 계약이 안 되는 신규 외국인(아시아쿼터 자리 연봉 상한 < 요구) — 보강 후보 · 트레이드 후보에서 뺌(「트레이드 후보 → 영입 제안 → 요구가 상한 넘음」 되돌이) */
function signCapBlock(p){const ut=userTeam();if(!ut||ut.league!=='KR'||!p||!isFgn(p)||(p.hist||[]).some(h=>String(h.lg||'').startsWith('KR')))return null;const st0=fgnStatus(ut);const asiaQ=ASIA_NAT.includes(p.nat)&&st0.quotaFree&&!st0.genFree;const dem=Math.max(fgnSalary(p,asiaQ),p.contract?Math.min(BAL.FGN.genMax,Math.round(p.contract.salary*1.3/10)*10):0);if(asiaQ&&dem>BAL.FGN.asiaCap)return '아시아쿼터 상한';if(dem>BAL.FGN.genMax)return '신규 외국인 상한';return null;}
/* v242 (R215): 예산 검사는 모든 리그(구단주 예산 = 모든 리그 · v159) — 일본 · 대만 · 미국 구단은 「제안하기」가 노랑인데 보내면 「연봉 예산 초과」로 세 번 되풀이하던 것 */
function preCheck(pid,offer){const p=P_(pid);const ut=userTeam();const neg=S.market.negs.find(n=>n.pid===pid);if(!p||!neg)return [];const c=negCost(pid,offer);const out=[];
  if(neg.mode!=='renew'&&neg.stage==='player'&&p.teamId!==ut.id&&ut.roster.length>=BAL.MAX_ROSTER)out.push({k:'roster',msg:`선수단이 가득 참 (${ut.roster.length}/${BAL.MAX_ROSTER}명) — 한 명을 육성군으로 내리거나 내보내야 함`});
  if(neg.stage==='player'&&neg.mode!=='renew'){const fb=fgnBlock(ut,p,c.salary,neg.swapId!=null?neg.swapId:undefined);if(fb)out.push({k:'fgn',msg:fb});}
  if(neg.stage==='player'&&neg.fgn1&&neg.asiaQ&&c.salary>BAL.FGN.asiaCap)out.push({k:'fcap',asia:1,msg:`아시아쿼터 자리는 연봉 ${money(BAL.FGN.asiaCap)} 이하만 됨`,room:BAL.FGN.asiaCap});   /* v242 (R215): 확정 전에 — 「계약 확정」 → 「아시아쿼터 자리는 연봉 2.8억 이하」 되풀이(평가봇 저장 3겨울) */
  if(neg.stage==='player'&&neg.fgn1&&(c.salary+(c.bonus||0))>BAL.FGN.genMax)out.push({k:'fcap',msg:`신규 외국인 계약 상한 ${money(BAL.FGN.genMax)} (연봉+계약금)을 넘음`,room:Math.max(0,BAL.FGN.genMax-(c.bonus||0))});
  if(budgetInfo(pid)){const I=budgetInfo(pid);const counted=(p.teamId===ut.id&&!(S.phase==='offseason'&&S.pendingFA.includes(p.id))&&p.contract?p.contract.salary:0)+(neg.mode!=='renew'&&neg.stage==='player'&&neg.swapId!=null?swapPayCredit(ut,neg.swapId):0);const room=I.wageLeft+counted;
    /* v198 (R170): 이적료 단계(연봉 칸 0)에서도 선수 요구 연봉으로 검사 — 「연봉 0원 / 여유 0원」 ✗. 한도를 이미 넘었으면 넘은 액수 · 줄여야 할 액수, 예산 돌리기가 몇 번 필요한지(부족하면 0) */
    const club=!c.salary&&neg.mode!=='renew'&&neg.stage!=='player';const sal=c.salary||(club?(neg.demand||0):0);   /* 이적료 단계는 예전처럼 「이미 한도를 넘었을 때」만 막음 — 요구 연봉은 개인 협상에서 다시 검사 */
    if(club?room<0:sal>room){const need=sal-room;const U=bsUnit();const left=Math.max(0,3-(budget().shift||0));const spare=Math.max(0,I.xferLeft-(c.now||neg.ask||0));const nNeed=Math.ceil(need/U.w);const shift=nNeed<=Math.min(left,Math.floor(spare/U.x))?nNeed:0;const cashN=shift?0:budgetCashN(need);   /* v203 (R175): 돌리기로 안 되면 구단주 승인(현금)으로 */
      out.push({k:'wage',msg:room<0?`연봉 여유 −${money(-room)} · 예상 연봉 ${money(sal)} → ${money(need)} 줄여야`:`연봉 여유 부족 · 연봉 ${money(sal)} / 여유 ${money(room)}`,room:Math.max(0,room),need,sal,over:room<0?-room:0,shift,cash:cashN,hard:!shift&&!cashN});}
    if(c.now>0&&c.now>I.xferLeft)out.push({k:'xfer',msg:`이적 예산 초과 — 바로 지출 ${money(c.now)} / 남은 이적 예산 ${money(Math.max(0,I.xferLeft))}`,room:Math.max(0,I.xferLeft-c.fee-c.signFee)});}
  {const sw=neg.stage==='player'?swapOk(ut,neg.swapId):null;const ex=(sw?swapSev(sw):0)+(neg.major&&S.phase==='offseason'&&faM(pid)?faCompMax(p,ut):0);
  if(neg.mode!=='renew'&&c.now+ex>ut.cash)out.push({k:'cash',msg:`구단 자금 부족 — 바로 지출 ${money(c.now+ex)}${ex?'(위약금 · 보상금 포함)':''} / 보유 ${money(ut.cash)}`,room:Math.max(0,ut.cash-c.fee-c.signFee-ex)});}
  return out;}
// 겨울 단계: 단계가 바뀌는 주에 한 장 안내 (EA2011의 단계 진입 화면 구조)
function stageInfo(){if(S.phase!=='offseason')return null;const W=BAL.OFFSEASON_WEEKS;const w=S.week;const ut=userTeam();const st=fgnStatus(ut);const fgnN=st.genFree+(st.quotaFree?1:0);const pf=S.pendingFA.length;const pd=draftPending().length;
  let k=null,title='',todo=[],due='';
  if(w===1){k='w1';title='스토브리그 시작';due='재계약 마감: 2주차 끝';todo=[pf?`재계약 명단 정리 — 만료 ${pf}명 (유지·협상·결별)`:'재계약할 만료 선수 없음','신인 지명 — 우리 차례가 오면 지명 (넘기면 자동 지명)','주요 FA 영입 경쟁 시작 — 선수는 정해진 주 끝에 가장 좋은 조건을 고름'];}
  else if(w===2){k='w2';title='재계약 마감 주';due='이번 주 끝';todo=[pf?`재계약하지 않은 ${pf}명은 이번 주 끝에 FA로 떠남`:'재계약 정리 끝',(S.jobOffers||[]).length?`받은 감독 제의 ${S.jobOffers.length}건 이번 주 만료`:'해외 구단도 이번 주부터 영입에 나섬',fgnN?`외국인 빈자리 ${fgnN} — 관찰부터 시작하면 협상이 쉬움`:'외국인 정원 참'];}
  else if(w===3){k='w3';title='FA 결정 · 외국인 영입';due=`개막까지 ${W-w+1}주`;todo=['주요 FA 결정 발표가 이어짐 — 이적 → 진행 중에서 우리 순위 확인',fgnN?`외국인 빈자리 ${fgnN} — 관찰 → 협상 → 계약`:'외국인 정원 참 — 교체하려면 판매·방출','트레이드는 겨울 내내 열림 (상대가 원하는 자리를 보고 제안)'];}
  else if(w===W){k='wL';title='겨울 마지막 주';due='다음 진행 = 개막 준비';todo=[pd?`지명 신인 ${pd}명 계약 — 개막까지 안 하면 대학 진학`:'지명 신인 계약 끝',fgnN?`외국인 빈자리 ${fgnN}`:'외국인 정원 참','1군 엔트리·라인업 점검'];}
  if(!k)return null;const key=`${S.season}:${k}`;return {k,key,title,todo,due,week:w,seen:!!(S.stageSeen&&S.stageSeen[key])};}
function stageSeen(key){S.stageSeen=S.stageSeen||{};S.stageSeen[key]=true;for(const x of Object.keys(S.stageSeen))if(!x.startsWith(S.season+':'))delete S.stageSeen[x];}
// 재계약 요구 이유: 올해 능력 변화 → 능력 시세 vs 지금 연봉 +5% 중 큰 값 → 사정(나이·서운함·작은 구단의 스타)
function renewWhy(p){const ut=userTeam();const cur=p.contract?p.contract.salary:0;const mk=salaryFor(p);const r=report(p);const mods=[];
  if(calcOvr(p)>=68&&presOf(ut)<22&&p.age<=29)mods.push('스타 선수 · 인기 낮은 구단 +25%');if(p.age>=33)mods.push('33세 이상 −15%');if(p.grudge)mods.push('서운함 +15%');if(isFr(p,ut))mods.push('프랜차이즈 · 원클럽 −8%');else if(homegrown(p,ut))mods.push('우리가 키운 선수 −4%');
  const dem=renewDemandOf(p);return {cur,mk,base:mk>=cur*1.05?'mk':'cur',ovr0:r?r.from:null,ovr1:Math.round(calcOvr(p)),d:r?r.d:null,dem,mods,pct:cur?Math.round((dem/cur-1)*100):null};}
// 받은 판매 제안: 받으면 우리 전력·돈이 어떻게 바뀌나 (saleImpact와 같은 계산)
function offerImpact(oid){const o=S.market.offers.find(x=>x.id===oid);if(!o)return null;const p=P_(o.pid);const im=saleImpact(o.pid);if(!p||!im)return null;const ut=userTeam();const sal=p.contract?p.contract.salary:0;
  return {before:im.before,after:im.after,delta:im.delta,role:im.role,gap:!!im.gap,rep:im.newcomers[0]?{name:im.newcomers[0].p.name,pos:im.newcomers[0].pos,ovr:Math.round(calcOvr(im.newcomers[0].p))}:null,cash0:ut.cash,cash1:ut.cash+(o.fee||0),fee:o.fee||0,salOff:sal};}
// 구단주 예산 규칙표 (makeBudget과 같은 숫자) — 순위·자금·인기에 따라 다음 시즌 예산이 달라진다
function budgetRule(){const ut=userTeam();const lr=ut.lastRank||5;const ti=presTierIdx(ut);const pay=payroll(ut);const ef=ut.league==='KR'?1:(LG_ECON[ut.league]||1);
  return {base:1.12,rank:[['1~3위','+5%','+'+money(20000*ef)],['4~7위','0','0'],['8위 이하','−3%','0']],cash:[['자금 > 연봉 총액 4배','+6%'],['자금 > 연봉 총액 2배','+3%'],['자금 적자','−12%']],pres:[[`${BAL.PRES_TIER[0][1]} (인기 ${BAL.PRES_TIER[0][0]} 이상)`,'+5%'],[`${BAL.PRES_TIER[1][1]} (인기 ${BAL.PRES_TIER[1][0]} 이상)`,'+3%']],
    me:{rank:lr,rowIdx:lr<=3?0:lr>=8?2:1,cashIdx:ut.cash>pay*4?0:ut.cash>pay*2?1:ut.cash<0?2:-1,presIdx:ti===0?0:ti===1?1:-1},xfer:`구단 자금 × 15% (${money(20000*ef)}~${money(400000*ef)})`};}
// 경기 작전 성공률(보이는 수치 = 실제 판정에 쓰는 값)
function tacOdds(lg,k){const b=lg.bases;if(k==='steal'||k==='dsteal'){const lead=k==='dsteal'?b[1]:(b[1]&&!b[2]?b[1]:b[0]);if(!lead)return null;const from=b.indexOf(lead);return Math.round(clamp(stealP(lg,lead.pid)-(k==='dsteal'?0.05:0)-(from===1?0.06:0),0,1)*100);}
  if(k==='bunt'){const B=curBatter(lg);if(!B)return null;return Math.round(clamp(0.68+(effAttr(B,'contact')-50)*0.004+(B.traits.includes('빠른발')?0.03:0),0.45,0.9)*100);}return null;}
// ---------- 계약 직후: 1군 엔트리에 넣고, 배치 제안을 남긴다 (영입이 팀을 바꾸는 순간) ----------
function usForty(ut,keep){if(!ut||ut.league!=='US')return 0;let g=0,n=0;while(ut.roster.length>rosterMax(ut)&&g++<8){const e=new Set(ut.entry||[]);const q=ut.roster.map(P_).filter(x=>x&&x.id!==keep&&!e.has(x.id)&&!ut.lineup.includes(x.id)&&!ut.rotation.includes(x.id)&&ut.closer!==x.id&&!x.fr&&!S.market.listed.includes(x.id)).sort((a,b)=>calcValue(a)-calcValue(b))[0];if(!q)break;ut.roster=ut.roster.filter(x=>x!==q.id);ut.dev.push(q.id);q.tier=3;n++;news(`[40인] ${q.name} 40인 밖 · 루키스`,'contract');}if(n)fixLineup(ut);return n;}   /* v254 (pace 미국: 40인 명단이 50명까지 차 지명 자리 0 · 「보류 정리」 무반응) — 영입으로 40인을 넘으면 가장 낮은 비주전을 40인 밖으로 */
function userSigned(p,info){const ut=userTeam();if(p.teamId!==ut.id)return;try{usForty(ut,p.id);}catch(e){}try{actAdd(p,isFgn(p)&&info&&info.kind==='os'?'fgn':'sign');}catch(e){}if(ut.roster.includes(p.id)&&!p.inj){const r=entryEnsure(ut,p.id);if(r&&r.down)news(`[1군 등록] ${p.name} (${r.down.name} 2군으로)`,'contract');}
  S.signQ=(S.signQ||[]).filter(x=>x.pid!==p.id);S.signQ.push(Object.assign({pid:p.id,c:S.clock,sal:p.contract?p.contract.salary:0,yrs:p.contract?p.contract.years:0,cash1:ut.cash},info||{}));if(S.signQ.length>6)S.signQ.shift();
  S.wlog=S.wlog||{s:S.season,in:[],out:[]};if(S.phase==='offseason'){if(S.wlog.s!==S.season)S.wlog={s:S.season,in:[],out:[]};if(!S.wlog.in.includes(p.id))S.wlog.in.push(p.id);}}
function unitOf(p){if(isPitcher(p))return p.pos==='SP'?'sp':'rp';return p.pos==='C'?'c':['1B','2B','3B','SS'].includes(p.pos)?'inf':['LF','CF','RF'].includes(p.pos)?'of':'dh';}
// 배치 제안: 투수는 로테이션·마무리, 타자는 같은 자리 주전과 비교. 전력 변화는 해당 단위 평균으로
function placePlan(pid){const ut=userTeam();const p=P_(pid);if(!p||p.teamId!==ut.id||p.inj)return null;const ov=calcOvr(p);const avg=a=>a.length?r1(a.reduce((s,x)=>s+x,0)/a.length):0;
  if(isPitcher(p)){if(ut.rotation.includes(pid))return {done:true,text:`이미 ${ut.rotation.indexOf(pid)+1}선발`};
    const rot=ut.rotation.map(P_).filter(Boolean);const w=rot.slice().sort((a,b)=>calcOvr(a)-calcOvr(b))[0];
    if(p.pos==='SP'&&w&&ov>calcOvr(w)+1){const b0=avg(rot.map(calcOvr));const after=rot.map(x=>x.id===w.id?ov:calcOvr(x));const ord=[...after].sort((a,b)=>b-a).indexOf(ov)+1;
      return {kind:'sp',out:w.id,short:`${p.name} ${ord}선발 · ${w.name} 불펜`,text:`${p.name} ${ord}선발 기용 · 기존 ${w.name}(종합 ${Math.round(calcOvr(w))}) 불펜`,unit:'선발진 평균',before:b0,after:avg(after)};}
    const cl=ut.closer!=null?P_(ut.closer):null;if(p.pos==='RP'&&(!cl||ov>calcOvr(cl)+1))return {kind:'cl',out:cl?cl.id:null,short:`${p.name} 마무리${cl?` · ${cl.name} 셋업`:''}`,text:`${p.name} 마무리 기용${cl?` · 기존 ${cl.name} 셋업`:''}`,unit:'마무리 종합',before:cl?Math.round(calcOvr(cl)):0,after:Math.round(ov)};
    if(p.pos==='RP'){const bp=ut.bullpen.filter(id=>id!==pid&&id!==ut.closer).map(P_).filter(q=>q&&!q.inj).map(calcOvr).sort((a,b)=>b-a);if(bp.length<2||ov>bp[1])return {kind:'setup',short:`${p.name} 셋업`,text:`${p.name} 셋업 기용`,unit:'불펜',before:null,after:null};if(ov>=(bp.length>=6?bp[5]:bp[bp.length-1])+1)return {kind:'mid',short:`${p.name} 중간 계투`,text:`${p.name} 중간 계투 기용`,unit:'불펜',before:null,after:null};return {kind:'pen',text:`${p.name} 불펜 끝자리보다 낮음 · 2군에서 시작`,none:true};}return null;}   /* v230 (R203): 셋업 = 불펜(마무리 뺌) 상위 2명보다 높을 때만 · 6위 안(불펜이 얇으면 끝자리 +1)은 중간 계투 · 그 밖은 2군 — 다친 선수가 있으면 6번째가 없어 C · D급이 무조건 셋업이던 것(평가봇 v229) */
  if(ut.lineup.includes(pid))return {done:true,text:`이미 주전 ${POS_KO[ut.pos[pid]]||ut.pos[pid]}.`};
  const cands=[p.pos].concat(p.pos2?[p.pos2]:[]).concat(['DH']);let best=null;
  for(const pos of cands){const cur=ut.lineup.find(id=>ut.pos[id]===pos);const cp=cur!=null?P_(cur):null;const mine=pos==='DH'?offVal(p)+5:posOvr(p,pos);const theirs=cp?(pos==='DH'?offVal(cp)+5:posOvr(cp,pos)):0;const g=mine-theirs;if(!best||g>best.g)best={pos,cur,cp,g,mine,theirs};}
  if(!best||best.g<=0.5)return {kind:'bench',text:`${josa(p.name,'은','는')} 지금 주전보다 낮아 벤치에서 시작함 · 라인업 탭에서 언제든 바꿀 수 있음`,none:true};
  const lin=ut.lineup.map(id=>({p:P_(id),pos:ut.pos[id]})).filter(x=>x.p);const v=x=>x.pos==='DH'?offVal(x.p)+5:posOvr(x.p,x.pos);const b0=avg(lin.map(v));const a0=avg(lin.map(x=>x.p.id===best.cur?best.mine:v(x)));
  return {kind:'bat',pos:best.pos,out:best.cur,short:`${p.name} 주전 ${POS_KO[best.pos]||best.pos}${best.cp?` · ${best.cp.name} 벤치`:''}`,text:`${p.name} 주전 ${POS_KO[best.pos]||best.pos} 기용${best.cp?` · 기존 ${best.cp.name} 벤치`:''}`,unit:'라인업 평균',before:b0,after:a0};}
// v81: 배치를 정하면(제안대로든 다른 자리든) 모든 「처리할 일」 목록에서 함께 사라지게 표시
function markPlaced(pid){for(const q of (S.signQ||[]))if(q.pid===pid)q.placed=true;for(const r of (S.myRes||[]))if(r.pid===pid&&r.ok)r.seen=true;}
function placeApply(pid){const ut=userTeam();const pl=placePlan(pid);if(!pl||pl.done||pl.none)return pl?pl.text:'배치 불가';const p=P_(pid);entryEnsure(ut,pid);markPlaced(pid);
  if(pl.kind==='sp'){const i=ut.rotation.indexOf(pl.out);ut.bullpen=ut.bullpen.filter(x=>x!==pid);if(ut.closer===pid)ut.closer=null;if(i>=0){ut.rotation[i]=pid;if(!ut.bullpen.includes(pl.out))ut.bullpen.push(pl.out);}else ut.rotation.push(pid);
    // 강한 투수가 앞 순번으로
    ut.rotation.sort((a,b)=>calcOvr(P_(b))-calcOvr(P_(a)));}
  else if(pl.kind==='cl'){ut.bullpen=ut.bullpen.filter(x=>x!==pid);ut.bullpen.unshift(pid);setRpRole(ut,pid,'closer');if(pl.out!=null)setRpRole(ut,pl.out,'setup');}
  else if(pl.kind==='setup'){if(!ut.bullpen.includes(pid))ut.bullpen.push(pid);setRpRole(ut,pid,'setup');}
  else if(pl.kind==='mid'){if(!ut.bullpen.includes(pid))ut.bullpen.push(pid);setRpRole(ut,pid,'mid');}
  else if(pl.kind==='bat'){if(pl.out!=null){const i=ut.lineup.indexOf(pl.out);ut.lineup[i]=pid;delete ut.pos[pl.out];}else ut.lineup.push(pid);ut.pos[pid]=pl.pos;}
  fixLineup(ut,{noFill:true});news(`[배치] ${pl.short}`,'contract');return null;}

// ---------- 해외 선수 시장 + 스카우트 (FM: 지식도 · 파견 · 집중 관찰) ----------
// 미국·일본 구단 아래 하부 선수층(미국 2·3군, 일본 2군): 메이저와 2군을 오가는 선수들
function osFarmFill(t){const F=BAL.FARM[t.league];if(!F||t.isUser)return 0;const want=(BAL.LEAGUES[t.league].roster||26)+(BAL.FARM_N[t.league]||0);let n=0;
  while(t.roster.length<want&&n<20){const tier=F.length>1&&rnd()<0.45?F[1]:F[0];const pos=pick(ROSTER_TEMPLATE);const nat=t.league==='JP'?(rnd()<0.12?pick(['US','CB','TW']):'JP'):(rnd()<0.05?'KR':rnd()<0.12?'JP':pick(['US','US','US','MX','CB','CB']));
    const p=genPlayer({pos,lvl:tier.lvl-ri(0,3),nat,age:ri(22,31)});registerPlayer(p);addToTeam(p,t,{salary:Math.round(salaryFor(p,t.league)*(t.league==='US'?0.7:0.9)/10)*10,years:ri(1,2)});p.tier=tier.t;n++;}
  return n;}
function osTierInit(){for(const t of overseasTeams()){if(!BAL.FARM[t.league]||t.isUser)continue;for(const id of t.roster){const p=P_(id);if(p)p.tier=farmTierOf(p,t)>1?farmTierOf(p,t):undefined;if(p&&!p.tier)delete p.tier;}}}
// 주마다 콜업·강등 (같은 유형 1군 13명 기준). 일수를 쌓아 시즌 기록을 나눈다
function osMoves(days){if(S.phase!=='season')return;for(const t of overseasTeams()){const F=BAL.FARM[t.league];if(!F||t.isUser)continue;const ps=t.roster.map(P_).filter(p=>p&&!p.retired);
    for(const p of ps){if(!p.osd||p.osd.s!==S.season)p.osd={s:S.season,a:0,b:0,u:0,d:0};if((p.tier||1)===1)p.osd.a+=days;else p.osd.b+=days;}
    for(const isP of [true,false]){if(rnd()>0.55)continue;const grp=ps.filter(p=>isPitcher(p)===isP);const up=grp.filter(p=>(p.tier||1)===1),fm=grp.filter(p=>(p.tier||1)>1);if(!up.length||!fm.length)continue;
      const c=fm.map(p=>({p,v:calcOvr(p)+gauss()*3.5+(p.tier===2?1:-2)})).sort((a,b)=>b.v-a.v)[0];const w=up.map(p=>({p,v:calcOvr(p)+gauss()*2})).sort((a,b)=>a.v-b.v)[0];
      if(c.v>w.v-1.5){const ft=c.p.tier;delete c.p.tier;w.p.tier=F[0].t;c.p.osd.u++;w.p.osd.d++;if(ft===3&&F[1]){/* 3군 선수는 2군을 거치지 않고 올라온 경우 */}
        if(c.p.userLink||c.p.exUser||(S.pins||[]).includes(c.p.id)||(c.p.kn||0)>=50)news(`[해외] ${c.p.name} ${farmKo(t.league,1)} 콜업 (${t.name})`,'overseas');}}}}
function knBase(p){const t=p.teamId!=null?S.teams[p.teamId]:null;const kbo=(p.hist||[]).some(h=>String(h.lg||'').startsWith('KR'));if(!t)return kbo||p.nat==='KR'?100:45;if(t.league==='KR'||t.isUser)return 100;if(p.userLink||p.exUser||kbo)return 85;
  const tr=p.tier||1;return t.league==='US'?(tr===1?35:12):t.league==='JP'?(tr===1?30:12):t.league==='TW'||t.league==='MX'?15:10;}
function knOf(p){return p?Math.min(100,Math.max(knBase(p),p.kn||0)):0;}
// 추정 오차: 선수마다 고정된 방향, 지식도가 오를수록 작아짐 (같은 지식도면 언제 봐도 같은 범위)
function knErr(p,k,salt){const x=Math.sin((p.id*12.9898+(salt||0)*78.233))*43758.5453;return ((x-Math.floor(x))*2-1)*(1-k/100);}
function ovrRange(p){const k=knOf(p);const o=calcOvr(p);if(k>=100)return {k,lo:Math.round(o),hi:Math.round(o),mid:o,exact:true};const c=o+knErr(p,k,1)*8;const w=(100-k)/100*12;return {k,lo:Math.round(c-w/2),hi:Math.round(c+w/2),mid:c,exact:false};}
function attrRange(p,key){const k=knOf(p);const v=p.attrs[key];if(k>=100)return {lo:Math.round(v),hi:Math.round(v),exact:true};if(k<25)return null;const c=v+knErr(p,k,key.length*7+key.charCodeAt(0))*12;const w=(100-k)/100*16;return {lo:Math.round(clamp(c-w/2,1,99)),hi:Math.round(clamp(c+w/2,1,99)),exact:false};}
const SC_REG={US1:{ko:'미국 메이저',short:'메이저',cost:2500,gain:9},US2:{ko:'미국 챌린저스 · 루키스',short:'챌린저스·루키스',cost:1500,gain:14},JP:{ko:'일본 1·2군',short:'일본',cost:1500,gain:12},LAT:{ko:'중남미 (멕시코·도미니카)',short:'중남미',cost:1000,gain:14},ASIA:{ko:'대만·호주',short:'대만·호주',cost:800,gain:16}};
function scRegOf(p){const t=p.teamId!=null?S.teams[p.teamId]:null;if(!t||t.league==='KR'||t.isUser)return null;if(t.league==='US')return (p.tier||1)>1?'US2':'US1';if(t.league==='JP')return 'JP';if(t.league==='MX'||t.league==='CB')return 'LAT';return 'ASIA';}
function scPool(reg){return overseasTeams().filter(t=>!t.isUser).flatMap(t=>t.roster.map(P_)).filter(p=>p&&!p.retired&&scRegOf(p)===reg);}
function scState(){S.scouts=S.scouts||{list:[],rep:[],nid:1};return S.scouts;}
function scSlots(){const ut=userTeam();return 1+(ut.fac.scout>=3?1:0)+(ut.fac.scout>=5?1:0)+((staffFx(ut).scoutN||0)>0?1:0);}
function scoutSend(reg,weeks){const R=SC_REG[reg];if(!R)return '지역을 고르기';weeks=[2,4,8].includes(+weeks)?+weeks:4;const X=scState();if(X.list.length>=scSlots())return `파견할 스카우트가 없음 (${scSlots()}명 모두 파견 중). 스카우트 조직 Lv3·Lv5에서 늘어남`;
  const ut=userTeam();const cost=R.cost*weeks;if(ut.cash<cost)return `자금 부족 (필요 ${money(cost)})`;ut.cash-=cost;ut.fin.scout+=cost;X.list.push({id:X.nid++,reg,left:weeks,weeks,seen:0});news(`[스카우트] ${R.ko}에 ${weeks}주 파견 (${money(cost)})`,'scout');return null;}
function scoutFocus(pid){const p=P_(pid);if(!p||!scRegOf(p))return '해외 리그 선수만 집중 관찰 가능';const X=scState();if(X.list.some(s=>s.focus===pid))return '이미 집중 관찰 중';if(X.list.length>=scSlots())return `파견할 스카우트가 없음 (${scSlots()}명 모두 파견 중)`;
  const ut=userTeam();const cost=Math.round(SC_REG[scRegOf(p)].cost*0.8)*2;if(ut.cash<cost)return `자금 부족 (필요 ${money(cost)})`;const c0=fgnCost(p);p.scSnap={c:S.clock,s:S.season,kn:knOf(p),sal:c0.sal,fee:c0.fee,tier:p.tier||1,team:p.teamId};   /* v111: 관찰 전 모습 — 보고서에서 「관찰 전과 달라진 점」 */
  ut.cash-=cost;ut.fin.scout+=cost;X.list.push({id:X.nid++,reg:scRegOf(p),focus:pid,left:2,weeks:2,seen:0});news(`[스카우트] ${p.name}(${S.teams[p.teamId].name}) 2주 집중 관찰 (${money(cost)})`,'scout');return null;}
// v83: 구단 관찰 — 해외 구단 하나에 스카우트를 붙여 그 구단 선수 전원을 매주 관찰 (지역 파견보다 좁고 깊게)
function scTeamReg(t){if(!t||t.league==='KR'||t.isUser)return null;return t.league==='US'?'US1':t.league==='JP'?'JP':t.league==='MX'||t.league==='CB'?'LAT':'ASIA';}
function scTeamCost(t){const r=scTeamReg(t);return r?SC_REG[r].cost:0;}
function scoutTeam(tid,weeks){const t=S.teams[tid];const reg=scTeamReg(t);if(!reg)return '해외 구단만 관찰 가능';weeks=[2,4].includes(+weeks)?+weeks:2;const X=scState();if(X.list.some(s=>s.team===tid))return '이미 관찰 중인 구단';if(X.list.length>=scSlots())return `파견할 스카우트가 없음 (${scSlots()}명 모두 파견 중). 스카우트 조직 Lv3·Lv5에서 늘어남`;
  const ut=userTeam();const cost=scTeamCost(t)*weeks;if(ut.cash<cost)return `자금 부족 (필요 ${money(cost)})`;ut.cash-=cost;ut.fin.scout+=cost;X.list.push({id:X.nid++,reg,team:tid,left:weeks,weeks,seen:0});news(`[스카우트] ${t.name} ${weeks}주 구단 관찰 (${money(cost)})`,'scout');return null;}
function scoutRecall(id){const X=scState();X.list=X.list.filter(s=>s.id!==id);return null;}
function scRec(p){const r=ovrRange(p);const L=BAL.LEVEL_OVR.KR1;const m=r.mid;return m>=L+6?{g:'A',t:'즉시 전력 (에이스·중심 타자급)'}:m>=L+2?{g:'B',t:'주전급'}:m>=L-2?{g:'C',t:'보강 자원'}:{g:'D',t:'관찰 유지'};}
function scMul(){const ut=userTeam();return 1+(ut.fac.scout-1)*0.12+(staffFx(ut).conf||0);}
/* v111 (R093): 집중 관찰 2주 뒤 실제로 도달하는 지식 — 버튼 예고와 완료 값이 같게 */
function scFocusTo(p){const X=scState();const sc=X.list.find(s=>s.focus===p.id);const wk=sc?sc.left:2;return Math.min(100,knOf(p)+wk*Math.round(38*scMul()));}
/* v111: 관찰 전(scSnap)과 지금 비교 — 비용·소속·등급이 실제로 바뀐 것만, 바뀐 이유는 엔진 계산 그대로 */
function scChange(p){const s=p.scSnap;if(!s)return null;const c=fgnCost(p);const tier=p.tier||1;const r={f0:s.sal+s.fee,f1:c.first,sal0:s.sal,sal1:c.sal,fee0:s.fee,fee1:c.fee,kn0:s.kn,kn1:knOf(p),team0:s.team,team1:p.teamId,tier0:s.tier,tier1:tier,why:[]};
  if(s.team!==p.teamId)r.why.push('team');else if(s.tier!==tier)r.why.push(tier<s.tier?'up':'down');
  if(Math.abs(c.sal-s.sal)>=Math.max(50,s.sal*0.05))r.why.push('sal');if(s.team===p.teamId&&s.tier===tier&&Math.abs(c.fee-s.fee)>=Math.max(50,s.fee*0.05))r.why.push('fee');return r;}
function scoutTick(){const X=scState();if(!X.list.length)return;const ut=userTeam();const mul=1+(ut.fac.scout-1)*0.12+(staffFx(ut).conf||0)+invLv(ut,'lab')*INV.labMul;const found=[];
  for(const s of X.list){if(s.team!=null){const t=S.teams[s.team];if(!t||!scTeamReg(t)){s.left=0;continue;}for(const p of t.roster.map(P_).filter(p=>p&&knOf(p)<100)){p.kn=Math.min(100,knOf(p)+Math.round((SC_REG[s.reg].gain+ri(0,6))*mul));s.seen++;if(knOf(p)>=50&&scRec(p).g<='C'&&!osWill(p,t).no)found.push(p);}s.left--;continue;}
    if(s.focus!=null){const p=P_(s.focus);if(p&&scRegOf(p)){p.kn=Math.min(100,knOf(p)+Math.round(38*mul));s.seen++;if(knOf(p)>=60)found.push(p);}else s.left=0;}
    else{const pool=scPool(s.reg).filter(p=>knOf(p)<100);const n=Math.round(10+ut.fac.scout*2);const pickd=pool.map(p=>({p,v:calcOvr(p)+gauss()*7-(p.age>=34?6:0)})).sort((a,b)=>b.v-a.v).slice(0,n);
      for(const x of pickd){const p=x.p;p.kn=Math.min(100,knOf(p)+Math.round((SC_REG[s.reg].gain+ri(0,6))*mul));s.seen++;if(knOf(p)>=50&&scRec(p).g<='C'&&!osWill(p,S.teams[p.teamId]).no)found.push(p);}}
    s.left--;}
  const fin=X.list.filter(s=>s.left<=0);X.list=X.list.filter(s=>s.left>0);
  const uniq=[...new Set(found)];for(const p of uniq){X.rep=X.rep.filter(r=>r.pid!==p.id);X.rep.unshift({pid:p.id,c:S.clock,g:scRec(p).g});}X.rep=X.rep.filter(r=>P_(r.pid)).slice(0,30);
  const good=uniq.filter(p=>scRec(p).g<='B');if(uniq.length)news(`[스카우트] 보고서 ${uniq.length}건${good.length?` — 추천: ${good.slice(0,3).map(p=>`${p.name}(${S.teams[p.teamId].name} · ${POS_KO[p.pos]||p.pos})`).join(', ')}`:''}`,'scout');
  for(const s of fin)news(`[스카우트] ${s.team!=null&&S.teams[s.team]?S.teams[s.team].name+' 구단 관찰':s.focus!=null&&P_(s.focus)?P_(s.focus).name+' 집중 관찰':SC_REG[s.reg].ko+' 파견'} 종료 — 선수 ${s.seen}명분 관찰`,'scout');}
// 스카우트 보고: 지식도에 따라 드러나는 정보 (경력·구종·부상·적응 위험·KBO 예상)
function scoutNotes(p){const k=knOf(p);const out=[];const t=p.teamId!=null?S.teams[p.teamId]:null;
  const os=(p.hist||[]).filter(h=>!String(h.lg||'').startsWith('KR')).slice(-3);if(os.length)out.push({k:'경력',t:os.map(h=>`${h.s} ${h.tn}`).join(' → ')});
  if(p.osd&&p.osd.s===S.season&&(p.osd.u||p.osd.d))out.push({k:'올해',t:`1군 콜업 ${p.osd.u}번 · 강등 ${p.osd.d}번 — 1군과 2군을 오가는 선수`});
  if(k>=30&&isPitcher(p))out.push({k:'구속',t:`직구 최고 ${velocity(p)}km/h`});
  if(k>=45){const dg=diagnose(p);out.push({k:'강점',t:`${dg.arch} · ${dg.bestTxt}`});if(dg.weak)out.push({k:'약점',t:ATTR_KO[dg.weak]});}
  if(k>=50){const ih=p.injHist||[];out.push({k:'부상',t:ih.length?`이력 ${ih.length}회 (최근 ${ih[ih.length-1].type})${ih.length>=3?' — 위험':''}`:'큰 부상 이력 없음'});
    const risk=[];if(p.age>=32)risk.push(`${p.age}세 — 첫해부터 성적을 내야 함`);if(p.traits.includes('유리멘탈'))risk.push('압박에 약함');if(ASIA_NAT.includes(p.nat))risk.push('아시아 야구 경험 — 적응 쉬움');else if(!(p.hist||[]).some(h=>{const T=S.teams[h.team];return T&&T.league!==(t&&t.league)&&T.league!=='CB';}))risk.push('첫 해외 생활 — 적응 변수');if(p.traits.includes('강심장'))risk.push('큰 경기에 강함');out.push({k:'적응',t:risk.join(' · ')||'특이 사항 없음'});}
  if(k>=60){const r=ovrRange(p);out.push({k:'우리 리그 예상',t:`종합 ${r.lo}~${r.hi} — ${scRec(p).t}`});}
  if(k<30)out.push({k:'정보',t:'아직 관찰 기록이 거의 없음 · 스카우트를 보내면 능력과 위험 요소가 드러남'});return out;}
// 해외 구단과의 이적 합의금: 하부 선수는 방출 합의금 수준, 1군 주전급은 비쌈
function osAsk(p,t){const v=calcValue(p);const tr=p.tier||1;if(t.league==='US'){const fa=clamp(v*0.12,2000,20000);if(tr>1)return Math.round(fa/100)*100;const sal=p.contract?p.contract.salary:PAY_MIN.US[0];return Math.round(clamp(Math.max(sal*0.7,fa*1.3),8000,40000)/100)*100;}   /* v162 (R133): 실제 한국행 바이아웃 — 트리플A · 더블A 10만 ~ 70만 달러(1억 ~ 10억), 메이저 끝자락 40인 선수 30만 ~ 140만 달러(4억 ~ 20억, 하부보다 늘 비쌈) */
  const m=t.league==='US'?0.12:t.league==='JP'?(tr>1?0.15:0.5):t.league==='TW'||t.league==='MX'?0.22:0.12;return Math.max(500,Math.round(v*m/100)*100);}
function osWill(p,t){const o=calcOvr(p);const tr=p.tier||1;{const pr=postRule(p,t);if(pr)return pr.ok?{no:false,why:'더 큰 무대 도전 · 해외 진출 이적료',post:true}:{no:true,why:pr.why};}{const lf=faLgFit(p,userTeam());if(lf)return {no:true,why:lf.replace(/\(.*$/,'')};}   /* v252: 리그 눈높이 — 낮은 리그로는 안 옴 */{const ul=userTeam().league;if(t.league==='KR'&&ul!=='KR'&&!isFgnIn(p,'KR')&&!(POST_TG.KR||[]).includes(ul)&&(p.tier||1)===1&&o>=BAL.LEVEL_OVR[ul]-2)return {no:true,why:'한국 1군 주전 — 더 낮은 리그로 갈 생각이 없음'};}if(t.league==='US'&&tr===1&&(o>=BAL.LEVEL_OVR.US-1||p.age<=26))return {no:true,why:'메이저 주전·유망주 — 한국행 관심 없음'};if(t.league==='JP'&&tr===1&&o>=BAL.LEVEL_OVR.JP)return {no:true,why:'일본 1군 주전 — 이적 관심 없음'};
  const r=[];if(tr>1)r.push('하부 리그 연봉보다 우리 리그 조건이 좋음');if(p.age>=29)r.push('출장 기회 우선');return {no:false,why:r.join(' · ')||'조건 중시'};}
// AI 한국 구단의 외국인 영입 (예전 「외국인 지명」 대신): 빈자리가 있으면 해외에서 데려온다 — 우리가 노리던 선수를 먼저 데려갈 수도
function osAIWeek(force){if(S.phase!=='offseason'&&!force)return;const lvl=BAL.LEVEL_OVR.KR1;const all=overseasTeams().filter(t=>!t.isUser).flatMap(t=>t.roster.map(P_)).filter(p=>p&&!p.retired&&p.nat!=='KR'&&p.age<=33&&!p.loan);
  for(const t of shuffle(krTeams().filter(x=>!x.isUser))){let g=0;while(fdNeeds(t)&&g++<3){const short=S.week>=3&&fgnList(t).length<3;/* v100 · v161: 겨울 3주차부터 외국인 3명이 안 찬 AI 구단은 미루지 않음 (실제 구단은 12월 안에 거의 다 채움) */if(!force&&!short&&rnd()>0.7)break;const st=fgnStatus(t);const asiaOnly=!st.genFree&&st.quotaFree;
      const cands=all.filter(p=>p.teamId!=null&&S.teams[p.teamId].league!=='KR'&&!osWill(p,S.teams[p.teamId]).no&&calcOvr(p)>=levelOf(t)-4&&calcOvr(p)<=lvl+12&&(!asiaOnly||ASIA_NAT.includes(p.nat))).map(p=>({p,v:calcOvr(p)+gauss()*3-(p.age>=32?2:0)})).sort((a,b)=>b.v-a.v);
      let ok=false;for(const c of cands.filter(c=>osAsk(c.p,S.teams[c.p.teamId])<=t.cash*0.5).slice(0,12)){const p=c.p;const from=S.teams[p.teamId];   /* v160: 이적료를 낼 수 있는 선수 중에서 고름(미국 1군 선수는 v159부터 이적료가 실제 수준) */const asia=asiaOnly||(st.quotaFree&&ASIA_NAT.includes(p.nat)&&!st.genFree);const sal=fgnSalary(p,asia);if(fgnBlock(t,p,sal))continue;const fee=osAsk(p,from);if(t.cash<fee+sal*1.5)continue;
        const lvK=BAL.FARM[from.league]?' '+farmKo(from.league,p.tier||1):'';   /* 어느 단계에서 왔는지(메이저 · 챌린저스 · 루키스) — 옮기기 전에 */
        const watched=(p.kn||0)>=45||(S.pins||[]).includes(p.id)||scState().list.some(s=>s.focus===p.id);if(!transferPlayer(p.id,t.id,fee,{salary:sal,years:1},'외국인 영입'))continue;autoLineup(t);
        if(watched||t.league===userTeam().league)news(`[외국인] ${t.name} · ${p.name} 영입 · ${from.name}${lvK} · ${POS_KO[p.pos]||p.pos} · 1년 ${money(sal)}${watched?' · 지켜보던 선수':''}`,watched?'scout':'league');ok=true;break;}
      if(!ok)break;}}}

// ---------- 신인: 시즌 중 후보 공개 · 관찰 명단 · 예상 순위 ----------
const HS_SCH=['경북고','부산고','광주일고','대구상원고','서울고','덕수고','천안북일고','유신고','마산용마고','인천고','강릉고','청주고','군산상고','세광고','장충고','휘문고','성남고','북일고','야탑고','제주고'];
function hsLine(p){const a=p.attrs;if(isPitcher(p)){const ip=ri(38,92);const era=clamp(3.2-(calcOvr(p)-44)*0.12+gauss()*0.7,0.6,6.5);return `${ip}이닝 ERA ${era.toFixed(2)} · 탈삼진 ${Math.round(ip*clamp(0.8+(a.stuff-45)*0.03,0.5,1.6))}`;}
  const avg=clamp(0.31+(a.contact-45)*0.006+gauss()*0.03,0.2,0.52);const hr=Math.max(0,Math.round((a.power-40)*0.18+gauss()*1.5));return `타율 ${avg.toFixed(3).replace(/^0/,'')} · ${hr}홈런 · 도루 ${Math.max(0,Math.round((a.speed-45)*0.4+gauss()*3))}`;}
function draftClassMake(){if(S.dclass&&S.dclass.s===S.season)return;const ut=userTeam();if(!ut||ut.league!=='KR')return;const sfx=staffFx(ut);const hs=staffTrait(ut,'scout','draft');const ids=[];
  for(let i=0;i<BAL.DRAFT_POOL;i++){const g=gauss();const p=genPlayer({nat:'KR',pos:pick(ROSTER_TEMPLATE),age:ri(17,18),lvl:BAL.LEVEL_OVR.ROOKIE+2,potBoost:Math.max(0,g*6),conf:clamp(0.15+ut.fac.scout*0.04+sfx.conf+(hs?0.08:0),0.05,0.7)});p.draft=true;p.school=pick(HS_SCH);p.hs=hsLine(p);registerPlayer(p);ids.push(p.id);}draftStars(ids,'KR');
  S.dclass={s:S.season,ids};S.draftWatch=[];news(`[드래프트] ${yr(S.season)} 후보 ${ids.length}명 공개 · 관찰 5명까지`,'scout');}
function draftWatchToggle(pid){S.draftWatch=S.draftWatch||[];if(S.draftWatch.includes(pid)){S.draftWatch=S.draftWatch.filter(x=>x!==pid);return null;}if(S.draftWatch.length>=5)return '관찰 명단은 5명까지';S.draftWatch.push(pid);return null;}
function draftWatchTick(){if(!S.draftWatch||!S.draftWatch.length)return;for(const id of S.draftWatch){const p=P_(id);if(p&&p.scout&&p.scout.conf<0.85)improveScout(p,Math.min(0.85,p.scout.conf+0.07));}}
// AI가 보는 순서 그대로 예상 순위 (실제 지명은 구단별 부족 포지션·운에 따라 달라짐)
function draftMock(){const ids=S.draft&&!S.draft.done?draftAvail().map(p=>p.id):S.dclass&&S.dclass.s===S.season?S.dclass.ids:[];const ps=ids.map(P_).filter(p=>p&&p.teamId==null);const sc=p=>consOf(p)*0.7+calcOvr(p)*0.3;   /* v208: 모의 순위 = 공개 평가 */const order=ps.slice().sort((a,b)=>sc(b)-sc(a));const m={};order.forEach((p,i)=>m[p.id]=i+1);return m;}
function draftUserSlots(){const ut=userTeam();const B=pickBoard(pickYear0(),ut.league);if(B.length)return B.filter(x=>x.owner===ut.id).map(x=>x.no);const ts=krTeams().slice().sort((a,b)=>(b.lastRank||5)-(a.lastRank||5)||a.id-b.id);const i=ts.findIndex(t=>t.isUser);const n=ts.length;return [0,1,2].map(r=>r*n+i+1);}   /* v251: 지명권을 주고받았으면 가진 순번만 */
function draftInterest(p){const out=[];const ts=krTeams().filter(t=>!t.isUser).sort((a,b)=>(b.lastRank||5)-(a.lastRank||5));for(const t of ts){if(needOf(t).includes(p.pos))out.push(t);if(out.length>=2)break;}return out;}

// ---------- 겨울 과제: 지난 시즌 원인 · 전력 이탈 · 보강할 자리 · 영입 후 변화 ----------
const UNIT_KO={sp:'선발진',rp:'불펜',c:'포수',inf:'내야',of:'외야',dh:'지명타자'};
function teamUnits(t,excl,add,allInj){const ps=t.roster.map(P_).concat(add||[]).filter(p=>p&&!p.retired&&(allInj||!p.inj)&&!(excl&&excl.has(p.id)));   /* v250: allInj = 다친 선수도(시즌 끝 단위 기록 · 「왜 떨어졌나」) */
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:40;
  const sp=ps.filter(isPitcher).sort((a,b)=>(b.pos==='SP')-(a.pos==='SP')||calcOvr(b)-calcOvr(a)).slice(0,5);const rp=ps.filter(p=>isPitcher(p)&&!sp.includes(p)).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,6);
  const L=bestLineup(ps.filter(p=>!isPitcher(p)),{});const at=k=>Object.keys(L.pos).filter(id=>k.includes(L.pos[id])).map(id=>{const p=P_(+id);return L.pos[id]==='DH'?offVal(p)+5:posOvr(p,L.pos[id]);});
  return {sp:r1(avg(sp.map(calcOvr))),rp:r1(avg(rp.map(calcOvr))),c:r1(avg(at(['C']))),inf:r1(avg(at(['1B','2B','3B','SS']))),of:r1(avg(at(['LF','CF','RF']))),dh:r1(avg(at(['DH'])))};}
/* v210 (R183): 들어오면 어느 단위가 얼마나 오르나 · 역할(주전 · 선발 · 불펜 · 벤치) — 전력 진단 후보는 이 값으로(teamUnits와 같은 계산) */
function unitGain(t,p){t=t||userTeam();if(!t||!p)return null;const u0=teamUnits(t),u1=teamUnits(t,null,[p]);const k=unitOf(p);let d=r1(u1[k]-u0[k]);let tot=0;for(const x of Object.keys(UNIT_KO))tot+=u1[x]-u0[x];
  let role='벤치',pos=null;if(isPitcher(p)){const ps=t.roster.map(P_).concat([p]).filter(q=>q&&!q.retired&&!q.inj&&isPitcher(q));const sp=ps.sort((a,b)=>(b.pos==='SP')-(a.pos==='SP')||calcOvr(b)-calcOvr(a)).slice(0,5);if(sp.includes(p))role='선발';else{const rp=ps.filter(q=>!sp.includes(q)).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,6);if(rp.includes(p))role='불펜';}}
  else{const L=bestLineup(t.roster.map(P_).concat([p]).filter(q=>q&&!q.retired&&!q.inj&&!isPitcher(q)),{});if(L.pos[p.id]){role='주전';pos=L.pos[p.id];}}
  return {k,ko:UNIT_KO[k],from:u0[k],to:u1[k],d,tot:r1(tot),role,pos,starter:role!=='벤치'};}
/* v213: FA로 오르는 선수가 없을 때 — 해외 후보(관찰 45%+ · 올 생각 있음 · 같은 기준 +0.5) · 외국인 자리가 차 있으면 「교체」 */
function osUnitCands(t,k,n){t=t||userTeam();const U=teamUnits(t);const out=[];for(const o of overseasTeams()){if(o.isUser||o.league===t.league)continue;for(const id of o.roster){const p=P_(id);if(!p||p.retired||p.inj||unitOf(p)!==k||knOf(p)<45||negBurnt(id))continue;if(p.postFrom&&p.postFrom.team===t.id&&S.season-p.postFrom.s<2)continue;   /* v262 (R235): 방금 해외로 보낸 우리 선수를 같은 겨울 보강 후보로 다시 사 오던 것(허락 → 영입 협상 · 한국 47번) */const r=ovrRange(p);if(r.mid<U[k]+1)continue;if(osWill(p,o).no)continue;const c=fgnCost(p);if(c.block&&!/외국인|자리|정원/.test(c.block))continue;if(!osAfford(t,p,c))continue;const g=unitGain(t,p);if(!g||g.d<0.5)continue;out.push({p,g,c,swap:!!c.block});}}
  return out.sort((a,b)=>(a.swap-b.swap)||b.g.d-a.g.d).slice(0,n||1);}
/* 살 수 있나: 한국 신규 외국인 상한 · 이적료 ≤ 이적 예산 · 연봉 = 여유(+교체 선수 연봉) 또는 전환 · 승인으로 메워짐 */
function tableAsk(p){const ut=userTeam();const from=p&&p.teamId!=null?S.teams[p.teamId]:null;if(!from||from.isUser)return 0;if(from.league!=='KR'&&ut.league==='KR')return osAsk(p,from);let a=aiAsk(from,p);if(from.league!=='KR')a=Math.round(a*1.3/100)*100;return a;}   /* v245 (R218): 협상 표가 실제로 부르는 이적료(openTable과 같은 식) — 일본 구단 후보 388억 > 이적 예산 237억인데 후보로 뜨던 것(fgnCost.fee = osAsk만 봄) */
function osAfford(t,p,c){if(t.league==='KR'&&isFgn(p)&&!(p.hist||[]).some(h=>String(h.lg||'').startsWith('KR'))&&c.sal>BAL.FGN.genMax)return false;const I=budgetInfo();if(!I)return true;const fee=t.isUser?tableAsk(p):(c.fee||0);if(fee>t.cash)return false;if(fee>Math.max(0,I.xferLeft)){const n=Math.ceil((fee-Math.max(0,I.xferLeft))/bsUnit().x);if(n>3||budgetCashXOk(n))return false;}   /* v245: 이적 예산이 모자라도 구단주 승인(현금 → 영입 예산)으로 되면 살 수 있음 */
  const cr=c.block?Math.max(0,...fgnList(t).map(x=>x.contract?x.contract.salary:0).sort((a,b)=>a-b).slice(0,1)):0;const need=c.sal-(I.wageLeft+cr);if(need<=0)return true;const U=bsUnit();const n=Math.ceil(need/U.w);const L=Math.max(0,3-(I.shift||0));if(n<=Math.min(L,Math.floor(Math.max(0,I.xferLeft-fee)/U.x)))return true;return budgetCashN(need)>0;}
function unitRanks(){const ut0=userTeam();const ts=ut0&&ut0.league!=='KR'?lrLgTeams(ut0.league).filter(t=>t.roster&&t.roster.length):krTeams();   /* v239 (R212): 맡은 리그 구단끼리 — 일본 · 대만 · 미국 구단 겨울 「전력 진단」이 페이지 오류이던 것 */const U={};for(const t of ts)U[t.id]=teamUnits(t);const R={};for(const k of Object.keys(UNIT_KO)){const vals=ts.map(t=>U[t.id][k]).sort((a,b)=>b-a);const lg=r1(vals.reduce((a,b)=>a+b,0)/vals.length);for(const t of ts){R[t.id]=R[t.id]||{};R[t.id][k]={v:U[t.id][k],rank:vals.indexOf(U[t.id][k])+1,lg};}}return R;}
// v201: 결정 창 전력 영향 — 이 선수들이 빠지면 단위 전력 · 리그 순위(teamUnits 그대로 · 같은 리그 구단끼리)
let _uic=null;
function unitImpact(t,outIds){t=t||userTeam();if(!t)return null;const out=new Set((outIds||[]).map(Number));const ts=lrLgTeams(t.league);if(!ts.some(x=>x.id===t.id))ts.push(t);
  const key=[S.season,S.phase,S.day,S.week,S.clock,ts.length,ts.reduce((a,x)=>a+x.roster.length*7+x.roster.reduce((b,id)=>b+id,0),0)].join('/');   /* v260 (R233): 선수 이동이 있으면 다시 잼(하락 경고 내야 7위 vs 결산 6위 — 같은 주 다른 값이던 것) */if(!_uic||_uic.key!==key)_uic={key,U:{}};
  const U={};for(const x of ts){if(x.id!==t.id)U[x.id]=_uic.U[x.id]||(_uic.U[x.id]=teamUnits(x));}
  const b=teamUnits(t),a=out.size?teamUnits(t,out):b;const rk=(k,v)=>1+ts.filter(x=>x.id!==t.id&&U[x.id][k]>v).length;
  const rows=Object.keys(UNIT_KO).map(k=>({k,ko:UNIT_KO[k],b:b[k],a:a[k],rb:rk(k,b[k]),ra:rk(k,a[k])}));
  const hit=rows.filter(r=>r.ra>r.rb||r.a<=r.b-0.5).sort((x,y)=>(y.ra-y.rb)-(x.ra-x.rb)||(x.a-x.b)-(y.a-y.b));
  const starter=[...out].some(id=>t.lineup.includes(id)||t.rotation.includes(id)||t.closer===id);
  const big=hit.some(r=>r.ra-r.rb>=2||r.b-r.a>=1.5);
  return {rows,hit,n:ts.length,starter,core:starter||big};}
// 지난 시즌 팀 기록 (선발 ERA · 불펜 ERA · 팀 OPS) 순위 — 결산 직후 남겨 둔다
function teamSeasonStats(s){const T={};for(const id in S.players){const p=S.players[id];for(const h of p.hist||[]){if(h.s!==s||h.lg!=='KR1'||h.team==null||!h.st)continue;const x=T[h.team]=T[h.team]||{spO:0,spR:0,rpO:0,rpR:0,ab:0,h:0,bb:0,tb:0,pa:0,hr:0};const st=h.st;
    if(st.pOuts){const sp=(st.pGS||0)>=(st.pG||0)/2;if(sp){x.spO+=st.pOuts;x.spR+=st.pER;}else{x.rpO+=st.pOuts;x.rpR+=st.pER;}}if(st.pa){x.ab+=st.ab||0;x.h+=st.h||0;x.bb+=st.bb||0;x.pa+=st.pa;x.hr+=st.hr||0;x.tb+=(st.h||0)+(st.d2||0)+2*(st.d3||0)+3*(st.hr||0);}}}
  const out={};for(const id in T){const x=T[id];const O=x.spO+x.rpO;out[id]={spEra:x.spO?x.spR*27/x.spO:null,rpEra:x.rpO?x.rpR*27/x.rpO:null,era:O?(x.spR+x.rpR)*27/O:null,ops:x.pa?((x.h+x.bb)/x.pa+(x.ab?x.tb/x.ab:0)):null,avg:x.ab?x.h/x.ab:null,hr:x.pa?x.hr:null};}
  const rank=(k,asc)=>{const ids=Object.keys(out).filter(id=>out[id][k]!=null).sort((a,b)=>asc?out[a][k]-out[b][k]:out[b][k]-out[a][k]);ids.forEach((id,i)=>out[id][k+'R']=i+1);};rank('spEra',true);rank('rpEra',true);rank('era',true);rank('ops',false);rank('avg',false);rank('hr',false);return out;}
function expRankNow(t){try{const ts=compTeams(compOf(t)).map(x=>({x,pw:teamPower(x).power})).sort((a,b)=>b.pw-a.pw);return ts.findIndex(y=>y.x.id===t.id)+1||null;}catch(e){return null;}}   /* v266: 개막 예상 순위(mgrStart와 같은 식) — 겨울 결산 「개막 예상 n위 → m위」 */
function winterPlanStart(s){const ut=userTeam();try{const im=ut&&unitImpact(ut,[]);if(im)S.wu0={s:S.season,r:Object.fromEntries(im.rows.map(x=>[x.k,x.rb])),er:expRankNow(ut)};}catch(e){}if(!ut||ut.league!=='KR')return;const R=unitRanks();let last=null;try{last=teamSeasonStats(s)[ut.id]||null;}catch(e){}
  S.wplan={s,start:R[ut.id],last,rot0:ut.rotation.slice(),line0:ut.lineup.map(id=>[id,ut.pos[id]])};S.wlog={s:S.season,in:[],out:[]};}
function winterPlan(){const ut=userTeam();const W=S.wplan;if(!W||S.phase!=='offseason'||ut.league!=='KR')return null;const R=unitRanks()[ut.id];const ord=Object.keys(UNIT_KO).sort((a,b)=>R[b].rank-R[a].rank||(R[a].v-R[a].lg)-(R[b].v-R[b].lg));
  const weak=ord.filter(k=>R[k].rank>=6||R[k].v<R[k].lg-1.5).slice(0,2);if(!weak.length)weak.push(ord[0]);
  const lost=[];for(const id of S.pendingFA){const p=P_(id);if(p)lost.push({p,why:'계약 만료 — 재계약 협상 중',risk:true});}
  for(const id in S.players){const p=S.players[id];const tr=(p.transfers||[]).slice(-1)[0];if(tr&&tr.s===S.season&&tr.from===ut.name&&p.teamId!==ut.id)lost.push({p,why:tr.to==='FA'?'FA로 떠남':`${tr.to}로 이적`});else if(p.retiredSeason===S.season&&(p.hist||[]).slice(-1).some(h=>h.team===ut.id))lost.push({p,why:'은퇴'});}
  const st=fgnStatus(ut);return {R,start:W.start,last:W.last,weak,lost,fgnFree:st.genFree+(st.quotaFree?1:0),ins:(S.wlog&&S.wlog.s===S.season?S.wlog.in:[]).map(P_).filter(Boolean)};}
// 약한 단위에 맞는 추천 후보: 주요 FA · 스카우트가 본 해외 선수 · 타 구단 선수
function unitMatch(p,k){return unitOf(p)===k||(k==='dh'&&!isPitcher(p));}
/* v228 (R201): 보강 후보 나이 가산 한곳 — 재건 계약 중이면 32세 이상 −2(첫 노랑 보강이 32 ~ 34세 1년짜리이던 것) */
function ageBias(p){const ut=userTeam();const reb=!!(ut&&planActive(ut));const a=p.age;return a<=25?0.6:a<=28?0.3:a>=32?(reb?-2:-1.2):a>=30?(reb?-0.6:-0.4):0;}
function shortTerm(p){return p.age>=32&&(!p.contract||p.teamId==null||(p.contract.years||0)<=1);}
function negBurnt(pid){return !!(S&&S.market&&(S.market.attempts[pid+':'+S.season]||0)>=2&&!(S.market.negs||[]).some(n=>n.pid===pid));}   /* v254 (평가봇 v252 ③): 이번 시즌 협상 기회를 다 쓴(결렬 · 구단 거절) 선수 — 보강 · 진단 · 다음 후보에서 뺌(같은 카드 5번 되풀이) */
function youngTrade(t,k,n){t=t||userTeam();const U=teamUnits(t);const lv=levelOf(t);const out=[];if(!tradeOpen())return out;   /* v254: 25세 이하 트레이드 후보(우승 도전 구단 · 핵심 2명 빼고) — 첫 겨울 「젊은 후보 없음」 앞의 작은 보강 */
  for(const o of lrLgTeams(t.league)){if(o.isUser||aimOf(o)==='contend')continue;const core=tradeCore(o);for(const id of o.roster){const p=P_(id);if(!p||p.retired||p.inj||p.loan||p.age>25||core.includes(id)||negBurnt(id)||unitOf(p)!==k)continue;if(calcOvr(p)<Math.max(U[k],lv-6))continue;const g=unitGain(t,p);if(!g||g.d<0.5)continue;out.push({p,g,src:'tr'});}}
  return out.sort((a,b)=>(b.g.d+ageBias(b.p))-(a.g.d+ageBias(a.p))).slice(0,n||1);}
function planCands(k,n){const ut=userTeam();const UR=unitRanks()[ut.id];if(!UR||!UR[k])return [];const R=UR[k];const out=[];   /* v242 (R215): 일본 · 대만 · 미국 구단도 — 맡은 리그 단위 순위 · 해외 = 우리 리그 밖(osUnitCands, 살 수 있는 선수만) */
  for(const id in (S.faM&&S.faM.m)||{}){const p=P_(+id);if(p&&p.teamId==null&&unitMatch(p,k)&&!negBurnt(p.id)&&!faLgFit(p,ut)&&!fgnBlock(ut,p,playerDemand(p,ut))){const g=unitGain(ut,p);if(g&&g.d>=0.5)out.push({p,src:'fa',v:calcOvr(p),g});}}   /* v210 (R183): 들어오면 그 단위가 +0.5 이상 오르는 FA만 */
  if(ut.league!=='KR'){for(const x of osUnitCands(ut,k,8))out.push({p:x.p,src:'os',v:ovrRange(x.p).mid,g:x.g});}
  else for(const p of overseasTeams().filter(t=>!t.isUser).flatMap(t=>t.roster.map(P_))){if(!p||!unitMatch(p,k)||knOf(p)<45||negBurnt(p.id))continue;if(osWill(p,S.teams[p.teamId]).no)continue;const r=ovrRange(p);if(r.mid>=R.v+1)out.push({p,src:'os',v:r.mid});}   /* 해외는 추정값이라 단위 평균 +1 이상만 */
  const sc=x=>x.g?x.g.d:(x.v-R.v)/2;const yb=x=>ageBias(x.p);   /* v219 (R192): 오름이 비슷하면(차 0.5 안) 젊은 쪽 먼저 — 노랑 보강이 늘 32 ~ 35세이던 것 */
  return out.sort((a,b)=>(sc(b)+yb(b))-(sc(a)+yb(a))||b.v-a.v).slice(0,n||3);}

// ======================= v102 (R084-3): FM 묶음 3 — 도전 시나리오 · 구단주 요청 · 계약 조항 · 「구해요」 · 트레이드 마감 · 감독 칭호 =======================
// ---------- 도전 시나리오 (새 게임 → 고급 설정) ----------
const SCEN={inj:{name:'부상 병동',pitch:'개막 직전 주전 5명이 한꺼번에 다침 (3주~2달)',goal:'가을야구 (5위 안)',title:'scen_inj'},
  broke:{name:'모기업 지원 중단',pitch:'모기업이 지원을 끊었음 · 현금 80% · 첫 시즌 스폰서 수입 40%가 줄고 이적 예산은 0에서 시작',goal:'첫 시즌 흑자 + 7위 안',title:'scen_broke'},
  rebuild:{name:'꼴찌 재건',pitch:'리그 최약체 구단 부임 (고른 구단과 상관없이).',goal:'3시즌 안 가을야구',title:'scen_rebuild',yrs:3},
  mid:{name:'시즌 중반 구원 투입',pitch:'시즌 절반이 지난 날, 순위 맨 아래 구단의 감독이 경질 · 그 자리에 부임함 (고른 구단과 상관없이)',goal:'가을야구 (5위 안)',title:'scen_mid'}};
function scenTgt(k,t){t=t||userTeam();const n=t.league==='KR'?10:standings(compOf(t)).length;if(t.league==='KR')return k==='broke'?7:5;return k==='broke'?Math.ceil(n*0.7):Math.ceil(n/2);}
function scenGoal(k,t){t=t||userTeam();const X=SCEN[k];if(!X)return '';if(!t||t.league==='KR')return X.goal;const g=scenTgt(k,t);return k==='broke'?`첫 시즌 흑자 + ${g}위 안`:k==='rebuild'?`3시즌 안 ${g}위 안`:`${g}위 안`;}
function scenStr(t){const ov=ids=>ids.map(P_).filter(Boolean).map(calcOvr);const a=ov(t.lineup||[]),b=ov(t.rotation||[]);return (a.reduce((x,y)=>x+y,0)+b.reduce((x,y)=>x+y,0))/Math.max(1,a.length+b.length);}
function scenApply(k){let ut=userTeam();if(!SCEN[k]||(k==='mid'&&ut.league!=='KR'))return;S.scen={k,s:1,res:null};
  if(k==='rebuild'){const ts=standings(compOf(ut)).slice().sort((a,b)=>scenStr(a)-scenStr(b)||a.id-b.id);const nt=ts[0];if(nt&&nt.id!==ut.id){adoptTeam(nt);ut=userTeam();if(S.diff==='easy'||S.diff==='hard'){ut.cash=Math.round(ut.cash*DIFF_CASH[S.diff]/100)*100;S.budget=null;makeBudget();}}S.scen.team=ut.id;S.scen.until=SCEN.rebuild.yrs;news(`[도전 시나리오] 꼴찌 재건 · ${ut.name} 부임 · 목표 ${scenGoal(k,ut)}`,'sys');}
  if(k==='inj'){const T=INJ_T;const key=[...ut.lineup.map(P_).filter(Boolean).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,3),...ut.rotation.map(P_).filter(Boolean).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,2)];
    const out=[];for(const p of key){const L=T[isPitcher(p)?'pit':'bat'].filter(e=>e[1]>=8);const e=pick(L);const games=ri(20,60);const days=Math.max(1,Math.round(games*BAL.SEASON_GAMES/144));
      p.inj={type:e[0],left:days,total:days,games,s:S.season,d:S.day,major:false,role:ut.rotation.includes(p.id)?'rot':'bat',pos:ut.pos[p.id]||null,ent:inEntry(ut,p.id)};out.push(`${p.name}(${e[0]}, 약 ${games}경기)`);}
    fixLineup(ut);S.scen.who=key.map(p=>p.id);news(`[도전 시나리오] 부상 병동 — ${out.join(' · ')}. 목표: 가을야구`,'sys');}
  if(k==='broke'){ut.cash=Math.round(ut.cash*0.2);const B=budget();B.xfer=0;B.used=0;B.wage=Math.round(payCommitted(ut)/1000)*1000;S.scen.cash0=ut.cash;news(`[도전 시나리오] 모기업 지원 중단 — 현금 ${money(ut.cash)}만 남았음 · 첫 시즌 스폰서 수입 −40% · 이적 예산 0 · 연봉 예산은 지금 연봉 총액 · 목표: 흑자 + 7위 안`,'sys');}
  if(k==='mid'){S.scen.pend=1;S.scen.half=Math.floor(BAL.SEASON_GAMES/2);}}
// 시즌 중반 구원: 전반기는 모든 구단을 AI가 운영 (우리 구단도) → 전반기가 끝나면 최하위 구단을 맡는다. UI가 n일씩 나눠 부름(진행 표시)
function scenMidStep(n){const X=S.scen;if(!X||!X.pend)return {done:true};const ut=userTeam();ut.isUser=false;let k=0;
  while(S.day<=X.half&&k<n){const g=userGameToday();if(g)autoLineup(ut);const lg=startDay();if(lg){stepGame(lg);finalizeGame(lg);S.liveGame=null;finishDay();}else finishDay();k++;}
  ut.isUser=true;return {done:S.day>X.half,day:S.day,half:X.half};}
function scenMidFinish(){const X=S.scen;if(!X||!X.pend)return null;const st=standings(compOf(userTeam()));const nt=st[st.length-1];adoptTeam(nt);X.pend=0;X.team=nt.id;X.from={w:nt.rec.w,l:nt.rec.l,rank:st.length,gb:null};
  const top5=st[4];X.gap=top5?((top5.rec.w-top5.rec.l)-(nt.rec.w-nt.rec.l))/2:0;
  news(`[도전 시나리오] 시즌 중반 구원 투입 — ${nt.name} 감독으로 부임. 지금 ${nt.rec.w}승 ${nt.rec.l}패 최하위, 5위와 ${X.gap.toFixed(1)}경기 차. 목표: 가을야구`,'sys');S.inboxSeen=S.newsSeq||0;return nt;}
// 시즌 도중 다른 구단을 맡음 (구원 투입 전용 — 새 게임 직후라 우리 구단의 남길 기록이 없음)
function adoptTeam(nt){const old=userTeam();if(!nt||old===nt)return;
  old.isUser=false;old.locks={};old.lineupMode='win';for(const pid of old.roster.concat(old.dev||[])){const p=P_(pid);if(!p)continue;p.userLink=false;delete p.joinSnap;delete p.devStart;delete p.ovrStart;delete p.base;if(p.snap)delete p.snap.attrs;p.promise=null;p.coached=false;}autoLineup(old);
  nt.isUser=true;S.userTeamId=nt.id;nt.locks={};nt.dev=nt.dev||[];nt.loan=nt.loan||0;nt.fin=Object.assign(newFin(),nt.fin||{});if(!nt.entry||!nt.entry.length)autoEntry(nt);
  nt.staff=starterStaff(nt,true);
  for(const pid of nt.roster.concat(nt.dev)){const p=P_(pid);if(!p)continue;p.joinSnap={s:S.season,c:S.clock,ovr:r1(calcOvr(p)),val:calcValue(p),role:rosterRole(nt,pid).text};p.userLink=true;if(p.age<=23)p.devStart=r1(calcOvr(p));p.ovrStart=r1(calcOvr(p));p.scout=makeScout(p,0.45);p.base=JSON.parse(JSON.stringify(p.attrs));p.snap=snapOf(p);p.valHist=[[S.season,calcValue(p)]];}
  S.market={listed:[],offers:[],negs:[],attempts:{},scoutResults:null};S.myRes=[];S.grievances=[];S.lastUG=null;S.signQ=[];S.endorseOffers=[];S.pins=[];S.ach={};S.achNew=[];
  ensureSpon(nt);S.mgr={seasons:[],cur:null,career:[{team:nt.id,name:nt.name,comp:compOf(nt),from:S.season,to:null}]};mgrStart();S.budget=null;makeBudget();autoLineup(nt);}
// 시즌 끝 판정
function scenJudge(rec){const X=S.scen;if(!X||X.res||X.pend)return;const ut=userTeam();const r=rec.user.rank;let ok=false,why='';const tg=scenTgt(X.k,ut);
  if(X.k==='rebuild'){if(r<=tg){ok=true;why=`${S.season-X.s+1}시즌 만에 ${r}위`;}else if(S.season<X.s+(X.until||3)-1){news(`[도전 시나리오] 꼴찌 재건 · ${S.season-X.s+1}년째 ${r}위 · 남은 ${X.s+(X.until||3)-1-S.season}시즌`,'sys');return;}else why=`${r}위`;}
  else if(S.season!==X.s)return;
  if(X.k==='inj'||X.k==='mid'){ok=r<=tg;why=`${r}위`;}
  if(X.k==='broke'){const f=rec.user.fin||{};const inc=['tickets','sponsor','ads','endorse','dividend','grant','sales'].reduce((a,k)=>a+(f[k]||0),0);const out=['salary','buys','scout','facility','other','dispatch','staff','cap'].reduce((a,k)=>a+(f[k]||0),0);const pf=inc-out;ok=pf>=0&&r<=tg;why=`${r}위 · 시즌 수지 ${pf>=0?'+':''}${money(pf)}`;X.profit=pf;}
  X.res={ok,why,rank:r};news(`[도전 시나리오] ${SCEN[X.k].name} ${ok?'성공':'실패'} — ${why} (목표 ${scenGoal(X.k,ut)})`,'sys');if(ok)titleGive(SCEN[X.k].title);}
function scenInfo(){const X=S.scen;if(!X||!SCEN[X.k])return null;const ut=userTeam();const st=standings(compOf(ut));const rk=st.findIndex(t=>t.id===ut.id)+1;return Object.assign({},SCEN[X.k],{goal:scenGoal(X.k,ut),k:X.k,res:X.res,rank:rk,from:X.from||null,gap:X.gap,who:(X.who||[]).map(P_).filter(Boolean).map(p=>({id:p.id,name:p.name,inj:p.inj?p.inj.left:0}))});}
// 모기업 지원 중단: 첫 시즌 스폰서 수입 −40%
function scenSponMul(t){return t&&t.isUser&&S.scen&&S.scen.k==='broke'&&S.season===S.scen.s?0.6:1;}

// ---------- 구단주 요청 (시즌 2번: 20%·55% 지점) ----------
const OREQ_KO={youth:'어린 선수에게 기회를',win:'반등하라',pay:'연봉을 줄여라',star:'간판 선수를 데려와라'};
function oreqPick(){const ut=userTeam();const st=standings(compOf(ut));const rk=st.findIndex(t=>t.id===ut.id)+1;const n=st.length;const B=budget();const young=ut.roster.map(P_).filter(p=>p&&p.age<=24).length;const G=BAL.SEASON_GAMES;const L=[];
  const days=x=>Math.max(4,Math.round(x*G/144));const ug=d=>S.schedule.filter(g=>!g.post&&isUserGame(g)&&g.day>S.day&&g.day<=S.day+d).length;
  const P0=planOf(ut);const safe=!!(P0&&planYear(P0)>=1&&planYear(P0)<P0.yrs);if(rk>n/2&&!safe)L.push({k:'win',d:days(14),why:`지금 ${rk}위`});   /* v223 (R196): 재건 1 · 2년차엔 「반등하라」 없음(해임 · 경고 없음 약속과 결이 다름 — 평가봇 v220) */
  if(payroll(ut)>B.wage||(capInfo(ut)&&capInfo(ut).over>0))L.push({k:'pay',d:days(21),why:'연봉 총액이 예산을 넘음'});
  if(young>=4)L.push({k:'youth',d:days(14),why:`24세 이하 ${young}명`});
  if(rk<=4&&ut.cash>payroll(ut)*0.3)L.push({k:'star',d:days(21),why:`${rk}위 — 우승 경쟁`});
  if(!L.length)L.push({k:young>=3||safe?'youth':'win',d:days(14),why:''});
  const o=pick(L);o.c=S.clock;o.d0=S.day;o.to=S.day+o.d;
  if(o.k==='win'){o.games=Math.max(4,ug(o.d));o.need=Math.ceil(o.games*0.58);o.cur=0;o.text=`목표 ${o.need}승 / ${o.games}경기`;}
  if(o.k==='youth'){const gm=Math.max(3,ug(o.d));o.need=gm*2;o.cur=0;o.text=`${o.d}일 동안 24세 이하 선수 출장 ${o.need}번 (경기당 2명꼴)`;}
  if(o.k==='pay'){o.need=Math.round(payroll(ut)*0.97/100)*100;o.text=`${o.d}일 안에 연봉 총액 ${money(o.need)} 이하로 (지금 ${money(payroll(ut))})`;}
  if(o.k==='star'){o.need=Math.round(levelOf(ut)+5);o.text=`${o.d}일 안에 종합 ${o.need} 이상 선수 영입`;}
  return o;}
function oreqTick(){const ut=userTeam();if(S.phase!=='season'||ut.league!=='KR'||(S.scen&&S.scen.pend))return;S.oreqH=S.oreqH||[];
  if(!S.oreq&&(S.day===dayAt(0.2)||S.day===dayAt(0.55))&&!S.oreqH.some(x=>x.s===S.season&&x.d0===S.day)){const o=oreqPick();o.s=S.season;o.st='open';S.oreq=o;news(`[구단주 요청] 「${OREQ_KO[o.k]}」 — ${o.text} · 보상 영입 예산 +${money(10000)} · 성공 신뢰↑ / 실패 신뢰↓`,'sys');return;}
  const o=S.oreq;if(!o||o.st!=='open')return;oreqEval(o);
  if(o.ok){oreqEnd(o,true);return;}if(S.day>=o.to||(o.k==='win'&&o.played>=o.games))oreqEnd(o,false);}
function oreqEval(o){const ut=userTeam();
  if(o.k==='win'){const R=S.schedule.filter(g=>g.res&&!g.post&&isUserGame(g)&&g.day>o.d0).sort((a,b)=>a.day-b.day).slice(0,o.games);o.played=R.length;o.cur=R.filter(g=>(g.home===ut.id?g.res.hs>g.res.as:g.res.as>g.res.hs)).length;o.ok=o.cur>=o.need;}
  if(o.k==='youth')o.ok=o.cur>=o.need;
  if(o.k==='pay'){o.cur=payroll(ut);o.ok=o.cur<=o.need;}
  if(o.k==='star'){const q=(S.signQ||[]).find(x=>x.c>=o.c&&P_(x.pid)&&P_(x.pid).teamId===ut.id&&calcOvr(P_(x.pid))>=o.need);o.cur=q?1:0;o.ok=!!q;o.pid=q?q.pid:null;}
  return o;}
function oreqEnd(o,ok){o.st=ok?'ok':'fail';S.mgr.loyalty=(S.mgr.loyalty||0)+(ok?1:-1);const B=budget();if(ok)B.xfer+=10000;else B.xfer=Math.max(B.used,B.xfer-5000);S.mgr.rep=calcRep();
  S.oreqH=(S.oreqH||[]).concat([{s:o.s,k:o.k,text:o.text,ok,d0:o.d0}]).slice(-10);S.oreq=null;
  news(`[구단주 요청] 「${OREQ_KO[o.k]}」 ${ok?`해냄 — 이적 예산 +${money(10000)} · 구단주 신뢰↑`:`못 함 — 이적 예산 −${money(5000)} · 구단주 신뢰↓`} (${o.text})`,'sys');}
function oreqInfo(){const o=S.oreq;if(!o)return null;oreqEval(o);return Object.assign({ko:OREQ_KO[o.k],left:Math.max(0,o.to-S.day)},o);}
function oreqGame(lg){const o=S.oreq;if(!o||o.st!=='open'||o.k!=='youth')return;const ut=userTeam();o.cur+=Object.keys(lg.box).map(Number).filter(id=>{const p=P_(id);const x=lg.box[id];return p&&p.teamId===ut.id&&p.age<=24&&(x.g||x.pG);}).length;}

// ---------- 계약 조항: 연봉 인상 · 바이아웃 ----------
// 연봉 인상: 해마다 연봉 +5%/+10% → 선수는 계약 기간 평균 연봉으로 봄. 바이아웃: 이 금액을 내는 구단이 나오면 우리 구단은 거절 못 함 → 선수는 좋아함(요구 최대 6% 낮춤)
function clauseVal(p,o){const sal=o.salary||0,yrs=o.years||1;const r=[0,0.05,0.1].includes(+o.raise)?+o.raise:0;const raiseEq=yrs>1?sal*r*(yrs-1)/2:0;let buyF=0;const v=calcValue(p);
  const min=Math.round(v*0.5/100)*100;if(o.buy>0&&v>0){const ratio=o.buy/v;buyF=o.buy<min?null:ratio>2.5?0:0.02+0.04*Math.min(1,(2.5-ratio)/2);}return {raiseEq,buyF,ok:buyF!==null,min};}
function clauseApply(p,o){if(!p||!p.contract)return;const r=+o.raise||0;if(r>0&&(o.years||1)>1)p.contract.raise=r;if(o.buy>0)p.contract.buy=Math.round(o.buy/100)*100;}
function clauseRaiseTick(p){const c=p.contract;if(c&&c.raise&&c.years>0){c.salary=Math.round(c.salary*(1+c.raise)/10)*10;}}
// 바이아웃 발동: 그 금액 이상 쳐주는 한국 AI 구단이 나오면 이적 (트레이드 기간 · 1주에 한 번 판정)
function buyoutWeek(){if(!tradeOpen())return;const ut=userTeam();for(const pid of ut.roster.concat(ut.dev)){const p=P_(pid);const b=p&&p.contract&&p.contract.buy;if(!b||p.loan)continue;if(p.acquired&&p.acquired.s===S.season&&p.acquired.c>S.clock-7)continue;const v=calcValue(p);if(v<b*1.1)continue;
    const T=krTeams().filter(t=>!t.isUser&&t.cash>=payroll(t)*0.25+b*1.2&&!capBlock(t,p.id,Math.round(salaryFor(p,t.league)*1.05))&&!fgnBlock(t,p,salaryFor(p,t.league))&&(needOf(t).includes(p.pos)||aimOf(t)==='contend'));if(!T.length||rnd()>0.35)continue;const t=pick(T);
    transferPlayer(p.id,t.id,b,{salary:Math.round(salaryFor(p,t.league)*1.05/10)*10,years:ri(2,4)},'바이아웃');p.exUser=true;p.coached=true;news(`[바이아웃] ${josa(t.name,'이','가')} ${p.name}의 바이아웃 ${money(b)}을 냄 — 계약 조항대로 이적 (시장가치 ${money(v)})`,'contract');myResult(p.id,null,`${p.name} 바이아웃으로 ${t.name} 이적`,`조항 금액 ${money(b)} — 우리 구단은 거절 불가`);}}

// ---------- 「구해요」 영입 공고: 자리·연봉·나이를 올리면 에이전트·구단이 후보를 보내옴 ----------
function wantPost(o){const pos=o.pos||'ANY';const sal=Math.max(0,Math.round(+o.sal||0));const age=Math.max(18,Math.min(40,Math.round(+o.age||40)));S.want={pos,sal,age,c:S.clock,ready:S.clock+(S.phase==='season'?2:1),cands:null,s:S.season,ph:S.phase};
  news(`[구해요] ${pos==='ANY'?'아무 자리':(POS_KO[pos]||pos)} · 연봉 ${sal?money(sal)+' 이하':'제한 없음'} · ${age}세 이하 공고를 냄 — ${S.phase==='season'?'2일':'1주'} 뒤 답이 옴`,'contract');return S.want;}
function wantMatch(p,W){if(!p||p.retired)return false;if(W.pos!=='ANY'){if(W.pos==='P'?!isPitcher(p):W.pos==='B'?isPitcher(p):p.pos!==W.pos)return false;}return p.age<=W.age;}
function wantBuild(){const W=S.want;const ut=userTeam();const out=[];const seen=new Set();const ask=p=>p.teamId==null?(faM(p.id)?faM(p.id).ask.sal:playerDemand(p,ut)):Math.round(salaryFor(p,ut.league)*1.05/10)*10;const okSal=p=>!W.sal||ask(p)<=W.sal;const lvl=levelOf(ut);
  const add=(p,src,from)=>{if(!p||seen.has(p.id)||p.teamId===ut.id)return;seen.add(p.id);out.push({pid:p.id,src,from,ovr:r1(calcOvr(p)),ask:ask(p),age:p.age});};
  S.fa.map(P_).filter(p=>wantMatch(p,W)&&okSal(p)).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,2).forEach(p=>add(p,'agent','FA 에이전트'));
  let tm=[];try{tm=tradeMarket().sell||[];}catch(e){}tm.map(x=>P_(x.pid||x.id)).filter(p=>wantMatch(p,W)&&okSal(p)).slice(0,2).forEach(p=>add(p,'club',S.teams[p.teamId].name+' (매물)'));
  krTeams().filter(t=>!t.isUser).flatMap(t=>t.roster.map(P_).filter(p=>p&&!tradeCore(t).includes(p.id)&&!t.lineup.includes(p.id)&&!t.rotation.includes(p.id))).filter(p=>wantMatch(p,W)&&okSal(p)&&calcOvr(p)>=lvl-8).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,2).forEach(p=>add(p,'club',S.teams[p.teamId].name+' (전력 외)'));
  overseasTeams().filter(t=>!t.isUser&&!BAL.LEAGUES[t.league].winter).flatMap(t=>t.roster.map(P_)).filter(p=>p&&wantMatch(p,W)&&okSal(p)&&!osWill(p,S.teams[p.teamId]).no&&calcOvr(p)>=lvl-4&&!fgnBlock(ut,p,ask(p))).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,2).forEach(p=>add(p,'os',S.teams[p.teamId].name+' 에이전트'));
  W.cands=out.sort((a,b)=>b.ovr-a.ovr).slice(0,5);return W.cands;}
function wantTick(){const W=S.want;if(!W||W.cands||S.clock<W.ready)return;const L=wantBuild();news(`[구해요] 답장 ${L.length}건 — ${L.length?L.map(x=>`${P_(x.pid).name}(${x.from})`).join(' · '):'조건에 맞는 선수가 없음 · 조건을 넓혀 다시 내기'}`,'contract');}
function wantInfo(){const W=S.want;if(!W)return null;return Object.assign({},W,{waiting:!W.cands,list:(W.cands||[]).map(x=>Object.assign({},x,{p:P_(x.pid),gone:!P_(x.pid)||P_(x.pid).teamId===userTeam().id}))});}
function wantClear(){S.want=null;}

// ---------- 트레이드 마감 카운트다운 ----------
function ddlLeft(){if(S.phase!=='season')return null;const d=tradeDeadline()-S.day;return d>=0?d:null;}
function ddlTick(d){if(userTeam().league!=='KR')return;const dl=tradeDeadline();const left=dl-d-1;   // 하루를 마친 뒤 → 내일 기준
  if([7,3,1].includes(left))news(`[트레이드 마감 D-${left}] ${dl}일차가 지나면 시즌이 끝날 때까지 트레이드를 못 함${left<=3?' — 마감 직전엔 정리하려는 구단(리빌딩·재정 회복)이 5% 덜 받아도 응함':''}`,'league');
  if(left===0)news(`[트레이드 마감일] 오늘(${dl}일차)이 마지막 날`,'league');
  if(d===dl){const n=Object.values(S.players).reduce((a,p)=>a+(p.transfers||[]).filter(t=>t.s===S.season&&t.kind==='트레이드').length,0);news(`[트레이드 마감] 이번 시즌 트레이드 시장이 닫힘 — 시즌 중 트레이드로 옮긴 선수 ${n}명`,'league');}}
function ddlRush(t){const l=ddlLeft();return l!=null&&l<=3&&t&&['rebuild','money'].includes(aimOf(t));}

// ---------- 감독 칭호 ----------
const TITLES=[['rookie','새내기 감독','처음 부임'],['ps1','가을의 초대장','가을야구 1번'],['ps3','가을 사나이','가을야구 3번'],['champ','우승 청부사','우승 1번'],['dyn','왕조 설계자','우승 3번'],
  ['dev','육성의 달인','육성 성과(우리 구단에서 주전으로 성장) 5명'],['abroad','수출 전문가','키운 선수가 해외 리그 주전'],['money','짠돌이 단장','흑자 시즌 3번'],['loyal','원클럽 감독','한 구단 5시즌'],['journey','저니맨','구단 3곳 이상 맡음'],
  ['comeback','기적의 반등','8위 이하 다음 시즌 가을야구'],['scen_inj','재활 전문가','도전 시나리오 「부상 병동」 성공'],['scen_broke','구조조정 전문가','도전 시나리오 「모기업 지원 중단」 성공'],['scen_mid','구원 투수','도전 시나리오 「시즌 중반 구원 투입」 성공'],['scen_rebuild','재건 전문가','도전 시나리오 「꼴찌 재건」 성공']];
function titleGive(k){S.mgr.titles=S.mgr.titles||[];if(S.mgr.titles.some(x=>x.k===k))return false;S.mgr.titles.push({k,s:S.season});const T=TITLES.find(x=>x[0]===k);if(T&&k!=='rookie')news(`[감독 칭호] 「${T[1]}」 획득 — ${T[2]} · 구단 → 감독에서 대표 칭호 선택`,'sys');return true;}
function titleCheck(){const M=S.mgr;if(!M)return;const Ss=M.seasons||[];const ps=Ss.filter(x=>x.ps).length,ch=Ss.filter(x=>x.ps==='champ').length,dev=Ss.reduce((a,x)=>a+(x.devHits||0),0);
  const prof=(S.history||[]).filter(r=>r.user&&r.user.fin).filter(r=>{const f=r.user.fin;const i=['tickets','sponsor','ads','endorse','dividend','grant','sales'].reduce((a,k)=>a+(f[k]||0),0);const o=['salary','buys','scout','facility','other','dispatch','staff','cap'].reduce((a,k)=>a+(f[k]||0),0);return i>=o;}).length;
  const per={};for(const x of Ss)per[x.team]=(per[x.team]||0)+1;const teams=new Set((M.career||[]).map(c=>c.team).concat(Ss.map(x=>x.team)));
  const cb=Ss.some((x,i)=>i>0&&Ss[i-1].team===x.team&&Ss[i-1].rank>=8&&x.ps);
  titleGive('rookie');if(ps>=1)titleGive('ps1');if(ps>=3)titleGive('ps3');if(ch>=1)titleGive('champ');if(ch>=3)titleGive('dyn');if(dev>=5)titleGive('dev');if(Ss.some(x=>x.abroad>0))titleGive('abroad');if(prof>=3)titleGive('money');
  if(Object.values(per).some(n=>n>=5))titleGive('loyal');if(teams.size>=3)titleGive('journey');if(cb)titleGive('comeback');
  if(!M.title)M.title='rookie';}
function titleList(){const M=S.mgr||{};const got=M.titles||[];return TITLES.map(([k,name,how])=>{const g=got.find(x=>x.k===k);return {k,name,how,got:!!g,s:g?g.s:null,on:M.title===k};});}
function titleSet(k){if(!(S.mgr.titles||[]).some(x=>x.k===k))return '아직 얻지 못한 칭호';S.mgr.title=k;return null;}
function titleNow(){const M=S.mgr||{};const T=TITLES.find(x=>x[0]===(M.title||'rookie'));return T?T[1]:'새내기 감독';}

// ---------- v105 (R087): 리그 수준 — 지금 선수단으로 잰 값 (1군 = 주전 타순 9명 + 선발 로테이션, 하부 리그 = 그 단계 선수 전체, 한국 퓨처스 = 엔트리 밖 상위 14명) ----------
function lvLive(){const G={};const push=(k,a)=>{if(a.length)(G[k]=G[k]||[]).push(...a);};const ov=p=>calcOvr(p);
  for(const t of Object.values(S.teams)){if(t.farm||!activeT(t))continue;const ps=t.roster.concat(t.dev||[]).map(P_).filter(p=>p&&!p.retired);
    const top=new Set(t.lineup.concat(t.rotation));push(t.league==='KR'?'KR1':t.league,ps.filter(p=>top.has(p.id)).map(ov));
    if(t.league==='KR'){const en=new Set(t.entry&&t.entry.length?t.entry:t.roster);const out=ps.filter(p=>!en.has(p.id));const b=out.filter(p=>!isPitcher(p)).sort((x,y)=>ov(y)-ov(x)).slice(0,9),pi=out.filter(isPitcher).sort((x,y)=>ov(y)-ov(x)).slice(0,5);push('RES',b.concat(pi).map(ov));}
    if(t.league==='US'||t.league==='JP')for(const tr of [2,3])push(t.league+tr,ps.filter(p=>p.tier===tr).map(ov));}
  const o={};for(const k in G)o[k]=r1(G[k].reduce((s,x)=>s+x,0)/G[k].length);return o;}
// ======================= v101 (R084): 돈 규모 현실화 · 샐러리캡(경쟁균형세) =======================
// 상위 40명 연봉(+FA 계약금 ÷ 계약 연수) 합계. 겨울에는 다음 시즌 기준(계약 끝난 선수 빼고 셈)
function capSeason(){return S.phase==='offseason'?S.season+1:S.season;}
function capLimit(s){s=s||capSeason();return Math.round(BAL.CAP.base*Math.pow(1+BAL.CAP.grow,s-1));}
function capFloor(s){s=s||capSeason();return s<BAL.CAP.floorFrom?0:Math.round(BAL.CAP.floor*Math.pow(1+BAL.CAP.grow,s-BAL.CAP.floorFrom));}
function capPayOf(p,t){if(!p||!p.contract)return 0;return Math.round((p.contract.salary+(p.contract.cb||0))*(p.loan&&p.loan.to===t.id?p.loan.pay:1));}
// o: {pid, pay} → 그 선수(새로 오거나 재계약)를 pay로 셈 · {all:true} → 계약 끝나는 선수도 셈(시즌 끝 정산)
function capUse(t,o){t=t||userTeam();o=o||{};const off=S.phase==='offseason'&&!o.all;const a=[];
  for(const pid of t.roster.concat(t.dev||[])){if(pid===o.pid)continue;const p=P_(pid);if(!p||!p.contract)continue;if(off&&S.pendingFA.includes(pid))continue;a.push(capPayOf(p,t));}
  if(o.pid!=null&&o.pay!=null)a.push(Math.round(o.pay));a.sort((x,y)=>y-x);return a.slice(0,BAL.CAP.top).reduce((s,x)=>s+x,0);}
function capInfo(t,o){t=t||userTeam();if(!t||t.league!=='KR')return null;const s=capSeason();const use=capUse(t,o),lim=capLimit(s),fl=capFloor(s);
  const st=(t.capOver&&t.capLast===s-1)?t.capOver:0;const rate=BAL.CAP.tax[Math.min(st,2)];const over=Math.max(0,use-lim);
  return {s,use,lim,floor:fl,room:lim-use,over,streak:st,rate,tax:Math.round(over*rate),under:fl?Math.max(0,fl-use):0,hist:(t.capHist||[]).slice(-3)};}
// 계약 하나가 샐러리캡에 주는 영향 (협상 화면) — 막지는 않음(실제처럼 넘으면 세금)
function capAfter(pid,salary,bonus,years){const ut=userTeam();if(!ut||ut.league!=='KR')return null;const cb=bonus&&years?Math.round(bonus/years):0;const I0=capInfo(ut);const I1=capInfo(ut,{pid,pay:(salary||0)+cb});return {before:I0.use,after:I1.use,lim:I1.lim,over:I1.over,tax:I1.tax,rate:I1.rate,streak:I1.streak};}
// AI 구단은 상한을 넘기는 영입을 하지 않음 (기준값)
function capBlock(t,pid,pay){if(!t||t.isUser||t.league!=='KR')return false;return capUse(t,{pid,pay})>capLimit();}
function capSetCb(p,bonus,years){if(p&&p.contract&&bonus>0&&years>0)p.contract.cb=Math.round(bonus/years);}
// 시즌 끝 정산 (endSeason): 넘으면 초과분 × 30%·50%·100%, 하한 밑이면 모자란 금액 × 같은 비율 — 연속 횟수로 오름
function capSettle(){const s=S.season;for(const t of krTeams()){const use=capUse(t,{all:true}),lim=capLimit(s),fl=capFloor(s);let tax=0,kind=null;
    if(use>lim){t.capOver=(t.capLast===s-1&&t.capOver?t.capOver:0)+1;t.capLast=s;const r=BAL.CAP.tax[Math.min(t.capOver,3)-1];tax=Math.round((use-lim)*r);kind='over';if(t.capOver>=3)t.capPen=s;}
    else{t.capOver=0;}
    if(fl&&use<fl){t.capUnder=(t.capULast===s-1&&t.capUnder?t.capUnder:0)+1;t.capULast=s;const r=BAL.CAP.tax[Math.min(t.capUnder,3)-1];tax+=Math.round((fl-use)*r);kind='under';}
    else t.capUnder=0;
    t.capHist=(t.capHist||[]).concat([{s,use,lim,fl,tax,kind}]).slice(-5);
    if(tax>0){t.cash-=tax;t.fin.cap=(t.fin.cap||0)+tax;
      const why=kind==='over'?`상위 40명 연봉 ${money(use)} — 상한 ${money(lim)}을 ${money(use-lim)} 넘음 (${t.capOver}회 연속 → ${Math.round(BAL.CAP.tax[Math.min(t.capOver,3)-1]*100)}%)${t.capOver>=3?' · 다음 드래프트 1라운드 지명 9단계 하락':''}`:`상위 40명 연봉 ${money(use)} — 하한 ${money(fl)}에 ${money(fl-use)} 모자람`;
      news(`[경쟁균형세] ${t.name} ${money(tax)} 납부 — ${why}`,t.isUser?'fin':'league');}}}
// 3회 연속 초과 → 다음 드래프트 1라운드 지명 9단계 하락 (createDraft에서)
function capPenOrder(order,n){const pen=krTeams().filter(t=>t.capPen===S.season).map(t=>t.id);if(!pen.length)return order;const r1=order.slice(0,n),rest=order.slice(n);
  for(const id of pen){const i=r1.indexOf(id);if(i<0)continue;r1.splice(i,1);r1.splice(Math.min(i+BAL.CAP.pick,r1.length),0,id);}return r1.concat(rest);}
// 예전 저장 (v100까지): 금액 단위가 바뀌어도 내부 값은 그대로라 모든 금액이 같은 비율(×5)로 보임. 최저 연봉만 실제(3,000만)에 맞춰 낮춤 · 아시아쿼터 상한(2.8억) 넘는 연봉은 상한으로
function moneyMigrate(){if(S.moneyV>=2)return;let n=0,a=0;for(const id in S.players){const p=S.players[id];if(!p.contract||p.teamId==null||p.retired)continue;const t=S.teams[p.teamId];if(!t)continue;
    if(p.contract.salary<=1500){const v=salaryFor(p);if(v<p.contract.salary){p.contract.salary=v;n++;}}
  }
  for(const t of krTeams()){const L=fgnList(t);if(L.some(q=>asiaOk(q)))continue;const q=L.filter(x=>ASIA_NAT.includes(x.nat)&&x.contract&&x.contract.salary<=28000).sort((x,y)=>x.contract.salary-y.contract.salary)[0];if(q){q.contract.salary=BAL.FGN.asiaCap;a++;}}
  S.moneyV=2;news(`[구단 운영] 금액 단위 바뀜 — 모든 금액 ×5 (평균 연봉 약 2.8억, 최고 약 30억). 최저 연봉 3,000만에 맞춰 ${n}명${a?` · 아시아쿼터 상한(20만 달러 ≈ 2.8억)에 맞춰 ${a}명`:''} 연봉 조정 · 샐러리캡(경쟁균형세) 시작`,'sys');}


// ======================= v141 (R112): 스킬 성장 · 겨울 스킬 캠프 · 선수별 방침 =======================
function skSet(p){p.traits=p.sk.map(x=>x[0]);if(p._per)p._per=null;}
function skPool(p){const pit=isPitcher(p);return SK_ROWS.filter(r=>(r[2]===(pit?'P':'B')||r[2]==='G')&&!p.sk.some(x=>x[0]===r[0])&&!(r[0]==='유리몸'&&skLv(p,'금강불괴'))&&!(r[0]==='금강불괴'&&skLv(p,'유리몸'))&&!(r[0]==='조로'&&skLv(p,'대기만성'))&&!(r[0]==='대기만성'&&skLv(p,'조로'))&&!(r[0]==='성실'&&skLv(p,'게으름'))&&!(r[0]==='게으름'&&skLv(p,'성실')));}
function skPick(p,R,grades){const pool=skPool(p).filter(r=>grades.includes(r[1]));return pool.length?pool[Math.floor(R()*pool.length)][0]:null;}
// 시즌이 끝나면 모든 구단 선수가 같은 확률로: 스킬 레벨 +1(10%) · 젊은 선수 새 스킬(8%) · 약점 극복(5%). 선수 번호 + 시즌으로 정해짐(게임 난수 흐름은 그대로)
function skSeasonTick(s){const K=BAL.SKC;const ut=userTeam();const mine=[];for(const id in S.players){const p=S.players[id];if(p.retired||p.teamId==null)continue;skOf(p);const R=idRng(p.id*7+s*131+11);
    const ups=p.sk.filter(x=>x[1]<3&&(SKILLS[x[0]]||{}).g!=='D');if(ups.length&&R()<K.tickUp){const x=ups[Math.floor(R()*ups.length)];x[1]++;if(p.teamId===ut.id)mine.push(`${p.name} 「${x[0]}」 Lv.${x[1]}`);}
    if(p.sk.length<SK_MAX&&p.age<=27&&R()<K.tickNew){const n=skPick(p,R,R()<0.3?['B']:['C']);if(n){p.sk.push([n,1]);skSet(p);if(p.teamId===ut.id)mine.push(`${p.name} 새 스킬 「${n}」`);}}
    const ds=p.sk.filter(x=>(SKILLS[x[0]]||{}).g==='D');if(ds.length&&R()<K.tickRem){const x=ds[Math.floor(R()*ds.length)];p.sk=p.sk.filter(y=>y!==x);skSet(p);if(p.teamId===ut.id)mine.push(`${p.name} 약점 「${x[0]}」 극복`);}}
  if(mine.length)news(`[스킬] 한 시즌을 치르며 달라진 선수 — ${mine.slice(0,6).join(' · ')}${mine.length>6?` 외 ${mine.length-6}건`:''}`,'grow');return mine;}
// 겨울 스킬 캠프: 겨울마다 3명. 배우기(후보 3개 — 일반 · 우수 · 특급/전설) · 레벨 올리기 · 약점 지우기 · 성격 코스(리더십 · 성실성 · 멘탈)
function skCampSeason(){return S.phase==='offseason'?S.season+1:S.season;}
function skCampLeft(){const c=S.skc;return BAL.SKC.n-(c&&c.s===skCampSeason()?c.ids.length:0);}
function skCampOpts(pid){const p=P_(pid);const ut=userTeam();if(!p||p.teamId!==ut.id)return null;skOf(p);const K=BAL.SKC;const R=idRng(p.id*53+skCampSeason()*17+5);const ovr=calcOvr(p);const done=!!(S.skc&&S.skc.s===skCampSeason()&&S.skc.ids.includes(pid));
  const learn=[];if(p.sk.length<SK_MAX){for(const g of [['C'],['B'],[ovr>=72&&R()<0.25?'S':'A']]){const n=skPick(p,R,g);if(n&&!learn.some(x=>x.n===n))learn.push({n,g:SKILLS[n].g,d:SKILLS[n].d,cost:K.learn[SKILLS[n].g]});}}
  const ups=p.sk.filter(x=>x[1]<3&&SKILLS[x[0]]&&SKILLS[x[0]].g!=='D').map(x=>({n:x[0],lv:x[1],g:SKILLS[x[0]].g,d:SKILLS[x[0]].d,cost:K.learn[SKILLS[x[0]].g]*(x[1]===2?K.up3:1)}));
  const rem=p.sk.filter(x=>SKILLS[x[0]]&&SKILLS[x[0]].g==='D').map(x=>({n:x[0],d:SKILLS[x[0]].d,cost:K.rem}));const per=perOf(p);
  const pers=[['ld','리더십'],['wk','성실성'],['mt','멘탈']].filter(x=>per[x[0]]<95).map(x=>({k:x[0],n:x[1],v:per[x[0]],to:Math.min(95,per[x[0]]+K.perUp),cost:K.per}));
  return {open:S.phase==='offseason',left:skCampLeft(),done,full:p.sk.length>=SK_MAX,learn,ups,rem,pers,cash:ut.cash};}
function skCamp(pid,kind,key){const p=P_(pid);const ut=userTeam();const o=skCampOpts(pid);if(!o)return {ok:false,msg:'우리 선수가 아님'};if(!o.open)return {ok:false,msg:'스킬 캠프는 겨울(스토브리그)에만 염'};if(o.done)return {ok:false,msg:`${p.name} 선수는 이번 겨울 캠프를 이미 다녀옴`};if(o.left<=0)return {ok:false,msg:`이번 겨울 캠프 ${BAL.SKC.n}자리를 모두 씀`};
  const it=kind==='learn'?o.learn.find(x=>x.n===key):kind==='up'?o.ups.find(x=>x.n===key):kind==='rem'?o.rem.find(x=>x.n===key):kind==='per'?o.pers.find(x=>x.k===key):null;if(!it)return {ok:false,msg:'고를 수 없는 코스'};if(ut.cash<it.cost)return {ok:false,msg:`현금이 모자람 (필요 ${money(it.cost)})`};
  ut.cash-=it.cost;ut.fin.other=(ut.fin.other||0)+it.cost;let msg;
  if(kind==='learn'){p.sk.push([it.n,1]);skSet(p);msg=`${p.name} — 새 스킬 「${it.n}」(${SK_GRADE[it.g]})을 배움`;}
  else if(kind==='up'){const x=p.sk.find(y=>y[0]===it.n);x[1]++;msg=`${p.name} — 「${it.n}」 Lv.${x[1]}.`;}
  else if(kind==='rem'){p.sk=p.sk.filter(y=>y[0]!==it.n);skSet(p);msg=`${p.name} — 약점 「${it.n}」${josa(it.n,'을')} 지움`;}
  else{p.perAdj=p.perAdj||{};p.perAdj[it.k]=(p.perAdj[it.k]||0)+(it.to-it.v);if(p._per)p._per=null;msg=`${p.name} — ${it.n} ${it.v} → ${it.to}.`;}
  if(!S.skc||S.skc.s!==skCampSeason())S.skc={s:skCampSeason(),ids:[],log:[]};S.skc.ids.push(pid);S.skc.log.push({pid,kind,n:it.n,cost:it.cost});news(`[스킬 캠프] ${msg} (${money(it.cost)})`,'grow');return {ok:true,msg,left:skCampLeft()};}
// AI 구단도 겨울마다 같은 3자리(능력 상위 3명 — 레벨 올리기 먼저, 없으면 새 스킬). 돈은 받지 않음(AI 재정 기준값 그대로)
function skCampAI(t){const ps=t.roster.map(P_).filter(Boolean).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,BAL.SKC.n);for(const p of ps){skOf(p);const R=idRng(p.id*53+S.season*17+5);const ups=p.sk.filter(x=>x[1]<3&&SKILLS[x[0]]&&SKILLS[x[0]].g!=='D');
    if(ups.length&&(p.sk.length>=SK_MAX||R()<0.5)){ups[Math.floor(R()*ups.length)][1]++;}else if(p.sk.length<SK_MAX){const n=skPick(p,R,[R()<0.5?'C':R()<0.7?'B':'A']);if(n){p.sk.push([n,1]);skSet(p);}}}}
// 선수별 방침: 타자 bat(contact 맞히기 · std · power 크게) / 선발 hook(early 빠르게 · std · late 늦게)
const POL_KO={bat:{contact:'맞히기',std:'보통',power:'크게 치기'},hook:{early:'빠르게',std:'보통',late:'늦게'}};
function polOf(p,k){return (p.pol&&p.pol[k])||'std';}
function setPol(pid,k,v){const p=P_(pid);if(!p||p.teamId!==S.userTeamId)return {ok:false,msg:'우리 선수가 아님'};if(!POL_KO[k]||!POL_KO[k][v])return {ok:false,msg:'없는 방침'};if(v==='std'){if(p.pol){delete p.pol[k];if(!Object.keys(p.pol).length)delete p.pol;}}else{p.pol=p.pol||{};p.pol[k]=v;}return {ok:true,msg:`${p.name} — ${k==='bat'?'타격':'강판 시점'} 방침: ${POL_KO[k][v]}`};}
// 상성: 타자가 그 투수를 상대할 때 받는 보정(컨택 · 파워 한 줄 값) — 화면 표시와 경기 계산이 같은 수치
function pltOf(B,P){if(!B||!P)return 0;const same=B.bats!=='S'&&B.bats===P.throws;const af=ARM_FX[armOf(P)];return (same?PLT_FX.same:PLT_FX.opp)+(same?af.same:af.opp);}

// ======================= v142 (R113): 스토브리그 일정 · 스프링캠프 · 시범경기 =======================
function stoveSteps(){const lg=(S.teams[S.userTeamId]||{}).league;const odd=S.season%2===1&&lg==='KR';const r5=lg==='US';return [{w:1,t:'FA 개장',d:'재계약 · FA 시장 · 겨울리그 파견 요청'},{w:2,t:'재계약 마감',d:'남은 계약 만료 선수는 FA로 · 파견 결정'},{w:3,t:odd?'2차 드래프트':r5?'룰5 드래프트':'코치 계약',d:odd?'보호 명단 밖 선수 지명 · 코치 계약':r5?'40인 밖 선수 지명 · 코치 계약':'코치 계약 · 보강'},   /* v184: 3주차 이름은 맡은 리그 제도대로 */{w:4,t:'보강',d:'외국인 · 트레이드 · 남은 FA'},{w:5,t:'스프링캠프',d:'캠프지 · 중점 결정 — 겨울 훈련 효과와 개막 컨디션'},{w:6,t:'시범경기',d:`${BAL.CAMP.exN}경기 — 백업 · 유망주 시험, 그리고 개막`}];}
function campOf(t){const s=S.phase==='offseason'?S.season+1:S.season;const c=t&&t.camp&&t.camp.s===s?t.camp:null;return {s,loc:c?c.loc:'home',focus:c?c.focus:'bal',set:!!c,mvp:c?c.mvp:null,paid:c?c.paid:0};}
function campSet(loc,focus){const ut=userTeam();const C=BAL.CAMP;if(S.phase!=='offseason')return {ok:false,msg:'스프링캠프는 겨울(스토브리그)에 정함'};if(!C.loc[loc]||!C.focus[focus])return {ok:false,msg:'없는 캠프'};if(ut.cash<C.loc[loc].cost)return {ok:false,msg:`현금이 모자람 (필요 ${money(C.loc[loc].cost)})`};
  ut.camp={s:S.season+1,loc,focus};ut.campLast={loc,focus};return {ok:true,msg:`스프링캠프: ${C.loc[loc].n} · ${C.focus[focus].n}${C.loc[loc].cost?` (출발할 때 ${money(C.loc[loc].cost)})`:''}`};}
// 캠프 출발(개막 준비 때 구단마다 한 번): 비용 · 캠프 MVP(25세 이하에서 선수 번호 + 시즌으로 정해짐 — 모든 구단 같은 규칙)
function campOpen(t){const C=BAL.CAMP;let c=t.camp&&t.camp.s===S.season?t.camp:(t.camp={s:S.season,loc:'home',focus:'bal'});let L=C.loc[c.loc]||C.loc.home;if(t.isUser&&L.cost){if(t.cash<L.cost){news(`[스프링캠프] 현금 부족 · ${L.n} → ${C.loc.home.n}`,'fin');c.loc='home';L=C.loc.home;}else{t.cash-=L.cost;t.fin.other=(t.fin.other||0)+L.cost;c.paid=L.cost;}}
  const ys=t.roster.concat(t.dev||[]).map(P_).filter(p=>p&&p.age<=25&&!p.dispatchDone&&p.winterPlan!=='rest');if(ys.length){let best=null,bv=-1;for(const p of ys){const v=idRng(p.id*29+S.season*71+3)()+perOf(p).wk/200;if(v>bv){bv=v;best=p;}}c.mvp=best.id;}
  if(t.isUser){const m=c.mvp!=null?P_(c.mvp):null;news(`[스프링캠프] ${L.n} · ${(C.focus[c.focus]||C.focus.bal).n}${c.paid?` (${money(c.paid)})`:''}${m?` — 캠프 MVP ${m.name} (${m.age}세, 겨울 성장 +${Math.round((C.mvp-1)*100)}%)`:''}`,'grow');}}
function campFx(t,p){const C=BAL.CAMP;const c=t&&t.camp&&t.camp.s===S.season?t.camp:null;if(!c)return {f:1,cond:0};const L=C.loc[c.loc]||C.loc.home,F=C.focus[c.focus]||C.focus.bal;let f=L.grow*(isPitcher(p)?F.p:F.b);const mv=c.mvp===p.id;if(mv)f*=C.mvp;
  return {f,cond:t.isUser?(L.cond||0)+(F.cond||0):0,l:mv?'캠프 MVP':f>1.001?`${L.n}${F.n!=='균형'?' · '+F.n:''}`:f<0.999?`캠프 ${F.n}`:null};}
// 시범경기: 개막 직전 우리 팀 6경기. 홀수 경기는 주전, 짝수 경기는 백업 · 2군(시험). 실제 경기 엔진으로 치르되 시즌 기록 · 피로 · 난수 흐름은 그대로 두고 결과만 S.exh에
function exhRun(){const ut=userTeam();const C=BAL.CAMP;const opps0=liveTeams().filter(t=>t.id!==ut.id&&compOf(t)===compOf(ut));if(!opps0.length||ut.lineup.length<9)return null;
  const rng0=S.rng;const keep=[];for(const t of [ut].concat(opps0)){keep.push([t,t.rotIdx,t.lineup,t.pos,t.rotation,t.plt]);}const pk=[];for(const t of [ut].concat(opps0))for(const id of t.roster.concat(t.dev||[])){const p=P_(id);if(p)pk.push([p,p.fatigue,p.cond,p.morale,p.inj]);}
  const reg=new Set(ut.lineup.concat(ut.rotation));if(ut.closer!=null)reg.add(ut.closer);const E={s:S.season,g:[],w:0,l:0,d:0,st:{},stars:[],sup:null,seen:false};
  try{const opps=shuffle(opps0.slice());const L0=ut.lineup.slice(),P0=Object.assign({},ut.pos),R0=ut.rotation.slice();
    const alt=()=>{const used=new Set();const lu=[],pos={};const pool=ut.roster.map(P_).filter(p=>p&&!isPitcher(p)&&!p.inj&&!L0.includes(p.id));for(const id of L0){const ps=P0[id];let b=null,bv=-1;for(const q of pool){if(used.has(q.id))continue;const v=ps==='DH'?offVal(q):posOvr(q,ps)-(posPenalty(q,ps)>0?8:0);if(v>bv){bv=v;b=q;}}const st=P_(id);if(b&&(ps==='DH'||posPenalty(b,ps)<=6)){used.add(b.id);lu.push(b.id);pos[b.id]=ps;}else{lu.push(id);pos[id]=ps;}}
      const sp=ut.roster.map(P_).filter(p=>p&&isPitcher(p)&&!p.inj&&!R0.includes(p.id)&&p.id!==ut.closer).sort((a,b)=>(b.pos==='SP')-(a.pos==='SP')||b.attrs.stamina-a.attrs.stamina).slice(0,3).map(p=>p.id);return {lu,pos,rot:sp.length?sp:R0};};
    for(let i=0;i<C.exN;i++){const o=opps[i%opps.length];const home=i%2===0;const test=i%2===1;ut.plt=null;if(test){const a=alt();ut.lineup=a.lu;ut.pos=a.pos;ut.rotation=a.rot;ut.rotIdx=Math.floor(i/2)%a.rot.length;}else{ut.lineup=L0.slice();ut.pos=Object.assign({},P0);ut.rotation=R0.slice();ut.rotIdx=Math.floor(i/2)%Math.max(1,R0.length);}
      const lg=createGame(home?ut.id:o.id,home?o.id:ut.id,false);lg.exh=true;stepGame(lg);const us=lg.score[home?1:0],th=lg.score[home?0:1];E.g.push({o:o.id,h:home?1:0,us,th,t:test?1:0});if(us>th)E.w++;else if(us<th)E.l++;else E.d++;
      for(const id in lg.box){const p=P_(+id);if(!p||p.teamId!==ut.id)continue;const b=lg.box[id];const x=E.st[id]=E.st[id]||{g:0};x.g++;for(const k of ['pa','ab','h','d2','d3','hr','bb','so','rbi','r','pG','pGS','pOuts','pH','pER','pR','pBB','pSO','pHR'])if(b[k])x[k]=(x[k]||0)+b[k];}}
    const bs=[],ps=[];for(const id in E.st){const x=E.st[id];const p=P_(+id);if(!isPitcher(p)&&(x.ab||0)>=6){const tb=(x.h||0)+(x.d2||0)+2*(x.d3||0)+3*(x.hr||0);bs.push([+id,((x.h||0)+(x.bb||0))/((x.ab||0)+(x.bb||0))+tb/x.ab]);}if(isPitcher(p)&&(x.pOuts||0)>=9)ps.push([+id,(x.pER||0)*27/x.pOuts-(x.pSO||0)*0.05]);}
    bs.sort((a,b)=>b[1]-a[1]);ps.sort((a,b)=>a[1]-b[1]);E.stars=bs.slice(0,3).map(x=>x[0]).concat(ps.slice(0,2).map(x=>x[0]));const sb=bs.find(x=>!reg.has(x[0])&&x[1]>=0.75),sp2=ps.find(x=>!reg.has(x[0])&&x[1]<=3.2);E.sup=sb?sb[0]:sp2?sp2[0]:null;
  }finally{for(const k of keep){const t=k[0];t.rotIdx=k[1];t.lineup=k[2];t.pos=k[3];t.rotation=k[4];t.plt=k[5];}for(const k of pk){const p=k[0];p.fatigue=k[1];p.cond=k[2];p.morale=k[3];p.inj=k[4];}S.rng=rng0;}
  for(const id of E.stars){const p=P_(id);if(p)p.cond=clamp((p.cond||0)+2,-5,5);}   // 시범경기에서 잘 친 · 잘 던진 선수는 개막 컨디션 +2
  S.exh=E;const nm=id=>P_(id)?P_(id).name:'';news(`[시범경기] ${E.w}승 ${E.l}패${E.d?` ${E.d}무`:''} — 좋은 감각: ${E.stars.map(nm).join(' · ')}${E.sup!=null?` · 깜짝 활약 ${nm(E.sup)}`:''}`,'sys');return E;}
function exhSeen(){if(S.exh)S.exh.seen=true;}
// ---- v155 (R126): 코치 제의 — 우리 선수(33세 이상)에게 은퇴 후 코치 자리를 제안. 받아들이면 시즌 끝(겨울이면 바로) 은퇴하고 시장을 거치지 않고 우리 코치 ----
function coachDeptOf(p){const a=p.attrs;return isPitcher(p)?'pit':(Math.max(a.defense,a.speed)>Math.max(a.contact,a.power)?'def':'bat');}
function coachOfferInfo(pid){const p=P_(pid);const ut=userTeam();if(!p||p.teamId!==ut.id||p.retired)return {ok:false,why:'우리 선수가 아님'};if(p.age<33)return {ok:false,why:'33세부터 제안 가능'};if(isFgnIn(p,ut.league))return {ok:false,why:'외국인 선수에게는 코치 제의를 하지 않음'};
  if(p.coachPlan)return {ok:false,why:`이미 코치 합류가 정해짐 (${p.coachPlan.s}시즌 뒤)`};if(p.coachAsk===S.season)return {ok:false,why:'이번 시즌에는 이미 거절 · 다음 시즌에 다시 물어볼 수 있음'};
  const dept=coachDeptOf(p);const cap=ut.captain===p.id;const rating=clamp(Math.round(42+(calcOvr(p)-45)*0.6+(p.hist||[]).length*0.4+(cap?4:0)),40,80);
  const starter=ut.lineup.includes(pid)||ut.rotation.includes(pid)||ut.closer===pid;const age=p.age;let ch=age>=38?0.85:age>=37?0.7:age>=36?0.55:age>=35?0.4:age>=34?0.25:0.12;if(starter)ch-=0.35;if(!inEntry(ut,pid))ch+=0.15;if(p.inj)ch+=0.1;if(p.contract&&p.contract.years>=2)ch-=0.15;ch=clamp(ch,0.03,0.95);
  const salary=Math.round(BAL.STAFF_PAY[gradeOf(rating)]*0.85/10)*10;const full=deptCount(ut,dept)>=BAL.STAFF[dept].max;
  return {ok:true,dept,deptName:BAL.STAFF[dept].name,rating,grade:gradeOf(rating),salary,chance:ch,starter,full,when:S.phase==='offseason'?'지금':`${yr(S.season)}시즌 끝`,why:starter?'주전이라 아직 뛰고 싶어 할 가능성이 큼':age>=36?'은퇴를 생각할 나이라 받아들일 가능성이 큼':''};}
function coachOffer(pid){const I=coachOfferInfo(pid);if(!I.ok)return {ok:false,msg:I.why};const p=P_(pid);const ut=userTeam();p.coachAsk=S.season;const roll=hsh(p.id,S.season*13+5)%1000/1000;
  if(roll>=I.chance){p.morale=Math.max(0,(p.morale||60)-(I.starter?5:2));news(`${josa(p.name,'이','가')} 코치 제의를 거절 — "아직 더 뛸 수 있음"`,'contract');return {ok:true,take:false,msg:`${p.name}: "아직 더 뛸 수 있음" (다음 시즌에 다시 물어볼 수 있음)`};}
  p.coachPlan={s:S.season,dept:I.dept,rating:I.rating,salary:I.salary};news(`${josa(p.name,'이','가')} 코치 제의를 받아들임 — ${I.when==='지금'?'바로 은퇴하고':'시즌이 끝나면 은퇴하고'} ${I.deptName}로 합류함`,'contract');
  if(S.phase==='offseason')coachJoin(p);return {ok:true,take:true,msg:`${p.name} — ${I.when==='지금'?'은퇴하고 바로':'시즌 끝에'} ${I.deptName}로 합류`,info:I};}
function coachJoin(p){const ut=userTeam();const P=p.coachPlan;if(!P)return null;const t=p.teamId!=null?S.teams[p.teamId]:null;if(t)removeFromTeam(t,p);S.fa=S.fa.filter(x=>x!==p.id);S.pendingFA=S.pendingFA.filter(x=>x!==p.id);if(S.resv)delete S.resv[p.id];p.retired=true;p.retiredSeason=S.season;if(t&&t.isUser)fixLineup(t);
  S.nextCoachId=S.nextCoachId||1;const c={id:S.nextCoachId++,name:p.name,nat:p.nat,age:p.age+(S.phase==='season'?1:0),dept:P.dept,rating:P.rating,trait:null,salary:P.salary,years:2,bio:`우리 구단 출신 · 현역 ${(p.hist||[]).length}시즌 · 코치 제의로 합류`,alumni:p.id,since:S.season,hiredFor:S.phase==='offseason'?S.season+1:S.season};
  try{hofRetire(p,S.season);}catch(e){}delete p.coachPlan;
  if(deptCount(ut,c.dept)>=BAL.STAFF[c.dept].max){c.years=0;S.alumniCoach=(S.alumniCoach||[]);S.alumniCoach.push(c);news(`${BAL.STAFF[c.dept].name} 자리가 차 있어 ${josa(p.name,'은','는')} 코치 시장에서 기다림 — 자리를 비우고 영입`,'contract');return c;}
  ut.staff=ut.staff||[];ut.staff.push(c);news(`[코치 합류] ${p.name} — ${BAL.STAFF[c.dept].name} (평점 ${c.rating}, 2년)`,'contract');myResult(p.id,true,`${p.name} 코치 합류`,`${BAL.STAFF[c.dept].name} · 평점 ${c.rating} · 2년 · 연봉 ${money(c.salary)}`);return c;}
// ---------- v155 (R126): 리그 제도 — 한국 · 일본 · 대만 · 미국이 각자 규정대로 ----------
// 서비스 시즌(1군 등록 일수) → FA 자격 · 보류(연봉 재계약 / 연봉 조정) · 리그별 FA 보상 · 외국인 · 트레이드 마감 · 드래프트 · 미국 40인 명단 · 옵션 · 룰5 · 퀄리파잉 오퍼 · 사치세
function gIdx(g){return ['E','D','C','B','A','S','SS','SSS'].indexOf(g);}   /* v157: 등급 순서 (SS · SSS 추가) */
function LR(lg){return BAL.LR[lg]||null;}
function lrLiveLg(lg){return lg==='KR'||lg===playLg();}
function lrLgTeams(lg){return lg==='KR'?krTeams():Object.values(S.teams).filter(t=>t.league===lg&&activeT(t));}
function lrAI(){const pl=playLg();return pl?Object.values(S.teams).filter(t=>t.league===pl&&!t.isUser&&activeT(t)):[];}
function isCol(p){return !!(p&&(p.college||/대학|칼리지|체육대/.test(p.school||'')));}
function svcOf(p,lg){return r2((p&&p.svcL&&p.svcL[lg])||0);}
function faNeed(p,lg){const R=LR(lg);return R?(isCol(p)?R.faCol:R.fa):0;}
// 처음 보는 선수(예전 저장 · 새 게임)는 나이 · 실력으로 서비스 시즌을 어림 (게임 난수를 쓰지 않음)
function svcInit(p){if(!p||p.svcL)return;p.svcL={};const t=p.teamId!=null?S.teams[p.teamId]:null;const lg=t?t.league:(p.nat==='KR'?'KR':p.nat);if(!BAL.LR[lg]||(t&&isFgnIn(p,lg)&&lg!=='US'))return;
  const st={KR:20,JP:20,TW:21,US:23}[lg];const o=calcOvr(p);const lv=t?levelOf(t):(BAL.LEVEL_OVR[lg]||66);const f=o>=lv-4?0.9:o>=lv-10?0.6:0.3;const h=hsh(p.id,7)%10/100;p.svcL[lg]=Math.max(0,r1((p.age-st)*f+h));}
function svcAll(){for(const id in S.players){const p=S.players[id];if(!p.retired)svcInit(p);}}
function faElig(p,lg){const R=LR(lg);if(!R)return true;if(lg!=='US'&&isFgnIn(p,lg))return true;const s=svcOf(p,lg);if(s<faNeed(p,lg))return false;const u=p.faUsed&&p.faUsed[lg];if(u!=null&&R.reFA&&s-u<R.reFA)return false;return true;}
function faLeft(p,lg){const R=LR(lg);if(!R)return null;if(lg!=='US'&&isFgnIn(p,lg))return null;const s=svcOf(p,lg);const u=p.faUsed&&p.faUsed[lg];const need=u!=null&&R.reFA?Math.max(faNeed(p,lg),u+R.reFA):faNeed(p,lg);return r1(Math.max(0,need-s));}
// 경기일마다 1군 등록 일수 (맡은 리그 · 한국)
function svcDay(p){p.sdy=(p.sdy||0)+1;}
function svcSeasonEnd(){const need=lg=>BAL.SEASON_GAMES*((LR(lg)||{svcR:0.78}).svcR);
  for(const id in S.players){const p=S.players[id];if(p.retired||p.teamId==null){p.sdy=0;continue;}const t=S.teams[p.teamId];if(!t){p.sdy=0;continue;}const lg=t.league;if(!BAL.LR[lg]){p.sdy=0;continue;}svcInit(p);
    let add=0;if(lrLiveLg(lg))add=Math.min(1,(p.sdy||0)/Math.max(1,need(lg)));else add=(p.tier||1)===1&&t.roster.includes(p.id)?1:0;
    p.svcL[lg]=r2((p.svcL[lg]||0)+add);p.sdy=0;if(lg==='JP'&&!p.jpLocal&&p.nat!=='JP'&&p.svcL.JP>=BAL.LR.JP.local){p.jpLocal=true;if(t.isUser)news(`${josa(p.name,'이','가')} 일본 1군 ${BAL.LR.JP.local}시즌을 채워 내년부터 외국인 수에서 빠짐`,'contract');}}}
// ---- 보류: FA 자격 전 선수는 계약이 끝나도 구단이 권리를 갖는다 ----
function resvKind(p,lg){if(lg!=='US')return 'renew';const s=svcOf(p,lg);if(s>=BAL.LR.US.arb)return 'arb';return super2(p)?'arb':'pre';}
function super2(p){const L=lrLgTeams('US').flatMap(t=>t.roster.map(P_)).filter(q=>q&&!q.retired&&svcOf(q,'US')>=2&&svcOf(q,'US')<3).sort((a,b)=>svcOf(b,'US')-svcOf(a,'US'));const n=Math.ceil(L.length*BAL.LR.US.super2);return L.slice(0,n).some(q=>q.id===p.id);}
function arbYear(p){const s=svcOf(p,'US');return s>=3?Math.min(4,Math.floor(s)-2+(p.s2?1:0)):1;}
function resvDemand(p,lg,kind){const prev=(p.contract&&p.contract.salary)||minSal();const full=salaryFor(p);
  if(kind==='pre')return Math.max(minSal(),Math.round(prev*1.05/10)*10);
  if(kind==='arb'){const k=[0.4,0.6,0.8,0.9][arbYear(p)-1]||0.8;return Math.max(prev,minSal(),Math.round(full*k/10)*10);}
  return Math.max(minSal(),Math.min(resvCap(p),Math.round(full*0.95/10)*10));}
function resvCap(p){const prev=(p.contract&&p.contract.salary)||minSal();return Math.round(Math.max(prev*BAL.RESV_UP,minSal()*4)/10)*10;}   /* v263 (평가봇 v260 2-10: 한국 보류 22세 SP 15.5 → 42.5억 요구) — 보류 재계약(FA 전) 한 해 인상 = 지난 연봉 × 2까지(최저 연봉 선수는 최저 × 4까지) · AI · 우리 같은 규칙 */
function resvFair(p,lg,kind){return kind==='pre'?resvDemand(p,lg,kind):kind==='arb'?resvDemand(p,lg,kind):Math.max(minSal(),Math.min(resvCap(p),Math.round(salaryFor(p)*0.9/10)*10));}
function resvAdd(t,p,s){const lg=t.league;const kind=resvKind(p,lg);if(kind==='arb'&&svcOf(p,lg)<3)p.s2=true;const dem=resvDemand(p,lg,kind);
  if(!t.isUser){const o=calcOvr(p);const lv=levelOf(t);if(o<lv-12&&p.age>=27&&rnd()<0.6){removeFromTeam(t,p);S.fa.push(p.id);p.faLg=lg;p.transfers.push({s,from:t.name,to:'FA',fee:0,kind:lg==='US'?'논텐더':'보류 제외'});return;}
    p.contract={salary:kind==='renew'&&LR(lg).adj?Math.round((dem+resvFair(p,lg,kind))/20)*10:dem,years:1};return;}
  S.resv=S.resv||{};S.resv[p.id]={kind,dem,off:dem,prev:(p.contract&&p.contract.salary)||0,s:S.season};p.contract={salary:(p.contract&&p.contract.salary)||minSal(),years:0,resv:1};}
function resvList(){const ut=userTeam();const R=S.resv||{};return Object.keys(R).map(Number).filter(id=>{const p=P_(id);return p&&p.teamId===ut.id&&!p.retired;}).map(id=>({p:P_(id),...R[id]}));}
function resvSet(pid,off){const r=S.resv&&S.resv[pid];if(!r)return '보류 재계약 선수가 아님';off=Math.round(+off/10)*10;if(!(off>0))return '금액을 확인';if(off<minSal())return `최저 연봉(${money(minSal())}) 아래로는 줄 수 없음`;r.off=off;return null;}
// 결정: 제시가 요구 이상이면 그대로 · 아니면 조정(심판이 공정가에 가까운 쪽을 고름) · 미국 0~3년차는 구단 제시 그대로
function resvPreview(pid){const r=S.resv&&S.resv[pid];const p=P_(pid);if(!r||!p)return null;const lg=userTeam().league;if(r.kind==='pre'||r.off>=r.dem)return r.off;const R=LR(lg);if(r.kind==='arb'||(R&&R.adj)){const fair=resvFair(p,lg,r.kind);return Math.abs(r.off-fair)<=Math.abs(r.dem-fair)?r.off:r.dem;}return Math.round((r.off+r.dem)/20)*10;}   /* v263: 마감 결과 미리 보기 = resvDecide와 같은 식(난수 없음) */
function resvDecide(pid){const r=S.resv&&S.resv[pid];const p=P_(pid);if(!r||!p)return null;const ut=userTeam();const lg=ut.league;let sal=r.off,how='합의';
  if(r.kind!=='pre'&&r.off<r.dem){const R=LR(lg);if(r.kind==='arb'||(R&&R.adj)){const fair=resvFair(p,lg,r.kind);sal=Math.abs(r.off-fair)<=Math.abs(r.dem-fair)?r.off:r.dem;how=sal===r.off?'조정 — 구단 안 채택':'조정 — 선수 안 채택';}
    else{sal=Math.round((r.off+r.dem)/20)*10;how='중간에서 합의';}}
  if(sal<r.dem*0.9&&how!=='합의')p.morale=Math.max(0,(p.morale||60)-6);
  p.contract={salary:sal,years:1};delete S.resv[pid];return {sal,how};}
function resvSign(pid){const p=P_(pid);const r=S.resv&&S.resv[pid];if(!p||!r)return {ok:false,msg:'보류 재계약 선수가 아님'};const k=r.kind;const d=resvDecide(pid);news(`${p.name} 연봉 재계약 ${money(d.sal)} (${d.how})`,'contract');myResult(pid,true,`${p.name} 연봉 재계약`,`${money(d.sal)} · ${d.how}${k==='arb'?' · 연봉 조정 대상':''}`);return {ok:true,...d};}
function resvRelease(pid){const p=P_(pid);const ut=userTeam();if(!p||!S.resv||!S.resv[pid])return '보류 재계약 선수가 아님';delete S.resv[pid];removeFromTeam(ut,p);S.fa.push(pid);p.faLg=ut.league;p.exUser=true;p.transfers.push({s:S.season,from:ut.name,to:'FA',fee:0,kind:ut.league==='US'?'논텐더':'보류 제외'});fixLineup(ut);news(`${josa(p.name,'을','를')} ${ut.league==='US'?'논텐더 — 자유계약':'보류 명단에서 빼 자유계약'}으로 풀었음`,'contract');return null;}
function resvDeadline(){const R=S.resv||{};const out=[];for(const id of Object.keys(R).map(Number)){const p=P_(id);if(!p||p.teamId!==S.userTeamId){delete R[id];continue;}const d=resvDecide(id);if(d)out.push(`${p.name} ${money(d.sal)}(${d.how})`);}if(out.length)news(`[보류 재계약 마감] ${out.join(', ')}`,'contract');return out;}
// ---- FA 보상: 리그마다 ----
function compRule(c){const lg=c.lg||'KR';if(lg==='KR')return BAL.FA_COMP[c.g];const R=LR(lg);return R&&R.compT?R.compT[c.g]:{prot:0,p:0,c:0};}
function faMarkLg(p,t){const R=LR(t.league);if(!R||!R.compT||isFgnIn(p,t.league))return;const sal=(p.contract&&p.contract.salary)||p.lastSal||0;if(!sal)return;const rT=1+t.roster.map(P_).filter(x=>x&&x.id!==p.id&&!isFgnIn(x,t.league)&&x.contract&&x.contract.salary>sal).length;
  const g=Object.keys(R.compT).find(k=>rT<=R.compT[k].rank)||'C';p.faFrom={t:t.id,sal,s:S.season,g,lg:t.league};}
// ---- 미국: 퀄리파잉 오퍼 · 지명권 보상 · 사치세 · 40인 · 옵션 · 룰5 ----
function qoAmt(){const ts=lrLgTeams('US');const L=ts.flatMap(t=>t.roster.map(P_)).filter(Boolean).map(p=>p.contract?p.contract.salary:0).sort((a,b)=>b-a);const n=Math.max(1,Math.round(BAL.LR.US.qoTop*ts.length/30));const top=L.slice(0,n);return top.length?Math.round(top.reduce((a,b)=>a+b,0)/top.length/10)*10:minSal()*20;}
function qoElig(p){const ut=userTeam();return ut.league==='US'&&S.phase==='offseason'&&S.week<=1&&(S.pendingFA||[]).includes(p.id)&&faElig(p,'US')&&!p.qoHad&&!(p.joinClock&&p.joinSnap&&p.joinSnap.s===S.season);}
function qoOffer(pid){const p=P_(pid);if(!p||!qoElig(p))return {ok:false,msg:'퀄리파잉 오퍼를 낼 수 없는 선수 (미국 · FA 자격 · 시즌 내내 우리 선수 · 처음 받는 선수, 스토브리그 1주차)'};const amt=qoAmt();p.qoHad=true;const ask=faAskOf(p);
  const take=ask.sal*ask.yrs+(ask.bonus||0)<amt*1.6||calcOvr(p)<levelOf(userTeam())-2||p.age>=35;
  if(take){p.contract={salary:amt,years:1};S.pendingFA=S.pendingFA.filter(x=>x!==pid);news(`${josa(p.name,'이','가')} 퀄리파잉 오퍼(1년 ${money(amt)})를 받아들임`,'contract');return {ok:true,take:true,amt};}
  p.qo={t:S.userTeamId,s:S.season};news(`${josa(p.name,'이','가')} 퀄리파잉 오퍼를 거절하고 FA 시장으로 감 — 다른 구단과 계약하면 우리에게 보상 지명권`,'contract');return {ok:true,take:false,amt};}
function qoAI(){if(playLg()!=='US')return;const amt=qoAmt();for(const t of lrAI())for(const id of t.roster){const p=P_(id);if(p&&p.contract&&p.contract.years<=1&&!p.qoHad&&faElig(p,'US')&&calcOvr(p)>=levelOf(t)+3&&p.age<=33){p.qoAI={t:t.id,s:S.season};}}}
function qoComp(p,toT){const Q=p.qo&&p.qo.s===S.season?p.qo:p.qoAI&&p.qoAI.s===S.season?p.qoAI:null;delete p.qo;delete p.qoAI;if(!Q||!toT||toT.id===Q.t||toT.league!=='US')return;S.qoPk=S.qoPk||[];S.qoPk.push({gain:Q.t,lose:toT.id,pid:p.id,s:S.season});
  const fromT=S.teams[Q.t];if(fromT&&(fromT.isUser||toT.isUser))news(`[보상 지명권] ${p.name} → ${toT.name}: ${josa(fromT.name,'이','가')} 다음 드래프트 1라운드 뒤 보상 지명권, ${josa(toT.name,'은','는')} 2라운드 지명권을 잃음`,'contract');}
function cbtTh(){const ts=lrLgTeams('US');const pay=ts.map(cbtPay).sort((a,b)=>b-a);const k=Math.max(0,Math.round(pay.length*BAL.LR.US.cbt.top)-1);return Math.round((pay[k]||0)/100)*100;}   /* 기준선: 리그 연봉 총액 상위 20% 경계 — 실제로 30구단 중 6구단 안팎이 넘는 수준에 맞춤(게임 연봉 규모가 실제와 달라 금액 대신 위치로) */
function cbtPay(t){return t.roster.reduce((a,id)=>{const p=P_(id);return a+(p&&p.contract?p.contract.salary:0);},0);}
function cbtInfo(t){t=t||userTeam();if(t.league!=='US')return null;const C=BAL.LR.US.cbt;const th=(S.cbt&&S.cbt.s===S.season)?S.cbt.th:cbtTh();const pay=cbtPay(t);const n=(t.cbtN||0)+1;const over=Math.max(0,pay-th);
  let tax=over*C.rate[Math.min(2,n-1)];C.tiers.forEach((f,i)=>{const o=pay-th*(1+f);if(o>0)tax+=o*(i===1&&n>1?0.45:C.sur[i]);});
  return {th,pay,over,tax:Math.round(tax/10)*10,n,tiers:C.tiers.map(f=>Math.round(th*(1+f)/10)*10),pick:pay>th*(1+C.tiers[1])};}
function cbtSeasonEnd(){if(playLg()!=='US')return;S.cbt={s:S.season,th:cbtTh()};for(const t of lrLgTeams('US')){if(!t.isUser&&!lrLiveLg(t.league))continue;const I=cbtInfo(t);if(I.over>0){t.cash-=I.tax;t.fin.cap=(t.fin.cap||0)+I.tax;t.cbtN=(t.cbtN||0)+1;if(I.pick)t.cbtPick=S.season;if(t.isUser)news(`[사치세] 연봉 총액 ${money(I.pay)} — 기준선 ${money(I.th)}을 넘어 ${money(I.tax)} 납부 (${t.cbtN}년 연속)${I.pick?' · 2차 초과선을 넘어 첫 지명권이 10순위 뒤로':''}`,'contract');}else{t.cbtN=0;}}}
function rosterMax(t){return t&&t.league==='US'?BAL.LR.US.roster:BAL.MAX_ROSTER;}
// 옵션: 40인 명단 선수를 1군에서 내리면 그 시즌 옵션 1년 사용 · 3년을 다 쓰면 내리려면 지명할당(다른 구단이 데려갈 수 있음)
function optLeft(p){return Math.max(0,BAL.LR.US.opt-(p.optN||0));}
function optUse(p){if(p.optS===S.season)return true;if(optLeft(p)<=0)return false;p.optN=(p.optN||0)+1;p.optS=S.season;return true;}
function dfa(pid){const ut=userTeam();const p=P_(pid);if(!p||p.teamId!==ut.id||ut.league!=='US')return {ok:false,msg:'우리 미국 구단 선수가 아님'};const v=calcOvr(p);const claim=lrAI().filter(t=>t.roster.length<BAL.LR.US.roster&&v>=levelOf(t)-6).sort((a,b)=>a.rec.w-b.rec.w)[0];
  if(claim&&rnd()<clamp((v-levelOf(claim)+8)/14,0.1,0.9)){removeFromTeam(ut,p);addToTeam(p,claim,{...p.contract});p.transfers.push({s:S.season,from:ut.name,to:claim.name,fee:0,kind:'웨이버 클레임'});fixLineup(ut);autoLineup(claim);news(`[지명할당] ${josa(p.name,'을','를')} ${josa(claim.name,'이','가')} 웨이버로 데려감`,'contract');return {ok:true,lost:true,to:claim.name};}
  ut.roster=ut.roster.filter(x=>x!==pid);ut.entry=(ut.entry||[]).filter(x=>x!==pid);ut.dev.push(pid);fixLineup(ut);news(`[지명할당] ${p.name} · 데려간 구단 없음 · 40인 밖`,'contract');return {ok:true,lost:false};}
// 룰5: 40인 명단 밖(마이너) 선수 중 입단 4년(18세 이하 입단은 5년)이 지난 선수 — 겨울 3주차. 데려간 팀은 다음 시즌 내내 1군(26명)에 둬야 함
function signS(p){if(p.signS==null){p.signS=S.season-Math.max(0,p.age-19);p.signAge=Math.min(p.age,19);}return p.signS;}
function r5Out(t,p){return (t.dev||[]).includes(p.id)||(!t.isUser&&t.roster.includes(p.id)&&(p.tier||1)>=3);}   /* 40인 밖: 우리는 육성군(마이너) · AI는 3군 */
function r5Elig(p){if(!p||p.retired)return false;const t=S.teams[p.teamId];if(!t||t.league!=='US'||!r5Out(t,p))return false;const R=BAL.LR.US.r5;return S.season+1-signS(p)>=((p.signAge||19)<=18?R.y18:R.y19);}
function r5Fee(){return Math.round(PAY_MIN.US[0]*BAL.LR.US.r5.fee/10)*10;}   /* 실제 10만 달러 ≈ 메이저 최저 연봉(76만 달러)의 13% — v159: 미국 최저 연봉 기준 */
function r5Pool(){return lrLgTeams('US').filter(t=>!t.isUser).flatMap(t=>t.roster.concat(t.dev||[]).map(P_)).filter(r5Elig).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,15);}
function r5Exposed(){const ut=userTeam();return ut.league!=='US'?[]:(ut.dev||[]).map(P_).filter(r5Elig);}
function r5Pick(pid){const ut=userTeam();const p=P_(pid);if(ut.league!=='US'||S.phase!=='offseason'||S.week!==3)return {ok:false,msg:'룰5 드래프트는 미국 구단 · 스토브리그 3주차'};if(S.r5&&S.r5.s===S.season&&S.r5.done)return {ok:false,msg:'올해 룰5 지명을 이미 함'};
  if(pid==null){S.r5={s:S.season,done:true};return {ok:true,pass:true};}if(!p||!r5Pool().some(x=>x.id===pid))return {ok:false,msg:'지명할 수 없는 선수'};if(ut.roster.length>=BAL.LR.US.roster)return {ok:false,msg:'40인 명단이 가득 참'};const fee=r5Fee();if(ut.cash<fee)return {ok:false,msg:'현금이 부족함'};
  const from=S.teams[p.teamId];removeFromTeam(from,p);from.cash+=fee;ut.cash-=fee;ut.fin.buys+=fee;addToTeam(p,ut,{...(p.contract||{salary:minSal(),years:1})});p.r5={from:from.id,s:S.season+1};p.transfers.push({s:S.season,from:from.name,to:ut.name,fee,kind:'룰5 드래프트'});p.userLink=true;S.r5={s:S.season,done:true,pid};fixLineup(ut);news(`[룰5] ${from.name}의 ${josa(p.name,'을','를')} 지명 (${money(fee)}) — 다음 시즌 내내 1군에 둬야 함`,'contract');return {ok:true,pid};}
function r5AI(){if(playLg()!=='US')return;const ut=userTeam();for(const p of r5Exposed()){const t=lrAI().filter(x=>x.roster.length<BAL.LR.US.roster&&calcOvr(p)>=levelOf(x)-5).sort((a,b)=>a.rec.w-b.rec.w)[0];if(!t||rnd()>0.5)continue;const fee=r5Fee();ut.dev=ut.dev.filter(x=>x!==p.id);ut.cash+=fee;ut.fin.sales+=fee;t.cash-=fee;addToTeam(p,t,{...(p.contract||{salary:minSal(),years:1})});p.transfers.push({s:S.season,from:ut.name,to:t.name,fee,kind:'룰5 드래프트'});news(`[룰5] 40인 명단 밖에 있던 ${josa(p.name,'을','를')} ${josa(t.name,'이','가')} 지명 (${money(fee)} 받음)`,'contract');myResult(p.id,false,`룰5 — ${p.name} 이적`,`${t.name} 지명 · ${money(fee)} 받음`);}}
function r5Return(pid){const p=P_(pid);const ut=userTeam();if(!p||!p.r5||p.r5.s!==S.season||S.phase!=='season')return false;const from=S.teams[p.r5.from];if(!from)return false;const fee=Math.round(r5Fee()/2/10)*10;removeFromTeam(ut,p);(from.dev=from.dev||[]).push(p.id);p.teamId=from.id;ut.cash+=fee;from.cash-=fee;delete p.r5;p.transfers.push({s:S.season,from:ut.name,to:from.name,fee,kind:'룰5 반환'});fixLineup(ut);news(`[룰5] ${josa(p.name,'을','를')} 1군에서 내리려면 원 소속 ${from.name}에 돌려줘야 함 — 반환 (${money(fee)} 돌려받음)`,'contract');return true;}
// ---- 외국인: 리그마다 · 한 경기 출전 ----
function fgnGameCap(t){const R=LR(t.league);return R&&R.fgn&&R.fgn.game&&(t.isUser||t.league===playLg())?R.fgn.game:0;}
function lrGameFgn(lg,side,t){const cap=fgnGameCap(t);if(!cap)return;const F=p=>p&&isFgnIn(p,t.league);const sp=P_(lg.pitcher[side]);let used=F(sp)?1:0;const L=lg.lineup[side];
  const fb=L.map(P_).filter(F).sort((a,b)=>calcOvr(b)-calcOvr(a));const keep=new Set();for(const p of fb){if(used<cap){used++;keep.add(p.id);}}
  for(const p of fb){if(keep.has(p.id))continue;const pos=lg.pos[side][p.id];const sub=(t.entry||t.roster).map(P_).filter(q=>q&&!q.inj&&!isPitcher(q)&&!F(q)&&!L.includes(q.id)).sort((a,b)=>(pos&&pos!=='DH'?posOvr(b,pos):calcOvr(b))-(pos&&pos!=='DH'?posOvr(a,pos):calcOvr(a)))[0];if(!sub)continue;const i=L.indexOf(p.id);L[i]=sub.id;lg.pos[side][sub.id]=pos;delete lg.pos[side][p.id];}
  const out=(t.entry||t.roster).filter(id=>{const p=P_(id);return F(p)&&id!==lg.pitcher[side]&&!L.includes(id);}).map(P_).sort((a,b)=>(b.id===t.closer?99:0)+calcOvr(b)-(a.id===t.closer?99:0)-calcOvr(a));
  const ok=[];for(const p of out){if(used<cap){used++;ok.push(p.id);}}lg.fgnOut=lg.fgnOut||[[],[]];lg.fgnOut[side]=out.map(p=>p.id).filter(id=>!ok.includes(id));}
function fgnCanEnter(t,p){if(!t||(t.league!=='JP'&&t.league!=='TW')||!(t.isUser||t.league===playLg()))return true;if(!isFgnIn(p,t.league))return true;const R=LR(t.league);const L=(t.entry||[]).map(P_).filter(x=>x&&x.id!==p.id&&isFgnIn(x,t.league));if(L.length>=R.fgn.ent)return false;const np=L.filter(isPitcher).length;if(isPitcher(p)?(R.fgn.pit&&np>=R.fgn.pit):(R.fgn.bat&&L.length-np>=R.fgn.bat))return false;return true;}
function fgnEntryFix(t){const R=LR(t.league);if(!R||!R.fgn||t.league==='KR'||(!t.isUser&&t.league!==playLg()))return [];const moved=[];applyEntry(t);const F=p=>p&&isFgnIn(p,t.league);
  for(let g=0;g<12;g++){const L=(t.entry||[]).map(P_).filter(F);const np=L.filter(isPitcher).length,nb=L.length-np;const over=L.length>R.fgn.ent;const op=R.fgn.pit&&np>R.fgn.pit,ob=R.fgn.bat&&nb>R.fgn.bat;if(!over&&!op&&!ob)break;
    const pool=op?L.filter(isPitcher):ob?L.filter(p=>!isPitcher(p)):L;const w=pool.sort((a,b)=>calcOvr(a)-calcOvr(b))[0];if(!w)break;t.entry=t.entry.filter(x=>x!==w.id);t.lineup=t.lineup.filter(x=>x!==w.id);t.rotation=t.rotation.filter(x=>x!==w.id);t.bullpen=t.bullpen.filter(x=>x!==w.id);if(t.closer===w.id)t.closer=null;moved.push(w.name);}
  if(moved.length&&!t.isUser)autoLineup(t);return moved;}
// ---- 시즌 끝 · 주간 ----
function lrSeasonEnd(s){svcSeasonEnd();cbtSeasonEnd();}
function lrWeek(){const ut=userTeam();const lg=ut.league;
  if(S.week===1)qoAI();
  if(S.week===3&&playLg()==='US'){r5AI();for(const t of lrAI()){if(rnd()<0.4){const c=r5Pool().filter(p=>p.teamId!==t.id&&calcOvr(p)>=levelOf(t)-6)[0];if(c&&t.roster.length<BAL.LR.US.roster){const from=S.teams[c.teamId];removeFromTeam(from,c);addToTeam(c,t,{...(c.contract||{salary:minSal(),years:1})});c.transfers.push({s:S.season,from:from.name,to:t.name,fee:r5Fee(),kind:'룰5 드래프트'});}}}if(!(S.r5&&S.r5.s===S.season))S.r5={s:S.season,done:true,auto:true};}
  if(S.week===4)resvDeadline();
  for(const t of shuffle(lrAI()))try{if(t.roster.length<(LR(t.league).roster||36)-4)aiSignFA(t,2);}catch(e){}}
// 화면: 리그 제도표
function lrRows(lg){const R=LR(lg);if(!R)return [];const f=R.fgn;const K=BAL.FA_COMP;
  const comp=lg==='KR'?`A(구단 연봉 1~3위 · 리그 30위 안) 보호 ${K.A.prot}명 밖 1명 + 연봉 ${K.A.p*100}% 또는 ${K.A.c*100}% · B 보호 ${K.B.prot}명 밖 1명 + ${K.B.p*100}% 또는 ${K.B.c*100}% · C ${K.C.c*100}%`:lg==='JP'?`A(구단 일본인 연봉 1~3위) 보호 28명 밖 1명 + 연봉 50% 또는 80% · B(4~10위) 1명 + 40% 또는 60% · C(11위~) 없음 · 외국인 제외`:lg==='TW'?`A(구단 연봉 1~12위) 연봉 125%, 또는 75% + 보호 25명 밖 1명 · B 75%`:`퀄리파잉 오퍼(리그 연봉 상위 ${R.qoTop}명 평균 · 1년)를 거절하고 떠나면 원 소속 구단에 보상 지명권, 데려간 구단은 2라운드 지명권을 잃음`;
  const fg=lg==='KR'?`${BAL.FGN.max}명 + 아시아쿼터 1명`:!f?'제한 없음':lg==='JP'?`1군 등록 ${f.ent}명(투수 · 야수 각 ${f.pit}명까지) · 한 경기 ${f.game}명 · 선수단은 제한 없음 · 일본 1군 ${R.local}시즌을 채우면 외국인 수에서 빠짐`:`1군 등록 ${f.ent}명 · 한 경기 ${f.game}명`;
  const resv=lg==='US'?`0~3년차 구단이 연봉 결정 · 3~6년차(상위 ${Math.round(R.super2*100)}% 2년차 포함) 연봉 조정 · 제시하지 않으면 논텐더(자유계약)`:`계약이 끝나도 FA 전에는 보류 — 연봉 재계약${R.adj?' (합의가 안 되면 연봉 조정)':''}`;
  const rows=[['1군 등록',`${R.entry}명`],['선수단',lg==='US'?`40인 명단 + 마이너`:`1군 + 2군 ${R.roster}명 안팎 + 육성군`],['외국인',fg],['FA 자격',`1군 ${R.fa}시즌${R.faCol!==R.fa?` (대학 출신 ${R.faCol}시즌)`:''}${R.reFA?` · 재자격 ${R.reFA}시즌`:''}${R.osFA?` · 해외 진출 ${R.osFA}시즌${lg==='TW'?'(구단 동의)':''}`:''}`],['1시즌 기준',`1군 등록 ${Math.round(R.svcR*100)}% 이상(모자라면 비율만큼)`],['FA 전',resv],['FA 보상',comp],['드래프트',`${R.draft}라운드`],['트레이드 마감',`시즌 ${Math.round(R.tdl*100)}% 지점`]];
  if(lg==='US')rows.push(['옵션',`40인 선수를 1군에서 내릴 때 한 시즌 1년씩 · ${R.opt}년 · 다 쓰면 지명할당(웨이버)`],['룰5',`40인 밖 · 입단 ${R.r5.y19}년(18세 이하 입단 ${R.r5.y18}년) 지난 선수 · 겨울 3주차 · 데려간 팀은 다음 시즌 내내 1군`],['사치세',`리그 연봉 총액 상위 ${Math.round(R.cbt.top*100)}% 경계를 넘는 금액에 20% · 30% · 50%(연속 1 · 2 · 3년+) + 초과 구간 12% · 42.5% · 60% · 2차 구간을 넘으면 첫 지명권 ${R.cbt.pickBack}순위 뒤로`]);
  if(lg==='JP')rows.push(['지명타자','퍼시픽리그 · 센트럴리그는 2027년부터 (게임은 첫 해부터 지명타자)']);
  return rows;}
// ===== v158 (R129): 게임 시작 전 경력 — 데뷔부터 게임에 들어오기 전 시즌까지 가상 기록 · 소속 · 계약 =====
// 처음 볼 때 한 번 만들어 p.pre에 짧게 남긴다(그때 능력 a0 · 시즌마다 소속 · 단계 · 종합 · 연봉, 계약 사건). 기록 숫자는 볼 때마다 a0와 고정 난수로 다시 계산 — 같은 숫자.
// 게임 난수(S.rng)는 잠깐 바꿨다가 그대로 돌려놓음. 경기 계산 · 시상 · 리그 기록 순위 · 명예의 전당에는 쓰지 않는다 — 선수 카드 · 선수 기록 화면에만.
const PRE_V=2;   // v264: 게임 시작 때 팀 기준으로 다시 계산
const PRE_KEYS={KR:['KR1','RES'],JP:['JP','JP2'],US:['US','US2','US3'],TW:['TW'],MX:['MX'],CB:['CB'],AU:['AU'],CN:['CN']};
const PRE_DEB={KR:19,JP:19,TW:20,US:19,MX:19,CB:18,AU:19,CN:20};
const PRE_ECON={KR:1,JP:1.6,TW:0.35,US:4.8,MX:0.3,CB:0.12,AU:0.2,CN:0.1};
function preRate(a){return a<=22?3:a<=25?2:a<=28?0.8:a<=31?0:a<=33?-1.2:-2;}
function preAgeAt(p,s){return p.age-(S.season-s)-(S.phase==='season'?0:1);}
function preStart(p){if(p.bs!=null)return p.bs;if(p.id<(S.pid0||Infinity))return 1;let b=null;for(const x of S.pidS||[])if(x[1]<=p.id)b=x[0];return b;}   /* 게임 중 만든 선수: S.pidS(시즌마다 첫 id)로 들어온 시즌 */
function preSkip(p){return !!(p.draft||(p.transfers||[]).some(x=>/^드래프트|최소 인원 보충/.test(x.kind||'')));}
function preHome(p){const n=p.nat||'KR';return PRE_KEYS[n]?n:'US';}
function preLT(k){return k==='KR1'?['KR',1]:k==='RES'?['KR',2]:/\d$/.test(k)?[k.slice(0,-1),+k.slice(-1)]:[k,1];}
function preKo(lg,tier){return tier<=1?'':lg==='KR'?'2군':farmKo(lg,tier);}
function preH(p,k){let x=hsh(p.id,1580+k)|0;x^=x>>>15;x=Math.imul(x,0x2c1b3c6d);x^=x>>>12;x=Math.imul(x,0x297a2d39);x^=x>>>15;return x>>>0;}
function preMake(p){
  const out={v:PRE_V,r:[],c:[]};const bs=preStart(p);if(bs==null||preSkip(p))return out;
  const end=bs-1;const ageEnd=preAgeAt(p,end);const t=(()=>{const tr=(p.transfers||[]).filter(x=>x&&x.s>=bs&&x.from).sort((a,b)=>a.s-b.s)[0];if(tr){const o=Object.values(S.teams).find(x=>x.name===tr.from);if(o)return o;}return p.teamId!=null?S.teams[p.teamId]:null;})();const curLg=t?t.league:null;   /* v264 (평가봇 v263 ⑤: 트레이드로 온 31세가 1년 뒤 「프랜차이즈 · 우리가 키운 · 1군 11시즌」) — 게임 전 경력의 마지막 팀 = 게임 시작 때 팀(첫 이적의 「보낸 구단」) */
  const fgnNow=!!(t&&isFgnIn(p,curLg));const L=t&&!fgnNow&&PRE_KEYS[curLg]?curLg:preHome(p);const H=k=>preH(p,k);
  const deb=((L==='KR'||L==='JP')&&isCol(p)?23:L==='US'&&isCol(p)?22:PRE_DEB[L]||19)+H(1)%2;
  const kAbroad=fgnNow&&bs===1&&ageEnd>=28&&H(2)%3===0?1:0;   // 외국인: 나이가 있으면 한 시즌 먼저 와 있었던 걸로
  const sDeb=Math.max(end-(ageEnd-deb),end-17);if(sDeb>end)return out;
  const o0=calcOvr(p);const A0=preAgeAt(p,S.phase==='season'?S.season:S.season+1);
  const ovrAt=a=>{let o=o0;for(let x=a;x<A0;x++)o-=preRate(x);return clamp(o,30,99);};
  const keys=PRE_KEYS[L];const tiers=keys.map(k=>BAL.LEVEL_OVR[k]||60);
  // 1군 시즌 수 — 지금 리그 출신이면 1군 경력(p.svcL) 가운데 게임 전 몫과 맞춘다(계약 탭 「1군 경력」과 같은 수)
  let need1=null;if(L===curLg&&BAL.LR[L]){let era=0;for(const h of p.hist||[])if(h.s>=bs&&!h.w&&h.lg===keys[0]){const g=(h.st&&(h.st.g||h.st.pG))||0;era+=Math.min(1,g/(isPitcher(p)?25:60));}need1=Math.max(0,Math.round(svcOf(p,L)-era));}
  const n=end-sDeb+1-kAbroad;const rows=[];
  for(let i=0;i<n;i++){const s=sDeb+i;const a=preAgeAt(p,s);const ov=r1(ovrAt(a)+((H(10+i)%5)-2)*0.4);let tier;
    if(need1!=null)tier=i>=n-need1?1:keys.length>2&&ov<tiers[1]-4?3:Math.min(2,keys.length);
    else{tier=keys.length;for(let j=0;j<keys.length;j++)if(ov>=tiers[j]-5){tier=j+1;break;}}
    rows.push({s,a,ov,tier});}
  if(kAbroad)rows.push({s:end,a:ageEnd,ov:r1(ovrAt(ageEnd)),tier:1,abroad:1});
  // 소속: 뒤에서부터 한 팀에 2~6시즌씩, 마지막은 지금 팀(같은 리그일 때). 계약 기간 중에는 FA로 옮기지 않음
  const TL=Object.values(S.teams).filter(x=>x.league===L&&!(x.since>1)).sort((a,b)=>a.id-b.id);
  let cur=L===curLg&&t?t:(TL.length?TL[H(3)%TL.length]:null);let left=2+H(4)%5,k=5;
  for(let i=rows.length-1;i>=0;i--){const r=rows[i];if(r.abroad){r.team=t.id;continue;}
    if(left<=0&&TL.length>1){const c2=TL.filter(x=>x!==cur);cur=c2[H(k++)%c2.length];left=2+H(k++)%5;}r.team=cur?cur.id:null;left--;}
  // 연봉 · 계약 사건: 입단 → 이적(FA는 1군 경력이 자격을 채운 뒤만) → 지금 계약
  const eL=L==='KR'?1:(LG_ECON[L]||PRE_ECON[L]||1);const PM=PAY_MIN[L];const minL=PM?PM[0]:BAL.SALARY_MIN,minF=PM?PM[1]:BAL.SALARY_MIN;   /* v159: 그 리그 최저 연봉(1군 · 하부) · 계약금은 그 리그 살림 크기 */
  const salFgn=p.contract?p.contract.salary:0;const salNow=p.contract&&p.contract.salary&&L===curLg?p.contract.salary:salaryFor(p,L);
  const salOf=ov=>Math.max(minL,Math.round(salNow*baseVal(ov)/baseVal(o0)/10)*10);
  const fa=faNeed(p,L)||(L==='US'?6:9);const c=out.c;const d0=rows[0];const m0=d0.ov-tiers[0];
  const rd=m0>=-12?1:m0>=-16?2:m0>=-20?3+H(6)%3:6+H(7)%5;const bon=Math.round((rd===1?4000+H(8)%6000:rd===2?1600+H(8)%1000:rd<=5?800+H(8)%600:600)*eL/10)*10;
  const amateur=L==='CB'||(L==='US'&&p.nat!=='US')||(L==='MX'&&H(9)%2===0);
  c.push([d0.s,d0.team,amateur?'아마추어 계약':L==='JP'?`드래프트 ${rd}순위`:`드래프트 ${rd}라운드`,bon,0,0,0]);
  let sv=0,last=minF,fixTo=-99,fixSal=0;
  for(let i=0;i<rows.length;i++){const r=rows[i];
    r.sh=r.tier>1?0.75:(m=>m>=2?0.9:m>=-2?0.7:m>=-5?0.45:0.25)(r.ov-tiers[0]);
    if(i>0&&r.team!==rows[i-1].team){if(r.abroad)c.push([r.s,r.team,'외국인 계약',0,salFgn,1,0]);
      else if(sv>=fa&&r.tier===1&&r.s>fixTo){const y=2+H(20+i)%3;fixTo=r.s+y-1;fixSal=salOf(r.ov);c.push([r.s,r.team,`FA ${y}년`,0,fixSal,y,fixSal*y]);}
      else c.push([r.s,r.team,r.s<=fixTo||H(30+i)%4?'트레이드':'방출 뒤 입단',0,0,0,0]);}
    let sal=r.abroad?salFgn:r.s<=fixTo?fixSal:r.tier>1?Math.round(minF*(1+Math.max(0,r.ov-tiers[r.tier-1])*0.08)/10)*10:salOf(r.ov);
    if(i===0)sal=r.tier>1?minF:minL;if(r.tier===1&&!r.abroad&&r.s>fixTo&&sal<last*0.7&&r.ov>=tiers[0]-6)sal=Math.round(last*0.85/10)*10;   // 1군 선수 연봉은 한 해에 크게 깎이지 않음
    r.sal=Math.max(r.tier>1?minF:minL,sal);last=r.sal;if(r.tier===1&&!r.abroad)sv++;}
  // 지금 계약이 게임 전에 시작했을 수도 (남은 해가 3년 이하면 반반)
  if(p.contract&&rows.length&&(L===curLg||fgnNow)){const lr=rows[rows.length-1];if(lr.team===p.teamId&&p.contract.years<=3&&H(40)%2&&lr.s>fixTo){lr.sal=p.contract.salary;const y=p.contract.years+1;const isFA=sv>=fa&&!fgnNow;
    const pv=c[c.length-1];const kind=fgnNow?'외국인 계약':isFA?`FA ${y}년`:y>1?`다년 계약 ${y}년`:'연봉 계약';const tot=isFA||y>1?p.contract.salary*y:0;
    if(pv&&pv[0]===lr.s&&pv[1]===lr.team){pv[2]=pv[2]==='트레이드'?pv[2]:kind;pv[4]=p.contract.salary;pv[5]=y;pv[6]=pv[2]===kind?tot:0;}else c.push([lr.s,lr.team,isFA?`FA 잔류 ${y}년`:kind,0,p.contract.salary,y,tot]);}}
  // 외국인으로 지금 팀에 온 선수: 게임 첫 시즌에 들어온 계약
  if(fgnNow&&p.contract&&!rows.some(r=>r.team===p.teamId))c.push([bs,p.teamId,'외국인 계약',0,p.contract.salary,p.contract.years,0]);
  out.a0=(isPitcher(p)?PIT_KEYS:BAT_KEYS).map(kk=>r1(p.attrs[kk]));out.o0=r1(o0);
  out.r=rows.map(r=>[r.s,r.team,r.abroad?leagueKey(t):keys[r.tier-1],r.a,Math.round(r.ov*10),Math.round(r.sh*100),r.sal]);return out;}
function preCareer(p){if(!p)return null;if(!p.pre||p.pre.v!==PRE_V){const r0=S.rng;try{p.pre=preMake(p);}finally{S.rng=r0;}}return p.pre;}
// 시즌 줄로 펼침 — 기록 숫자는 a0(처음 볼 때 능력)와 시즌마다 고정 난수로 계산
// ===== v165 (R136): 육성의 맛 — 지명 기록 · 우리가 키운 선수 · 프랜차이즈 · 해외 진출 요청(포스팅) · 각성 · 육성 결산 =====
// 난수는 게임 난수(S.rng)를 쓰지 않고 idHash(선수 · 시즌)로 — 다른 결과가 흔들리지 않게
function yr(s){return 2025+(s!=null?s:S.season);}   /* v169 (R140): 소식 · 화면의 시즌은 연도로 */
const POST_TG={KR:['US','JP'],TW:['US','JP'],JP:['US']};   // 해외 진출 요청을 받는 리그 → 갈 수 있는 리그(수준 높은 쪽 먼저)
const DEV_FX={frSeas:7,frSt:4,frTicket:0.02,frTicketMax:3,frLeave:3,frFA:2,frRenew:0.92,hgRenew:0.96,awkAge:24,awkGap:5,awkP:[0.08,0.04,0.01],awkPot:[3,6],postAskMax:2,postNo:12};
function teamByName(n){if(!n)return null;for(const id in S.teams)if(S.teams[id].name===n)return S.teams[id];return null;}
function lgSize(lg){return lg==='KR'?krTeams().length:(compTeams(lg).length||10);}
// 지명 기록: 게임 중 지명은 p.dft, 예전 저장은 이적 기록 「드래프트 n순위」, 게임 전부터 있던 선수는 게임 전 계약 첫 줄
function dftOf(p){if(!p)return null;if(p.dft)return p.dft;if(p.dft===0&&!(S.pid0&&p.id<S.pid0&&p.userLink&&p.dftU!==1))return null;
  const tr=(p.transfers||[]).find(x=>/^드래프트 \d+순위/.test(x.kind||''));
  if(tr){const T=teamByName(tr.to);const n=+tr.kind.match(/(\d+)순위/)[1];return p.dft={s:tr.s,team:T?T.id:null,r:Math.ceil(n/(T?lgSize(T.league):10)),n,k:'d'};}
  if(p.youth){const f=(p.transfers||[]).find(x=>x.to&&x.to!=='FA');const T=f&&teamByName(f.to);if(T)return p.dft={s:f.s,team:T.id,k:'y'};}
  if(S.pid0&&p.id<S.pid0){if(!p.userLink){p.dft=0;return null;}const had=p.pre!=null;const c=preCons(p)[0];if(!had)delete p.pre;   /* 게임 전 계약 첫 줄만 읽고, 경력 줄은 저장하지 않음(저장 크기) */
    p.dftU=1;if(c&&/^드래프트/.test(c.kind)){const m=c.kind.match(/(\d+)라운드/);return p.dft={s:c.s,team:c.team,r:m?+m[1]:0,k:'p'};}}
  p.dft=0;return null;}
/* v258 (평가봇 v257 ②: 노랑 = 상대 영입 제안 수락 → 한국 7판 모두 키운 선수 판매 · 22세 유망주 5판): 키운 선수 = 25세 이하 · 우리 지명/유소년 또는 입단 뒤 +8 · 보는 잠재가 1군 수준 이상 */
function grownKeep(p,t){t=t||userTeam();if(!p||!t||p.teamId!==t.id||p.age>25)return false;const est=p.scout?p.scout.est:p.pot;const gr=p.joinSnap&&p.joinSnap.ovr!=null?calcOvr(p)-p.joinSnap.ovr:0;return (homegrown(p,t)||gr>=8)&&(est||0)>=levelOf(t);}
function homegrown(p,t){const d=dftOf(p);t=t||userTeam();return !!(d&&t&&d.team===t.id);}
function dftLabel(d){if(!d)return '';return d.k==='y'?'유소년 계약':`${d.r?d.r+'라운드':''}${d.n?` ${d.n}순위`:''}`.trim()||'드래프트';}
// 1군 줄이 「주전 시즌」인가 — 그 리그 시즌 경기 수에 견줌(게임 전 경력은 실제 경기 수)
function starterRow(r,isP){const st=r.st||{};const lg=String(r.lg||'KR').replace(/\d$/,'');const G=r.pre?(lg==='KR'?144:((BAL.LEAGUES[lg]||{}).games||144)):lgGames(lg==='KR'?'KR':lg);return isP?((st.pGS||0)>=G*0.12||(st.pG||0)>=G*0.35):(st.g||0)>=G*0.55;}
function frStat(p,t){t=t||userTeam();const isP=isPitcher(p);const R=careerRows(p).filter(r=>r.t1&&r.team===t.id);const ss=new Set(R.map(r=>r.s));const st=new Set(R.filter(r=>starterRow(r,isP)).map(r=>r.s));return {n:ss.size,st:st.size};}
function isFr(p,t){t=t||userTeam();return !!(p&&p.fr&&t&&p.fr.team===t.id);}
function frCheck(t,quiet){t=t||userTeam();const out=[];if(!t)return out;for(const id of t.roster.concat(t.dev||[])){const p=P_(id);if(p&&p.fr&&p.fr.team===t.id&&!p.fr.ok){const F=frStat(p,t);if(F.n<DEV_FX.frSeas)delete p.fr;else p.fr.ok=1;}}   /* v264: 게임 전 경력 기준이 바뀌어(PRE_V 2) 트레이드 선수에게 잘못 붙은 프랜차이즈를 한 번 다시 잼 */
  for(const id of t.roster.concat(t.dev||[])){const p=P_(id);if(!p||p.fr||isFgnIn(p,t.league))continue;if(svcOf(p,t.league)<DEV_FX.frSeas-0.5)continue;
  const had=p.pre!=null;const F=frStat(p,t);if(!had&&!p.userLink)delete p.pre;if(F.n>=DEV_FX.frSeas&&F.st>=DEV_FX.frSt){p.fr={s:S.season,team:t.id,n:F.n,hg:homegrown(p,t)?1:0};out.push(p);if(!quiet)news(`[프랜차이즈] ${josa(p.name,'이','가')} 우리 구단의 프랜차이즈 스타가 됨 — 1군 ${F.n}시즌${p.fr.hg?' · 우리가 키운 선수':''}`,'growth');}}return out;}
function frCount(t){return t?t.roster.map(P_).filter(p=>isFr(p,t)).length:0;}
function frTicketF(t){if(!t||!t.isUser)return 1;return 1+DEV_FX.frTicket*Math.min(DEV_FX.frTicketMax,frCount(t));}
// 프랜차이즈를 떠나보낼 때 — 팬 실망(구단 인기 −), 해외 진출(포스팅)은 응원(+1)
function frLeave(p,from,how){if(!from||!from.isUser||!isFr(p,from))return;if(how==='post'){from.rep=Math.min(100,(from.rep||0)+1);news(`[팬] 프랜차이즈 ${p.name}의 해외 도전을 팬들이 응원함 — 구단 인기 +1`,'growth');return;}
  const d=how==='fa'?DEV_FX.frFA:DEV_FX.frLeave;from.rep=Math.max(0,(from.rep||0)-d);news(`[팬] 프랜차이즈 스타 ${josa(p.name,'을','를')} 떠나보낸 데 팬들이 실망 — 구단 인기 −${d}`,'growth');}
// 은퇴식 · 영구결번 (우리 구단 프랜차이즈가 은퇴하면 등번호를 영구결번으로 할지 묻는다)
function frRetire(p,s){const ut=userTeam();if(!p.fr||p.fr.team!==ut.id)return;const no=p.no||jerseyOf(p);ut.rep=Math.min(100,(ut.rep||0)+2);news(`[은퇴식] ${p.name} 은퇴식 — 우리 구단 1군 ${p.fr.n}시즌${p.fr.hg?' · 우리가 키운 선수':''} · 구단 인기 +2`,'growth');
  if(no&&!(ut.retNo||[]).some(x=>x.no===no)){S.retAsk=(S.retAsk||[]).filter(x=>x.pid!==p.id);S.retAsk.push({pid:p.id,no,s,name:p.name});}}
function retNoDo(pid,yes){const ut=userTeam();const A=(S.retAsk||[]).find(x=>x.pid===pid);if(!A)return {ok:false,msg:'정할 은퇴 선수가 없음'};S.retAsk=S.retAsk.filter(x=>x!==A);
  if(!yes)return {ok:true,msg:`${A.name} 등번호 ${A.no}번은 그대로 씀`};ut.retNo=ut.retNo||[];ut.retNo.push({no:A.no,pid,name:A.name,s:A.s});ut.rep=Math.min(100,(ut.rep||0)+1);
  for(const id of ut.roster.concat(ut.dev||[])){const q=P_(id);if(q&&q.no===A.no){q.no=null;jerseyOf(q);}}
  news(`[영구결번] ${A.name}의 ${A.no}번을 영구결번으로 — 구단 인기 +1`,'growth');return {ok:true,msg:`${A.no}번 영구결번`};}
// ----- 해외 진출 요청(포스팅): 1군 경력이 리그 기준(한국 7시즌 · 일본 · 대만은 구단 동의만)을 채운 전성기 선수가 겨울에 요청 -----
function postTarget(p,t){const tg=POST_TG[t.league];if(!tg||!p||isFgnIn(p,t.league)||p.age>32)return null;const R=BAL.LR[t.league];if(svcOf(p,t.league)<(R&&R.post||0))return null;const o=calcOvr(p);return tg.find(x=>o>=BAL.LEVEL_OVR[x]-3)||null;}
function postFee(tot){const T1=700000,T2=1400000;return Math.round((0.2*Math.min(tot,T1)+0.175*clamp(tot-T1,0,T1)+0.15*Math.max(0,tot-T2))/100)*100;}   // 실제 규정: 보장액 2,500만 달러까지 20% · 다음 2,500만 17.5% · 5,000만 넘는 부분 15% (1 = 5만원, 1달러 ≈ 1,400원)
function postBids(pid){const p=P_(pid);const ut=userTeam();const tg=p&&postTarget(p,ut);if(!tg)return [];const o=calcOvr(p);const isP=isPitcher(p);
  const out=[];for(const t of overseasTeams().filter(x=>x.league===tg&&!x.isUser&&activeT(x))){const same=t.roster.map(P_).filter(q=>q&&(isP?isPitcher(q)&&(q.pos==='SP')===(p.pos==='SP'):q.pos===p.pos)&&(q.tier||1)===1).map(calcOvr).sort((a,b)=>b-a);const bar=(same[isP&&p.pos==='SP'?4:0]||0);
    const h=idHash(p.id,t.id*31+S.season);if(o<bar-2||h<0.45)continue;const sal=Math.round(salaryFor(p,tg,1)*(0.9+h*0.45)/100)*100;const yrs=p.age<=26?4+(h>0.8?1:0):p.age<=29?3+(h>0.75?1:0):2;const tot=sal*yrs;out.push({team:t.id,tn:t.name,sal,yrs,tot,fee:postFee(tot)});}
  return out.sort((a,b)=>b.tot-a.tot).slice(0,5);}
function postAskGen(s){const ut=userTeam();if(!POST_TG[ut.league])return;S.postReq=(S.postReq||[]).filter(r=>r.s>=s-1&&r.st!=='ask');
  const c=ut.roster.map(P_).filter(p=>p&&!S.pendingFA.includes(p.id)&&postTarget(p,ut)&&p.contract&&p.contract.years>0).sort((a,b)=>calcOvr(b)-calcOvr(a)).slice(0,DEV_FX.postAskMax);
  for(const p of c){const tg=postTarget(p,ut);S.postReq.push({pid:p.id,tg,s,st:'ask'});news(`[해외 진출 요청] ${josa(p.name,'이','가')} ${BAL.LEAGUES[tg].name} 도전을 허락해 달라고 요청 — 2주차까지 답`,'growth');}}
function postReqs(){return (S.postReq||[]).filter(r=>r.st==='ask'&&P_(r.pid)&&P_(r.pid).teamId===S.userTeamId);}
function postReqInfo(pid){const p=P_(pid);const ut=userTeam();const r=(S.postReq||[]).find(x=>x.pid===pid&&x.s===S.season)||(S.postReq||[]).filter(x=>x.pid===pid).slice(-1)[0];if(!p||!r)return null;const B=r.st==='ask'?postBids(pid):[];const R=BAL.LR[ut.league];
  return {p,r,tg:r.tg,lgName:BAL.LEAGUES[r.tg].name,svc:svcOf(p,ut.league),need:R?R.post:0,bids:B,best:B[0]||null,res:r.res||null};}
function postDecide(pid,ok){const ut=userTeam();const r=(S.postReq||[]).find(x=>x.pid===pid&&x.st==='ask');const p=P_(pid);if(!r||!p||p.teamId!==ut.id)return {ok:false,msg:'답할 요청이 없음'};
  if(!ok){r.st='no';p.postNo=S.season;const pn=postNoHit(p);news(`[해외 진출] ${p.name}의 요청을 거절 — 사기 −${pn}`,'growth');return {ok:true,msg:`거절 · 사기 −${DEV_FX.postNo}`};}
  const B=postBids(pid);for(const b of B){const T=S.teams[b.team];const fr=isFr(p,ut);if(transferPlayer(p.id,T.id,b.fee,{salary:b.sal,years:b.yrs},'해외 진출(포스팅)')){p.homecoming=ut.id;p.postFrom={team:ut.id,s:S.season};r.st='done';r.res={team:T.id,tn:T.name,sal:b.sal,yrs:b.yrs,fee:b.fee};if(fr)frLeave(p,ut,'post');
      try{const BB=budget();BB.xfer+=b.fee;}catch(e){}   /* v261 (R234 — 평가봇 v260 ②): 이적료는 영입 예산으로 바로 — 빈자리 보강에 씀 */news(`[해외 진출] ${p.name} → ${T.name} · ${b.yrs}년 ${money(b.tot)} · 이적료 ${money(b.fee)} 입금 · 영입 예산 +${money(b.fee)}`,'alumni');return {ok:true,msg:`${T.name} · 이적료 ${money(b.fee)}`,res:r.res};}}
  r.st='none';p.morale=clamp((p.morale==null?60:p.morale)-3,0,100);news(`[해외 진출] ${p.name}: 입찰한 구단이 없어 잔류함`,'growth');return {ok:true,msg:'입찰 구단 없음 — 잔류',none:true};}
function postNoCost(p,n){n=n==null?(p.postNoN||0)+1:n;return Math.max(3,Math.round(DEV_FX.postNo/Math.pow(2,n-1)));}
function postNoHit(p){p.postNoN=(p.postNoN||0)+1;const pn=postNoCost(p,p.postNoN);p.morale=clamp((p.morale==null?60:p.morale)-pn,0,100);return pn;}   /* v263: 거절 사기 감소는 요청마다 줄어듦(12 → 6 → 3) */
function postWeek(){if(S.week!==2)return;for(const r of postReqs()){const p=P_(r.pid);r.st='no';r.auto=1;p.postNo=S.season;const pn=postNoHit(p);news(`[해외 진출] ${p.name}의 요청에 답하지 않아 거절로 처리 — 사기 −${pn}`,'growth');}}
// ----- 각성: 어린 선수(24세 이하)가 출전 기회를 받으면 잠재력이 깨어날 수 있음 — 모든 구단 같은 규칙 -----
function awakenSeasonEnd(s){const out=[];for(const id in S.players){const p=S.players[id];if(!p||p.retired||p.teamId==null||p.age>DEV_FX.awkAge+1)continue;const ovr=calcOvr(p);if(p.pot-ovr<DEV_FX.awkGap||(p.ms&&p.ms.awk))continue;const t=S.teams[p.teamId];if(!t)continue;
  const isP=isPitcher(p);const H=(p.hist||[]).filter(h=>h&&h.s===s&&!h.w&&(h.lg==='KR1'||!/\d$/.test(h.lg||'')));let tier=2;if(H.some(h=>starterRow({st:h.st,lg:h.lg},isP)))tier=0;else if((p.rhist||[]).some(h=>h&&h.s===s&&h.st&&((h.st.g||0)>=lgGames(t.league)*0.5||(h.st.pG||0)>=lgGames(t.league)*0.25))||H.some(h=>(h.st.g||0)+(h.st.pG||0)>=lgGames(t.league)*0.2))tier=1;
  if(idHash(p.id,9001+s)>=DEV_FX.awkP[tier])continue;const dp=DEV_FX.awkPot[0]+Math.floor(idHash(p.id,9101+s)*(DEV_FX.awkPot[1]-DEV_FX.awkPot[0]+1));const g0=p.pot;p.pot=Math.min(99,p.pot+dp);p._cap=null;p.ms=Object.assign(p.ms||{},{awk:{s,d:r1(p.pot-g0),w:tier}});out.push(p);
  if(p.teamId===S.userTeamId)news(`[각성] ${p.name}(${p.age}세)의 잠재력이 깨어남 — 잠재 +${r1(p.pot-g0)} (${['1군 주전으로 뛴 시즌','꾸준히 출전한 시즌','적은 출전 속에서'][tier]})`,'growth');else if(p.exUser)news(`[출신] ${p.name}(${t.name}) 잠재력 각성 — 잠재 +${r1(p.pot-g0)}`,'alumni');}
  return out;}
// ----- 육성 결산(시즌 끝 결산 창 「육성」 칸) -----
function devSeasonEnd(s){const ut=userTeam();const aw=awakenSeasonEnd(s);const fr=frCheck(ut);try{frCheckAI();}catch(e){}postAskGen(s);let recs=[];try{recs=recSeasonEnd(s);}catch(e){}
  const ids=ut.roster.concat(ut.dev||[]);const hg=ids.map(P_).filter(p=>p&&homegrown(p,ut));
  const deb=hg.filter(p=>p.deb&&p.deb.s===s).map(p=>({id:p.id,name:p.name,d:dftLabel(dftOf(p)),ds:dftOf(p).s}));
  const stN=hg.filter(p=>p.ms&&p.ms.st&&p.ms.st.s===s).map(p=>({id:p.id,name:p.name}));
  const ab=Object.values(S.players).filter(p=>p&&(p.userLink||p.exUser)&&!p.retired&&p.teamId!=null&&p.teamId!==ut.id&&S.teams[p.teamId]&&S.teams[p.teamId].league!==ut.league&&(homegrown(p,ut)||(p.fr&&p.fr.team===ut.id)||p.postFrom)).map(p=>{const h=(p.hist||[]).filter(x=>x.s===s&&!x.w).slice(-1)[0];return {id:p.id,name:p.name,tn:S.teams[p.teamId].name,lg:S.teams[p.teamId].league,tier:p.tier||1,st:!!(h&&starterRow({st:h.st,lg:h.lg},isPitcher(p)))};});
  const D={s,rec:recs,aw:aw.filter(p=>p.teamId===ut.id).map(p=>({id:p.id,name:p.name,d:p.ms.awk.d})),fr:fr.map(p=>({id:p.id,name:p.name,n:p.fr.n,hg:p.fr.hg})),deb,stN,ab,hg:hg.length,frN:frCount(ut),post:(S.postReq||[]).filter(r=>r.s===s&&r.st==='ask').map(r=>({id:r.pid,name:P_(r.pid).name,tg:r.tg}))};
  if(S.lastRecap&&S.lastRecap.s===s)S.lastRecap.dev=D;S.devRecap=D;return D;}
// ----- 우리가 키운 선수(육성 앨범) · 지명 동기 -----
function albumRows(){const ut=userTeam();const rows=[];for(const id in S.players){const p=S.players[id];if(!p||!(p.userLink||p.exUser||p.coached))continue;if(!homegrown(p,ut)&&!(p.fr&&p.fr.team===ut.id))continue;rows.push(albumRow(p,ut));}   /* 우리가 키운 선수 + 우리 구단 프랜차이즈 */
  const w=r=>r.where==='us1'?0:r.where==='os'?1:r.where==='us2'?2:r.where==='kr'?3:4;return rows.sort((a,b)=>w(a)-w(b)||b.ovr-a.ovr);}
function albumRow(p,ut){const d=dftOf(p);const t=p.teamId!=null?S.teams[p.teamId]:null;const mine=t&&t.id===ut.id;const ent=mine&&ut.entry?ut.entry.includes(p.id):mine&&ut.roster.includes(p.id);
  const where=p.retired?'ret':mine?(ent?'us1':'us2'):t&&t.league!==ut.league?'os':t?'kr':'fa';return {p,id:p.id,name:p.name,d,dl:dftLabel(d),ovr:Math.round(calcOvr(p)),pot:Math.round(p.pot),age:p.age,where,tn:t?t.name:'',lg:t?t.league:null,tier:p.tier||1,fr:!!(p.fr&&p.fr.team===ut.id),hg:!!(d&&d.team===ut.id),retNo:(ut.retNo||[]).find(x=>x.pid===p.id)||null,ms:Object.keys(p.ms||{}).concat(p.deb&&p.deb.s?['deb']:[])};}
function draftClasses(){const ut=userTeam();const by={};for(const r of albumRows()){if(!r.hg||!r.d)continue;const k=r.d.s+'|'+(r.d.k==='y'?'y':'d');(by[k]=by[k]||{s:r.d.s,y:r.d.k==='y',rows:[]}).rows.push(r);}
  for(const pk of (S.draft&&S.draft.picks)||[])if(pk.team===ut.id&&pk.gaveUp){const p=P_(pk.pid);const k=S.season+'|d';(by[k]=by[k]||{s:S.season,y:false,rows:[]});}
  return Object.values(by).map(c=>{c.rows.sort((a,b)=>(a.d.n||99)-(b.d.n||99));c.n1=c.rows.filter(r=>r.where==='us1').length;c.os=c.rows.filter(r=>r.where==='os').length;return c;}).sort((a,b)=>b.s-a.s||a.y-b.y);}
// 선수 연표: 지명 → 데뷔 → 첫 기록 → 주전 → 올스타 → 각성 → 프랜차이즈 → 해외 → 은퇴
function storyOf(p){const o=[];const d=dftOf(p);if(d){const T=S.teams[d.team];o.push({s:d.s,t:`${T?T.name.split(' ').pop():''} ${d.k==='y'?'유소년 계약':d.k==='p'?`${d.r?d.r+'라운드 ':''}지명`:`${dftLabel(d)} 지명`}`});}
  {const ut=userTeam();const R=careerRows(p);if(p.deb&&p.deb.s)o.push({s:p.deb.s,t:'1군 데뷔'});else{const f=R.find(r=>r.t1);if(f)o.push({s:f.s,t:'1군 데뷔'});}
    for(const c of preCons(p).slice(1))if(!/잔류|드래프트/.test(c.kind)&&c.tn)o.push({s:c.s,t:`${c.tn.split(' ').pop()} ${c.kind.replace(/ · .*/,'')}`});
    for(const x of p.transfers||[])if(x.to&&x.to!=='FA'&&!/드래프트|해외|포스팅|복귀|임대/.test(x.kind||'')&&!(d&&d.k==='y'&&x.to===(S.teams[d.team]||{}).name&&x.s===d.s))o.push({s:x.s,t:`${x.to.split(' ').pop()} ${x.kind||'이적'}`});}
  const m=p.ms||{};if(m.hr1)o.push({s:m.hr1.s,t:'첫 홈런'});if(m.w1)o.push({s:m.w1.s,t:'첫 승'});if(m.sv1)o.push({s:m.sv1.s,t:'첫 세이브'});if(m.st)o.push({s:m.st.s,t:'주전 정착'});if(m.awk)o.push({s:m.awk.s,t:`각성 · 잠재 +${m.awk.d}`});if(m.as)o.push({s:m.as.s,t:'올스타'});
  for(const x of m.rec||[])o.push({s:x[0],t:`통산 ${x[2]}${REC_KO[x[1]]}`});
  if(p.fr)o.push({s:p.fr.s,t:'프랜차이즈 스타'});if(m.ab)o.push({s:m.ab.s,t:`해외 진출 · ${String(m.ab.tn||'').split(' ').pop()}`});if(m.os)o.push({s:m.os.s,t:'해외 주전'});if(m.osx)o.push({s:m.osx.s,t:'해외 정착(주전 3시즌)'});if(p.retired)o.push({s:p.retiredSeason,t:'은퇴'});
  return o.sort((a,b)=>a.s-b.s);}
// v169 (R140): 우리(더 높은 리그 구단)가 다른 리그의 자국 선수를 데려올 때 — 그 리그 해외 진출 규정(1군 시즌 · 이적료)
function postRule(p,t){const ut=userTeam();if(!t||t.isUser||!p||!(POST_TG[t.league]||[]).includes(ut.league)||isFgnIn(p,t.league)||(p.tier||1)>1)return null;const R=BAL.LR[t.league];const need=R&&R.post||0;const sv=svcOf(p,t.league);
  if(sv<need)return {ok:false,why:`${R.name} 1군 ${need}시즌 전(지금 ${Math.floor(sv)}시즌) — 구단이 내주지 않음`};return {ok:true,need,sv};}
// 각성 조짐: 올스타 브레이크에 알림 — 후반기 기용을 고민하게 (시즌 끝 각성과 같은 값으로 판단)
function awakenHint(p,s){s=s==null?S.season:s;if(!p||p.retired||p.age>DEV_FX.awkAge||(p.ms&&p.ms.awk)||p.pot-calcOvr(p)<DEV_FX.awkGap)return 0;const h=idHash(p.id,9001+s);return h<DEV_FX.awkP[2]?3:h<DEV_FX.awkP[1]?2:h<DEV_FX.awkP[0]?1:0;}
const AWK_HINT=['','1군 주전으로 꾸준히 뛰면','꾸준히 출전하면','지금 흐름이면'];
function awakenHalf(){const ut=userTeam();const out=[];for(const id of ut.roster.concat(ut.dev||[])){const p=P_(id);const k=awakenHint(p);if(!k)continue;out.push(id);news(`[조짐] ${p.name}(${p.age}세)가 눈에 띄게 달라짐 — ${AWK_HINT[k]} 시즌 뒤 잠재력이 깨어날 수 있음`,'growth');}if(S.half)S.half.awk=out;return out;}
// 통산 대기록(1군 · 게임 전 경력 포함)
const REC_T={hr:[100,200,300,400,500],h:[1000,1500,2000,2500,3000],pW:[50,100,150,200],pSV:[100,200,300],pSO:[1000,1500,2000,2500]};const REC_KO={hr:'홈런',h:'안타',pW:'승',pSV:'세이브',pSO:'탈삼진'};
function careerTot(p){const o={hr:0,h:0,pW:0,pSV:0,pSO:0};for(const r of careerRows(p))if(r.t1&&r.st)for(const k in o)o[k]+=r.st[k]||0;return o;}
function recKeys(p){return isPitcher(p)?['pW','pSV','pSO']:['hr','h'];}
function recNext(p){const T=careerTot(p);if(hasStat(p.cur))for(const k in T)T[k]+=p.cur[k]||0;const out=[];for(const k of recKeys(p)){const n=REC_T[k].find(x=>x>T[k]);if(n&&T[k]>=n*0.7)out.push({k,ko:REC_KO[k],v:T[k],next:n,left:n-T[k]});}return out;}
function hasStat(st){return !!(st&&((st.g||0)+(st.pG||0)>0));}
function recSeasonEnd(s){const ut=userTeam();const out=[];for(const id of ut.roster.concat(ut.dev||[])){const p=P_(id);if(!p)continue;const T=careerTot(p);const cur={hr:0,h:0,pW:0,pSV:0,pSO:0};for(const h of p.hist||[])if(h&&h.s===s&&!h.w&&h.st&&(h.lg==='KR1'||!/\d$/.test(h.lg||'')))for(const k in cur)cur[k]+=h.st[k]||0;
    for(const k of recKeys(p))for(const x of REC_T[k])if(T[k]>=x&&T[k]-cur[k]<x){p.ms=p.ms||{};p.ms.rec=(p.ms.rec||[]).concat([[s,k,x]]);out.push({id:p.id,name:p.name,t:`통산 ${x}${REC_KO[k]}`});news(`[대기록] ${p.name}, 통산 ${x}${REC_KO[k]} 달성`,'growth');}}return out;}
function devSave(){const ut=userTeam();if(!S.frV){try{frCheck(ut,true);}catch(e){}S.frV=1;}if(S.frV<2){try{frCheckAI();}catch(e){}S.frV=2;}if(S.frV<3){try{frCheck(ut,true);}catch(e){}S.frV=3;}}   /* v264: 트레이드 선수 프랜차이즈 다시 잼 */
function frCheckAI(){const ut=userTeam();for(const id in S.teams){const t=S.teams[id];if(t&&!t.isUser&&t.league===ut.league&&t.roster&&t.roster.length)frCheck(t,true);}}   /* v169: 같은 리그 상대 구단의 프랜차이즈(표시 · 소식) */
function osMs(p,t,ms){p.ms=p.ms||{};if(!p.ms.os)p.ms.os={s:S.season,tn:t.name};p.osN=(p.osN||0)+1;if(p.osN>=3&&!p.ms.osx){p.ms.osx={s:S.season};ms.push('해외 정착 — 주전 3시즌');}}
function preRows(p){const P=preCareer(p);if(!P||!P.r.length)return [];const K=isPitcher(p)?PIT_KEYS:BAT_KEYS;const r0=S.rng;const out=[];
  try{for(const x of P.r){const [s,team,lg,age,ov10,sh,sal]=x;const d=ov10/10-P.o0;const at={};K.forEach((k,i)=>at[k]=clamp(P.a0[i]+d,15,99));S.rng=(preH(p,3000+s)|0)||7;
    const T=team!=null?S.teams[team]:null;const [L,tier]=preLT(lg);const ko=preKo(L,tier);
    out.push({s,team,lg,age,ovr:Math.round(ov10/10),sal,tn:(T?T.name:(BAL.LEAGUES[L]||{}).name||'')+(ko?' · '+ko:''),st:summaryStat(Object.assign({},p,{attrs:at}),lg,sh/100),pre:1,t1:tier===1?1:0});}}
  finally{S.rng=r0;}return out;}
function preCons(p){const P=preCareer(p);return (P?P.c:[]).map(x=>({s:x[0],team:x[1],tn:x[1]!=null&&S.teams[x[1]]?S.teams[x[1]].name:'',kind:x[2],bonus:x[3],sal:x[4],yrs:x[5],tot:x[6],pre:1}));}
// 화면에 쓰는 시즌 줄: 게임 전 경력 + 게임 기록(hist) — 같은 모양 {s,tn,lg,st,ovr,age,sal,pre,t1,w}
// 시즌 끝 기록 줄의 연봉: 앞 줄과 같으면 비워 둠(저장 크기) — 화면은 앞 값을 이어 씀
function salTag(p){const v=p.contract?p.contract.salary:0;const H=p.hist||[];for(let i=H.length-1;i>=0;i--)if(H[i].sal!=null)return H[i].sal===v?undefined:v;return v;}
function careerRows(p){const rows=preRows(p);
  for(const h of p.rhist||[])if(h&&h.st&&(h.st.g||h.st.pG))rows.push({s:h.s,tn:/ · /.test(h.tn||'')?h.tn:`${h.tn||''} · 2군`,lg:h.lg||'RES',st:h.st,t1:0,farm:1});   /* v162: 한국 퓨처스 · 미국 챌린저스 · 루키스 · 일본 2군 */
  let ls=null;for(const h of p.hist||[]){if(h&&h.sal!=null)ls=h.sal;if(h&&h.st&&(h.st.g||h.st.pG||h.st.pa||h.st.pOuts))rows.push({s:h.s,team:h.team,tn:h.tn,lg:h.lg,st:h.st,ovr:h.ovr,sal:h.sal!=null?h.sal:ls,w:h.w,age:h.age,t1:!h.w&&(h.lg==='KR1'||!/\d$/.test(h.lg||''))?1:0});}
  return rows;}

return {CORE_FX,coreDamp,dedupLate,postNoCost,resvCap,resvDemand,resvPreview,resvDecide,eqBad,ourSeasons,aiKeep,cashMax,cashLeft,resRefund,budgetSpend,makeOverseasOffer,faDecideWeek,udBig,sdAutoProt,udPaOk,udFx,UD_PR,faCompPreview,injReturn,spVal,lowKid,entryFloor,spTier,ENTRY_FX,rotWeak,rotSwap,HW_FX,hwWins,ovrW,focusE,focusBest,injRisk,grievanceTick,chanceSpot,eqFits,budgetCashX,budgetCashXOk,ageBias,shortTerm,callPlan,callDo,callRecent,CALL_FX,oreqPick,farmSt,bidRsv,wageAutoFix,improveScout,draftWatchTick,ovrEq,hwOf,hwOk,osUnitCands,osAfford,tableAsk,signCapBlock,faMaxBid,draftAutoScore,draftSignBlock,eqRole,gemFloor,gemRole,GROW_FX,planUp,growWhy,firstsGame,unitGain,sackCheck,planSeasonEnd,PLAN_FX,starterAvg,lgGap,planCheck,planOf,planYear,planActive,planGoal,trustOf,RAW_FX,rawOf,GEM_FX,consOf,gemOf,moneyRecap,SPON_FX,sponLadder,presProj,sponGift,sponFlash,sponFlashDay,EQ_FX,eqMul,eqCalc,eqGain,eqBest,eqBuyOn,eqUnderGame,gradeWatch,growPts,nextGrade,ogPush,GRADE_L,aiChase,lgRosterParity,goalFor0,budgetCash,budgetCashOk,budgetCashN,newsMine,stoveSteps,campOf,campSet,exhRun,exhSeen,skApply,SKILLS,SK_ROWS,SK_GRADE,SK_MAX,ARMS,ARM_FX,PLT_FX,armOf,skLv,skOf,skG,skillRows,skillInit,skSeasonTick,skCampOpts,skCamp,skCampLeft,skCampAI,POL_KO,polOf,setPol,pltOf,wkGrow,bossInfo,sackPending,seasonRecap,weakCheck,actSync,actTrack,actResults,actKeep,actAdd,dispByRule,dispRuleFee,ACT_KO,swapSev,fgnSwapCands,negSwap,scFocusTo,scChange,traitsShown,facRows,DSTAR_KO,draftStars,draftLvl,lvLive,buyoutWeek,SCEN,scenMidStep,scenMidFinish,scenInfo,OREQ_KO,oreqInfo,clauseVal,wantPost,wantInfo,wantClear,wantBuild,ddlLeft,TITLES,titleList,titleSet,titleNow,titleCheck,capInfo,capAfter,capLimit,capFloor,capUse,capSettle,minSal,effAttr,perOf,PER_KO,lockerOf,setCaptain,captainCands,setMentor,delMentor,mentorCands,teamTalk,pressAnswer,setPrep,PREP_KO,PREP_FX,lastUG,keyDays,preMatch,squadPlan,teamAgg,unreadN,markRead,keyMoment,tradeMarket,DLG_KO,dlgOn,setDlg,renamePlayer,risers,teamSheet,AIM_KO,addStars,EQUIP,eqBonus,eqState,eqBuy,eqOn,eqOff,eqSweep,scoutTeam,scTeamCost,scTeamReg,jobBoard,applyJob,markPlaced,BAL,VERSION,GAME_VER,setTrainInt:(k)=>{userTeam().trainInt=k;return null;},budget,budgetInfo,budgetShift,budgetCheck,makeBudget,payCommitted,faM,faAskOf,faBest,faScore,faPref,faPrefKo,faHome,faHomeTeam,faWinMul,FA_PREF,faGate,faStar,faGateTop,faTierTops,faNeedFrac,faLgFit,LG_FIT,faLgRank,faRankN,faLoyal,faLoyalMul,FA_LOYAL,faBigOf,faOrgSeasons,PICK_FX,draftSlots,pickYear0,pickKey,pickParse,pickOwner,pickVal,pickList,pickInfo,pickBoard,pickProj,pickClean,faOfferTot,faIsMajor,placePlan,placeApply,knOf,ovrRange,attrRange,SC_REG,scRegOf,scState,scSlots,scoutSend,scoutFocus,scoutRecall,scRec,scoutNotes,osAsk,osWill,osFarmFill,draftClassMake,draftWatchToggle,draftMock,draftUserSlots,draftInterest,UNIT_KO,unitRanks,winterPlan,planCands,unitOf,teamUnits,userSigned,draftAutoWhy,entryCap,inEntry,entryUp,entryDown,entryEnsure,autoEntry,fillEntry,ATTR_KO,FOCUS_BAT,FOCUS_PIT,TRAITS,POS_BAT,BAT_KEYS,PIT_KEYS,NEED_TEMPLATE,
  newGame,state,setState,load,serialize,validateSave,
  startDay,endUserGame,finishDay,playDayAuto,stepPitch,stepPA,stepHalf,stepGame,finalizeGame,changePitcher,rpRoleOf,setRpRole,RP_ROLE_KO,pinchHit,availableBullpen,bench,curBatter,curPitcher,
  standings,rankOf,userTeam,userGameToday,payroll,ticketIncome,isUserGame,
  calcOvr,posOvr,gradeOf,calcValue,salaryFor,money,isPitcher,velocity,statLine,ops_,potText,confText,scoutReport,interestText,needOf,countPos,
  autoLineup,fixLineup,rosterCheck,autoFillUser,
  halfOf,halfLine,halfSeen,arrivedThisYear,ARRIVE,
  AUTO_KEYS,autoOn,autoRun,mustItems,mustAck,setAuto,expCoaches,
  faCompOf,faCompMax,compQ,compLog,compPool,compProtect,compPick,compElig,sd,sdPool,sdTurn,sdFee,sdElig,sdProtectSet,sdPick,sdAuto,sdOpen,faMark,
  listPlayer,unlistPlayer,respondOffer,negotiate,cancelNeg,renewContract,releasePlayer,takeLoan,upgradeFacility,runScout,signScouted,aiAsk,playerDemand,
  endSeason,advanceWeek,startNewSeason,growthTick,interestCheck,
  promoteDev,demoteDev,devCap,draftAvail,draftPick,draftAuto,draftTurn,draftStep,draftContract,draftPending,draftBonus,draftRoom,
  willingInfo,contractText,advice,growthTop,togglePin,openTable,tableOffer,tableLeave,tableLeft,report,growthReport,
  diagnose,expRankNow,nextCheck,seasonDelta,saleImpact,unitImpact,sdRec,winterDrop,rosterRole,growthBase,promiseKept,promiseStatus,grievanceAnswer,offVal,weeklyStory,coachNotes,reportStart,reportEnd,teamStreak,winterResults,facEffect,teamPower,bestLineup,posPenalty,josa,POS_KO,NAT_KO,
  compOf,compTeams,leagueComps,lgOf,jerseyOf,pltOk,PLT_FX,createGame,aiPitchCheck,compLabel,AWARD_LABEL,parkOf,setNextGames,loanDeadline,dayAt,gf,advStats,batLine,pitLine,batWar,pitWar,lgCtx,leaders,compKeyOf,sponSettle,sponBase,sponSign,boardSign,boardDrop,boardSlots,sponStatus,starScore,endorseOffers,endorseAnswer,ensureSpon,sponAutoPick,presSeasonEnd,presOf,presTier,presTierOf,presTierIdx,presTable,presIncome,presPull,reserveTable,reserveIds,loanCheck,loanOptions,loanPlayer,postInfo,goalProgress,goalCheck,youngGrown,testInfo,testCmd,TEAM_NAMES,staffSummary,staffFx,staffP,hireCoach,fireCoach,renewCoach,coachTerms,severanceOf,renewDemand,deptCount,staffPay,refreshStaffPool,compName,playLg,calcRep,repGrade,repParts,teamOutlook,genJobOffers,declineJob,moveManager,econ,
  leagueKey,leagueStanding,wealthOf,wealthKo,serKo,postTx,negBurnt,youngTrade,draftTrimCands,draftTrimFree,draftTrimPlan,draftTrim,usForty,newsOff,wfx,WEALTH_FX,grantF,grantFor,swapPayCredit,scenGoal,scenTgt,scenJudge,DIFF_CASH,STYLE,STYLE_FX,styleSet,styleRows,styleFit,styleBest,styleStat,styleOf,PEV,PEV_KO,pevInfo,pevAnswer,pevTick,pevCands,pevOptions,dispNow,dispLine,dispExp,dispVs,dispFit,expectedRole,standingAll,winterTeams,dispatchEligible,dispatchOptions,dispatchPlayer,cancelDispatch,declineDispatch,resolveDispatch,levelOf,
  renewYears,homeReturn,grownKeep,rookSign,negActed,parkRemodel,fgnSlots,fgnSlotCost,fgnCands,postReach,postRecord,postCur,POST_TEXT,lgGames,calDays,userGames,lpostInfo,lpostText,lpostRule,setPlan,planEval,myPlayers,PLAN_KO,nickCheck,customizeTeam,EMB_SHAPES,injList,recSeason,leadersPast,hofParts,hofScore,hofList,hofCands,carLine,mainTeam,HOF_MIN,lpostReach,lpostNextName,fgnRuleText,isFgnIn,asNames,asLg,twHalf,LPOST_LG,DRAFT_LG,perfRankBonus,OLD_SAVE_MSG,aimOf,callupPlan,callupSwap,AIM_KO,setResFocus,resFocusList,resFocusWarn,callupCands,stallList,perfBonus,watchReasons,WATCH_KO,careerMs,firstPickCands,firstPick,firstPickResult,recapNext,needCats,draftAutoOne,draftMyLeft,farmKo,farmTierOf,farmCheck,capOf,nearCap,bdOf,dateOf,WGOAL,achList,ACH,farmGrade,renewAll,renewDemandOf,ledgerAdd,tradeEval,tradePropose,tradeOpen,tradeDeadline,tradeCore,tradeVal,convOpts,convDays,startConv,cancelConv,TACTICS,tacOk,setTactic,tacNow,stealP,stealPlan,transferPlayer,isFgn,fgnList,fgnStatus,fgnBlock,asiaOk,NAT_KO,ASIA_NAT,createFDraft,fdAvail,fdPick,fdAuto,fdTurn,fdCur,fdStep,fdNeeds,fdFits,allStar,asDay,AS_SQUAD,asSquadOf,futGames,futStand,futTeam,futNext,futDivOf,FUT_DIV_KO,FUT_INDEP,futDay,futPost,
  missionsToday,missionsResolve,MIS_TIER_KO,diffNow,DIFF_KO,DRIVES,DRIVE_DAYS,DRIVE_USES,setDrive,driveInfo,driveNow,grantProjection,careerStages,dailyDecision,dailyAnswer,fgnSalary,faScore,myResult,myResSeen,faWhy,faStanding,keyReason,advancePreview,releaseExpiring,fgnCost,negPreview,negAsk,negCost,preCheck,stageInfo,stageSeen,renewWhy,offerImpact,budgetRule,tacOdds,tradeWants,
  gIdx,coachOfferInfo,coachOffer,compRule,r5Return,LR,lrRows,lrLgTeams,svcOf,faElig,faLeft,faNeed,resvList,resvSet,resvSign,resvRelease,resvKind,arbYear,qoAmt,qoElig,qoOffer,cbtInfo,optLeft,dfa,r5Pool,r5Exposed,r5Pick,r5Fee,rosterMax,svcAll,isCol,
  preCareer,preRows,preCons,careerRows,
  bsUnit,
  uTier,setTier,userFarmWeek,
  dftOf,homegrown,dftLabel,isFr,frStat,frCheck,frCount,frTicketF,retNoDo,postTarget,postFee,postBids,postReqs,postReqInfo,postDecide,awakenSeasonEnd,devSeasonEnd,frRetire,frLeave,awakenHint,recNext,careerTot,postRule,yr,albumRows,draftClasses,storyOf,DEV_FX,POST_TG,
  lgLevelNow,lgAnchor,lgAnchorInit,lgTarget,LONG_FX,aiStarOut,rivalId,rivalTeam,rivalInfo,rivalH2H,isRivalGame,rankIn,aiWinterNews,complainTick,stayOdds,rivalOfTeam,aiPoachTick,aiFgnRefill,ballUpdate,INV,invOf,invCost,invFacUp,invFacRows,seatBuild,seatInfo,acadOpen,acadClose,mktSet,bonusSet,bonusOpen,invUpkeep,invTicketF,invKey,invSeasonEnd,invSeasonStart,RG0,money,rookOff,
  P:P_,krTeams,overseasTeams,rnd};
})();
if(typeof module!=='undefined')module.exports=SL;
