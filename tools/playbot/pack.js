// 평가봇 자료 묶기 — 플레이봇 세 성향의 주요 장면 사진을 한 폴더로 모으고 목록(index.md)을 만든다.
// 쓰임: node tools/playbot/pack.js [--lg KR]  → out/playbot/critic_<버전>/ (사진 · index.md)
const fs=require('fs');const path=require('path');
const A=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d;};
const ROOT=path.resolve(__dirname,'../..');const LG=A('lg','KR');
const ver=(fs.readFileSync(path.join(ROOT,'src/core_a.js'),'utf8').match(/GAME_VER='([^']+)'/)||[])[1]||'v?';
const OUT=path.join(ROOT,'out/playbot',`critic_${ver}`);fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const PKO={lazy:'초보',manager:'관리형',explorer:'탐험형'};const rows=[];
for(const per of ['lazy','manager','explorer']){const d=path.join(ROOT,'out/playbot',`${ver}_${LG}_${per}`);const f=path.join(d,'log.json');if(!fs.existsSync(f))continue;const L=JSON.parse(fs.readFileSync(f,'utf8'));
  fs.mkdirSync(path.join(OUT,per),{recursive:true});
  for(const k of L.keys||[]){const src=path.join(d,k.f);if(!fs.existsSync(src))continue;const name=path.basename(k.f);fs.copyFileSync(src,path.join(OUT,per,name));
    rows.push(`| ${per}/${name} | ${PKO[per]} | ${k.at.replace(/\|/g,'/')} | ${k.ph==='season'?(k.post?`가을야구`:`${k.s}시즌 ${k.day}일`):`겨울 ${k.wk}주`} |`);}
  for(const i of L.issues.filter(x=>x.shot)){const src=path.join(d,i.shot);if(!fs.existsSync(src))continue;const name='issue_'+path.basename(i.shot);fs.copyFileSync(src,path.join(OUT,per,name));rows.push(`| ${per}/${name} | ${PKO[per]} | 문제: ${i.k} · ${i.at.replace(/\|/g,'/')} | ${i.ph==='season'?`${i.s}시즌 ${i.day}일`:`겨울 ${i.wk}주`} |`);}}
fs.writeFileSync(path.join(OUT,'index.md'),`# 평가봇 자료 — ${ver} · ${LG}\n\n- 사진은 휴대폰 390×844 · 시험 옵션 없는 주소 · 플레이봇이 처음 본 화면마다 한 장(초보 · 관리형 · 탐험형)\n- 규칙 보고서: review/플레이봇/${ver}_${LG}.md · 엔진 통계: out/playbot/stats_<리그>.json\n\n| 파일 | 성향 | 화면 | 시점 |\n|---|---|---|---|\n${rows.join('\n')}\n`);
console.log(`자료 ${rows.length}장 · ${OUT}`);
