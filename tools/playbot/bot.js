// 플레이봇 — 사람처럼 화면 단추만 눌러 게임을 진행하며 매 걸음을 기록한다.
// 쓰임: node tools/playbot/bot.js --lg KR --persona lazy|manager|explorer --seasons 1 [--team 0] [--seed 24680] [--w 390 --h 844] [--out out/playbot/이름] [--max 4000]
//  - 시험 옵션 없는 주소(stoveleague.html) · 새 게임 세 걸음(리그 → 구단 → 시작)부터
//  - 누를 때는 실제 좌표를 누름(page.mouse) — 단추 가운데가 다른 것에 가려져 있으면 「가려진 단추」로 기록
//  - 성향: lazy(노란 단추 · 계속만) · manager(할 일 처리 · 결정 답 · 코치 추천 · 한 시즌 한 경기 직접 보기) · explorer(시점마다 모든 화면 · 선수 카드 열기)
// 결과: <out>/log.json + 문제 장면 사진(<out>/shots/*.jpg) → judge.js가 보고서로 만든다.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const A=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d;};
const LG=A('lg','KR'),PER=A('persona','lazy'),SEASONS=+A('seasons',1),TEAM=A('team',''),SEED=+A('seed',24680),W=+A('w',390),H=+A('h',844),MAX=+A('max',5000);
const OUT=path.resolve(A('out',`out/playbot/${LG}_${PER}`));fs.mkdirSync(path.join(OUT,'shots'),{recursive:true});
const FILE='file://'+path.resolve(A('file','')||path.join(__dirname,'../../stoveleague.html'));   /* --file: 빌드 사본(예전 버전과 비교할 때) */
const BAD_ACT=/방출|보내기|해지|삭제|포기|은퇴|해임|사퇴|초기화|새 게임|불러오기|닫기 전|저장 지우기/;
const log={lg:LG,persona:PER,seed:SEED,w:W,h:H,start:new Date().toISOString(),ver:null,steps:[],issues:[],seasons:[],chains:[],errs:[],screens:[]};
const seenIssue=new Set();let shotN=0;
/* 진행 화면 재기(2026-12-24 · v271): --walk 1 이면 누를 때마다 사진(step/) · 누른 자리(x, y) · 글자 수 · 숫자 수 · 쪽 줄 · 보고서의 결정 · 점수 수를 남기고, 자동 검사에서 꺼져 있는 큰 컷(시즌 10번)도 켜서 실제로 뜬 것을 적음(cut/ · log.cuts · 시즌 끝 상태 log.cst). 요약은 walk.py */
const WALK=A('walk','0')==='1';let pend={};if(WALK){fs.mkdirSync(path.join(OUT,'step'),{recursive:true});fs.mkdirSync(path.join(OUT,'cut'),{recursive:true});log.cuts=[];log.cst=[];}
// 주요 장면 사진(평가봇 자료): 처음 보는 화면마다 한 장 — 이름 · 숫자는 지우고 화면 종류로 묶음
const KEYS=A('shots','key')==='key';const seenKey=new Set();let keyN=0;log.keys=[];
(async()=>{
const b=await chromium.launch();const ctx=await b.newContext(W<700?{viewport:{width:W,height:H},isMobile:true,hasTouch:true}:{viewport:{width:W,height:H}});const p=await ctx.newPage();
p.on('pageerror',e=>log.errs.push({step:log.steps.length,msg:e.message.slice(0,240)}));
p.on('console',m=>{if(m.type()==='error'&&!/favicon|net::|Failed to load resource/.test(m.text()))log.errs.push({step:log.steps.length,msg:'console: '+m.text().slice(0,200)});});
/* v271 (평가봇 v270 ②: 노란 단추를 빨리 두 번 누르면 다음 일까지 실행): 손 급한 사람 — 누를 때마다 0.13초 뒤 같은 자리를 한 번 더 누름. 둘째 누름이 다른 단추를 실행하면 「두 번 눌림」(높음). 초보는 기본, 끄기 --dbl 0 */
const DBL=A('dbl',PER==='lazy'?'1':'0')==='1';log.dbl={n:0,pass:0};
if(DBL)await p.addInitScript(()=>{window.__tapTest=1;window.addEventListener('pointerdown',e=>{window.__pd=[(window.__pd||[0,0])[1],e.timeStamp];},true);document.addEventListener('click',e=>{if(!window.__dblArm)return;const t=e.target&&e.target.closest&&e.target.closest('button,a,summary,select,[onclick]');window.__dblHit=t&&!t.disabled?{k:String(t.getAttribute('onclick')||t.textContent).slice(0,90),t:(t.innerText||'').replace(/\s+/g,' ').trim().slice(0,24)}:null;},true);});
if(WALK)await p.addInitScript(()=>{window.__cutTest=1;});
await p.goto(FILE);await p.waitForTimeout(700);
/* v271 (평가봇 v270 16): 알림 글자가 바뀌는 순간을 봄 — 결과 알림을 팁 · 도전과제가 1초 안에 덮으면 「덮인 알림」 */
await p.evaluate(()=>{window.__tstLost=[];let cur='',t0=0;const low=/^(팁:|★ 도전과제|첫 시즌 할 일)/;const see=()=>{const e=document.querySelector('.toast');const t=e?e.innerText.trim():'';if(t===cur)return;if(cur&&t&&!low.test(cur)&&low.test(t)&&performance.now()-t0<1000)window.__tstLost.push(`「${cur.slice(0,24)}」 ${Math.round(performance.now()-t0)}ms 만에 「${t.slice(0,18)}」`);cur=t;t0=performance.now();};new MutationObserver(see).observe(document.body,{childList:true,subtree:true,characterData:true});});
// ---------- 관찰: 화면 한 장을 읽고 문제를 찾는다
const look=()=>p.evaluate(()=>{
  const v=e=>!!e&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden';const S=window.SL&&SL.state&&SL.state();
  const m=document.querySelector('#modal .modal');const root=m||document.querySelector('#app')||document.body;
  const vw=innerWidth,vh=innerHeight;
  document.querySelectorAll('[data-pb]').forEach(e=>e.removeAttribute('data-pb'));
  const yellowBg=e=>{const mm=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);return !!mm&&+mm[0]>200&&+mm[1]>150&&+mm[2]<120&&(mm[3]===undefined||+mm[3]>.5);};
  const broot=m||document.body;const all=[...broot.querySelectorAll('button,.prow[onclick],.hubt,[role=button],.chainpill')].filter(e=>v(e)&&!e.disabled);const btns=all.filter((e,i)=>i<80||yellowBg(e)||e.closest('.shbar,.gobar,.mbtns,.btns,.stvbar2,.rnwbar,.selwrap')).map((e,i)=>{e.setAttribute('data-pb',i);const r=e.getBoundingClientRect();   /* v256: 80개 넘는 화면(재계약 25명 × 3단추)에서도 아래 단추 줄 · 노랑은 봄 — 사람은 봄(봇만 「막다른 화면」으로 되풀이) */
    return {i,t:e.textContent.replace(/\s+/g,' ').trim().slice(0,40),c:String(e.className||'').slice(0,40),y:yellowBg(e)&&e.textContent.trim().length>1,bar:!!e.closest('.shbar,.gobar,.mbtns,.btns'),tut:!!e.closest('.tut,#tourtip'),on:(e.getAttribute('onclick')||'').slice(0,60),x:Math.round(r.left+r.width/2),yy:Math.round(r.top+r.height/2),w:Math.round(r.width),h:Math.round(r.height)};});
  // 문제 찾기(화면 한 장)
  const iss=[];const txt=(root.innerText||'').replace(/\s+/g,' ');
  const bad=txt.match(/(NaN|undefined|\[object [A-Za-z]+\]|Infinity|null원|null명|null경기)/);if(bad)iss.push({k:'숫자 이상',d:`「${bad[0]}」 · ${txt.slice(Math.max(0,bad.index-30),bad.index+30)}`});
  const tot=S?{KR:144,JP:143,TW:120,US:162}[SL.userTeam().league]||162:162;for(const mt of txt.matchAll(/(\d[\d,]*)경기/g)){const n=+mt[1].replace(/,/g,'');if(n>tot+25&&!/통산|누적|개인 통산|커리어/.test(txt.slice(Math.max(0,mt.index-12),mt.index))){iss.push({k:'숫자 이상',d:`「${mt[0]}」 — 한 시즌 ${tot}경기 + 가을야구보다 많음 · ${txt.slice(Math.max(0,mt.index-30),mt.index+20)}`});break;}}
  if(/연봉 0원[^\d]*여유 0원/.test(txt))iss.push({k:'숫자 이상',d:'「연봉 0원 / 여유 0원」'});
  try{if(S&&S.phase==='offseason'&&S.week>=5&&SL.budgetInfo){const I=SL.budgetInfo();if(I&&I.wageLeft<-2000)iss.push({k:'숫자 이상',d:`연봉 여유 음수 ${Math.round(I.wageLeft*0.0005*10)/10}억 · 겨울 ${S.week}주(보류 마감 뒤)`});}}catch(e){}   /* v264 (평가봇 v262 ④): 개막 전 연봉 여유 음수 = 높음 */
  {const hv=[...txt.matchAll(/숙제 (?:완료 )?(\d+)\/(\d+)/g)].map(m=>m[1]+'/'+m[2]);const u=[...new Set(hv)];if(u.length>1)iss.push({k:'숫자 이상',d:`숙제 숫자 두 값 「${u.join(' · ')}」`});}   /* v264 (평가봇 v262 ③): 한 화면 숙제 숫자 엇갈림 = 높음 */
  const yEl=[...broot.querySelectorAll('[data-pb]')].filter(e=>yellowBg(e)&&!e.closest('#tourtip,.tut')&&e.textContent.trim().length>1);const rs=yEl.map(e=>e.getBoundingClientRect()).sort((a,b)=>a.top-b.top||a.left-b.left);let grpN=0,pr=null;for(const r of rs){if(!pr||Math.abs((r.top+r.bottom)/2-(pr.top+pr.bottom)/2)>8||r.left-pr.right>16)grpN++;pr=r;}if(grpN>1)iss.push({k:'노랑 여러 개',d:yEl.map(e=>e.textContent.replace(/\s+/g,' ').trim().slice(0,14)).join(' │ ')});
  {const dz=[...broot.querySelectorAll('button')].filter(e=>v(e)&&e.disabled&&yellowBg(e)&&e.textContent.trim().length>1);if(dz.length&&!yEl.some(e=>!e.disabled))iss.push({k:'꺼진 노랑',d:`노랑이 꺼진 「${dz[0].textContent.replace(/\s+/g,' ').trim().slice(0,20)}」뿐 — 누를 노랑 없음`});}   /* v242 (평가봇 v241): 노랑 채움 + disabled만 있는 화면 = 노랑을 따르면 멈춤 */
  {const M=document.querySelector('#modal .modal')||null;if(M){const seen={};let dup=null;for(const e of M.querySelectorAll('*')){if(!v(e)||e.closest('script,style,.cmlog,.plog,button,select,option,table'))continue;if([...e.children].some(c=>!/^(B|I|EM|SMALL|SPAN)$/.test(c.tagName)))continue;const t=e.textContent.replace(/\s+/g,' ').trim();if(t.length<20||/^[\d\s.,:·%+−-]+$/.test(t))continue;const k=t.slice(0,40);const row=x=>{const r=x.closest('.prow,.tdrow,.rline,.hk,[onclick],tr,li');return r&&r!==M?r.textContent.replace(/\s+/g,' ').trim():'';};if(seen[k]&&!seen[k].contains(e)&&!e.contains(seen[k])&&row(seen[k])===row(e)){dup=k;break;}seen[k]=e;}   /* 목록 줄(선수마다 같은 설명)은 줄 전체가 다르면 뺌 */if(dup)iss.push({k:'같은 말 두 번',d:`한 창에 같은 줄 두 번 「${dup.slice(0,30)}」`});}}   /* v266 (평가봇 v265 ⑤: 중단 사유 한 창 3번) — 보통 */
  /* v271 (평가봇 v270: 봇 셋 다 「문제 0」이었는데 결정 카드가 두 쪽으로 갈라져 있었음): 쪽 나눔이 숨긴 것 */
  try{const box=m||document.querySelector('#app');const pager=box&&[...box.querySelectorAll('.opbar:not(.opmore)')].find(v);if(pager){const pg=pager.innerText.replace(/\s+/g,' ');const first=/‹? ?1 \/ \d/.test(pg);const nm=e=>e.textContent.replace(/\s+/g,' ').trim().slice(0,22);
    for(const c of box.querySelectorAll('.rdc')){const vis=v(c);const bs=[...c.querySelectorAll('.rdo button')];const n=bs.filter(v).length;if(vis&&n<bs.length)iss.push({k:'결정 갈림',d:`결정 카드가 두 쪽에 걸림 「${nm(c)}」 · 답 ${bs.length}개 중 ${n}개만 보임 · 쪽 ${pg}`});else if(!vis&&first&&c.classList.contains('on'))iss.push({k:'결정 갈림',d:`결정이 첫 쪽에 없음 「${nm(c)}」 · 쪽 ${pg}`});}
    if(!yEl.length){const hid=[...box.querySelectorAll('button')].filter(e=>e.closest('.ophide')&&!e.disabled&&yellowBg(e)&&e.textContent.trim().length>1&&!e.closest('#tourtip,.tut'));if(hid.length)iss.push({k:'숨은 노랑',d:`노랑 「${nm(hid[0])}」이 다른 쪽에만 있음 · 쪽 ${pg}`});}
    const root2=m?(m.querySelector('.pck')||m):(document.querySelector('#app>.pv')||document.querySelector('#app .content'));if(root2){const skip='.opbar,.opsp,.close,.htabs,.htabs2,.seg,.pctop,.shbar,.gobar,.selwrap,.pvbar,h3,.pmh,.rkttl';const leaf=[...root2.querySelectorAll('*')].filter(e=>v(e)&&!e.closest(skip)&&[...e.childNodes].some(x=>x.nodeType===3&&x.textContent.trim()));const HD='.mkh,.sech,.hd,.hkh,.whd,.mksec,.pgh,.sdsec,.stvh,.pmlt,.skch,.lct,.mkhd,.dg1>.t,.rkt>.t';
      if(!leaf.length)iss.push({k:'빈 쪽',d:`내용 없는 쪽 · ${pg}`});else{const last=leaf.reduce((a,e)=>e.getBoundingClientRect().bottom>a.getBoundingClientRect().bottom?e:a);{const sec=last.parentElement;const kd=sec?[...sec.children]:[];if(leaf.length>2&&kd[0]===last&&kd.length>1&&kd.slice(1).every(k=>k.classList.contains('ophide')||k.closest('.ophide')))iss.push({k:'빈 쪽',d:`제목만 남은 쪽 「${nm(last)}」 · ${pg}`});}const h=last.closest(HD);if(h&&leaf.length>1&&!leaf.some(e=>!h.contains(e)&&e.getBoundingClientRect().top>=h.getBoundingClientRect().top-2))iss.push({k:'빈 쪽',d:`제목만 남은 쪽 「${nm(h)}」 · ${pg}`});}}}}catch(e){}
  /* v271: 「닫기」가 글자 · 단추를 덮음(제목을 닫기 줄로 올린 뒤 새로 볼 것) */
  if(m){const c=m.querySelector(':scope>.close');if(c&&v(c)){const q=c.getBoundingClientRect();const tw2=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);let n2;while(n2=tw2.nextNode()){const pe=n2.parentElement;if(!n2.textContent.trim()||!pe||!v(pe)||c.contains(pe))continue;const R=document.createRange();R.selectNodeContents(n2);let hit=null;for(const r of R.getClientRects()){const w=Math.min(r.right,q.right)-Math.max(r.left,q.left),h=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(w>3&&h>4){hit=r;break;}}if(hit){iss.push({k:'덮인 글자',d:`「닫기」가 「${n2.textContent.trim().slice(0,24)}」을 덮음`});break;}}const z=q;const edge=[...m.querySelectorAll('*')].find(e=>{if(e===c||c.contains(e)||e.contains(c)||!v(e))return false;const q=e.getBoundingClientRect();if(q.width<40||q.height<24||!(q.top>z.top+2&&q.top<z.bottom-3)||Math.min(q.right,z.right)-Math.max(q.left,z.left)<4)return false;const s=getComputedStyle(e);return parseFloat(s.borderTopWidth)>=1&&!/rgba\(0, 0, 0, 0\)|transparent/.test(s.borderTopColor);});if(edge&&!(document.getAnimations&&document.getAnimations().some(a=>a.playState==='running')))iss.push({k:'덮인 글자',d:`「닫기」가 칸 테두리를 덮음 「${(edge.className||edge.tagName).toString().slice(0,16)}」`});}}
  /* v271: 결과 알림이 1초도 안 돼 팁 · 도전과제로 바뀜 */
  if(window.__tstLost){for(const x of window.__tstLost)iss.push({k:'덮인 알림',d:x});window.__tstLost=[];}
  const sc=document.scrollingElement;if(sc.scrollWidth>vw+2)iss.push({k:'가로 넘침',d:`화면 폭 ${vw} · 내용 ${sc.scrollWidth}`});
  // 문장(대사 · 「」 · "" 인용 · 협상 말풍선 · 중계 기록 제외)
  const sents=[];const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=tw.nextNode()){const pe=n.parentElement;if(!pe||!v(pe)||pe.closest('script,style,.chat,.bub,.cquote,q,.q,.cmlog,.plog,.newsl,.nwi'))continue;let t=n.textContent.replace(/\s+/g,' ').trim();t=t.replace(/「[^」]*」|“[^”]*”|"[^"]*"/g,'');if(t.length<4)continue;
    if(/[가-힣](습니다|입니다|됩니다|합니다|하세요|세요|해요|에요|예요|까요|하죠|이죠|네요|군요|어요|아요|십시오)[.?!]?$/.test(t))sents.push(t.slice(0,80));}
  if(sents.length)iss.push({k:'문장',d:sents.slice(0,3).join(' │ ')});
  // 작은 글자(실제 그려진 크기 10px 미만)
  let tiny=0,tinyEx='';for(const e of root.querySelectorAll('*')){if(e.children.length||!v(e))continue;const t=e.textContent.trim();if(!t)continue;const z=parseFloat(getComputedStyle(document.body).zoom)||1;const fs=parseFloat(getComputedStyle(e).fontSize)*z;if(fs<10&&!e.closest('svg,.fdf,.sprh,i.as,.srt')){tiny++;if(!tinyEx)tinyEx=`${t.slice(0,16)} ${fs.toFixed(1)}px`;}}
  if(tiny)iss.push({k:'작은 글자',d:`${tiny}곳 · 예: ${tinyEx}`});
  // 창 높이 · 아래로 밀린 주 단추
  const mAnim=m&&document.getAnimations&&document.getAnimations().some(a=>{const t=a.effect&&a.effect.target;return a.playState==='running'&&t&&t.nodeType===1&&(t===m||t.contains(m)||m.contains(t));});   /* v238: 창이 올라오는 중(애니메이션)에 잰 위치는 판정하지 않음 — 다음 볼 때 다시 잼 */
  if(m&&!mAnim){const r=m.getBoundingClientRect();const pri=[...m.querySelectorAll('.shbar button,button.primary')].filter(v);for(const e of pri){const q=e.getBoundingClientRect();if(q.bottom>vh+2||q.top<-2){iss.push({k:'화면 밖 단추',d:`「${e.textContent.trim().slice(0,16)}」 위치 ${Math.round(q.top)}~${Math.round(q.bottom)} · 화면 ${vh}`});break;}}}
  const title=m?((m.querySelector('h3,.shh,.mh,.skch,b')||{}).textContent||'').trim().slice(0,30):'';
  const tabOn=(document.querySelector('button.on[onclick^="UI.navTap"]')||{}).getAttribute?.('onclick')||'';
  const ut=S&&SL.userTeam&&SL.userTeam();
  return {season:S&&S.season,phase:S&&S.phase,day:S&&S.day,week:S&&S.week,post:!!(S&&S.post),live:!!(S&&S.liveGame)||document.body.classList.contains('ingame'),title:!!document.querySelector('.title,.ngst'),
    modal:!!m,must:!!document.querySelector('.mustbar'),mt:title,mtext:m?m.innerText.replace(/\s+/g,' ').slice(0,240):'',tab:(tabOn.match(/'(\w+)'/)||[])[1]||'',sub:(window.ui&&ui.sub)||'',
    toast:[...document.querySelectorAll('.toast')].filter(v).map(x=>x.innerText.trim()).join(' / ').slice(0,120),tut:!!document.querySelector('.tut')&&v(document.querySelector('.tut')),
    btns,iss,rec:ut&&ut.rec?{w:ut.rec.w,l:ut.rec.l,d:ut.rec.d||0}:null,cash:ut&&ut.cash,sacked:!!(S&&S.mgr&&S.mgr.sacked&&!S.mgr.sacked.done),ver:window.SL&&SL.GAME_VER,
    hist:document.scrollingElement.scrollHeight,vh,sig:(root.innerText||'').replace(/\s+/g,' ').slice(0,160)};});
// 화면이 멈출 때까지 기다림(자동 진행 · 창 뜨는 중에 판단하지 않게)
const settle=async(max=3500)=>{let a='',k=0,t0=Date.now();while(Date.now()-t0<max){const b2=await p.evaluate(()=>{const m=document.querySelector('#modal .modal');return (m?'M':'')+(document.body.innerText||'').length+'|'+document.querySelectorAll('button').length;});if(b2===a){if(++k>=2)return;}else{k=0;a=b2;}await p.waitForTimeout(160);}};
// ---------- 누르기: 실제 좌표 → 가려졌으면 기록 후 대신 누름
const cutGuard=async(s,bt)=>{const q=await p.evaluate(()=>{const S=window.SL&&SL.state();if(!S)return {ph:'none'};const R=S.lastRecap;return {s:S.season,ph:S.phase,wk:S.week,n:S.cuts?S.cuts.n:0,rs:R&&R.s,ps:R&&R.ps,rank:R&&R.rank};});if(q.ph==='offseason'){const e=log.cst.find(x=>x.s===q.s);if(e)Object.assign(e,q);else log.cst.push(q);}
  for(let k=0;k<6;k++){const c=await p.evaluate(()=>{const d=document.getElementById('bigcut');return d?{x:d.innerText.replace(/\s+/g,' ').slice(0,90)}:null;});if(!c)return;const f=`cut/${String(log.cuts.length).padStart(2,'0')}.jpg`;try{await p.screenshot({path:path.join(OUT,f),type:'jpeg',quality:72});}catch(e){}log.cuts.push(Object.assign(c,{s:q.s,step:log.steps.length,ph:s.phase,d:s.day,wk:s.week,next:bt.t.slice(0,30),f}));await p.evaluate(()=>UI.cutClose());await p.waitForTimeout(260);}};
const tap=async(s,bt,why)=>{if(!bt)return false;if(WALK)await cutGuard(s,bt);const sel=`[data-pb="${bt.i}"]`;
  const inView=await p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const h=document.elementFromPoint(x,y);const md=document.querySelector('#modal');return {x,y,ok:!!h&&(h===e||e.contains(h)),newModal:!!md&&!md.contains(e)&&md.contains(h),hit:h?((h.className&&String(h.className))||h.tagName).slice(0,30)+' '+(h.textContent||'').trim().slice(0,16):'없음'};},sel);
  if(!inView)return false;
  if(WALK){const f=`step/${String(log.steps.length).padStart(3,'0')}.jpg`;try{await p.screenshot({path:path.join(OUT,f),type:'jpeg',quality:72});}catch(e){}pend={f,x:Math.round(inView.x),y:Math.round(inView.y),w:bt.w,h:bt.h,tx:await p.evaluate(()=>{const v=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';const m=document.querySelector('#modal .modal');const r=m&&v(m)?m:document.body;const t=(r.innerText||'').replace(/\s+/g,' ');return {c:t.replace(/ /g,'').length,n:(t.match(/\d[\d.,]*/g)||[]).length,pg:[...document.querySelectorAll('.opbar')].filter(v).map(e=>e.innerText.replace(/\s+/g,' ').trim()).join(' '),rep:!!m&&/한 주간 구단 보고서/.test(m.textContent),dec:m?m.querySelectorAll('.rdc').length:0,sc:m?(m.textContent.match(/\b\d{1,2} ?: ?\d{1,2}\b/g)||[]).length:0};})};}
  if(inView.newModal)return 'stale';   // 누르기 직전에 창이 새로 뜸 — 다시 봄
  if(!inView.ok){await settle();const again=await p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const h=document.elementFromPoint(x,y);return {x,y,ok:!!h&&(h===e||e.contains(h))};},sel);if(!again)return 'stale';if(again.ok){Object.assign(inView,again);}}
  if(!inView.ok){await issue(s,'가려진 단추',`「${bt.t.slice(0,20)}」 가운데를 「${inView.hit}」이 덮음`);await p.evaluate(sel=>{const e=document.querySelector(sel);e&&e.click();},sel);}
  else{const k1=DBL?await p.evaluate(sel=>{const e=document.querySelector(sel);const t=e&&e.closest('button,a,summary,select,[onclick]');return t?String(t.getAttribute('onclick')||t.textContent).slice(0,90):'';},sel):'';await p.mouse.click(inView.x,inView.y);
    if(DBL&&!s.live){await p.waitForTimeout(100);const live=await p.evaluate(()=>{window.__dblHit=null;window.__dblArm=1;return !!(window.SL&&SL.state&&SL.state()&&SL.state().liveGame);});if(!live)await p.mouse.click(inView.x,inView.y);const [hit,gap]=await p.evaluate(()=>{window.__dblArm=0;return [window.__dblHit,(window.__pd||[0,0])[1]-(window.__pd||[0,0])[0]];});log.dbl.n++;if(gap>330)log.dbl.slow=(log.dbl.slow||0)+1;else if(hit&&hit.k!==k1){log.dbl.pass++;await issue(s,'두 번 눌림',`「${bt.t.slice(0,18)}」을 빨리 두 번(${Math.round(gap)}ms) → 「${hit.t}」까지 눌림`);}}}
  lastTap={w:where(s),t:bt.t};
  log.steps.push({i:log.steps.length,s:s.season,ph:s.phase,d:s.day,wk:s.week,at:where(s),act:bt.t.slice(0,30),y:bt.y?1:0,why,sg:(s.sig||'').slice(0,WALK?120:60),...pend});if(log.steps.length%20===0){try{fs.writeFileSync(path.join(OUT,'progress.json'),JSON.stringify({t:new Date().toISOString(),n:log.steps.length,last:log.steps.slice(-20)}));}catch(e){}}   /* 멈춘 판을 볼 수 있게 20걸음마다 */cur.taps++;if(process.env.PB_DEBUG)console.log('STEP',JSON.stringify(log.steps[log.steps.length-1]));if(process.env.PB_DUMP&&log.steps.length===+process.env.PB_DUMP){fs.writeFileSync(path.join(OUT,'dump.json'),await p.evaluate(()=>SL.serialize()));await p.screenshot({path:path.join(OUT,'dump.png')});console.log('DUMPED');process.exit(0);}if(/^(계속|다음|확인|닫기|넘기고|시즌 계속|다음 주|다음 경기|7경기|시즌 끝까지)/.test(bt.t))cur.cont++;
  if(s.phase==='offseason'&&s.modal&&!/넘기기|닫기|나중에/.test(bt.t)){const m=/(보강 \d순위|트레이드 1순위)[^]*?· (\S+(?: \S+)?) \+\d/.exec(s.sig||'');if(m){const k=s.season+'|'+m[2];cardSeen[k]=(cardSeen[k]||0)+1;if(cardSeen[k]===3)await issue(s,'같은 일 반복',`같은 보강 카드 한 겨울 3번 · ${m[2]}`);}}   /* v254 (평가봇 v252 ③): 결렬된 선수를 매주 1순위로 다시 띄우던 것 */
  if(bt&&bt.y&&/(자리 없음|못 넘음|협상 안 함|경쟁에서 밀림) · 닫기$/.test(bt.t)){const nm=((s.sig||'').match(/^닫기 ‹?[^·]*?([가-힣]{2,4}(?: [가-힣]{2,5})?) (?:[A-Z]{1,2}|선발|구원|포수|내야|외야)/)||[])[1]||(s.sig||'').slice(0,20);const k='dead|'+nm;deadSeen[k]=(deadSeen[k]||0)+1;if(deadSeen[k]===2)await issue(s,'같은 일 반복',`같은 선수 막다른 노랑 2번 · ${nm} · 「${bt.t}」`);}   /* v264 (평가봇 v262 ③: 외국인 자리 없음 · 닫기 같은 선수 5번) */
  if(accPend&&accPend.i===log.steps.length-2&&/거부|성사 안 됨|무산|결렬/.test(s.sig||''))await issue(s,'막힘',`노랑 수락 뒤 성사 없음 · ${(s.sig||'').slice(0,40)}`);if(bt&&bt.y&&/^수락$/.test(bt.t))accPend={i:log.steps.length-1};   /* v264 (평가봇 v263 ②: 노랑 수락 61% 무산) */
  await p.waitForTimeout(80);await settle();return true;};
let lastTap=null,team0=null,avoidWk='';const declined=new Set();const cardSeen={};const deadSeen={};let accPend=null;
const where=s=>s.live?'경기 화면':s.modal?`창:${s.mt||s.mtext.slice(0,20)}`:s.tab==='home'||!s.tab?'감독실':`${s.tab}${s.sub?'/'+s.sub:''}`;
const issue=async(s,k,d)=>{const key=k+'|'+where(s)+'|'+d.replace(/\d[\d.,]*/g,'#').slice(0,60);const first=!seenIssue.has(key);seenIssue.add(key);
  const it=log.issues.find(x=>x.key===key);if(it){it.n++;return;}const o={key,k,at:where(s),d,n:1,step:log.steps.length,s:s.season,ph:s.phase,day:s.day,wk:s.week};log.issues.push(o);
  if(first&&shotN<60){const f=`shots/${String(++shotN).padStart(2,'0')}.jpg`;try{await p.screenshot({path:path.join(OUT,f),type:'jpeg',quality:62});o.shot=f;}catch(e){}}};
const keyShot=async(s,tag)=>{if(!KEYS||keyN>=90)return;const k=(tag||where(s)).replace(/창:[^ ]+ (RP|SP|C|1B|2B|3B|SS|LF|CF|RF|DH) \d+세.*/,'창:선수').replace(/\d[\d.,]*/g,'#').replace(/[가-힣]{2,4} (협상|재계약|협상 결렬)/,'○○ $1').slice(0,30)+'|'+(s.phase==='season'?(s.post?'가을':'시즌'):'겨울');if(seenKey.has(k))return;seenKey.add(k);const f=`shots/k${String(++keyN).padStart(2,'0')}.jpg`;try{await p.screenshot({path:path.join(OUT,f),type:'jpeg',quality:60});log.keys.push({f,at:tag||where(s),ph:s.phase,post:s.post,s:s.season,day:s.day,wk:s.week,mt:s.mt});}catch(e){}};
// ---------- 시즌 기록
let cur=null;const season=s=>{cur={s:s.season,taps:0,cont:0,modals:0,mnames:{},stops:{},autoRuns:0,decisions:0,winterTaps:0,live:0,rec:null,start:log.steps.length};log.seasons.push(cur);};
const snapNow=async()=>{try{cur.snap=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const T=SL.lrLgTeams?SL.lrLgTeams(ut.league):SL.krTeams();const st=t=>t.lineup.concat(t.rotation).map(id=>S.players[id]).filter(Boolean);const av=a=>a.length?a.reduce((x,q)=>x+SL.calcOvr(q),0)/a.length:0;const ai=T.filter(t=>!t.isUser);const g=av(st(ut))-ai.reduce((a,t)=>a+av(st(t)),0)/Math.max(1,ai.length);const kind=q=>{const tr=(q.transfers||[]).filter(x=>x.to===ut.name).slice(-1)[0];return tr?tr.kind:(SL.homegrown&&SL.homegrown(q,ut)?'지명':'처음');};const k={};for(const q of st(ut)){const x=/^드래프트 \d|지명/.test(kind(q))?'지명':kind(q);k[x]=(k[x]||0)+1;}const yAv=t=>{const a=t.roster.map(id=>S.players[id]).filter(q=>q&&q.age<=25);return a.length?a.reduce((x,q)=>x+SL.calcOvr(q),0)/a.length:0;};return {gap:Math.round(g*10)/10,k,y:Math.round(yAv(ut)*10)/10,yai:Math.round(ai.reduce((a,t)=>a+yAv(t),0)/Math.max(1,ai.length)*10)/10,cash:Math.round(ut.cash*0.0005),fac:Object.assign({},ut.fac),faiAvg:(()=>{const o={};for(const k in ut.fac)o[k]=Math.round(ai.reduce((a,t)=>a+(t.fac[k]||0),0)/Math.max(1,ai.length)*10)/10;return o;})(),inv:ut.inv?{farm:ut.inv.farm||0,med:ut.inv.med||0,lab:ut.inv.lab||0}:null,staff:SL.staffFx?(()=>{try{const f=SL.staffFx(ut);return {dev:Math.round(f.dev*100)/100};}catch(e){return null;}})():null,camp:ut.camp?ut.camp.loc:null};});}catch(e){}};   /* v267: 시즌 시작 전력 차 · 주전 출처 */
const pick=(bs,re,not)=>bs.find(x=>re.test(x.t)&&!(not&&not.test(x.t))&&!BAD_ACT.test(x.t));
const pickOrd=(bs,res)=>{for(const re of res){const x=pick(bs,re);if(x)return x;}return null;};
// ---------- 새 게임 세 걸음
let s=await look();
const ng=async re=>{s=await look();const bt=pick(s.btns,re);if(!bt){await issue(s,'막힘',`새 게임: ${re} 단추 없음`);return false;}const sel=`[data-pb="${bt.i}"]`;const r=await p.evaluate(sel=>{const e=document.querySelector(sel);e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect();return {x:q.left+q.width/2,y:q.top+q.height/2};},sel);await p.mouse.click(r.x,r.y);await p.waitForTimeout(250);return true;};
const LGN={KR:/^한국/,JP:/^일본/,TW:/^대만/,US:/^미국/}[LG];
await ng(LGN);s=await look();
// 구단 고르기: 구단 카드(누르면 다음 걸음) — TEAM번째
cur={taps:0,cont:0};const ngTaps0=log.steps.length;
if(TEAM!==''){const ts=s.btns.filter(x=>/pickTeam/.test(x.on));const bt=ts[+TEAM]||ts[0];if(bt)await tap(s,bt,'새 게임 구단');else await issue(s,'막힘','새 게임: 구단 단추 없음');}   // 기본은 게임이 처음 골라 둔 구단 그대로(처음 하는 사람과 같은 길 — 평가봇 v200 지적)
await p.evaluate(sd=>{try{UI.setSeed&&UI.setSeed(sd);}catch(e){}},SEED);
s=await look();{const bt=s.btns.find(x=>/ngStep\(3\)/.test(x.on));if(bt)await tap(s,bt,'새 게임 다음');else await issue(s,'막힘','새 게임: 구단 고르기 ▶ 단추 없음');}
s=await look();{const bt=pick(s.btns,/감독으로 시작|시작하기|게임 시작|시작 ▶/);if(bt)await tap(s,bt,'새 게임 시작');else await issue(s,'막힘','새 게임: 시작 단추 없음 · '+s.btns.map(x=>x.t.slice(0,10)).join('|'));}
await p.waitForTimeout(600);if(A('load','')){const j=fs.readFileSync(path.resolve(A('load','')),'utf8');await p.evaluate(j=>{SL.load(j);UI.closeModal();UI.navTap('home');},j);await p.waitForTimeout(300);log.load=A('load','');}   /* v256: --load <dump.json> = 멈춘 판(PB_DUMP)부터 이어서 — 되풀이를 그 자리에서 다시 봄 */
s=await look();log.ver=s.ver;log.newGameTaps=log.steps.length-ngTaps0+1;season(s);await snapNow();log.steps.length=0;
if(A('ff','')==='winter'){log.ff='시즌을 엔진으로 건너뜀(겨울만 봄)';await p.evaluate(()=>{const S=SL.state();let n=0;while(S.phase==='season'&&n++<500){SL.playDayAuto();if(SL.halfSeen)SL.halfSeen();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');}if(SL.finishPost)SL.finishPost();UI.closeModal();UI.navTap('home');});await settle();s=await look();}
// ---------- 탐험: 모든 화면 열기(시점마다 한 번)
const sweepDone=new Set();
const sweep=async tag=>{if(sweepDone.has(tag))return;sweepDone.add(tag);
  const list=await p.evaluate(()=>{const out=[['home','']];try{for(const sec of UI.allScreens())for(const r of sec.rows)for(const it of r.items)out.push([sec.key,it.k]);}catch(e){}return out;});
  for(const [sec,k] of list){await p.evaluate(([a,b])=>{try{UI.closeModal();UI.go(a,b||undefined);}catch(e){}},[sec,k]);await p.waitForTimeout(140);const q=await look();q.sub=k;q.tab=sec;
    await keyShot(q,`화면:${sec}/${k||'-'}`);
    log.screens.push({tag,sec,k,iss:q.iss.map(x=>x.k),h:Math.round(q.hist/q.vh*100)/100,yel:q.btns.filter(x=>x.y).length,btn:q.btns.length});for(const x of q.iss)await issue(q,x.k,x.d);}
  // 선수 카드 3개 × 탭
  const ids=await p.evaluate(()=>{const ut=SL.userTeam();return ut.roster.slice(0,2).concat(Object.values(SL.state().players).filter(x=>x.teamId!=null&&x.teamId!==ut.id).slice(0,1).map(x=>x.id));});
  for(const id of ids){await p.evaluate(id=>{UI.closeModal();UI.openPlayer(id);},id);await p.waitForTimeout(150);let q=await look();for(const x of q.iss)await issue(q,x.k,x.d);
    const tabs=q.btns.filter(x=>/pcTab|pTab/.test(x.on));for(const t of tabs.slice(0,3)){await tap(q,t,'카드 탭');q=await look();for(const x of q.iss)await issue(q,x.k,x.d);}}
  await p.evaluate(()=>{UI.closeModal();UI.navTap('home');});await p.waitForTimeout(200);};
// ---------- 한 걸음 고르기
let noBtn=0,last='',same=0,chain=null,liveSeen=new Set(),mgrWeek=new Set(),avoid=new Set(),avoidChain=false,avoidKey='';
const home=async()=>{await p.evaluate(()=>{const b=document.querySelector('button[onclick^="UI.navTap(\'home\')"]');if(b&&!b.classList.contains('on'))b.click();else if(document.querySelector('#app .pv')){try{UI.go('home','main');}catch(e){}}});await p.waitForTimeout(150);};   /* 감독실 아래 하위 화면(협상 등)에서 되풀이하면 감독실 첫 화면으로 */
for(let step=0;step<MAX;step++){
  s=await look();if(s.season&&cur.s!==s.season){cur.rec=log.seasons.length?cur.rec:null;season(s);await snapNow();}
  if(s.season>SEASONS)break;
  {const tm=await p.evaluate(()=>{try{const S=SL.state();return {id:S.userTeamId,sack:!!(S.mgr&&S.mgr.sacked),n:SL.userTeam().name};}catch(e){return null;}});if(tm){if(team0==null)team0=tm;else if(tm.id!==team0.id){if(!tm.sack&&!team0.left)await issue(s,'구단 이탈',`${team0.n} → ${tm.n} · 해임 아닌 이직`);team0=Object.assign({},tm,{left:1});}}}   /* v239: 노랑만 따라 키우던 구단을 떠나면 높음 */
  if(s.rec)cur.rec=s.rec;
  for(const x of s.iss)await issue(s,x.k,x.d);
  await keyShot(s);
  if(s.toast){const k=s.toast.replace(/\d[\d.,]*/g,'#');cur.toasts=cur.toasts||{};cur.toasts[k]=(cur.toasts[k]||0)+1;}
  const fp=[s.season,s.phase,s.day,s.week,s.modal,s.mt,s.tab,s.sub,s.sig].join('|');
  if(fp===last){if(++same>=6){await issue(s,'막힘',`같은 화면에서 6번 눌러도 그대로 · ${where(s)} · ${s.mtext.slice(0,60)}`);same=0;await p.evaluate(()=>{try{UI.closeModal();}catch(e){}});await home();continue;}}else{last=fp;same=0;}
  {const L=log.steps.slice(-12).map(x=>x.at+'>'+x.act),LS=log.steps.slice(-12).map(x=>x.at+'>'+x.act+'#'+(x.sg||'')+'#'+x.d+'|'+x.wk);   /* v256: 날짜가 넘어가면 되풀이 아님 — 시즌 내내 「한 주간 보고서 > 7경기 더」가 같은 머리 글자라 159경기에서 반복으로 끊던 것(미국 pace 2판) */for(const n of [2,3,4]){if(L.length<n*4)continue;const c=L.slice(-n).join('»'),cs=LS.slice(-n).join('»');let rep=1;for(let k=2;k<=4;k++)if(LS.slice(-n*k,-n*(k-1)).join('»')===cs)rep++;if(rep>=4){await issue(s,'같은 일 반복',`${c} — ${rep}번 넘게 되풀이`);for(const x of L.slice(-n))avoid.add(x);avoidChain=true;await p.evaluate(()=>{try{UI.closeModal();}catch(e){}});await home();log.steps.push({i:log.steps.length,s:s.season,ph:s.phase,at:'봇',act:'반복 끊기',why:'반복'});break;}}}
  {const wk=s.season+'|'+s.phase+'|'+(s.phase==='season'?Math.floor((s.day||0)/7):s.week);if(wk!==avoidWk){avoidWk=wk;avoid.clear();}}   /* v254: 피하는 단추는 그 주에만 — 「감독실>계약 확정」 하나를 피하면 그 뒤 모든 협상 표에서 뒤로 가던 것(보강 카드 3번 오판) */
  if(s.tut){const tb=s.btns.filter(x=>x.tut);const bt=pick(tb,/건너뛰기|닫기|시작|확인|다음/)||tb[0];if(await tap(s,bt,'안내'))continue;}
  // 탐험형: 시점마다 모든 화면
  if(PER==='explorer'&&!s.modal&&!s.live){const tag=s.phase==='season'?(s.day<=2?'시즌 첫날':(s.day>=60&&s.day<=70?'시즌 중반':'')):(s.phase==='offseason'?`겨울 ${s.week}주`:'');if(tag&&/첫날|중반|겨울 1주|겨울 3주/.test(tag)&&!sweepDone.has(s.season+tag)){await sweep(s.season+tag);continue;}}
  // 창
  if(s.modal){cur.modals++;const mk=(s.mt||s.mtext.slice(0,18)).replace(/\d[\d.,]*/g,'#');cur.mnames[mk]=(cur.mnames[mk]||0)+1;
    let bt=null;const bs=s.btns;
    if(PER==='manager'){bt=bs.find(x=>/decAns|pevAns|pevAnswer|grievAns|griev\(|answer/.test(x.on)&&!BAD_ACT.test(x.t));if(bt)cur.decisions++;}
    if(!bt&&PER!=='lazy'&&/써 보기/.test(s.mtext))bt=pick(bs,/써 보기/);
    if(!bt&&PER==='lazy')bt=pick(bs,/결과만|이 경기 자동|자동/);
    const okY=x=>x.y&&!BAD_ACT.test(x.t)&&!(PER==='lazy'&&/경기 보기|직접|경기 시작/.test(x.t))&&!avoid.has(where(s)+'>'+x.t);
    if(!bt&&!bs.some(okY)&&bs.some(x=>x.y&&BAD_ACT.test(x.t))){const c=pick(bs,/^취소$/)||pick(bs,/닫기|✕|×/);if(c&&lastTap){avoid.add(lastTap.w+'>'+lastTap.t);declined.add(lastTap.w+'>'+lastTap.t);bt=c;}}   /* 되돌릴 수 없는 확인 창은 취소 · 연 단추는 피함 */
    if(!bt)bt=bs.find(x=>okY(x)&&x.bar)||bs.find(okY)||pick(bs,/^(계속|다음|확인|넘기고|시즌 계속|감독실|건너뛰|7경기 더)/);   /* v223: 노랑이 「직접 보기」뿐이면 경기 안 보는 초보는 진행 단추 */
    if(!bt){bt=pickOrd(bs,[/동계훈련|잔류/,/^거절|모두 거절/,/나중에/,/유지|그대로|기본/]);if(bt)await issue(s,'기본 선택 없음',`할 일 창에 노란 단추 없음 · 「${bt.t.slice(0,16)}」 골라 넘어감`);}
    if(!bt)bt=pick(bs,/닫기|✕|×/)||pick(bs,/^취소$/);
    if(bt&&/결정 \d|답/.test(s.mtext)&&/계속|넘기고/.test(bt.t))cur.skippedDec=(cur.skippedDec||0)+1;
    if(!await tap(s,bt,'창')){await issue(s,'막힘',`창에 누를 단추 없음 · ${s.mt}`);await p.evaluate(()=>UI.closeModal());}
    if(chain)chain.taps++;continue;}
  // 경기 화면
  if(s.live){cur.live++;const bt=pick(s.btns,/경기 끝까지|끝까지 ▶|이닝 끝까지/)||s.btns.find(x=>x.y)||pick(s.btns,/감독실|계속|▶/);if(!await tap(s,bt,'경기')){await issue(s,'막힘','경기 화면 진행 단추 없음');await p.evaluate(()=>{try{UI.closeModal();UI.navTap('home');}catch(e){}});}continue;}
  // 감독실이 아닌 화면: 할 일 화면이면 노란 단추 하나, 아니면 감독실로
  if(s.tab&&s.tab!=='home'){const bt=s.btns.find(x=>x.y&&!BAD_ACT.test(x.t));if(!chain&&s.must&&bt){chain={s:s.season,ph:s.phase,wk:s.week,day:s.day,taps:0,start:log.steps.length,must:1};}   /* v241: 「다음 주」가 마감 띠(.mustbar)로 보낸 화면 = 할 일 화면(사람은 그 노랑을 누름 — 감독실로 돌아가 「다음 주」만 되풀이하던 것) */if(chain&&bt&&chain.at!==where(s)+bt.t){chain.at=where(s)+bt.t;chain.taps++;await tap(s,bt,'할 일 화면');continue;}
    if(chain&&!bt)await issue(s,'막다른 화면',`하나씩 처리로 왔는데 노란 단추 없음 · ${where(s)}`);
    if(chain){chain.done=1;log.chains.push(chain);chain=null;}await home();continue;}
  // 감독실
  if(chain){chain.done=1;log.chains.push(chain);chain=null;}
  const bs=s.btns;let bt=null,why='';
  if(PER!=='lazy'&&s.phase==='season'&&!s.post&&!liveSeen.has(s.season)&&s.day>=3){bt=pick(bs,/경기 보기|직접 보기/);if(bt){liveSeen.add(s.season);why='한 경기 직접';}}
  if(!bt&&PER==='manager'){bt=bs.find(x=>/decAns|pevAns/.test(x.on)&&!BAD_ACT.test(x.t));if(bt){why='결정 답';cur.decisions++;}}
  if(!bt&&PER==='manager'){const wk=s.phase==='season'?`${s.season}-${Math.floor((s.day||0)/7)}`:`${s.season}-w${s.week}`;if(!mgrWeek.has(wk)){mgrWeek.add(wk);bt=bs.find(x=>/recDo/.test(x.on)&&!BAD_ACT.test(x.t));if(bt){why='코치 추천';chain={kind:'rec',s:s.season,ph:s.phase,wk:s.week,day:s.day,taps:0,start:log.steps.length,t:bt.t};}}}
  const wkKey=s.phase+s.season+'-'+(s.phase==='season'?s.day:s.week);if(avoidChain&&avoidKey!==wkKey){if(avoidKey)avoidChain=false;avoidKey=wkKey;}
  if(!bt&&!avoidChain){bt=pick(bs,/하나씩 처리/);if(bt){chain={s:s.season,ph:s.phase,wk:s.week,day:s.day,taps:0,start:log.steps.length};why='하나씩 처리';}}
  if(!bt&&s.phase==='season'&&!s.post){bt=pick(bs,/7경기 자동|시즌 끝까지|이 경기 자동|다음 경기 ▶|자동/,/경기 보기/);if(bt){cur.autoRuns++;why='자동 진행';}}
  if(!bt&&s.phase==='season'&&s.post){bt=pick(bs,/포스트시즌 끝까지|우리 경기까지|다음 경기|자동|계속/);why='가을야구';}
  if(!bt&&s.phase!=='season'){bt=pick(bs,/^다음 주|시즌 개막|개막 ▶|일정 진행/,/개막까지/)||(avoidChain?pick(bs,/개막까지/):null);if(bt){cur.winterTaps++;why='겨울 진행';}}
  if(!bt&&s.sacked){bt=pick(bs,/^부임/);why='새 구단';}
  if(!bt){bt=bs.find(x=>x.y&&!BAD_ACT.test(x.t)&&!/경기 보기/.test(x.t)&&!avoid.has(where(s)+'>'+x.t));why='노란 단추';}   /* 반복으로 끊은 단추는 다시 누르지 않음 */
  if(!bt){bt=pickOrd(bs,[/지명 안 함/,/건너뛰기/,/나중에/,/그대로/,/돌아가기/,/^‹$/]);if(bt){const dec=bs.some(x=>x.y&&declined.has(where(s)+'>'+x.t));why=dec?'확인 창 거절 뒤':'기본 선택';if(!dec)await issue(s,'기본 선택 없음',`노란 단추 없음(흐린 단추뿐) · 「${bt.t.slice(0,16)}」 골라 넘어감`);}}
  if(!await tap(s,bt,why)){await issue(s,'막힘',`누를 단추 없음 · ${where(s)} · ${s.phase} ${s.phase==='season'?s.day+'일':s.week+'주'}`);noBtn++;await p.evaluate(()=>{try{UI.closeModal();}catch(e){}});await home();if(noBtn>=25){log.abort=`누를 단추 없음이 ${noBtn}번 — 봇 멈춤 (${where(s)})`;break;}}else noBtn=0;
  if(s.phase==='season'&&!s.post&&why==='자동 진행'){/* 멈춘 이유는 다음 걸음 창 제목으로 */}
}
s=await look();log.end=new Date().toISOString();log.final={season:s.season,phase:s.phase,day:s.day,week:s.week,rec:s.rec};try{log.teams=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const T=SL.lrLgTeams?SL.lrLgTeams(ut.league):SL.krTeams();const av=a=>a.length?Math.round(a.reduce((x,q)=>x+SL.calcOvr(q),0)/a.length*10)/10:0;const st=t=>t.lineup.concat(t.rotation).map(id=>S.players[id]).filter(Boolean);
  const kind=q=>{const tr=(q.transfers||[]).filter(x=>x.to===ut.name).slice(-1)[0];return tr?tr.kind:(SL.homegrown&&SL.homegrown(q,ut)?'지명':'처음');};
  return {lg:ut.league,teams:T.map(t=>({n:t.name,u:!!t.isUser,st:av(st(t)),fg:t.roster.filter(id=>S.players[id]&&SL.isFgnIn&&SL.isFgnIn(S.players[id],ut.league)).length,cash:Math.round(t.cash)})),top:st(ut).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a)).slice(0,14).map(q=>({n:q.name,o:Math.round(SL.calcOvr(q)),a:q.age,nat:q.nat,k:kind(q),pos:q.pos}))};});}catch(e){log.teams={err:e.message};}   /* 끝 판 전력(왜 독주하나 보기) */
try{log.mgr=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();return {team:ut.name,lg:ut.league,seasons:(S.mgr&&S.mgr.seasons||[]).map(x=>({s:x.s,team:x.team,rank:x.rank,w:x.w,l:x.l,ps:x.ps,n:x.n})),pre:(S.mgr&&S.mgr.plan)?{start:S.mgr.plan.s0,yrs:S.mgr.plan.yrs}:null,cash:Math.round(ut.cash*0.0005),ins:(()=>{const o={};for(const id in S.players){const q=S.players[id];for(const x of (q.transfers||[]))if(x.to===ut.name&&!/지명|드래프트 계약|입단|^드래프트 \d/.test(x.kind||''))o[x.s]=(o[x.s]||0)+1;}return o;})(),insK:(()=>{const o={};for(const id in S.players){const q=S.players[id];for(const x of (q.transfers||[]))if(x.to===ut.name&&!/지명|드래프트 계약|입단|^드래프트 \d/.test(x.kind||'')){const k=String(x.kind||'?').replace(/\d+/g,'#');o[k]=(o[k]||0)+1;}}return o;})()};});   /* v256: 영입 종류(FA · 트레이드 · 외국인 · 룰5 …) */}catch(e){log.mgrErr=String(e).slice(0,120);}   /* 1위까지 몇 년(광우 2026-12-03 「4 ~ 5년」) — 시즌마다 순위 · 승패 */
fs.writeFileSync(path.join(OUT,'log.json'),JSON.stringify(log,null,1));
console.log(`끝 · ${LG} ${PER} · 걸음 ${log.steps.length} · 문제 ${log.issues.length}종 · 오류 ${log.errs.length} · ${OUT}`);
await b.close();})();
