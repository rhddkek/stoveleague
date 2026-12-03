// 1위까지 몇 년(광우, 2026-12-03 「4 ~ 5년 정도에 1위」) — 초보(노랑만) 봇을 여러 시드 · 여러 시즌 돌려 시즌마다 순위 · 승패를 표로
// 쓰임: node tools/playbot/pace.js [--lg KR] [--seasons 5] [--seeds 19,31,43] [--ff winter|none] [--par 3] [--out out/playbot/pace_KR]
// --file <빌드 사본>(예전 버전과 비교) · --ff winter(기본) = 1년차 시즌만 엔진으로 넘기고 그 뒤는 시즌 · 겨울 모두 노랑 / --ff none = 1년차 시즌부터 노랑
const {spawn}=require('child_process');const path=require('path');const fs=require('fs');
const A=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d;};
const LG=A('lg','KR'),N=A('seasons','5'),SEEDS=A('seeds','19,31,43').split(','),FF=A('ff','winter'),PAR=+A('par','3');const OUT=path.resolve(A('out',`out/playbot/pace_${LG}${FF==='none'?'_full':''}`));fs.mkdirSync(OUT,{recursive:true});
const one=sd=>new Promise(res=>{const dir=path.join(OUT,'s'+sd);const a=[path.join(__dirname,'bot.js'),'--lg',LG,'--persona','lazy','--seasons',N,'--seed',sd,'--out',dir,'--shots','none'];if(FF&&FF!=='none')a.push('--ff',FF);if(A('file',''))a.push('--file',path.resolve(A('file','')));
  const t0=Date.now();const c=spawn('node',a,{stdio:'ignore'});const done=()=>{let L={};try{L=JSON.parse(fs.readFileSync(path.join(dir,'log.json'),'utf8'));}catch(e){}
    const M=L.mgr||{seasons:[]};const first=M.seasons.findIndex(x=>x.rank===1);const r={seed:sd,team:M.team,seasons:M.seasons,first:first<0?null:first+1,min:Math.round((Date.now()-t0)/60000),issues:(L.issues||[]).map(x=>x.k),abort:L.abort||null};
    console.log(`시드 ${sd} · ${M.team||'?'} · ${M.seasons.map((x,i)=>`${i+1}년 ${x.rank}위 ${x.w}-${x.l}`).join(' · ')} · 첫 1위 ${first<0?'없음':first+1+'년차'} · ${r.min}분${r.abort?' · 멈춤 '+r.abort:''}`);res(r);};
  c.on('exit',done);});
(async()=>{const rows=[];const q=SEEDS.slice();const run=async()=>{while(q.length){rows.push(await one(q.shift()));}};await Promise.all(Array.from({length:Math.min(PAR,SEEDS.length)},run));
  rows.sort((a,b)=>+a.seed-+b.seed);fs.writeFileSync(path.join(OUT,'pace.json'),JSON.stringify(rows,null,1));
  const f=rows.map(r=>r.first).filter(x=>x);console.log(`끝 · ${LG} ${N}시즌 · 첫 1위 ${f.length}/${rows.length}판 · 평균 ${f.length?(f.reduce((a,b)=>a+b,0)/f.length).toFixed(1):'-'}년차 · ${OUT}/pace.json`);})();
