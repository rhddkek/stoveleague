// v199 (R171): 게임 안 문구 보고서체 — 화면 · 알림 · 소식 · 코치 한마디 · 경기 총평 · 중계 하이라이트에 문장 끝맺음 · 느낌표 0 (대사는 그대로 — 광우 2026-11-29)
const SL=require('./run.js');const fs=require('fs');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const rd=f=>fs.readFileSync(path.resolve(__dirname,'../src/'+f),'utf8').replace(/\/\*[\s\S]*?\*\//g,m=>'\n'.repeat((m.match(/\n/g)||[]).length));
const END=/[가-힣](습니다|입니다|됩니다|합니다|하세요|세요|해요|에요|예요|까요|하죠|이죠|야죠|네요|군요|어요|아요|겠죠|십시오)(?=[\s.?!…)」"'`<,]|$)/;
// 대사 줄: 협상 상대 말(push( · who:) · 「」 · “” 인용 · 구단주 한마디 · 수훈 인터뷰(pick 묶음) · 작별 · 불만 면담 · 단장 제의 · 예전 소식 바꾸기(금액이 실제 KBO)
const TALK=/push\(|who:|「|구단주: "|let a;if\(walk\)|else if\(m\.kind|else if\(b\.|else if\(\(b\.|else a=pick|if\(p\.age<=23\)a\+=|단장<\/span>|"\$\{esc\(p\.age|cquote"><b>|g\.kind==='out'\?`"|금액이 실제 KBO|구해요|q=\{k:'win'|const KO=\{trust/;
// 1. 문장 끝맺음: 대사 줄 밖 0곳
{const left=[];for(const f of ['core_a.js','core_b.js','core_c.js','ui.js','ui2.js']){const L=rd(f).split('\n');L.forEach((l,i)=>{if(/^\s*\/\//.test(l)||TALK.test(l))return;const m=l.match(END);if(m)left.push(`${f}:${i+1} ${l.slice(Math.max(0,m.index-30),m.index+12)}`);});}
  !left.length?ok('문장 끝맺음(~습니다 · ~세요 · ~까요 …): 대사 줄 밖 0곳'):bad('문장 '+left.length+' '+left.slice(0,8).join(' | '));}
// 2. 소식(news) · 중계 하이라이트 · 경기 총평 · 코치 한마디: 느낌표 · 문장 0
{const c=rd('core_a.js')+rd('core_b.js')+rd('core_c.js');const nw=(c.match(/news\(`[^`]*`/g)||[]).concat(c.match(/news\('[^']*'/g)||[]).filter(s=>/[가-힣]!/.test(s));
  const ui=rd('ui.js');const fn=(a,b)=>{const i=ui.indexOf(a),j=ui.indexOf(b,i+1);return i>=0&&j>i?ui.slice(i,j):null;};
  const parts={'중계 하이라이트':fn('function playCall(','function chgKey('),'경기 총평':fn('function postGameLine(','function resultCard('),'코치 한마디':fn('function coachLine(','// 공통 선수 카드')};
  const badP=Object.entries(parts).filter(([k,v])=>!v||/[가-힣]!|습니다|입니다|합니다|세요|까요|죠'/.test(v)).map(([k])=>k);
  !nw.length&&!badP.length?ok(`소식 느낌표 0 · ${Object.keys(parts).join(' · ')}에 문장 · 느낌표 0`):bad('느낌표 '+JSON.stringify({nw:nw.slice(0,5),badP}));}
// 3. 실제로 한 시즌 돌린 소식: 문장 끝 · 느낌표 0 (대사 「」 인용 제외)
{SL.newGame(19901,2,{games:72});const S=SL.state();let k=0;while(S.phase==='season'&&k++<400){SL.playDayAuto();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}if(SL.finishPost)SL.finishPost();
  const B=S.news.filter(n=>{const t=String(n.text||'').replace(/「[^」]*」|"[^"]*"/g,'');return END.test(t)||/[가-힣]!/.test(t);});
  !B.length?ok(`한 시즌 소식 ${S.news.length}줄: 문장 끝 · 느낌표 0`):bad('소식 '+B.length+' '+B.slice(0,5).map(n=>n.text).join(' | '));}
// 4. 대사는 그대로 (협상 · 인터뷰)
{const c=rd('core_c.js'),u=rd('ui2.js');/연봉 \$\{money\(x\.dem\)\} 이상이면 사인하겠습니다/.test(c)&&/노리고 있던 공이 딱 들어왔습니다/.test(u)?ok('대사(협상 상대 말 · 수훈 인터뷰)는 그대로'):bad('대사가 바뀜');}
console.log(fails?`실패 ${fails}`:'v199 검사 통과');process.exit(fails?1:0);
