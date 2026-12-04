// v223 (R196): 젊은 쪽 · 볼 경기 — 단위 트레이드 목록 기본 = 우리 팀 오름순 · 키운 젊은 주전을 밀어내면 알림 · 결과 창 언더독 기회 = 숙제 줄 바로 아래(오늘 경기면 노랑) · 숙제 숫자 하나 · 영입 완료 「신규」 딱지 테두리 · 부임 창 줄임
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();});
  // 1. 부임 창: 세 덩어리 → 판정 한 줄 · 「1 · 2년차 해임 없음」
  {const r=await p.evaluate(()=>{const t=(document.querySelector('.tut')||document.querySelector('#modal')||{}).innerText||'';return {t:t.replace(/\s+/g,' ').slice(0,400),n:(t.match(/\d/g)||[]).length};});
    /1 · 2년차 해임 없음/.test(r.t)&&/판정 · 5위 이내 또는 주전 차/.test(r.t)&&!/숙제로만 넘으면 절반/.test(r.t)?ok(`부임 창 「${r.t.slice(0,90)}…」`):bad('부임 창 '+JSON.stringify(r));}
  await p.evaluate(()=>{UI.tutSkip&&UI.tutSkip();UI.closeModal();UI.autoDays(7);});await p.waitForTimeout(400);await p.evaluate(()=>UI.closeModal());
  // 2. 결과 창: 언더독 기회 줄이 숙제 줄 바로 아래 · 오늘 경기면 노랑 「언더독 기회 · 직접 보기」 · 숙제 숫자 하나
  {const r=await p.evaluate(async()=>{const S=SL.state();const ut=SL.userTeam();const sv=[];for(const t of SL.krTeams().filter(t=>!t.isUser))for(const id of t.rotation){const q=S.players[id];sv.push([q,JSON.stringify(q.attrs)]);for(const k in q.attrs)q.attrs[k]=Math.min(99,q.attrs[k]+18);}const B=ut.lineup.map(id=>S.players[id]).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b))[0];const e0=B.eq;B.eq=['b_con'];
      UI.autoDays(7);await new Promise(r=>setTimeout(r,450));const m=document.querySelector('#modal .rsheet');const ud=m&&m.querySelector('.udtop');const pv=ud&&ud.previousElementSibling;const kids=ud?[(pv&&pv.className)||'',ud.className]:[];   /* v265 (R238): 숙제 · 언더독 줄은 성적 · 얻은 것 바로 아래 */const prim=m?[...m.querySelectorAll('.shbar button.primary')].map(x=>x.textContent):[];const t=m?m.innerText:'';UI.closeModal();for(const [q,a] of sv)q.attrs=JSON.parse(a);B.eq=e0;
      return {kids:kids.slice(0,3),prim,today:SL.userGameToday(),hwN:(t.match(/숙제 (완료 )?\d+\/\d+/g)||[])};});
    const ui=r.kids.indexOf('hooks udtop');ui===1&&/hwtop|rsgain|stat3|grinn/.test(r.kids[0])?ok(`결과 창 순서 ${r.kids.join(' > ')} · 노랑 「${r.prim.join()}」 · 숙제 숫자 ${r.hwN.join(' · ')||'-'}`):bad('언더독 기회 자리 '+JSON.stringify(r));}
  // 3. 단위 트레이드 목록 기본 정렬 = 우리 팀 오름순
  {const r=await p.evaluate(()=>{UI.buyUnit('of');const sel=[...document.querySelectorAll('.content select[aria-label="정렬"] option')].find(o=>o.selected);return sel?sel.textContent:'';});
    r==='우리 팀 오름순'?ok(`외야 트레이드 목록 정렬 「${r}」`):bad('정렬 '+r);}
  // 4. 소스: 키운 젊은 주전 알림 · 「신규」 딱지 테두리 · 25세 이하 후보 트레이드 · 해외
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/우리 육성\) 벤치로/.test(html),b2=!/<span class="tg hot">신규<\/span>/.test(html),c2=/FA에 없으면 트레이드 · 해외 25세 이하/.test(html);a&&b2&&c2?ok('키운 젊은 주전 벤치 알림 · 「신규」 테두리 · 25세 이하 후보 트레이드 · 해외'):bad('소스 '+JSON.stringify({a,b2,c2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v223 실패 ${fails}`:'v223 통과');process.exit(fails?1:0);})();
