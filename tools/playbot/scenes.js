// 경기 진행 방식마다 득점 · 홈런이 화면에 얼마나 나오나(2026-12-24 · v271 진행 UI/UX 보고서). 쓰임: node tools/playbot/scenes.js 400 <저장.json>
// 「보인 것」 = 누른 뒤 화면에 남는 타석(마지막 타석)뿐. 아래 줄은 반 이닝마다 득점이 가장 큰 타석 하나를 보여 줄 때의 값(계산)
const SL=require(require('path').resolve(__dirname,'../../test/run.js'));const fs=require('fs');
const N=+process.argv[2]||400;SL.load(fs.readFileSync(process.argv[3],'utf8'));const S=SL.state();const ut=SL.userTeam();const opp=SL.compTeams(SL.compOf(ut)).filter(t=>t.id!==ut.id);
// 화면의 isKeyMoment와 같은 기준(「장면」 방식이 멈추는 곳)
const key=(lg,my)=>{const B=SL.curBatter(lg),P=SL.curPitcher(lg);const pins=S.pins||[];return !!(lg.bases[1]||lg.bases[2])||pins.includes(B&&B.id)||(lg.half!==my&&pins.includes(P&&P.id)&&lg.outs===0)||(lg.inn>=8&&Math.abs(lg.score[0]-lg.score[1])<=3);};
const game=g=>{const o=opp[g%opp.length];const home=g%2===0;S.rng=(77001+g*7919)>>>0;ut.rotIdx=g%5;o.rotIdx=(g+2)%5;return [SL.createGame(home?ut.id:o.id,home?o.id:ut.id,false),home?1:0];};
const one=lg=>{const m=lg.log.length,s0=lg.score[0]+lg.score[1];SL.stepPA(lg);const L=lg.log.slice(m).filter(x=>!/^(p|inn|sub|end)$/.test(x.type));return {t:L.length?L[L.length-1].type:'',r:lg.score[0]+lg.score[1]-s0};};
const pc=(a,b)=>(a/b*100).toFixed(1)+'%';
for(const [md,ko] of [['half','이닝 끝까지'],['hl','장면'],['pa','타석']]){let press=0,run=0,rs=0,hr=0,hs=0;
  for(let g=0;g<N;g++){const [lg,my]=game(g);let k=0;while(!lg.done&&k++<300){const P=[];const inn=lg.inn,hf=lg.half;if(md==='pa')P.push(one(lg));else if(md==='half'){do P.push(one(lg));while(!lg.done&&lg.inn===inn&&lg.half===hf);}else{P.push(one(lg));let q=0;while(!lg.done&&!key(lg,my)&&q++<120)P.push(one(lg));}
    press++;const sh=P[P.length-1];for(const x of P){run+=x.r;if(x===sh)rs+=x.r;if(x.t==='hr'){hr++;if(x===sh)hs++;}}}}
  console.log(`${ko}: 경기마다 ${(press/N).toFixed(1)}번 누름 · 득점 ${rs}/${run} ${pc(rs,run)} · 홈런 ${hs}/${hr} ${pc(hs,hr)}`);}
{let run=0,sh=0,hr=0,hs=0,half=0,sc=0,multi=0;for(let g=0;g<N;g++){const [lg]=game(g);while(!lg.done){const inn=lg.inn,h=lg.half;const P=[];while(!lg.done&&lg.inn===inn&&lg.half===h)P.push(one(lg));half++;const tot=P.reduce((a,x)=>a+x.r,0);run+=tot;if(!tot)continue;sc++;const best=P.reduce((a,x)=>x.r>a.r||(x.r===a.r&&x.t==='hr'&&a.t!=='hr')?x:a);sh+=best.r;if(P.filter(x=>x.r>0).length>1)multi++;for(const x of P)if(x.t==='hr'){hr++;if(x===best)hs++;}}}
  console.log(`이닝 + 큰 장면 하나: 경기마다 ${(half/N).toFixed(1)}번 누름 · 득점 ${pc(sh,run)} · 홈런 ${pc(hs,hr)} · 득점 난 반 이닝 ${(sc/N).toFixed(1)}번 · 득점 타석이 둘 이상 ${pc(multi,sc)}`);}
