// 평가봇 — 플레이봇 기록(log.json 여러 개)을 읽어 문제를 무게순으로 묶고 보고서를 만든다.
// 쓰임: node tools/playbot/judge.js out/playbot/v199_KR_lazy out/playbot/v199_KR_manager … [--md review/플레이봇/v199_KR.md] [--html out/playbot/report.html]
// 판정 규칙(무게):
//   높음 — 오류(페이지 오류) · 막힘(눌러도 그대로 / 누를 단추 없음) · 같은 일 반복(고리) · 가려진 단추 · 숫자 이상(NaN · 978경기 · 연봉 0원) · 화면 밖 단추(창 주 단추가 화면 아래)
//   보통 — 기본 선택 없음(할 일 창에 노란 단추 없음) · 노랑 여러 개 · 가로 넘침 · 막다른 화면
//   낮음 — 작은 글자(실제 10px 미만) · 문장(대사 밖 「~습니다」)
// 지표: 시즌당 누른 수 · 뜬 창 · 「계속 · 다음」만 누른 비율 · 가장 긴 「계속」 연속 · 결정 수 · 하나씩 처리 한 번에 누른 수 · 새 게임까지 누른 수
const fs=require('fs');const path=require('path');
const args=process.argv.slice(2);const opt=k=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:null;};
const dirs=args.filter((a,i)=>!a.startsWith('--')&&!(i>0&&args[i-1].startsWith('--')));
const SEV={'구단 이탈':3,'오류':3,'막힘':3,'같은 일 반복':3,'가려진 단추':3,'숫자 이상':3,'화면 밖 단추':3,'꺼진 노랑':3,'결정 갈림':3,'두 번 눌림':3,'숨은 노랑':2,'빈 쪽':2,'덮인 글자':2,'덮인 알림':2,'기본 선택 없음':2,'노랑 여러 개':2,'가로 넘침':2,'막다른 화면':2,'같은 말 두 번':2,'작은 글자':1,'문장':1};
const SEVN={3:'높음',2:'보통',1:'낮음'};const PKO={lazy:'초보',manager:'관리형',explorer:'탐험형'};
const runs=dirs.map(d=>{const L=JSON.parse(fs.readFileSync(path.join(d,'log.json'),'utf8'));L.dir=d;return L;});
if(!runs.length){console.log('쓰임: node tools/playbot/judge.js <기록 폴더> …');process.exit(1);}
// ---------- 문제 묶기(같은 종류 · 같은 자리 · 같은 내용은 하나로)
const G=new Map();
for(const L of runs){for(const e of L.errs||[])add(L,{k:'오류',at:'페이지',d:e.msg,n:1,s:null});for(const x of L.issues)add(L,x);}
function atN(a){return a.replace(/창:[^ ]+ (RP|SP|C|1B|2B|3B|SS|LF|CF|RF|DH) \d+세/,'창:선수 창').replace(/\d[\d.,]*/g,'#');}
function add(L,x){const key=x.k+'|'+atN(x.at)+'|'+(x.k==='노랑 여러 개'?'':x.d.replace(/\d[\d.,]*/g,'#').replace(/「[^」]{0,20}」/g,'「…」').slice(0,50));
  let g=G.get(key);if(!g){g={k:x.k,sev:SEV[x.k]||1,at:/창:선수 창/.test(atN(x.at))?'창:선수 창('+x.at.replace(/^창:/,'')+' 등)':x.at,d:x.d,n:0,per:new Set(),shot:null,dir:null,where:[]};G.set(key,g);}
  g.n+=x.n||1;g.per.add(L.persona);if(!g.shot&&x.shot){g.shot=x.shot;g.dir=L.dir;}if(g.where.length<3)g.where.push(`${PKO[L.persona]||L.persona} · ${x.ph==='season'?`${x.s}시즌 ${x.day}일`:x.ph==='offseason'?`겨울 ${x.wk}주`:'-'}`);}
const issues=[...G.values()].sort((a,b)=>b.sev-a.sev||b.per.size-a.per.size||b.n-a.n);
// ---------- 지표
const metric=L=>{const S=L.steps;const by={};for(const st of S){const k=st.s||0;(by[k]=by[k]||[]).push(st);}
  const cont=x=>/^(계속|다음|확인|닫기|넘기고|시즌 계속|다음 주|다음 경기|7경기|시즌 끝까지|이 경기 자동|우리 경기까지|후반기 시작|스토브리그 시작)/.test(x.act);
  let streak=0,maxStreak=0;for(const x of S){if(cont(x)){streak++;maxStreak=Math.max(maxStreak,streak);}else streak=0;}
  const modals=S.filter(x=>/^창:/.test(x.at));const mnames={};for(const x of modals){const k=x.at.replace(/^창:/,'').replace(/\d[\d.,]*/g,'#').replace(/ (RP|SP|C|1B|2B|3B|SS|LF|CF|RF|DH) #세/,' (지명)');mnames[k]=(mnames[k]||0)+1;}
  const ch=(L.chains||[]).filter(c=>c.taps>0);
  return {per:PKO[L.persona]||L.persona,lg:L.lg,ver:L.ver,steps:S.length,newGame:L.newGameTaps||null,seasonTaps:S.filter(x=>x.ph==='season').length,winterTaps:S.filter(x=>x.ph==='offseason').length,
    modals:modals.length,contPct:S.length?Math.round(S.filter(cont).length/S.length*100):0,maxStreak,dec:(L.seasons||[]).reduce((a,c)=>a+(c.decisions||0),0),
    chains:ch.length,chainAvg:ch.length?Math.round(ch.reduce((a,c)=>a+c.taps,0)/ch.length*10)/10:0,rec:L.final&&L.final.rec,end:L.final,ff:L.ff||'',
    top:Object.entries(mnames).sort((a,b)=>b[1]-a[1]).slice(0,8),errs:(L.errs||[]).length,screens:(L.screens||[]).length,
    min:L.start&&L.end?Math.round((new Date(L.end)-new Date(L.start))/60000):null,
    big:S.filter(x=>x.y&&/수락|허락|재계약|영입|판매|트레이드|계약 ▶|입단/.test(x.act)).map(x=>`${x.at.replace(/^창:/,'')} → ${x.act}`)};};
const M=runs.map(metric);
const cnt={3:0,2:0,1:0};for(const g of issues)cnt[g.sev]++;
const LGKO={KR:'한국',JP:'일본',TW:'대만',US:'미국'};const ver=runs[0].ver||'',lg=[...new Set(runs.map(r=>LGKO[r.lg]||r.lg))].join(' · ');
const today=new Date().toLocaleDateString('sv-SE');   /* 이 컴퓨터 날짜(한국) — UTC로 하루 전이 찍히던 것 */
// ---------- 글 보고서(md)
const md=[];md.push(`# 플레이봇 보고서 — ${ver} · ${lg} · ${today}`,'');
md.push(`- 성향: ${M.map(m=>m.per).join(' · ')} · 휴대폰 폭 ${runs[0].w} · 높이 ${runs.map(r=>`${PKO[r.persona]||r.persona} ${r.h}`).join(' · ')} · 시험 옵션 없는 주소 · 새 게임 세 걸음부터 단추만 누름`);
md.push(`- 문제: 높음 ${cnt[3]} · 보통 ${cnt[2]} · 낮음 ${cnt[1]} (같은 종류 · 같은 자리는 하나로 묶음)`,'');
md.push('## 성향별 지표','','| 성향 | 누른 수(시즌 · 겨울) | 뜬 창 | 계속만 누른 비율 | 가장 긴 계속 연속 | 결정 | 하나씩 처리(번 · 평균 누름) | 새 게임까지 | 마친 곳 | 걸린 시간 |','|---|---|---|---|---|---|---|---|---|---|');
for(const m of M)md.push(`| ${m.per}${m.ff?' (시즌 건너뜀)':''} | ${m.steps} (${m.seasonTaps} · ${m.winterTaps}) | ${m.modals} | ${m.contPct}% | ${m.maxStreak} | ${m.dec} | ${m.chains} · ${m.chainAvg} | ${m.newGame||'-'} | ${m.end?`${m.end.season}시즌 ${m.end.phase==='season'?m.end.day+'일':'겨울 '+m.end.week+'주'}`:'-'}${m.rec?` · ${m.rec.w}승 ${m.rec.l}패`:''} | ${m.min!=null?m.min+'분':'-'} |`);
md.push('','## 문제 (무게순)','','| 무게 | 종류 | 자리 | 내용 | 횟수 | 성향 |','|---|---|---|---|---|---|');
for(const g of issues)md.push(`| ${SEVN[g.sev]} | ${g.k} | ${g.at.replace(/\|/g,'/')} | ${g.d.replace(/\|/g,'/').replace(/\n/g,' ').slice(0,140)} | ${g.n} | ${[...g.per].map(p=>PKO[p]||p).join(' · ')} |`);
md.push('','## 노란 단추만 따라가서 한 큰 결정','');for(const m of M)md.push(`- ${m.per}: ${m.big.length?m.big.slice(0,12).join(' · '):'없음'}`);
md.push('','## 자주 뜬 창','');for(const m of M)md.push(`- ${m.per}: ${m.top.map(([k,n])=>`${k} ${n}`).join(' · ')}`);
md.push('','## 판정 규칙','','- 높음: 페이지 오류 · 막힘 · 같은 일 반복 · 가려진 단추 · 숫자 이상 · 화면 밖 단추 · 꺼진 노랑(노랑이 disabled뿐) · 결정 갈림(결정 카드가 두 쪽에 걸리거나 첫 쪽 밖) · 두 번 눌림(0.13초 뒤 같은 자리를 또 누르면 다른 단추까지 실행) · 구단 이탈(해임 아닌 이직)','- 보통: 숨은 노랑(다른 쪽에만) · 빈 쪽 · 덮인 글자(「닫기」가 덮음) · 덮인 알림(결과 알림을 1초 안에 팁이 덮음) · 기본 선택 없음 · 노랑 여러 개 · 같은 말 두 번(한 창 20자 넘는 줄) · 가로 넘침 · 막다른 화면','- 낮음: 작은 글자(실제 10px 미만) · 문장(대사 밖)','- 봇은 재미를 판단하지 못함 — 「멈칫 · 지루함」은 지표(계속만 누른 비율 · 연속 · 뜬 창)로만 봄');
const mdOut=opt('md');if(mdOut){fs.mkdirSync(path.dirname(mdOut),{recursive:true});fs.writeFileSync(mdOut,md.join('\n')+'\n');}
// ---------- 사진 보고서(html)
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const img=g=>{if(!g.shot)return '';try{const b=fs.readFileSync(path.join(g.dir,g.shot));return `<img loading="lazy" alt="${esc(g.k+' · '+g.at)}" src="data:image/jpeg;base64,${b.toString('base64')}">`;}catch(e){return '';}};
const card=g=>`<article class="iss s${g.sev}"><div class="ih"><span class="sv">${SEVN[g.sev]}</span><b>${esc(g.k)}</b><span class="at">${esc(g.at)}</span><span class="n">${g.n}회 · ${[...g.per].map(p=>PKO[p]||p).join(' · ')}</span></div><p>${esc(g.d)}</p><p class="wh">${esc(g.where.join(' / '))}</p>${g.shot?`<details><summary>장면 보기</summary>${img(g)}</details>`:''}</article>`;
const row=m=>`<tr><th>${esc(m.per)}${m.ff?'<small> 시즌 건너뜀</small>':''}</th><td>${m.steps}<small> ${m.seasonTaps} · ${m.winterTaps}</small></td><td>${m.modals}</td><td>${m.contPct}%</td><td>${m.maxStreak}</td><td>${m.dec}</td><td>${m.chains}<small> 평균 ${m.chainAvg}</small></td><td>${m.newGame||'-'}</td><td>${m.end?`${m.end.season}시즌 ${m.end.phase==='season'?m.end.day+'일':'겨울 '+m.end.week+'주'}`:'-'}${m.rec?`<small> ${m.rec.w}승 ${m.rec.l}패</small>`:''}</td></tr>`;
const html=`<title>스토브리그 플레이봇</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>
/* 야구장 기록원 기록지: 어두운 남색 바탕 · 노랑 하나(게임과 같은 강조색) · 무게는 왼쪽 띠 색으로 */
:root{--bg:#f4f5f8;--card:#ffffff;--line:rgba(20,28,48,.1);--fg:#151c2c;--dim:#5b6477;--acc:#9a6b00;--hi:#b4232a;--mid:#a66300;--lo:#5b6477;--mono:'IBM Plex Mono',ui-monospace,monospace;--sans:'Noto Sans KR',system-ui,sans-serif;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0e1420;--card:#161e2e;--line:rgba(220,230,255,.09);--fg:#e8ecf4;--dim:#98a2b6;--acc:#f2c94c;--hi:#ff6b6b;--mid:#f0a64a;--lo:#98a2b6;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#0e1420;--card:#161e2e;--line:rgba(220,230,255,.09);--fg:#e8ecf4;--dim:#98a2b6;--acc:#f2c94c;--hi:#ff6b6b;--mid:#f0a64a;--lo:#98a2b6;color-scheme:dark}
body{background:var(--bg);color:var(--fg);font:15px/1.55 var(--sans);padding-block:24px 48px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
main{max-width:980px;margin:0 auto;display:flex;flex-direction:column;gap:24px}
h1{font-size:24px;font-weight:600;margin:0;text-wrap:balance}h2{font-size:17px;font-weight:600;margin:0 0 8px}
.sub{color:var(--dim);font-size:13px}.tot{display:flex;gap:16px;flex-wrap:wrap;font-family:var(--mono);font-variant-numeric:tabular-nums}
.tot span{display:flex;gap:6px;align-items:baseline}.tot b{font-size:28px;font-weight:500}.tot .h b{color:var(--hi)}.tot .m b{color:var(--mid)}
.tw{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--card)}
table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}th,td{padding:8px 12px;text-align:left;border-bottom:1px solid var(--line);white-space:nowrap}
thead th{color:var(--dim);font-weight:500}tbody th{font-weight:600}td small,th small{color:var(--dim);margin-left:4px}
.list{display:flex;flex-direction:column;gap:8px}
.iss{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--lo);border-radius:10px;padding:12px 16px;min-width:0}
.iss.s3{border-left-color:var(--hi)}.iss.s2{border-left-color:var(--mid)}
.ih{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.ih b{font-weight:600}.sv{font-size:12px;font-family:var(--mono);color:var(--dim)}
.at{color:var(--acc);font-size:13px}.n{margin-left:auto;color:var(--dim);font-size:12px;font-family:var(--mono)}
.iss p{margin:4px 0 0;font-size:14px;overflow-wrap:anywhere}.iss .wh{color:var(--dim);font-size:12px}
details{margin-top:8px}summary{cursor:pointer;color:var(--acc);font-size:13px}summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
details img{display:block;margin-top:8px;max-width:min(100%,390px);border-radius:8px;border:1px solid var(--line)}
.rules{color:var(--dim);font-size:13px;margin:0;padding-left:18px}
.tops{font-size:13px;color:var(--dim)}.tops b{color:var(--fg);font-weight:500}
</style>
<main>
<header><h1>플레이봇 보고서 · ${esc(ver)} · ${esc(lg)}</h1><div class="sub">${esc(today)} · 휴대폰 폭 ${runs[0].w} · 높이 ${runs.map(r=>`${PKO[r.persona]||r.persona} ${r.h}`).join(' · ')} · 시험 옵션 없는 주소 · 새 게임 세 걸음부터 화면 단추만 누름 · 성향 ${esc(M.map(m=>m.per).join(' · '))}</div></header>
<section class="tot"><span class="h"><b>${cnt[3]}</b>높음</span><span class="m"><b>${cnt[2]}</b>보통</span><span><b>${cnt[1]}</b>낮음</span><span><b>${M.reduce((a,m)=>a+m.errs,0)}</b>오류</span></section>
<section><h2>성향별 지표</h2><div class="tw"><table><thead><tr><th>성향</th><th>누른 수<small>시즌 · 겨울</small></th><th>뜬 창</th><th>계속만</th><th>계속 연속</th><th>결정</th><th>하나씩 처리</th><th>새 게임</th><th>마친 곳</th></tr></thead><tbody>${M.map(row).join('')}</tbody></table></div></section>
<section><h2>문제 · 무게순</h2><div class="list">${issues.map(card).join('')||'<p class="sub">문제 없음</p>'}</div></section>
<section><h2>노란 단추로 한 큰 결정</h2>${M.map(m=>`<p class="tops"><b>${esc(m.per)}</b> ${esc(m.big.length?m.big.slice(0,12).join(' · '):'없음')}</p>`).join('')}</section>
<section><h2>자주 뜬 창</h2>${M.map(m=>`<p class="tops"><b>${esc(m.per)}</b> ${esc(m.top.map(([k,n])=>`${k} ${n}`).join(' · '))}</p>`).join('')}</section>
<section><h2>판정 규칙</h2><ul class="rules"><li>높음: 페이지 오류 · 막힘(눌러도 그대로 · 누를 단추 없음) · 같은 일 반복 · 가려진 단추 · 숫자 이상 · 화면 밖 단추 · 꺼진 노랑 · 구단 이탈(해임 아닌 이직)</li><li>보통: 기본 선택 없음 · 노랑 여러 개 · 같은 말 두 번(한 창 20자 넘는 줄) · 가로 넘침 · 막다른 화면</li><li>낮음: 작은 글자(실제 10px 미만) · 문장(대사 밖)</li><li>봇은 재미를 판단하지 못함 — 지루함은 「계속만 누른 비율 · 연속 · 뜬 창」 지표로만 봄</li></ul></section>
</main>`;
const htmlOut=opt('html');if(htmlOut){fs.mkdirSync(path.dirname(htmlOut),{recursive:true});fs.writeFileSync(htmlOut,html);}
console.log(`평가 · ${ver} ${lg} · 높음 ${cnt[3]} · 보통 ${cnt[2]} · 낮음 ${cnt[1]}${mdOut?` · ${mdOut}`:''}${htmlOut?` · ${htmlOut}`:''}`);
for(const g of issues.slice(0,12))console.log(`  [${SEVN[g.sev]}] ${g.k} · ${g.at} · ${g.d.replace(/\n/g,' ').slice(0,90)} (${g.n})`);
