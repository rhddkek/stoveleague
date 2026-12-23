// 플레이봇 세 성향을 한꺼번에 돌리고 평가봇으로 보고서를 만든다.
// 쓰임: node tools/playbot/run.js [--lg KR] [--seasons 1] [--persona lazy,manager,explorer] [--team 0] [--seed 24680] [--ff winter]
// 결과: out/playbot/<버전>_<리그>_<성향>/(기록 · 사진) · review/플레이봇/<버전>_<리그>.md(글 보고서 · 저장소에 남김) · out/playbot/<버전>_<리그>.html(사진 보고서 · 아티팩트로 게시)
const {spawn}=require('child_process');const fs=require('fs');const path=require('path');
const A=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d;};
const ROOT=path.resolve(__dirname,'../..');const LG=A('lg','KR'),SEASONS=A('seasons','1'),PERS=A('persona','lazy,manager,explorer').split(','),TEAM=A('team',''),SEED=A('seed','24680'),FF=A('ff','');
/* v271 (평가봇 v270: 봇이 844만 봐서 갈라진 결정 카드를 못 잡음): 성향마다 다른 높이 — 초보 664(사파리 주소 줄) · 관리형 780 · 탐험형 844. --h 하나를 주면 모두 그 높이 */
const HT=A('h','')?{}:{lazy:'664',manager:'780',explorer:'844'};
const ver=(fs.readFileSync(path.join(ROOT,'src/core_a.js'),'utf8').match(/GAME_VER='([^']+)'/)||[])[1]||'v?';
const dirs=PERS.map(p=>path.join(ROOT,'out/playbot',`${ver}_${LG}_${p}`));
const t0=Date.now();
Promise.all(PERS.map((p,i)=>new Promise(res=>{fs.rmSync(dirs[i],{recursive:true,force:true});
  const a=[path.join(__dirname,'bot.js'),'--lg',LG,'--persona',p,'--seasons',SEASONS,'--seed',SEED,'--out',dirs[i]];a.push('--h',A('h','')||HT[p]||'844');if(TEAM!=='')a.push('--team',TEAM);if(FF)a.push('--ff',FF);a.push('--shots',A('shots','key'));
  const c=spawn(process.execPath,a,{cwd:ROOT});let out='';c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);
  c.on('close',code=>{console.log(`  ${p}: ${(out.match(/끝 ·[^\n]*/)||[out.trim().split('\n').pop()])[0]}`);res(code);});}))).then(()=>{
  const md=path.join(ROOT,'review/플레이봇',`${ver}_${LG}.md`),html=path.join(ROOT,'out/playbot',`${ver}_${LG}.html`);
  const j=spawn(process.execPath,[path.join(__dirname,'judge.js'),...dirs.filter(d=>fs.existsSync(path.join(d,'log.json'))),'--md',md,'--html',html],{cwd:ROOT,stdio:'inherit'});
  j.on('close',()=>console.log(`걸린 시간 ${Math.round((Date.now()-t0)/1000)}초`));});
