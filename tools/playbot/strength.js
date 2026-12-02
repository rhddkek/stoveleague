// 운을 뺀 전력 — 저장 파일마다 우리 구단이 리그 상대와 같은 난수로 N경기(기록 · 피로 · 부상에 남기지 않음)를 치러 기대 승률을 잰다.
// 한 시즌 승수는 ±6승 잡음이라(같은 시드라도 한 번 갈라지면 난수 흐름이 다름) 두 방식(예: 숙제 do · skip)을 비교할 때 이 값을 같이 본다. v227 (R200)
// 쓰임: node tools/playbot/strength.js [--n 900] <저장.json> …   → 파일마다 기대 승률 · 경기당 득실점 + 이름에 _do_ · _skip_ 같은 방식 이름이 있으면 방식별 평균
const SL=require('../../test/run.js');const fs=require('fs');const path=require('path');
const args=process.argv.slice(2);let N=900;const files=[];for(let i=0;i<args.length;i++){if(args[i]==='--n'){N=+args[++i];continue;}files.push(args[i]);}
if(!files.length){console.log('쓰임: node tools/playbot/strength.js [--n 900] <저장.json> …');process.exit(1);}
const by={};
for(const f of files){SL.load(fs.readFileSync(f,'utf8'));const S=SL.state();const ut=SL.userTeam();const opp=SL.compTeams(SL.compOf(ut)).filter(t=>t.id!==ut.id);const rng0=S.rng;
  let w=0,n=0,rs=0,ra=0;for(let i=0;i<N;i++){const o=opp[i%opp.length];const home=(Math.floor(i/opp.length)%2)===0;S.rng=777+i;const k=Math.floor(i/opp.length)%5;ut.rotIdx=k;o.rotIdx=k;const lg=SL.createGame(home?ut.id:o.id,home?o.id:ut.id,false);SL.stepGame(lg);const my=home?1:0;if(lg.score[my]>lg.score[1-my])w++;n++;rs+=lg.score[my];ra+=lg.score[1-my];}
  S.rng=rng0;const r={wp:Math.round(w/n*1000)/1000,rs:Math.round(rs/n*100)/100,ra:Math.round(ra/n*100)/100};const m=(path.basename(f).match(/_(do|skip|nocall|auto|hw\w*)_/)||[])[1]||'-';(by[m]=by[m]||[]).push(r);
  console.log(`${path.basename(f)} · ${ut.name} · 기대 승률 ${r.wp} (144경기 ${Math.round(r.wp*144)}승) · 득점 ${r.rs} · 실점 ${r.ra}`);}
for(const m in by){if(m==='-')continue;const a=by[m];const av=k=>Math.round(a.reduce((x,v)=>x+v[k],0)/a.length*1000)/1000;console.log(`평균 ${m} · ${a.length}판 · 기대 승률 ${av('wp')} (144경기 ${Math.round(av('wp')*1440)/10}승) · 득점 ${av('rs')} · 실점 ${av('ra')}`);}
