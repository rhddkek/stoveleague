// 평가봇 보고서(md) → 사진 붙은 평가 페이지(html). 본문의 사진 경로는 눌러서 맨 아래 「장면 모음」으로 가고, 맨 위에는 핵심 장면을 한 줄로 보여 준다.
// 쓰임: node tools/playbot/critic_page.js review/평가봇/v200.md out/playbot/critic_v200 out/playbot/critic_v200.html [핵심 사진 경로 …]
const fs=require('fs');const path=require('path');
const [MD,DIR,OUT,...KEY]=process.argv.slice(2);if(!MD||!DIR||!OUT){console.log('쓰임: node tools/playbot/critic_page.js <md> <사진 폴더> <html> [핵심 사진 …]');process.exit(1);}
const src=fs.readFileSync(MD,'utf8');const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const IMG=/^(lazy|manager|explorer|critic)\/[\w.-]+\.(jpg|png)$/;const used=[];const idOf=f=>'img-'+f.replace(/[^\w]/g,'-');
const inline=t=>esc(t).replace(/`([^`]+)`/g,(m,c)=>{const parts=c.split(/\s*·\s*/);if(parts.every(x=>IMG.test(x.trim()))){return parts.map(x=>{x=x.trim();if(!used.includes(x))used.push(x);return `<a class="shot" href="#${idOf(x)}">${x}</a>`;}).join(' ');}return `<code>${c}</code>`;}).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
// 아주 작은 md 변환(머리 · 목록 · 표 · 굵게 · 코드)
const L=src.split('\n');let h='',inList=0,inTable=false,tRows=[];
const closeList=()=>{while(inList>0){h+='</ul>';inList--;}};
const flushTable=()=>{if(!inTable)return;const rows=tRows.filter(r=>!/^\|[\s|:-]+\|$/.test(r));const cells=r=>r.replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
  h+=`<div class="tw"><table><thead><tr>${cells(rows[0]).map(c=>`<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r=>`<tr>${cells(r).map(c=>`<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;inTable=false;tRows=[];};
let title='';
for(const raw of L){const line=raw.replace(/\s+$/,'');
  if(/^\|/.test(line)){closeList();inTable=true;tRows.push(line);continue;}else flushTable();
  if(!line.trim()){closeList();continue;}
  if(/^---$/.test(line)){closeList();h+='<hr>';continue;}
  let m;
  if(m=line.match(/^# (.+)/)){closeList();title=m[1];continue;}
  if(m=line.match(/^## (.+)/)){closeList();h+=`<h2 id="s-${h.length}">${inline(m[1])}</h2>`;continue;}
  if(m=line.match(/^### (.+)/)){closeList();h+=`<h3>${inline(m[1])}</h3>`;continue;}
  if(m=line.match(/^(\s*)(?:-|\d+\.) (.+)/)){const lv=Math.floor(m[1].length/2)+1;while(inList<lv){h+='<ul>';inList++;}while(inList>lv){h+='</ul>';inList--;}h+=`<li>${inline(m[2])}</li>`;continue;}
  closeList();h+=`<p>${inline(line)}</p>`;}
closeList();flushTable();
const data=f=>{const p=path.join(DIR,f);if(!fs.existsSync(p))return null;const b=fs.readFileSync(p);return `data:image/${f.endsWith('.png')?'png':'jpeg'};base64,${b.toString('base64')}`;};
const keyHtml=KEY.filter(k=>data(k)).map(k=>`<a class="kf" href="#${idOf(k)}"><img loading="lazy" alt="${esc(k)}" src="${data(k)}"><span>${esc(k)}</span></a>`).join('');
for(const k of KEY)if(!used.includes(k))used.push(k);
const gallery=used.map(f=>{const d=data(f);return d?`<figure id="${idOf(f)}"><img loading="lazy" alt="${esc(f)}" src="${d}"><figcaption>${esc(f)}</figcaption></figure>`:'';}).join('');
const score=(src.match(/\*\*(\d+) \/ 100/)||[])[1]||'';
const html=`<title>스토브리그 평가봇</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>
/* 야구 기록지 바탕: 어두운 남색 · 노랑 하나(게임 강조색) · 표는 기록지처럼 가는 줄 */
:root{--bg:#f4f5f8;--card:#fff;--line:rgba(20,28,48,.12);--fg:#151c2c;--dim:#5b6477;--acc:#8a5f00;--chip:rgba(138,95,0,.1);--mono:'IBM Plex Mono',ui-monospace,monospace;--sans:'Noto Sans KR',system-ui,sans-serif;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0e1420;--card:#161e2e;--line:rgba(220,230,255,.1);--fg:#e8ecf4;--dim:#98a2b6;--acc:#f2c94c;--chip:rgba(242,201,76,.12);color-scheme:dark}}
:root[data-theme="dark"]{--bg:#0e1420;--card:#161e2e;--line:rgba(220,230,255,.1);--fg:#e8ecf4;--dim:#98a2b6;--acc:#f2c94c;--chip:rgba(242,201,76,.12);color-scheme:dark}
body{background:var(--bg);color:var(--fg);font:15px/1.65 var(--sans);padding-block:24px 56px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
main{max-width:860px;margin:0 auto}
header{display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;margin-bottom:8px}
h1{font-size:24px;font-weight:600;margin:0;text-wrap:balance;flex:1 1 300px}
.sc{font-family:var(--mono);font-variant-numeric:tabular-nums;display:flex;align-items:baseline;gap:6px}.sc b{font-size:44px;font-weight:500;color:var(--acc);line-height:1}.sc span{color:var(--dim)}
h2{font-size:19px;font-weight:600;margin:32px 0 8px;padding-top:12px;border-top:1px solid var(--line);text-wrap:balance}
h3{font-size:16px;font-weight:600;margin:20px 0 4px}
p,li{overflow-wrap:anywhere}ul{padding-left:20px;margin:4px 0}li{margin:2px 0}
code{font-family:var(--mono);font-size:13px;background:var(--chip);padding:0 4px;border-radius:4px}
a.shot{font-family:var(--mono);font-size:12px;color:var(--acc);background:var(--chip);padding:1px 6px;border-radius:6px;text-decoration:none;white-space:nowrap}
a.shot:focus-visible,.kf:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.tw{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--card);margin:8px 0}
table{border-collapse:collapse;width:100%;font-size:13.5px;font-variant-numeric:tabular-nums}th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}thead th{color:var(--dim);font-weight:500;white-space:nowrap}
hr{border:0}
.keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:12px 0 4px}
.kf{display:flex;flex-direction:column;gap:4px;text-decoration:none;color:var(--dim);font:12px var(--mono)}.kf img{width:100%;aspect-ratio:390/844;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--line)}
.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px;scroll-margin-top:16px}figure img{display:block;width:100%;max-width:100%;border-radius:6px}figcaption{font:12px var(--mono);color:var(--dim);margin-top:4px}
figure:target{border-color:var(--acc)}
</style>
<main>
<header><h1>${esc(title)}</h1>${score?`<div class="sc"><b>${score}</b><span>/ 100</span></div>`:''}</header>
${keyHtml?`<div class="keys">${keyHtml}</div>`:''}
${h}
<h2>장면 모음</h2><div class="gal">${gallery}</div>
</main>`;
fs.writeFileSync(OUT,html);console.log(`평가 페이지 · 사진 ${used.length}장 · ${Math.round(html.length/1024)}KB · ${OUT}`);
