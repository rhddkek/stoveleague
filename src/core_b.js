// ===================== 코어 (B: 경기 엔진) =====================
function ensureBox(lg,pid){if(!lg.box[pid])lg.box[pid]={g:0,pa:0,ab:0,h:0,d2:0,d3:0,hr:0,bb:0,so:0,r:0,rbi:0,pG:0,pGS:0,pOuts:0,pH:0,pR:0,pER:0,pBB:0,pSO:0,pPit:0,pW:0,pL:0,pSV:0,pHR:0,sb:0,cs:0,pHD:0,pBS:0};return lg.box[pid];}
function effAttr(p,k){let v=p.attrs[k]+(p.eq&&p.eq.length?eqBonus(p,k):0)+(p.cond||0)+((p.morale||60)-60)*0.04;if(S.prep&&S.prep.left>0&&S.liveGame&&p.teamId===S.userTeamId)v+=(PREP_FX[S.prep.k]||{})[k]||0;   /* v100: 경기 준비 훈련 (우리 경기만) */const f=p.fatigue||0;if(f>70)v-=(f-70)*0.25;return clamp(v,10,99);}
function pitchLimit(p){return p.pos==='SP'?p.attrs.stamina*0.9+30:p.attrs.stamina*0.45+14;}
function pitEff(lg,p){const pc=lg.pc[p.id]||0;const over=Math.max(0,pc-pitchLimit(p));return clamp(1-over*0.006,0.6,1);}
function teamSide(lg,side){return S.teams[side===1?lg.home:lg.away];}
function teamDef(lg,side){let s=0,w=0;const wt={C:1.3,SS:1.4,'2B':1.2,CF:1.3,'3B':1,LF:0.8,RF:0.9,'1B':0.7};for(const pid of lg.lineup[side]){const pos=lg.pos[side][pid];if(!pos||pos==='DH')continue;const p=S.players[pid];const d=clamp(p.attrs.defense-posPenalty(p,pos),10,99);const k=wt[pos]||1;s+=d*k;w+=k;}return w?s/w:50;}

function pltOk(t,x){if(!x||!Array.isArray(x.lineup)||x.lineup.length!==9||!x.pos)return false;const seen=new Set();for(const id of x.lineup){const p=S.players[id];if(!p||p.inj||p.retired||isPitcher(p)||!(t.entry||[]).includes(id))return false;const ps=x.pos[id];if(!ps||seen.has(ps))return false;seen.add(ps);}return true;}
// 좌·우 상성(v121): 반대 손 투수를 만난 타자는 컨택·파워 +PLT, 같은 손은 −PLT (스위치 타자는 늘 반대 손). 리그 전체로는 반대·같은 손 타석이 거의 반반이라 평균 기록은 그대로
const PLT_FX={opp:2,same:-3};   /* v141 (R112): 좌우 상성 키움(1.2/−1.8 → 2/−3) — 비율 그대로라 리그 평균은 같음 */   // 타자 구성(우 40·좌 40·양 20)·투수 구성(우 75·좌 25)에서 반대 손 타석이 60% → 0.6×1.2 = 0.4×1.8, 리그 평균은 그대로
function createGame(homeId,awayId,userGame){
  const H=S.teams[homeId],A=S.teams[awayId];
  const lg={home:homeId,away:awayId,inn:1,half:0,outs:0,balls:0,strikes:0,bases:[null,null,null],score:[0,0],innScores:[[],[]],halfRuns:0,
    lineup:[[...A.lineup],[...H.lineup]],pos:[{...A.pos},{...H.pos}],bat:[0,0],pitcher:[null,null],used:[[],[]],subbed:[[],[]],pc:{},box:{},log:[],done:false,finalized:false,
    por:[null,null],lossP:null,leadSide:-1,entryLead:{},userGame:!!userGame,paCount:0,hits:[0,0],tc:{e:[0,0],dp:[0,0]},last:null};
  for(const side of [0,1]){const t=side===1?H:A;const rl=(S.post&&!S.post.done&&t.rotation.length>4)?4:t.rotation.length;   /* v261 (R234): 가을야구는 4선발 — 1선발이 1 · 5차전 */let sp=t.rotation.length?t.rotation[t.rotIdx%rl]:null;
    if(sp==null||!S.players[sp]||S.players[sp].inj){sp=(t.rotation.map(id=>S.players[id]).find(p=>p&&!p.inj&&p.id!==sp)||t.roster.map(id=>S.players[id]).filter(p=>p&&isPitcher(p)&&!p.inj)[0]||{}).id;}
    if(t.rotation.length)t.rotIdx=(t.rotIdx+1)%rl;
    lg.pitcher[side]=sp;lg.used[side].push(sp);const b=ensureBox(lg,sp);b.pGS=1;b.pG=1;lg.entryLead[sp]=0;}
  /* v121 (R104): 좌투·우투 상대 타순 — 상대 선발이 던지는 손에 맞춰 따로 짜 둔 타순(t.plt.L / t.plt.R)이 있고 9명이 모두 뛸 수 있으면 그 타순으로 */
  for(const side of [0,1]){const t=side===1?H:A;if(!t.plt)continue;const op=S.players[lg.pitcher[1-side]];const k=op&&op.throws==='L'?'L':'R';const x=t.plt[k];if(x&&pltOk(t,x)){lg.lineup[side]=[...x.lineup];lg.pos[side]={...x.pos};lg.pltUsed=lg.pltUsed||{};lg.pltUsed[side]=k;}}
  for(const side of [0,1]){const t=side===1?H:A;try{lrGameFgn(lg,side,t);}catch(e){}}   /* v155: 일본 한 경기 외국인 4명 · 대만 3명 */
  for(const side of [0,1])for(const pid of lg.lineup[side]){const b=ensureBox(lg,pid);b.g=1;}
  glog(lg,`경기 시작: ${A.name} (원정) vs ${H.name} (홈)`,'info');
  return lg;
}
function glog(lg,text,type,x){const e={inn:lg.inn,half:lg.half,text,type:type||'n'};lg.evN=(lg.evN||0)+1;if(lg.tc){if(type==='e')lg.tc.e[1-lg.half]++;else if(type==='dp')lg.tc.dp[lg.half]++;}if(x){e.pid=x.pid;e.pit=x.pit;if(x.sc0){e.sc0=x.sc0;e.sc1=x.sc1;e.on=x.on;e.o0=x.o0;}}lg.log.push(e);if(lg.log.length>400)lg.log.splice(0,lg.log.length-400);}
function curBatter(lg){return S.players[lg.lineup[lg.half][lg.bat[lg.half]]];}
function curPitcher(lg){return S.players[lg.pitcher[1-lg.half]];}

function scoreRun(lg,bs,runner,rbi,batterBox){
  lg.score[bs]++;lg.halfRuns++;
  const rb=ensureBox(lg,runner.pid);rb.r++;
  if(rbi&&batterBox)batterBox.rbi++;
  const pb=ensureBox(lg,runner.resp);pb.pR++;pb.pER++;
  const diff=lg.score[1]-lg.score[0];const ls=diff>0?1:diff<0?0:-1;
  if(ls!==lg.leadSide){if(ls!==-1){lg.por[ls]=lg.pitcher[ls];lg.lossP=lg.pitcher[1-ls];}lg.leadSide=ls;}
  const dp=lg.pitcher[1-bs],sv=lg.svs&&lg.svs[dp];if(sv&&sv.sit&&!sv.blown&&lg.score[1-bs]<=lg.score[bs]){sv.blown=true;ensureBox(lg,dp).pBS=1;}
}
function addOut(lg,n){const pb=ensureBox(lg,lg.pitcher[1-lg.half]);lg.outs+=n;pb.pOuts+=n;}
function spd(pid){return S.players[pid]?effAttr(S.players[pid],'speed'):50;}
function fast(pid){const p=S.players[pid];if(!p)return 0;return (skLv(p,'빠른발')?8:0)+(skLv(p,'대도')?4+2*skLv(p,'대도'):0);}

// v141 (R112): 스킬 · 투구폼 · 타격 방침 — 공 하나마다 조건을 보고 능력을 더하거나 뺌
const SK_COND={always:c=>true,risp:c=>c.risp,risp2:c=>c.risp&&c.outs===2,loaded:c=>c.loaded,on:c=>c.on,empty:c=>!c.on,r1:c=>c.r1,r3:c=>c.r3,
  walkoff:c=>c.inn>=9&&c.batHome&&c.diff<=0&&c.diff>=-1,firstP:c=>c.b===0&&c.s===0,full:c=>c.b===3&&c.s===2,s2:c=>c.s===2,b2:c=>c.b>=2,hitCt:c=>c.b>=2&&c.b>c.s,pitCt:c=>c.s>c.b,deep:c=>c.b+c.s>=4,
  slot1:c=>c.slot===0,slot12e:c=>c.slot<=1&&!c.on,slot345on:c=>c.slot>=2&&c.slot<=4&&c.on,slot345:c=>c.slot>=2&&c.slot<=4,slot4:c=>c.slot===3,slot789:c=>c.slot>=6,leadoffInn:c=>c.outs===0&&!c.on,
  pL:c=>c.P.throws==='L',pR:c=>c.P.throws!=='L',pSub:c=>c.arm==='S'||c.arm==='U',pFast:c=>c.P.attrs.stuff>=72,pMov:c=>c.P.attrs.movement>=72,pAce:c=>c.P.pos==='SP'&&c.P.attrs.stuff+c.P.attrs.control>=145,pRel:c=>c.P.pos!=='SP',
  opp:c=>!c.same,same:c=>c.same,late:c=>c.inn>=7,early:c=>c.inn<=3,inn1:c=>c.inn===1,trail:c=>c.diff<0,lead:c=>c.diff>0,clutchLate:c=>c.inn>=7&&Math.abs(c.diff)<=1,extra:c=>c.inn>=10,
  hot:c=>c.bh>=1,firstPA:c=>c.bpa===0,home:c=>c.mine===1,away:c=>c.mine===0,post:c=>c.post,spring:c=>c.sea<0.28,summer:c=>c.sea>=0.5&&c.sea<0.78,fall:c=>c.sea>=0.78,bunt:c=>false,
  outs2:c=>c.outs===2,bL:c=>c.B.bats==='L',bR:c=>c.B.bats==='R',relSame:c=>c.P.pos!=='SP'&&c.same,bSlug:c=>c.B.attrs.power>=72,bCon:c=>c.B.attrs.contact>=72,bFast:c=>c.B.attrs.speed>=72,
  save:c=>c.inn>=9&&c.diff>0&&c.diff<=3,hold:c=>c.inn>=7&&c.inn<=8&&c.diff>0&&c.diff<=3,relClose:c=>c.P.pos!=='SP'&&Math.abs(c.diff)<=2,relLong:c=>c.P.pos!=='SP'&&c.pc>=20,relTrail:c=>c.P.pos!=='SP'&&c.diff<0,
  pc80:c=>c.pc>=80,pc100:c=>c.pc>=100,pc30s:c=>c.P.pos==='SP'&&c.pc<=35,pc75s:c=>c.P.pos==='SP'&&c.pc>=75,spLate:c=>c.P.pos==='SP'&&c.inn>=6};
const SK_GAME=new WeakMap();   // 선수 → 경기 중 쓰는 스킬 묶음(스킬 배열이 바뀌면 다시 만듦)
function skGame(p){const sk=p.sk;if(!sk||!sk.length)return null;let e=SK_GAME.get(p);if(e&&e.src===sk&&e.n===sk.length&&e.sig===sk.map(x=>x[1]).join(''))return e.L;const L=[];for(const x of sk){const d=SKILLS[x[0]];if(d&&d.side!=='G'&&SK_COND[d.c])L.push({f:SK_COND[d.c],fx:d.fx,m:SK_LV[x[1]]||1,side:d.side});}SK_GAME.set(p,{src:sk,n:sk.length,sig:sk.map(x=>x[1]).join(''),L});return L;}
// diff는 그 스킬 주인 쪽에서 본 점수 차, mine은 그 주인이 홈(1)인지
function skApply(lg,B,P,bs,o){const LB=skGame(B),LP=skGame(P);const arm=armOf(P);const same=B.bats!=='S'&&B.bats===P.throws;const af=ARM_FX[arm];if(af.same||af.opp){const d=same?af.same:af.opp;o.con+=d;o.pow+=d;}if(af.hr!==1)o.hr*=af.hr;
  const pol=B.pol&&B.pol.bat;if(pol==='contact'){o.con+=3;o.pow-=5;o.hr*=0.85;}else if(pol==='power'){o.pow+=4;o.con-=4;o.hr*=1.12;}
  if(!(LB&&LB.length)&&!(LP&&LP.length))return o;const fs=1-bs;const b=lg.bases;const on=!!(b[0]||b[1]||b[2]);const box=lg.box&&lg.box[B.id];
  const c={B,P,arm,same,risp:!!(b[1]||b[2]),loaded:!!(b[0]&&b[1]&&b[2]),on,r1:!!b[0]&&lg.outs<2,r3:!!b[2]&&lg.outs<2,inn:lg.inn,outs:lg.outs,b:lg.balls,s:lg.strikes,slot:lg.bat[bs],pc:lg.pc[P.id]||0,bh:box?box.h||0:0,bpa:box?box.pa||0:0,post:!!(lg.post||S.post),sea:lg._sea!=null?lg._sea:(lg._sea=seaPos()),batHome:bs===1,diff:0,mine:0};
  if(LB){c.diff=lg.score[bs]-lg.score[fs];c.mine=bs;for(const x of LB)if(x.side==='B'&&x.f(c)){const fx=x.fx,m=x.m;if(fx.con)o.con+=fx.con*m;if(fx.pow)o.pow+=fx.pow*m;if(fx.eye)o.eye+=fx.eye*m;if(fx.sp)o.sp+=fx.sp*m;if(fx.hr)o.hr*=1+fx.hr*m;}}
  if(LP){c.diff=lg.score[fs]-lg.score[bs];c.mine=fs;for(const x of LP)if(x.side==='P'&&x.f(c)){const fx=x.fx,m=x.m;if(fx.ctl)o.ctl+=fx.ctl*m;if(fx.stf)o.stf+=fx.stf*m;if(fx.mov)o.mov+=fx.mov*m;if(fx.hr)o.hr*=1+fx.hr*m;}}
  return o;}
// v180 (R151): 스몰볼 — 7회 이후 1점 차 이내 · 무사 1루(또는 1 · 2루) · 장타자가 아니면 보내기 번트(작전 번트와 같은 계산)
function styleBunt(lg){if(lg.done||lg.balls||lg.strikes||lg.outs!==0||lg.inn<7)return null;const bs=lg.half;if(styleOf(teamSide(lg,bs))!=='small'||tacNow(lg)||lg.sbn===lg.paCount)return null;lg.sbn=lg.paCount;
  const b=lg.bases;if(!b[0]||b[2])return null;if(Math.abs(lg.score[0]-lg.score[1])>1)return null;const B=curBatter(lg);if(!B||effAttr(B,'power')>=STYLE_FX.th)return null;
  const r=setTactic(lg,bs,'bunt');return r&&r.ok?lg.last:null;}
function seaPos(){const n=(S.schedule&&S.schedule.length)?S.schedule[S.schedule.length-1].day:144;return clamp((S.day||0)/Math.max(1,n),0,1);}
function doPitch(lg){
  if(lg.done)return null;
  const r0=lg.userGame?lg.bases.map(x=>x?x.pid:null):null,h0=lg.half,i0=lg.inn;
  {const st=autoSteal(lg);if(st){if(r0)setFx(lg,{t:st.type,r0,r1:st.r1||lg.bases.map(x=>x?x.pid:null),half:h0,inn:i0,runs:0});return st;}}
  {const sb=styleBunt(lg);if(sb)return sb;}
  const bs=lg.half,fs=1-bs;
  const B=curBatter(lg),P=curPitcher(lg);
  const bb=ensureBox(lg,B.id),pb=ensureBox(lg,P.id);const sc0=lg.score.slice(),on0=lg.bases.map(x=>x?1:0).join(''),o0=lg.outs;
  const eff=pitEff(lg,P);
  let ctl=effAttr(P,'control')*eff,stf=effAttr(P,'stuff')*eff,mov=effAttr(P,'movement')*eff;
  let con=effAttr(B,'contact'),pow=effAttr(B,'power'),eye=effAttr(B,'eye'),sp=effAttr(B,'speed');
  {const d=(B.bats==='S'||B.bats!==P.throws)?PLT_FX.opp:PLT_FX.same;con+=d;pow+=d;}
  {const vb=pevBuff(B),vp=pevBuff(P);if(vb){con+=vb;pow+=vb;}if(vp){ctl+=vp;stf+=vp;}}
  {const dB=driveFx(teamSide(lg,bs)),dP=driveFx(teamSide(lg,fs));if(dB){con+=dB.contact||0;pow+=dB.power||0;eye+=dB.eye||0;sp+=dB.speed||0;}if(dP){ctl+=dP.control||0;stf+=dP.stuff||0;}}
  {const sB=styleOf(teamSide(lg,bs)),sP=styleOf(teamSide(lg,fs));const X=STYLE_FX,th=X.th;   /* v180: 팀 전략 — 맞는 선수만 덤 · 값은 모두가 치름 */
    if(sB==='run'){if(B.attrs.speed>=th)sp+=X.run.sp;pow+=X.run.pow;}else if(sB==='big'){if(B.attrs.power>=th)pow+=X.big.pow;con+=X.big.con;}else if(sB==='small'){if(B.attrs.contact>=th)con+=X.small.con;pow+=X.small.pow;}else if(sB==='def'){pow+=X.def.pow;}
    if(sP==='def'&&P.attrs.control>=th)ctl+=X.def.ctl;}
  const risp=lg.bases[1]||lg.bases[2];
  const SKX=skApply(lg,B,P,bs,{con:0,pow:0,eye:0,sp:0,ctl:0,stf:0,mov:0,hr:1});con+=SKX.con;pow+=SKX.pow;eye+=SKX.eye;sp+=SKX.sp;ctl+=SKX.ctl;stf+=SKX.stf;mov+=SKX.mov;lg._hrx=SKX.hr;   /* v141: 스킬(클러치 · 유리멘탈 포함) · 투구폼 · 타격 방침 */
  if(lg.inn>=7&&Math.abs(lg.score[0]-lg.score[1])<=1){const d=(perOf(B).mt-perOf(P).mt)*0.04;con+=d;eye+=d*0.5;ctl-=d*0.5;}   // v100: 7회 이후 1점 차 이내 — 멘탈 차이(최대 ±3)
  const tk=tacNow(lg);if(tk==='hitrun'){con+=3;pow-=5;}else if(tk==='team'){pow-=8;con+=2;}else if(tk==='gb'){/* 아래 resolveInPlay에서 */}
  lg.pc[P.id]=(lg.pc[P.id]||0)+1;pb.pPit++;
  let zone=clamp(0.40+ctl*0.0032,0.45,0.78);if(lg.balls>=2)zone+=0.06;if(lg.strikes===2)zone-=0.07;if(lg.balls===3)zone+=0.05;
  const EV=envOf(lg);zone+=EV.zone;
  const inZone=rnd()<zone;
  let swing;
  if(inZone)swing=0.62+(lg.strikes===2?0.25:0)-(lg.balls===3&&lg.strikes<2?0.2:0)+(lg.balls===0&&lg.strikes===0?-0.15:0);
  else swing=0.26-(eye-50)*0.0085+(lg.strikes===2?0.15:0)-(lg.balls===3?0.12:0)+(lg.balls===0&&lg.strikes===0?-0.1:0);  // 선구안: 볼에 덜 따라감 → 볼넷↑ 삼진↓
  if(tk==='wait'&&lg.strikes<2)swing*=inZone?0.7:0.55;if(tk==='hitrun')swing=Math.max(swing,inZone?0.85:0.5);
  swing=clamp(swing,0.05,0.95);
  let res;
  if(rnd()>=swing)res=inZone?'strike':'ball';
  else{let cp=clamp(0.76+EV.con+(con-50)*0.0045-(stf-50)*0.004+(inZone?0.06:-0.14),0.3,0.95);if(rnd()>=cp)res='whiff';else res=rnd()<0.46?'foul':'inplay';}
  let ev={type:res,text:'',paEnd:false};lg.c0=[lg.balls,lg.strikes];
  const cnt=()=>`(${lg.balls}B-${lg.strikes}S)`;
  if(res==='ball'){lg.balls++;ev.text=`볼 ${cnt()}`;if(lg.balls===4){doWalk(lg,B,bb,pb);ev.type='walk';ev.text=`${B.name} 볼넷${lg.c0[1]===2?' (풀카운트 승부)':''}`;ev.paEnd=true;}}
  else if(res==='strike'||res==='whiff'){lg.strikes++;ev.text=(res==='whiff'?'헛스윙 ':'')+`스트라이크 ${cnt()}`;if(lg.strikes===3){bb.ab++;bb.so++;pb.pSO++;addOut(lg,1);ev.type='so';ev.text=`${B.name}, ${cntWord(lg)} ${res==='whiff'?'헛스윙':'루킹'} 삼진 아웃 (${lg.outs}아웃)`;ev.paEnd=true;
    if(tk==='hitrun'&&lg.bases[0]&&!lg.bases[1]&&lg.outs<3){const r=lg.bases[0];if(rnd()<stealP(lg,r.pid)){lg.bases[1]=r;lg.bases[0]=null;ev.text+=' · 1루 주자 2루 진루';}else{lg.bases[0]=null;addOut(lg,1);ev.text+=` · 1루 주자도 2루에서 아웃 (${lg.outs}아웃)`;}}}}
  else if(res==='foul'){if(lg.strikes<2)lg.strikes++;ev.text=`파울 ${cnt()}`;}
  else{ev=resolveInPlay(lg,B,P,bb,pb,con,pow,sp,stf,mov);ev.paEnd=true;}
  ev.sc0=sc0;ev.on=on0;ev.o0=o0;lg.last=ev;
  let fx=null;if(r0){recPitch(lg,inZone,res,P,B);if(ev.paEnd){fx={t:ev.type,r0,b:B.id,r1:lg.bases.map(x=>x?x.pid:null),half:h0,inn:i0,runs:lg.score[h0]-sc0[h0],inf:/내야안타/.test(ev.text),o1:lg.outs,fc:ev.fc?1:0};if(res==='inplay'){const d=playDir(lg,B);fx.sd=d.side;fx.d=d.r;fx.r2=d.r2;fx.gp=d.gp;fx.fp=d.fp;fx.deep=!!d.deep;}}else fx={t:'p',half:h0,inn:i0,r0,r1:r0};}
  if(ev.paEnd)endPA(lg,ev);
  else glog(lg,ev.text,'p');
  if(fx)setFx(lg,fx);
  return ev;
}
// v86 (R070): 경기 연출용 기록 — 유저 경기에서만, 난수를 쓰지 않음(경기 결과·밸런스 그대로). 투구 위치는 타석·투구 번호로 정한 그림용 값
function fxHash(a,b,c){let x=(a*2654435761+b*40503+c*97)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x=(x^(x>>>13))>>>0;return (x%10000)/10000;}
function recPitch(lg,inZone,res,P,B){if(!lg.pz||lg.pz.pa!==lg.paCount)lg.pz={pa:lg.paCount,l:[]};const n=lg.pz.l.length;const h1=fxHash(lg.paCount,n,P.id),h2=fxHash(B.id,n+7,lg.paCount),h3=fxHash(n,lg.paCount,B.id+P.id);
  let x,y;if(inZone){x=0.1+0.8*h1;y=0.1+0.8*h2;}else{const o=1.12+h3*0.22;const sd=Math.floor(h3*4);if(sd===0){x=-(o-1);y=h2;}else if(sd===1){x=o;y=h2;}else if(sd===2){x=h1;y=-(o-1);}else{x=h1;y=o;}}
  lg.pz.l.push([{ball:'b',strike:'s',whiff:'w',foul:'f',inplay:'x'}[res]||'b',Math.round(x*100)/100,Math.round(y*100)/100]);}
function setFx(lg,fx){fx.id=((lg.fx&&lg.fx.id)||0)+1;fx.n=lg.evN||0;lg.fx=fx;}
function doWalk(lg,B,bb,pb){
  bb.bb++;pb.pBB++;const b=lg.bases,P=lg.pitcher[1-lg.half];
  if(b[0]){if(b[1]){if(b[2])scoreRun(lg,lg.half,b[2],true,bb);b[2]=b[1];}b[1]=b[0];}
  b[0]={pid:B.id,resp:P};
}
function advRunners(lg,hitType,B,bb,def){
  const bs=lg.half,b=lg.bases,P=lg.pitcher[1-lg.half];const nb=[null,null,null];let runs=0;
  const score=(r)=>{scoreRun(lg,bs,r,true,bb);runs++;};
  if(hitType==='hr'){for(const r of [b[2],b[1],b[0]])if(r)score(r);score({pid:B.id,resp:P});}
  else if(hitType==='3b'){for(const r of [b[2],b[1],b[0]])if(r)score(r);nb[2]={pid:B.id,resp:P};}
  else if(hitType==='2b'){if(b[2])score(b[2]);if(b[1])score(b[1]);if(b[0]){if(rnd()<0.45+(spd(b[0].pid)+fast(b[0].pid)-50)*0.006-(def-50)*0.003)score(b[0]);else nb[2]=b[0];}nb[1]={pid:B.id,resp:P};}
  else if(hitType==='1bi'){ // v94 (R078): 내야안타 — 주자는 한 베이스씩만 (밀려서 3루 주자만 득점)
    if(b[2]){if(b[1])score(b[2]);else nb[2]=b[2];}
    if(b[1])nb[2]=b[1];
    if(b[0])nb[1]=b[0];
    nb[0]={pid:B.id,resp:P};
  }
  else{ // single
    if(b[2])score(b[2]);
    if(b[1]){if(rnd()<0.62+(spd(b[1].pid)+fast(b[1].pid)-50)*0.006-(def-50)*0.003)score(b[1]);else nb[2]=b[1];}
    if(b[0]){if(!nb[2]&&rnd()<0.28+(spd(b[0].pid)+fast(b[0].pid)-50)*0.005)nb[2]=b[0];else nb[1]=b[0];}
    nb[0]={pid:B.id,resp:P};
  }
  lg.bases=nb;return runs;
}
function resolveInPlay(lg,B,P,bb,pb,con,pow,sp,stf,mov){
  // v118 (R100): 기록 현실화 — 능력 82를 넘는 부분은 절반만 반영 (타율 .45 · 홈런 60개대 · 평균자책 1.3 같은 기록이 나오던 것)
  {const sq=v=>v>82?82+(v-82)*0.5:v;con=con>76?76+(con-76)*0.3:con;pow=sq(pow);stf=sq(stf);mov=sq(mov);}
  bb.ab++;const bs=lg.half,fs=1-bs;const def=teamDef(lg,fs)+(styleOf(teamSide(lg,fs))==='def'?STYLE_FX.def.df:0);const before=lg.outs;
  const tk=tacNow(lg);let hrP=clamp(0.015+(pow-50)*0.0015-(stf-50)*0.0005-(mov-50)*0.0003,0.002,0.14);if(tk==='gb')hrP*=1.15;if(lg._hrx!=null)hrP*=lg._hrx;const PK=parkOf(S.teams[lg.home]);hrP*=PK.hr;const EV=envOf(lg);hrP*=EV.hr*(1+Math.max(0,pow-85)*(EV.hx||0));
  const ev={type:'',text:'',paEnd:true};
  const ro=()=>lg.outs>0?` (${lg.outs}아웃)`:'';
  if(rnd()<hrP){bb.h++;bb.hr++;pb.pH++;pb.pHR++;const runs=advRunners(lg,'hr',B,bb,def);lg.hits[bs]++;ev.type='hr';const hd=playDir(lg,B);const fz=PK.dim[hd.side];const dist=Math.round(fz+2+hd.r*16+Math.max(0,pow-50)*0.18);ev.text=`${B.name}, ${cntWord(lg)} ${hd.hr} ${runs===4?'만루':runs>1?runs+'점':'솔로'} 홈런 (비거리 ${dist}m · 펜스 ${fz}m)`;return ev;}
  const hitP=clamp(0.34+(con-50)*0.003+(sp-50)*0.001-(def-50)*0.003-(mov-50)*0.0018,0.15,0.5)*EV.hit;
  if(rnd()<hitP){
    bb.h++;pb.pH++;lg.hits[bs]++;
    const xb=clamp((0.17+(pow-50)*0.0035+(sp-50)*0.0012)*PK.xb,0.05,0.45);const r=rnd();
    let type='1b';if(r<xb*0.1+Math.max(0,(sp-50))*0.0006)type='3b';else if(r<xb)type='2b';
    if(type==='3b'){bb.d3++;}else if(type==='2b'){bb.d2++;}
    const dd=playDir(lg,B);const inf=type==='1b'&&dd.r<0.12&&sp>=60;const b0=lg.bases[0];const runs=advRunners(lg,inf?'1bi':type,B,bb,def);if(tk==='hitrun'&&type==='1b'&&!inf&&b0&&lg.bases[1]===b0&&!lg.bases[2]){lg.bases[2]=b0;lg.bases[1]=null;}
    ev.type=type;ev.text=`${B.name}, ${cntWord(lg)} ${inf?`${dd.inf} 깊은 곳 내야안타`:type==='3b'?dd.x3:type==='2b'?dd.x2:dd.x1}${runs?` (${runs}득점)`:''}`;return ev;
  }
  const gP=clamp(0.52+(mov-50)*0.003-(pow-50)*0.002+(tk==='gb'?0.1:0)+(tk==='team'?0.08:0),0.3,0.82);const b=lg.bases;
  if(rnd()<gP){
    if(before<2&&b[0]){
      const dp=tk==='hitrun'?0:clamp(0.36-(sp-50)*0.005-(spd(b[0].pid)-50)*0.002+(def-50)*0.003+(tk==='gb'?0.08:0),0.08,0.75);
      if(rnd()<dp){addOut(lg,2);if(before===0){if(b[2])scoreRun(lg,bs,b[2],false,bb);lg.bases=[null,null,b[1]||null];}else lg.bases=[null,null,null];
        ev.type='dp';const d=playDir(lg,B);ev.text=`${B.name}, ${cntWord(lg)} ${d.dp} 병살타${ro()}`;return ev;}
    }
    {const ih=Math.max(0,sp-55)*0.0045+(B.traits.includes('빠른발')?0.03:0);if(ih>0&&rnd()<ih){bb.h++;pb.pH++;lg.hits[bs]++;const runs=advRunners(lg,'1bi',B,bb,def);const d=playDir(lg,B);ev.type='1b';ev.text=`${B.name}, ${cntWord(lg)} ${d.inf} 쪽 땅볼 — 빠른 발로 내야안타${runs?` (${runs}득점)`:''}`;return ev;}}
    addOut(lg,1);ev.type='go';let extra='';
    // v94 (R078): 1루 주자는 땅볼 때 가만있지 않음 — 2루로 가거나(타자 1루 아웃), 2루에서 포스 아웃(타자 1루 세이프, 야수 선택)
    let fc=false;if(before<2){const adv=tk==='team'||tk==='hitrun';const nb=[b[0],null,null];if(b[0]){if(!adv&&rnd()<0.3){fc=true;nb[0]={pid:B.id,resp:P.id};}else{nb[1]=b[0];nb[0]=null;}}if(b[2]){if(rnd()<(adv?0.75:0.5)){scoreRun(lg,bs,b[2],true,bb);extra=' (1득점)';}else nb[2]=b[2];}if(b[1]){if(!nb[2]&&(b[0]&&!fc&&nb[1]===b[0]||rnd()<(adv?0.9:0.5)))nb[2]=b[1];else if(!nb[1])nb[1]=b[1];else if(!nb[2])nb[2]=b[1];else{scoreRun(lg,bs,b[1],true,bb);extra+=' (1득점)';}}lg.bases=nb;}
    {const d=playDir(lg,B);const r0n=b[0]?S.players[b[0].pid]:null;ev.text=fc&&r0n?`${B.name}, ${cntWord(lg)} ${d.go} 땅볼 — 1루 주자 ${r0n.name} 2루 포스 아웃, 타자는 1루에 삽니다${extra}${ro()}`:`${B.name}, ${cntWord(lg)} ${d.go} 땅볼 아웃 — ${d.goBy}${extra}${ro()}`;if(fc)ev.fc=1;}return ev;
  }
  addOut(lg,1);ev.type='fo';let extra='';
  if(before<2){const nb=[b[0],b[1],null];if(b[2]){if(rnd()<(tk==='team'?0.82:0.65)){scoreRun(lg,bs,b[2],true,bb);extra=' sf';}else nb[2]=b[2];}if(b[1]&&!nb[2]&&rnd()<0.22){nb[2]=b[1];nb[1]=null;}lg.bases=nb;}
  {const d=playDir(lg,B);let nm='';if(d.deep){const fz=PK.dim[d.side];const dist=Math.round(fz-1-hr01(lg,B,6)*5);const alt=parkNear(d.side,dist,lg.home);if(alt&&hr01(lg,B,7)<0.6)nm=` · 비거리 ${dist}m — ${josa(alt.name,'이었다면','였다면')} 넘어갔을 타구`;else nm=` · 비거리 ${dist}m`;}ev.text=`${B.name}, ${cntWord(lg)} ${d.foW} ${extra?'희생플라이 (1득점)':'뜬공 아웃'} — ${d.foBy}${nm}${ro()}`;}return ev;
}
// 타구 방향·잡은 수비수·볼카운트 문구 (난수 대신 타석 번호로 정해 경기 결과·밸런스에 영향 없음)
function cntWord(lg){const c=lg.c0||[0,0];const [b,s]=c;if(!b&&!s)return '초구에';if(b===3&&s===2)return '풀카운트에서';return `${b}볼 ${s}스트라이크에서`;}
function hr01(lg,B,k){let x=(lg.paCount*2654435761+B.id*40503+lg.inn*97+k*7919+(lg.pc[lg.pitcher[1-lg.half]]||0)*131)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x=(x^(x>>>13))>>>0;return (x%10000)/10000;}
function fielder(lg,pos){const fs=1-lg.half;if(pos==='P'){const p=S.players[lg.pitcher[fs]];return p?p.name:'';}const pid=lg.lineup[fs].find(id=>lg.pos[fs][id]===pos);return pid!=null&&S.players[pid]?S.players[pid].name:'';}
function playDir(lg,B){const P=S.players[lg.pitcher[1-lg.half]];const bats=B.bats==='S'?(P&&P.throws==='L'?'R':'L'):B.bats;const r=hr01(lg,B,1),r2=hr01(lg,B,2);
  const dir=r<0.45?'pull':r<0.75?'mid':'oppo';const side=dir==='mid'?'C':(dir==='pull')===(bats!=='L')?'L':'R';  // L=좌측(3루 쪽), R=우측(1루 쪽)
  const F=k=>{const n=fielder(lg,k);return n?`${KO_POS[k]} ${n}`:KO_POS[k];};
  const goPos=side==='L'?(r2<0.5?'3B':'SS'):side==='R'?(r2<0.5?'2B':'1B'):(r2<0.25?'P':r2<0.65?'SS':'2B');
  const foPos=r2<0.22?(side==='L'?'3B':side==='R'?'1B':'SS'):side==='L'?'LF':side==='R'?'RF':'CF';
  const out={r:hr01(lg,B,3),side:side==='L'?'l':side==='R'?'r':'c'};
  out.go=`${KO_POS[goPos]} ${goPos==='P'?'앞':'쪽'}`;out.goBy=goPos==='1B'?`${F('1B')} 직접 처리`:`${F(goPos)} → 1루 송구`;
  out.deep=foPos.endsWith('F')&&r2>=0.4&&out.r>0.7;out.foW=foPos.endsWith('F')?`${KO_POS[foPos]} ${r2<0.4?'앞':out.r>0.7?'펜스 앞까지 가는':'쪽'}`:`${KO_POS[foPos]} 쪽 내야`;out.foBy=`${F(foPos)} 포구`;
  out.dp=side==='L'?`${KO_POS[goPos==='3B'?'3B':'SS']} 땅볼 → 2루 → 1루로 이어지는`:side==='R'?'2루수 땅볼 → 유격수 → 1루로 이어지는':'유격수 땅볼 → 2루수 → 1루로 이어지는';
  out.inf=KO_POS[side==='R'?'2B':'SS'];
  out.x1=side==='L'?(r2<0.5?'3유간 빠지는 좌전 안타':'좌전 안타'):side==='R'?(r2<0.5?'1·2루간 빠지는 우전 안타':'우전 안타'):(r2<0.4?'투수 옆 빠지는 중전 안타':'중전 안타');
  out.x2=side==='L'?(r2<0.4?'좌익선상 2루타':'좌중간 가르는 2루타'):side==='R'?(r2<0.4?'우익선상 2루타':'우중간 가르는 2루타'):'중견수 키 넘기는 2루타';
  out.x3=side==='L'?'좌중간 깊숙한 3루타':side==='R'?(r2<0.5?'우익선상 3루타':'우중간 깊숙한 3루타'):'가운데 펜스 맞히는 3루타';
  out.hr=side==='L'?'좌측 담장 넘기는':side==='R'?'우측 담장 넘기는':'가운데 담장 넘기는';out.gp=goPos;out.fp=foPos;out.r2=r2;return out;}
// ---------- 구장 ----------
// 구단마다 홈구장 규격(좌·중·우 펜스)이 조금씩 다르다. 홈런은 평균보다 최대 ±8%, 2·3루타는 ±4% 정도로만 차이를 둔다 (한국 10개 구장 평균 ≈ 1.00).
// 규격은 구단 이름에서 정해지는 가상 값이라 저장이 필요 없고 시드와 무관하게 늘 같다 (실제 구장 규격·이름은 쓰지 않음).
const PARK_SFX=['스타디움','볼파크','필드','야구장','파크','돔'];
function strHash(str){let h=2166136261>>>0;for(const ch of String(str)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h;}
function parkDim0(name){const h=strHash(name);const f=k=>((h>>>(k*5))&31)/31;const l=Math.round(95+f(0)*6),r=Math.round(95+f(1)*6),c=Math.round(117+f(2)*8);const sfx=PARK_SFX[(h>>>20)%PARK_SFX.length];const fence=f(3)>0.75?'높은 펜스':'';const wind=f(4)>0.8&&sfx!=='돔'?'강바람':'';return {l,c,r,sfx,fence,wind};}
let PARK_REF=null;
function parkRef(){if(PARK_REF)return PARK_REF;const ds=TEAM_NAMES.KR.map(x=>parkDim0(x[0]));const m=k=>ds.reduce((a,d)=>a+d[k],0)/ds.length;const eff=d=>(d.l+d.r)*0.3+d.c*0.4+(d.fence?2:0)-(d.wind?1.5:0);PARK_REF={eAvg:ds.reduce((a,d)=>a+eff(d),0)/ds.length,c:m('c'),eff};return PARK_REF;}
const PARK_MEMO={};
// v95 (R079): 경기 리그의 타격 환경 (BAL.ENV, 홈 구단 리그 기준)
const _envC={};
function envOf(lg){const L=(S.teams[lg.home]||{}).league;const E=(BAL.ENV&&BAL.ENV[L])||{hit:1,hr:1,zone:0,con:0};const b=S.ball&&S.ball[L];if(!b||b===1)return E;const k=L+':'+b;return _envC[k]||(_envC[k]=Object.assign({},E,{hit:E.hit*b}));}   /* v172 (R143): 공인구 — 리그 득점이 기준에서 벗어나면 다음 해 안타 확률을 조금 조정 */
// v140 (R111): 홈구장 공사 — 펜스를 당기면(−1) 타자 친화, 밀면(+1) 투수 친화. 좌·중·우 ±2m (홈런 약 ±5~6%, 기존 구장 범위 0.92~1.08 안)
function parkOf(t,modX){if(!t)return {hr:1,xb:1,dim:{l:98,c:121,r:98},name:'구장'};const mod=modX!=null?modX:(t.parkMod||0);const key=(t.orig||t.name)+'|'+t.name+'|'+mod;if(PARK_MEMO[key])return PARK_MEMO[key];const d=Object.assign({},parkDim0(t.orig||t.name));d.l+=mod*2;d.c+=mod*2;d.r+=mod*2;const R=parkRef();
  const hr=Math.round(clamp(1+(R.eAvg-R.eff(d))*0.028,0.92,1.08)*100)/100;const xb=Math.round(clamp(1+(d.c-R.c)*0.012,0.96,1.04)*100)/100;
  const city=t.name.split(' ')[0];const nick=t.name.split(' ').slice(1).join(' ');const shared=t.league==='KR'&&TEAM_NAMES.KR.filter(x=>x[0].split(' ')[0]===city).length>1;const notes=[];if(d.l<=96)notes.push('좌측 펜스 짧음');if(d.r<=96)notes.push('우측 펜스 짧음');if(d.c>=123)notes.push('중앙 깊음 · 2 · 3루타 ↑');if(d.fence)notes.push('외야 펜스 높음');if(d.wind)notes.push('외야 바람 · 타구 ↑');if(!notes.length)notes.push('표준 규격');
  return PARK_MEMO[key]={name:shared?`${nick} ${d.sfx}`:`${city} ${d.sfx}`,hr,xb,dim:{l:d.l,c:d.c,r:d.r},fence:!!d.fence,wind:!!d.wind,notes,mod,tag:hr>=1.04?'타자 친화':hr<=0.96?'투수 친화':'중립'};}
function parkRemodel(mod){const t=userTeam();mod=mod<0?-1:mod>0?1:0;if((t.parkMod||0)===mod)return '이미 그 상태';if(S.phase!=='offseason')return '구장 공사는 스토브리그(겨울)에만 할 수 있음';const cost=BAL.PARK.cost;if(t.cash<cost)return `현금이 부족함 (공사비 ${money(cost)})`;t.cash-=cost;t.fin.facility=(t.fin.facility||0)+cost;t.parkMod=mod;const pk=parkOf(t);news(`홈구장 공사 — ${pk.name} ${mod<0?'펜스를 당김 (타자 쪽)':mod>0?'펜스를 밀었음 (투수 쪽)':'원래 규격으로 되돌림'} · 공사비 ${money(cost)}`,'club');return null;}
// 비거리 dist가 다른 한국 구장에선 넘어갔을지 (그 방향 펜스가 더 가까운 구장 중 가장 유명한 곳)
function parkNear(side,dist,homeId){const home=S.teams[homeId];const c=krTeams().filter(t=>t.id!==homeId).map(t=>({t,p:parkOf(t)})).filter(x=>x.p.dim[side]+(x.p.fence?1:0)<dist).sort((a,b)=>presOf(b.t)-presOf(a.t)||a.p.dim[side]-b.p.dim[side]);return c[0]?c[0].p:null;}
const KO_POS={P:'투수',C:'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',LF:'좌익수',CF:'중견수',RF:'우익수'};
function endPA(lg,ev){
  const bs=lg.half;const bid=lg.lineup[bs][lg.bat[bs]];const bb=ensureBox(lg,bid);bb.pa++;lg.paCount++;
  lg.balls=0;lg.strikes=0;lg.bat[bs]=(lg.bat[bs]+1)%lg.lineup[bs].length;
  glog(lg,ev.text,ev.type,lg.userGame?{pid:bid,pit:lg.pitcher[1-bs],sc0:ev.sc0,sc1:lg.score.slice(),on:ev.on,o0:ev.o0}:null);
  if(lg.half===1&&lg.inn>=9&&lg.score[1]>lg.score[0]){finishGameState(lg,true);return;}
  if(lg.outs>=3){endHalf(lg);return;}
  aiPitchCheck(lg,1-bs,false);
}
function endHalf(lg){
  const bs=lg.half;lg.innScores[bs][lg.inn-1]=lg.halfRuns;lg.halfRuns=0;lg.outs=0;lg.bases=[null,null,null];lg.balls=0;lg.strikes=0;
  if(bs===0){if(lg.inn>=9&&lg.score[1]>lg.score[0]){finishGameState(lg,false);return;}lg.half=1;}
  else{if(lg.inn>=9&&lg.score[0]!==lg.score[1]){finishGameState(lg,false);return;}lg.inn++;lg.half=0;}
  glog(lg,`${lg.inn}회 ${lg.half===0?'초':'말'} — ${S.teams[lg.away].name} ${lg.score[0]} : ${lg.score[1]} ${S.teams[lg.home].name}`,'inn');
  aiPitchCheck(lg,1-lg.half,true);
}
function finishGameState(lg,walkoff){
  if(walkoff&&lg.half===1&&lg.innScores[1][lg.inn-1]==null)lg.innScores[1][lg.inn-1]=lg.halfRuns;   /* v186 (R157): 끝내기 이닝 점수도 이닝표에 (예전엔 「-」 · 이닝 합 ≠ 점수) */
  lg.done=true;const w=lg.score[1]>lg.score[0]?1:0;
  const wp=lg.por[w],lp=lg.lossP;if(wp!=null)ensureBox(lg,wp).pW=1;if(lp!=null)ensureBox(lg,lp).pL=1;
  const fp=lg.pitcher[w];const sv=lg.svs?lg.svs[fp]:null;if(fp!=null&&fp!==wp&&sv&&!sv.blown){const el=sv.lead,o=ensureBox(lg,fp).pOuts;if(el>0&&o>=1&&((sv.sit&&el<=3&&o>=3)||sv.tie||o>=9))ensureBox(lg,fp).pSV=1;}
  for(const pid in (lg.svs||{})){const b=lg.box[pid];if(b&&b.pHD&&(+pid===wp||b.pSV))b.pHD=0;}
  glog(lg,`경기 종료${walkoff?' (끝내기)':''}: ${S.teams[lg.away].name} ${lg.score[0]} : ${lg.score[1]} ${S.teams[lg.home].name}`,'end');
}
function availableBullpen(lg,side){const t=teamSide(lg,side);const fo=lg.fgnOut&&lg.fgnOut[side]||[];return t.bullpen.filter(id=>!fo.includes(id)&&!lg.used[side].includes(id)&&S.players[id]&&!S.players[id].retired&&!S.players[id].inj&&(S.players[id].fatigue||0)<78);}
function bench(lg,side){const t=teamSide(lg,side);const fo=lg.fgnOut&&lg.fgnOut[side]||[];return (t.entry||t.roster).filter(id=>{const p=S.players[id];return p&&!fo.includes(id)&&!p.retired&&!p.inj&&!isPitcher(p)&&!lg.lineup[side].includes(id)&&!lg.subbed[side].includes(id);});}
function changePitcher(lg,side,newPid){
  if(lg.done||lg.pitcher[side]===newPid)return false;
  const t=teamSide(lg,side);if(!t.roster.includes(newPid)||lg.used[side].includes(newPid))return false;
  const old=S.players[lg.pitcher[side]];const np=S.players[newPid];
  holdCheck(lg,side,lg.pitcher[side]);
  lg.pitcher[side]=newPid;lg.used[side].push(newPid);const b=ensureBox(lg,newPid);b.pG=1;lg.entryLead[newPid]=lg.score[side]-lg.score[1-side];svEnter(lg,side,newPid);
  glog(lg,`${t.name} 투수 교체: ${old?old.name:'?'} → ${np.name}`,'sub');return true;
}
function svEnter(lg,side,pid){lg.svs=lg.svs||{};const lead=lg.score[side]-lg.score[1-side];const on=lg.half===1-side&&lg.outs<3?lg.bases.filter(Boolean).length:0;const tie=lead>0&&lead<=on+2;lg.svs[pid]={lead,sit:lead>0&&(lead<=3||tie),tie,blown:false};}
function holdCheck(lg,side,pid){const sv=lg.svs&&lg.svs[pid];if(!sv||!sv.sit||sv.blown)return;const b=lg.box[pid];if(b&&b.pOuts>=1&&lg.score[side]>lg.score[1-side])b.pHD=1;}
function pinchHit(lg,side,benchPid){
  if(lg.done||lg.half!==side)return false;
  const t=teamSide(lg,side);if(!bench(lg,side).includes(benchPid))return false;
  const idx=lg.bat[side];const old=lg.lineup[side][idx];lg.lineup[side][idx]=benchPid;lg.pos[side][benchPid]=lg.pos[side][old];delete lg.pos[side][old];lg.subbed[side].push(old);
  const b=ensureBox(lg,benchPid);b.g=1;glog(lg,`${t.name} 대타: ${S.players[old].name} → ${S.players[benchPid].name}`,'sub');return true;
}
// v55 불펜 보직: 마무리(closer) · 셋업(7·8회 리드) · 롱릴리프(선발 조기 강판) · 중간(나머지). 지정 안 하면 능력·체력으로 자동
const RP_ROLE_KO={sp:'선발',closer:'마무리',setup:'셋업',bridge:'승리조',long:'롱릴리프',mid:'중간',mop:'패전조'};
function rpRoleOf(t,id){if(t.rotation.includes(id))return 'sp';if(t.closer===id)return 'closer';const r=(t.rpRole||{})[id];if(r&&r!=='closer')return r;const p=S.players[id];if(!p)return 'mid';
  const others=t.bullpen.filter(x=>x!==t.closer&&!(t.rpRole&&t.rpRole[x]));const top=others.slice().sort((a,b)=>calcOvr(S.players[b])-calcOvr(S.players[a]));const setN=Math.max(0,2-Object.values(t.rpRole||{}).filter(x=>x==='setup').length);
  if(top.slice(0,setN).includes(id))return 'setup';if(p.pos==='SP'||p.attrs.stamina>=62)return 'long';return 'mid';}
function setRpRole(t,id,role){t.rpRole=t.rpRole||{};if(role==='closer'){t.closer=id;delete t.rpRole[id];return;}if(t.closer===id)t.closer=null;if(role==='auto'||!role)delete t.rpRole[id];else t.rpRole[id]=role;}
function aiPitchCheck(lg,side,halfStart){
  if(lg.done)return;const t=teamSide(lg,side);const P=S.players[lg.pitcher[side]];if(!P)return;
  const hk=P.pol&&P.pol.hook;const pc=lg.pc[P.id]||0,lim=pitchLimit(P)*(hk==='early'?0.85:hk==='late'?1.12:1)*(styleOf(t)==='def'?STYLE_FX.def.hook:1),pb=ensureBox(lg,P.id);   /* v141: 강판 시점 방침(빠르게 · 보통 · 늦게) */
  const lead=lg.score[side]-lg.score[1-side];const avail=availableBullpen(lg,side);if(!avail.length)return;
  // 불펜 3연투는 피한다 (어제·그제 연속 등판한 불펜은 마무리라도 쉬게 함)
  const rested=id=>{const a=(S.players[id]&&S.players[id].apD)||[];return !(a.includes(S.day-1)&&a.includes(S.day-2));};
  const closer=t.closer!=null&&avail.includes(t.closer)&&rested(t.closer)?t.closer:null;
  const saveSpot=halfStart&&lg.inn>=9&&lead>0&&lead<=3&&closer!=null&&P.id!==closer;
  let need=false;
  if(pc>lim+12)need=true;else if(pc>lim&&(halfStart||lg.outs===0))need=true;
  else if(P.pos==='SP'&&pc>lim&&lg.inn>=7&&Math.abs(lead)<=1)need=true;   /* v152 (R123): 7회 이후 1점 차 접전에서 한계 투구를 넘긴 선발은 이닝 도중이라도 바꿈 — 화면 체력 0%인데 계속 던지던 장면 */
  else if(P.pos==='SP'&&pb.pR>=6&&lg.inn>=4)need=true;else if(P.pos==='RP'&&pb.pR>=3&&lg.outs<3)need=true;
  if(saveSpot&&(pc>lim*0.75||P.pos==='RP')){changePitcher(lg,side,closer);return;}
  // 7·8회 3점 이내 리드: 필승조(마무리 아닌 가장 좋은 불펜)로 한 이닝씩 끊어 간다 — 홀드 상황
  if(halfStart&&lg.inn>=7&&lg.inn<=8&&lead>0&&lead<=3&&P.id!==closer&&(P.pos==='SP'?pc>lim*0.72:pb.pOuts>=3||pc>lim*0.6)){const su0=avail.filter(id=>id!==t.closer);const su1=su0.some(rested)?su0.filter(rested):su0;const br=lg.inn===7?su1.filter(id=>rpRoleOf(t,id)==='bridge'):[];const st=br.length?br:su1.filter(id=>rpRoleOf(t,id)==='setup');const su=(st.length?st:su1.filter(id=>rpRoleOf(t,id)!=='mop').length?su1.filter(id=>rpRoleOf(t,id)!=='mop'):su1).sort((a,b)=>calcOvr(S.players[b])-calcOvr(S.players[a]));if(su.length){changePitcher(lg,side,su[0]);return;}}
  if(!need)return;
  let pickId;if(lg.inn>=9&&lead>0&&lead<=3&&closer!=null)pickId=closer;else{const nonC=avail.filter(id=>id!==closer);const pool=nonC.length?nonC:avail;pool.sort((a,b)=>calcOvr(S.players[b])-calcOvr(S.players[a]));const lr=pool.filter(id=>rpRoleOf(t,id)==='long'),md=pool.filter(id=>rpRoleOf(t,id)==='mid'),mp=pool.filter(id=>rpRoleOf(t,id)==='mop');const live=pool.filter(id=>rpRoleOf(t,id)!=='mop');   /* v141: 패전조는 크게 벌어진 경기(4점 이상 뒤짐 · 6점 이상 앞섬)에 먼저, 접전엔 아껴 둠 */
    pickId=mp.length&&(lead<=-4||lead>=6)?mp[0]:lg.inn>=7?(live[0]||pool[0]):(lg.inn<=5&&P.pos==='SP'&&lr.length)?lr[0]:(md.length?md[0]:pool[Math.min(pool.length-1,Math.floor(pool.length/2))]);}
  changePitcher(lg,side,pickId);
}
// ---- 진행 단위 (모두 동일 엔진) ----
// ---------- 경기 작전 (EA 2011의 「이득 / 대가」 한 줄 설명 방식을 우리 식으로) ----------
// 유저 경기에서만 쓴다 (AI 구단은 기존 엔진 그대로라 밸런스 기준값 유지). 작전은 그 타석에만 적용
const TACTICS={
  bunt:{ko:'보내기 번트',side:'off',now:true,g2:'진루',c2:'타자 아웃',gain:'주자 한 베이스 진루',cost:'타자는 아웃 · 실패하면 앞 주자가 잡힘'},
  steal:{ko:'도루',side:'off',now:true,g2:'한 베이스',c2:'실패=아웃',gain:'주자 한 베이스 진루 (발 빠를수록 성공↑)',cost:'실패하면 주자 아웃 · 포수 어깨가 좋으면 위험'},
  dsteal:{ko:'이중 도루',side:'off',now:true,g2:'둘 다 진루',c2:'앞 주자 위험',gain:'1·2루 주자 동시 진루',cost:'실패하면 앞 주자 아웃'},
  hitrun:{ko:'히트 앤드 런',side:'off',g2:'1→3루·병살 없음',c2:'장타↓·삼진 위험',gain:'안타 때 1루 주자 3루까지 · 병살 없음',cost:'장타 감소 · 삼진이면 주자도 위험'},
  team:{ko:'팀배팅',side:'off',g2:'진루타·희생플라이',c2:'장타↓↓',gain:'아웃돼도 주자 진루 · 희생플라이 잘 나옴',cost:'장타 크게 감소'},
  wait:{ko:'공 기다리기',side:'off',g2:'볼넷↑',c2:'루킹 삼진↑',gain:'볼넷 증가',cost:'루킹 삼진 증가'},
  ibb:{ko:'고의사구',side:'def',now:true,g2:'강타자 피함',c2:'주자 1명 공짜',gain:'강타자를 피함',cost:'주자를 공짜로 내보냄'},
  gb:{ko:'땅볼 유도',side:'def',g2:'땅볼·병살↑',c2:'맞으면 장타',gain:'땅볼·병살 증가',cost:'맞으면 장타 위험 증가'}};
function catcherDef(lg,fs){for(const pid of lg.lineup[fs]){if(lg.pos[fs][pid]==='C'){const p=S.players[pid];return p?p.attrs.defense:50;}}return 50;}
function stealP(lg,pid){const fs=1-lg.half;const P=S.players[lg.pitcher[fs]];return clamp(0.80+(spd(pid)+fast(pid)-70)*0.008-(catcherDef(lg,fs)-50)*0.004+(P&&P.throws==='L'?-0.04:0),0.35,0.93);}
// 자동 도루 (그린라이트): 타석 시작 때 한 번, 발 빠른 주자가 앞 베이스가 비면 시도. 점수 차가 크면 하지 않음
function autoSteal(lg){if(lg.done||lg.balls||lg.strikes||lg.stl===lg.paCount)return null;lg.stl=lg.paCount;if(tacNow(lg))return null;const bs=lg.half,b=lg.bases;const diff=lg.score[bs]-lg.score[1-bs];if(diff>=6||diff<=-6||(lg.inn>=7&&diff>=4))return null;
  let from=-1;if(b[1]&&!b[2])from=1;else if(b[0]&&!b[1])from=0;if(from<0)return null;const r=b[from];const s=spd(r.pid)+fast(r.pid);let att=clamp((s-60)*0.011,0,0.26);{const dx=driveFx(teamSide(lg,bs));if(dx&&dx.speed)att*=1.4;}{const sx=styleOf(teamSide(lg,bs));if(sx==='run')att*=STYLE_FX.run.stl;else if(sx==='big')att*=STYLE_FX.big.stl;}if(from===1)att*=0.28;if(lg.outs===2&&from===1)att*=0.3;{const E=envOf(lg);if(E.stl)att*=E.stl;}   /* v255: 리그 도루 시도 배율(미국 · 일본 선수 주력이 높아 팀 도루가 실제의 두 배이던 것) */
  if(!(rnd()<att))return null;const nm=S.players[r.pid]?S.players[r.pid].name:'주자';const rb=ensureBox(lg,r.pid);const base=from===0?'2루':'3루';const sc0=lg.score.slice(),on0=b.map(x=>x?1:0).join(''),o0=lg.outs;let ev;
  if(rnd()<stealP(lg,r.pid)-(from===1?0.06:0)){b[from+1]=r;b[from]=null;rb.sb++;ev={type:'sb',text:`${nm}, ${base} 도루 성공`};}
  else{b[from]=null;rb.cs++;addOut(lg,1);ev={type:'cs',text:`${nm}, ${base} 도루 실패 — 포수 송구에 아웃 (${lg.outs}아웃)`};}
  ev.sc0=sc0;ev.on=on0;ev.o0=o0;ev.steal=true;glog(lg,ev.text,ev.type,lg.userGame?{pid:r.pid,pit:lg.pitcher[1-bs],sc0,sc1:lg.score.slice(),on:on0,o0}:null);lg.last=ev;if(lg.outs>=3)endHalf(lg);return ev;}
function tacOk(lg,side,k){const T=TACTICS[k];if(!T||lg.done)return {ok:false,why:'경기 중이 아님'};const atBat=lg.half===side;const b=lg.bases;
  if(T.side==='off'&&!atBat)return {ok:false,why:'공격 때만 쓸 수 있음'};if(T.side==='def'&&atBat)return {ok:false,why:'수비 때만 쓸 수 있음'};
  if(k==='bunt'){if(!(b[0]||b[1]))return {ok:false,why:'1·2루 주자 필요'};if(lg.outs>=2)return {ok:false,why:'2아웃에는 보내기 번트를 하지 않음'};if(lg.strikes>=2)return {ok:false,why:'2스트라이크에는 번트가 위험함 (파울이면 삼진)'};}
  if(k==='steal'){if(!((b[0]&&!b[1])||(b[1]&&!b[2])))return {ok:false,why:'앞 베이스가 빈 1루·2루 주자가 있어야 함'};}
  if(k==='dsteal'){if(!(b[0]&&b[1]&&!b[2]))return {ok:false,why:'1·2루에 주자가 있고 3루가 비어야 함'};}
  if(k==='hitrun'){if(!b[0]||b[1])return {ok:false,why:'1루에만 주자가 있을 때 씀'};if(lg.outs>=2)return {ok:false,why:'2아웃에는 의미가 적음'};}
  if(k==='team'){if(!(b[1]||b[2]))return {ok:false,why:'득점권 주자 필요'};}
  if(k==='ibb'){if(lg.balls||lg.strikes)return {ok:false,why:'타석 시작 때만 고의사구를 할 수 있음'};}
  return {ok:true};}
/* v272 (R246-4): 도루 성공 확률 한 식 — 실행(setTactic)과 화면 미리 보기(stealPlan)가 같이 씀 */
function stealPr(lg,k,lead,from){return stealP(lg,lead.pid)-(k==='dsteal'?0.05:0)-(from===1?0.06:0);}
function stealPlan(lg,side){if(!lg||lg.done)return null;for(const k of ['steal','dsteal']){if(!tacOk(lg,side,k).ok)continue;const b=lg.bases;const lead=k==='dsteal'?b[1]:(b[1]&&!b[2]?b[1]:b[0]);const from=b.indexOf(lead);return {k,pid:lead.pid,from,pids:k==='dsteal'?[b[1].pid,b[0].pid]:[lead.pid],pr:stealPr(lg,k,lead,from)};}return null;}
function setTactic(lg,side,k){const c=tacOk(lg,side,k);if(!c.ok)return {ok:false,msg:c.why};const T=TACTICS[k];
  if(!T.now){lg.tac={k,pa:lg.paCount};glog(lg,`[작전] ${T.ko}`,'tac');return {ok:true,msg:`${T.ko} 지시 — 이번 타석에 적용`};}
  const bs=lg.half,b=lg.bases;const B=curBatter(lg),P=curPitcher(lg);const bb=ensureBox(lg,B.id),pb=ensureBox(lg,P.id);const nm=r=>S.players[r.pid]?S.players[r.pid].name:'주자';
  if(k==='ibb'){doWalk(lg,B,bb,pb);endPA(lg,{type:'walk',text:`[작전] 고의사구 — ${B.name} 1루로`,paEnd:true});return {ok:true,msg:'고의사구'};}
  if(k==='steal'||k==='dsteal'){const lead=k==='dsteal'?b[1]:(b[1]&&!b[2]?b[1]:b[0]);const from=b.indexOf(lead);const pr=stealPr(lg,k,lead,from);let txt;
    lg.stl=lg.paCount;const lb=ensureBox(lg,lead.pid);if(rnd()<pr){lb.sb++;if(k==='dsteal'){if(b[0])ensureBox(lg,b[0].pid).sb++;b[2]=b[1];b[1]=b[0];b[0]=null;txt=`[작전] 이중 도루 성공 — ${nm(b[2])} 3루, ${nm(b[1])} 2루`;}else{b[from+1]=lead;b[from]=null;txt=`[작전] ${nm(lead)} ${from===0?'2루':'3루'} 도루 성공`;}glog(lg,txt,'tac');}
    else{lb.cs++;addOut(lg,1);if(k==='dsteal'){b[1]=b[0];b[0]=null;b[2]=null;txt=`[작전] 이중 도루 실패 — 앞 주자 ${nm(lead)} 3루에서 아웃 (${lg.outs}아웃)`;}else{b[from]=null;txt=`[작전] ${nm(lead)} 도루 실패 — 아웃 (${lg.outs}아웃)`;}glog(lg,txt,'tac');if(lg.outs>=3)endHalf(lg);}
    return {ok:true,msg:txt.replace('[작전] ','')};}
  if(k==='bunt'){const pr=clamp(0.68+(effAttr(B,'contact')-50)*0.004+(B.traits.includes('빠른발')?0.03:0)+skLv(B,'번트 장인')*0.05,0.45,0.95);let txt;
    if(rnd()<pr){addOut(lg,1);const nb=[null,b[0]||null,b[1]||null];let sq='';if(b[2]){if(nb[2]){scoreRun(lg,bs,b[2],true,bb);sq=' · 3루 주자 홈인';}else nb[2]=b[2];}lg.bases=nb;txt=`[작전] ${B.name} 보내기 번트 성공 — 주자 진루${sq} (${lg.outs}아웃)`;endPA(lg,{type:'sac',text:txt,paEnd:true});}
    else if(rnd()<0.5){bb.ab++;addOut(lg,1);txt=`[작전] ${B.name} 번트 실패 — 뜬공 아웃 (${lg.outs}아웃)`;endPA(lg,{type:'fo',text:txt,paEnd:true});}
    else{bb.ab++;addOut(lg,1);const bat={pid:B.id,resp:P.id};let nb,where;if(b[0]&&b[1]&&b[2]){nb=[bat,b[0],b[1]];where='홈';}else if(b[0]&&b[1]){nb=[bat,b[0],null];where='3루';}else if(b[0]){nb=[bat,null,b[2]];where='2루';}else{nb=[bat,null,b[2]];where='3루';}txt=`[작전] ${B.name} 번트 — 앞 주자 ${where}에서 아웃, 타자 1루 (${lg.outs}아웃)`;lg.bases=nb;endPA(lg,{type:'go',text:txt,paEnd:true});}
    return {ok:true,msg:txt.replace('[작전] ','')};}
  return {ok:false,msg:'알 수 없는 작전'};}
function tacNow(lg){const t=lg.tac;return t&&t.pa===lg.paCount?t.k:null;}
function stepPitch(lg){return doPitch(lg);}
function stepPA(lg){const c=lg.paCount,h=lg.inn*2+lg.half;let ev=null;while(!lg.done&&lg.paCount===c&&lg.inn*2+lg.half===h){ev=doPitch(lg);if(ev&&ev.steal&&lg.userGame)break;}return ev;}
function stepHalf(lg){const h=lg.inn*2+lg.half;let ev=null;while(!lg.done&&lg.inn*2+lg.half===h)ev=doPitch(lg);return ev;}
function stepGame(lg){let n=0;while(!lg.done&&n<20000){doPitch(lg);n++;}return lg.last;}
// ---- 기록 반영 (중복 방지) ----
// 1군 데뷔: 우리 구단 선수가 프로 첫 1군 경기에 나서면 한 번만 기록 (등록만으로는 데뷔가 아님)
function debutCheck(p,lg,b){if(p.deb||p.teamId!==S.userTeamId||p.age>25)return;if((p.hist||[]).some(h=>h.st&&(h.st.g||h.st.pG)))return;if((p.cur.g||0)+(p.cur.pG||0)>0){p.deb=1;return;}
  const opp=S.teams[lg.home===S.userTeamId?lg.away:lg.home];const line=b.pG?`${Math.floor(b.pOuts/3)}${b.pOuts%3?'.'+b.pOuts%3:''}이닝 ${b.pR}실점 ${b.pSO}삼진`:`${b.ab}타수 ${b.h}안타${b.hr?' '+b.hr+'홈런':''}${b.rbi?' '+b.rbi+'타점':''}`;
  p.deb={s:S.season,d:S.day,vs:opp?opp.name:'',line};news(`[1군 데뷔] ${p.name}(${p.age}세), ${opp?opp.name:''}전 첫 1군 경기 — ${line}`,'growth');}
function finalizeGame(lg){
  if(!lg.done||lg.finalized)return;lg.finalized=true;
  const H=S.teams[lg.home],A=S.teams[lg.away];
  const hw=lg.score[1]>lg.score[0];const sg=lg.gameRef!=null?S.schedule[lg.gameRef]:null;
  // 포스트시즌(post) 경기는 정규 시즌 순위·선수 시즌 기록에 넣지 않는다 (선수 기록은 p.ps에 따로)
  if(!(sg&&sg.post)){H.rec[hw?'w':'l']++;A.rec[hw?'l':'w']++;H.rec.rs+=lg.score[1];H.rec.ra+=lg.score[0];A.rec.rs+=lg.score[0];A.rec.ra+=lg.score[1];}
  const isPost=!!(sg&&sg.post);
  for(const pid in lg.box){const p=S.players[pid];if(!p)continue;const b=lg.box[pid];if(!isPost&&(lg.home===S.userTeamId||lg.away===S.userTeamId)&&(b.g||b.pG)){debutCheck(p,lg,b);
    if(p.teamId===S.userTeamId){if(p.pevB&&p.pevB.g>0)p.pevB.g--;/* v65: 우리 선수 경기별 기록(월별·상대별·홈/원정) — 이번 시즌만 */if(!p.gl||p.gl.s!==S.season)p.gl={s:S.season,l:[]};p.gl.l.push([S.day,lg.home===S.userTeamId?lg.away:lg.home,lg.home===S.userTeamId?1:0,b.pOuts,b.pH,b.pER,b.pBB,b.pSO,b.pW,b.pL,b.pSV,b.pa,b.ab,b.h,b.d2,b.d3,b.hr,b.bb,b.so,b.r,b.rbi,b.sb,b.cs,b.pG||0,b.pGS||0,b.pHR||0].map(x=>x||0));if(p.gl.l.length>170)p.gl.l.shift();}if(typeof careerMs==='function')careerMs(p,b,lg);if(b.hr&&p.deb&&p.deb.s&&!(p.ms&&p.ms.hr1)&&!(p.cur.hr>0)&&!(p.hist||[]).some(h=>h.st&&h.st.hr)){const opp=S.teams[lg.home===S.userTeamId?lg.away:lg.home];p.ms=Object.assign(p.ms||{},{hr1:{s:S.season,d:S.day,vs:opp?opp.name:''}});news(`[첫 홈런] ${p.name}, 1군 첫 홈런 (${opp?opp.name:''}전)`,'growth');}}const c=isPost?(p.ps=p.ps||newStat()):p.cur;for(const k in b)c[k]=(c[k]||0)+b[k];
    if(b.pG){p.fatigue=Math.min(100,(p.fatigue||0)+b.pPit*0.55);p.xp+=b.pOuts;if(!b.pGS&&!isPost){p.apD=(p.apD||[]).filter(d=>d>=S.day-2&&d<S.day);p.apD.push(S.day);}}
    else if(b.g){p.fatigue=Math.min(100,(p.fatigue||0)+5);p.xp+=b.pa;}
    if(typeof injRoll==='function')injRoll(p,b,lg);
  }
  if(typeof injAfter==='function')injAfter(lg);
  if(lg.gameRef!=null){const g=S.schedule[lg.gameRef];if(g&&!g.res)g.res={hs:lg.score[1],as:lg.score[0]};}
}
