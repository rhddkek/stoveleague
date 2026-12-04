// v267 (R240): 엔진만으로 1위 속도 재기 — 서울 피닉스(기본 구단) 맡김 5시즌 · 해마다 순위 · 시즌 시작 주전 차(우리 − AI) · 25세 이하 성장(우리 vs AI)
// 쓰임: [FOC=1 추천 훈련] [CAMP=1 애리조나] [FAC=1 훈련장 겨울마다 +1] [PLAN=0 감독 결정 덤] [CORE=6 출발 핵심 잠재 −n] node tools/playbot/enginepace.js 19,31,47 out/playbot/ep.json
// 같은 시드 = 같은 경기 흐름이라 봇 pace보다 작은 차이를 가림(봇은 판마다 흔들림)
const path=require('path');const RUN=process.env.RUN||path.resolve(__dirname,'../../test/run.js');const SL=require(RUN);
const E=process.env;const FOC=+E.FOC||0,CAMP=+E.CAMP||0,FAC=+E.FAC||0;
if(E.PLAN!=null)SL.GROW_FX.plan=+E.PLAN;if(E.SHARE!=null)global.__SHARE=+E.SHARE;
const seeds=(process.argv[2]||'19,31,47').split(',').map(Number);const N=5;const out=[];
for(const seed of seeds){SL.newGame(seed,9,{arch:true,games:144});let S=SL.state();S.auto={};for(const k of Object.keys(SL.AUTO_KEYS||{}))S.auto[k]=true;
  if(+E.CORE){const u=SL.userTeam();for(const id of u.roster.concat(u.dev||[])){const p=S.players[id];if(p&&p.age<=23&&p.pot>=80){p.pot-=+E.CORE;p._cap=null;}}}
  const ut0=SL.userTeam();const lg=ut0.league;const T=()=>SL.lrLgTeams?SL.lrLgTeams(lg):SL.krTeams();
  const gap=()=>{const ut=SL.userTeam();const ai=T().filter(t=>!t.isUser);const a=SL.starterAvg(ut);return Math.round((a-ai.reduce((x,t)=>x+SL.starterAvg(t),0)/ai.length)*10)/10;};
  const snapY=()=>{const m={};for(const t of T())for(const id of t.roster.concat(t.dev||[])){const p=S.players[id];if(p&&p.age<=25)m[id]={o:SL.calcOvr(p),u:t.isUser};}return m;};
  const growY=(m)=>{let su=0,nu=0,sa=0,na=0;for(const id in m){const p=S.players[id];if(!p||p.retired)continue;const d=SL.calcOvr(p)-m[id].o;if(m[id].u){su+=d;nu++;}else{sa+=d;na++;}}return {u:nu?Math.round(su/nu*100)/100:null,ai:na?Math.round(sa/na*100)/100:null};};
  const step=()=>{SL.playDayAuto();if(SL.halfSeen)SL.halfSeen();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');};
  const winter=()=>{let g=0;while(S.phase==='offseason'&&g++<12){if(SL.autoRun)SL.autoRun();if(S.week<=2&&S.pendingFA.length&&SL.renewAll){const k=S.pendingFA.filter(id=>S.players[id]&&SL.keyReason(S.players[id]));if(k.length)SL.renewAll(k);}if(SL.draftTurn&&SL.draftTurn())SL.draftAuto();if(S.week===2&&FAC&&!S.__fac){S.__fac=1;try{SL.upgradeFacility('train');}catch(e){}}if(S.week>=SL.BAL.OFFSEASON_WEEKS)break;SL.advanceWeek();}S.__fac=0;if(CAMP){try{SL.campSet('ari','bal');}catch(e){}}let r=SL.startNewSeason();if(!r.ok){SL.autoFillUser();r=SL.startNewSeason();}S=SL.state();};
  const R={seed,yrs:[]};
  const foc=()=>{if(!FOC)return;const ut=SL.userTeam();for(const id of ut.roster.concat(ut.dev||[])){const p=S.players[id];if(p&&p.age<=25&&(p.focus||'balance')==='balance'){const b=SL.focusBest(p,ut);if(b){p.focus=b.k;p.focusBy='rec';}}}};
  for(let y=0;y<N;y++){foc();const g0=gap();const m=snapY();let n=0;while(S.phase==='season'&&!S.post&&n++<600)step();const ut=SL.userTeam();const st=T().slice().sort((a,b)=>(b.rec.w-b.rec.l)-(a.rec.w-a.rec.l));const rank=st.findIndex(t=>t.id===ut.id)+1;const w=ut.rec.w,l=ut.rec.l;while(S.phase==='season'&&n++<800)step();if(SL.finishPost)SL.finishPost();
    const h=(S.history||[]).slice(-1)[0];const ser=h&&h.post&&h.post.ser;const fin=ser&&ser[ser.length-1];const champ=!!(fin&&fin.winner===ut.id);
    if(y<N-1)winter();const gr=growY(m);R.yrs.push({y:y+1,g0,rank,w,l,champ,gu:gr.u,gai:gr.ai,fac:ut.fac.train});}
  out.push(R);console.log(`시드 ${seed} · ${R.yrs.map(x=>`${x.y}년 ${x.rank}위${x.champ?'★':''} 차${x.g0} 성장 우리${x.gu}/AI${x.gai}`).join(' · ')}`);}
const yr=i=>out.map(r=>r.yrs[i]).filter(Boolean);const av=(a,k)=>a.length?(a.reduce((s,x)=>s+(x[k]||0),0)/a.length).toFixed(2):'-';
const first=out.map(r=>{const i=r.yrs.findIndex(x=>x.rank===1);return i<0?null:i+1;});const ch=out.map(r=>{const i=r.yrs.findIndex(x=>x.champ);return i<0?null:i+1;});
console.log(`판 ${out.length} · 해마다 순위 ${[0,1,2,3,4].map(i=>av(yr(i),'rank')).join(' → ')} · 시작 주전 차 ${[0,1,2,3,4].map(i=>av(yr(i),'g0')).join(' → ')} · 25세 이하 한 해 성장 우리 ${[0,1,2,3,4].map(i=>av(yr(i),'gu')).join(' · ')} / AI ${[0,1,2,3,4].map(i=>av(yr(i),'gai')).join(' · ')} · 첫 1위 ${JSON.stringify(first)} · 첫 우승 ${JSON.stringify(ch)}`);
if(process.argv[3])require('fs').writeFileSync(process.argv[3],JSON.stringify(out));
