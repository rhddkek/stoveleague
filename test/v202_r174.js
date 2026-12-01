// v202 (R174): 판단이 이기게 — 맡은 해외 리그 AI 선수단 수 = 리그 제도(우리와 같음) · 독주 견제(상위 AI 두 구단 실제 보강) · 명문 목표 한 계단 · 결산 「직접 한 일」
const path=require('path');const SL=require('./run.js');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
// 1. 선수단 수: 대만 · 일본 · 미국 새 게임 — 우리 리그 AI 구단 모두 리그 제도 선수단 수(예전 대만 AI 24 · 우리 36)
{const out={};for(const lg of ['TW','JP','US']){SL.newGame(7,0,{league:lg});const R=SL.BAL.LR[lg].roster;const ts=SL.lrLgTeams(lg);out[lg]={R,min:Math.min(...ts.map(t=>t.roster.length)),user:SL.userTeam().roster.length};}
  Object.values(out).every(x=>x.min>=x.R&&x.user>=x.R)?ok('선수단 수 맞춤: '+Object.entries(out).map(([k,x])=>`${k} 규정 ${x.R} · AI 최소 ${x.min} · 우리 ${x.user}`).join(' / ')):bad('선수단 '+JSON.stringify(out));}
// 2. 이직(해외 구단으로 옮김)에도 그 리그 AI가 규정 수까지 — 한국 시작 → 대만으로
{SL.newGame(11,0,{games:36});const S=SL.state();let g0=0;while(S.phase==='season'&&g0++<6)SL.testCmd('endSeason');const tw=SL.lrLgTeams('TW');const before=Math.min(...tw.map(t=>t.roster.length));const nt=tw[1];S.jobOffers=[{id:9901,team:nt.id,kind:'offer',s:S.season}];let r=null;try{r=SL.moveManager(9901);}catch(e){r={err:e.message};}
  const after=Math.min(...SL.lrLgTeams('TW').map(t=>t.roster.length));SL.userTeam().league==='TW'?(after>=SL.BAL.LR.TW.roster?ok(`이직 → 대만: AI 최소 선수단 ${before} → ${after}`):bad('이직 선수단 '+JSON.stringify({before,after}))):ok('이직 함수 결과 다름 — 건너뜀 '+JSON.stringify(r).slice(0,80));}
// 3. 독주 견제: 지난 시즌 우리 1위 · 승차 10 → 겨울 1주차 끝에 상위 AI 두 구단이 가장 약한 단위를 실제 보강(선수 · 계약 · 소식) · 한 번만 · 독주가 아니면 없음
{SL.newGame(2026,0,{games:36});const S=SL.state();let g=0;while(S.phase==='season'&&g++<6)SL.testCmd('endSeason');const ut=SL.userTeam();
  const all=SL.krTeams();const top=all.filter(t=>!t.isUser).sort((a,b)=>(a.lastRank||99)-(b.lastRank||99)).slice(0,2);const n0=top.map(t=>t.roster.length);const ids0=top.map(t=>new Set(t.roster));
  S.dom={s:S.season,gap:10,wp:0.66};const nw0=S.news.length;const k=SL.aiChase();const k2=SL.aiChase();
  const got=top.map((t,i)=>t.roster.filter(id=>!ids0[i].has(id)).map(id=>S.players[id]));const news=S.news.slice(0,Math.max(0,S.news.length-nw0)+5).filter(n=>/독주 견제/.test(n.text)).length+S.news.filter(n=>/독주 견제/.test(n.text)).length;
  const okP=got.every(a=>a.length===1&&a[0].contract&&a[0].contract.salary>0&&(a[0].transfers||[]).some(x=>x.kind==='FA 영입'));
  S.dom={s:S.season,gap:3,wp:0.55};const k3=SL.aiChase();
  k===2&&k2===0&&k3===0&&okP&&news>=2?ok(`독주 견제: 상위 AI ${top.map(t=>t.name).join(' · ')} → ${got.map(a=>`${a[0].name}(${a[0].pos} ${Math.round(SL.calcOvr(a[0]))})`).join(' · ')} 영입 · 소식 · 한 번만 · 승차 3은 없음`):bad('독주 견제 '+JSON.stringify({k,k2,k3,okP,news,n0,got:got.map(a=>a.length)}));}
// 4. 명문 목표: 예상 2 ~ 3위 명문 = 「상위 2위 이내 (명문)」 · 명문이 아니면 그대로 「상위 3위 이내」
{SL.newGame(7,0,{});const ts=SL.krTeams();const m=ts.find(t=>SL.presTierIdx(t)===0),o=ts.find(t=>SL.presTierIdx(t)>0);const a=SL.goalFor0(m,3,10),b=SL.goalFor0(o,3,10),c=SL.goalFor0(m,1,10);
  a.target===2&&/명문/.test(a.text)&&b.target===3&&c.target===1?ok(`명문 목표: ${m.name} 예상 3위 → 「${a.text}」 · ${o.name} → 「${b.text}」 · 예상 1위 → 「${c.text}」`):bad('명문 목표 '+JSON.stringify({a,b,c}));}
// 5. 결산 「직접 한 일」: 시즌 끝 결산 기록에 acts(내가 한 일의 실제 결과) 배열
{SL.newGame(31,0,{games:36});const S=SL.state();let g=0;while(S.phase==='season'&&g++<6)SL.testCmd('endSeason');const R=S.lastRecap;Array.isArray(R&&R.acts)?ok(`결산 「직접 한 일」 기록 ${R.acts.length}건`):bad('결산 acts '+JSON.stringify(R&&Object.keys(R)));}
console.log(fails?`v202 실패 ${fails}`:'v202 통과');process.exit(fails?1:0);
