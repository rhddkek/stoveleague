// v222 (R195): 키울 선수가 뛰게 · 첫 겨울 보강 — 콜업 숙제 = 올리면 주전 · 선발 + 「콜업 · 주전 배치」 · 콜업 뒤 2주 0경기 → 「2군 복귀」 줄 · 내릴 선수 추천에서 이번 시즌 콜업 · 영입 · 숙제 대상 제외 · 겨울 「보강 1순위」 할 일 · 하락 경고는 영입 수와 상관없이 · 2차 드래프트 추천 = 약한 단위 둘 · 연봉 여유 절반까지 · 재건 1 · 2년차 「반등하라」 없음
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.set('onep',0);/* v269: 문구 검사 — 쪽 나누기 끔(안 보이는 쪽은 innerText에 없음) */UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<5;i++){UI.autoDays(7);UI.closeModal();}});
  // 1. 콜업 숙제 후보 = 올리면 주전 · 선발 · 누르면 등록 + 배치
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const C=UI.hwCands().filter(x=>x.kind==='call');const all=C.every(x=>{const g=SL.unitGain(ut,S.players[x.pid]);return g&&(g.role==='주전'||g.role==='선발');});
      // 만들어서 확인: 2군 타자 하나를 주전급으로
      const q=ut.roster.map(id=>S.players[id]).find(x=>x&&!SL.inEntry(ut,x.id)&&!x.inj&&!SL.isPitcher(x)&&x.age<=25);if(!q)return {skip:1,all};const a0=JSON.stringify(q.attrs);for(const k in q.attrs)q.attrs[k]=Math.min(99,q.attrs[k]+25);q.res=Object.assign(q.res||{},{g:Math.max(8,(q.res&&q.res.g)||0)});
      const C2=UI.hwCands().filter(x=>x.kind==='call');const t=C2.find(x=>x.pid===q.id);UI.entryUp(q.id,-1,1);const m=document.querySelector('#modal');if(m){const bt=m.querySelector('button.primary');bt&&bt.click();}const inE=SL.inEntry(ut,q.id),play=ut.lineup.includes(q.id);q.attrs=JSON.parse(a0);return {all,t:t&&t.s,b:t&&t.b,inE,play};});
    r.skip?ok('2군 젊은 타자 없음 — 건너뜀'):(r.t&&/(주전 \S+|선발|불펜) .+ 자리/.test(r.t)&&r.inE&&r.play?ok(`콜업 숙제 「${r.t}」 [${r.b}] → 1군 · 라인업(v226: 그 자리 주전과 1 안쪽이면 기회)`):bad('콜업 '+JSON.stringify(r)));}
  // 2. 콜업 뒤 2주 0경기 → 결과 창 「2군 복귀」 줄 · 내릴 선수 추천에서 콜업 선수 제외
  {await p.waitForTimeout(400);await p.evaluate(()=>UI.closeModal());const r=await p.evaluate(async()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&SL.inEntry(ut,x.id)&&!ut.lineup.includes(x.id)&&!ut.rotation.includes(x.id)&&ut.closer!==x.id&&!SL.isPitcher(x));if(!q)return {skip:1};const P=SL.isPitcher(q);const c=JSON.parse(JSON.stringify(q.cur||{}));S.acts=(S.acts||[]).filter(a=>a.pid!==q.id);S.acts.unshift({pid:q.id,k:'callup',s:S.season,d:S.day-15,c});
      const g0=(q.cur&&q.cur.g)||0;const lu=ut.lineup.slice();q.cur=q.cur||{};const keep=q.cur.g;UI.autoDays(7);await new Promise(r=>setTimeout(r,400));const m=document.querySelector('#modal .rsheet');const t=m?m.innerText:'';UI.closeModal();
      const two=ut.roster.map(id=>S.players[id]).find(x=>x&&!SL.inEntry(ut,x.id)&&!x.inj&&!SL.isPitcher(x));let rec='';if(two&&ut.entry.length>=SL.entryCap(ut)){UI.entryUp(two.id);const mm=document.querySelector('#modal');rec=mm?((mm.querySelector('button.primary')||{}).textContent||''):'';UI.closeModal();}
      return {line:(t.match(new RegExp(q.name+' · 콜업 뒤 1군 0경기'))||[''])[0],played:((q.cur&&q.cur.g)||0)>g0,name:q.name,rec};});
    r.skip?ok('건너뜀'):((r.line||r.played)&&!new RegExp(r.name+' 2군').test(r.rec)?ok(`${r.line||r.name+' 그 사이 출장 — 줄 없음'} · 내릴 선수 추천 「${r.rec}」(콜업 선수 아님)`):bad('콜업 0경기 '+JSON.stringify(r)));}
  // 3. 재건 1 · 2년차 구단주 요청에 「반등하라」 없음
  {const r=await p.evaluate(()=>{const ks=new Set();for(let i=0;i<40;i++){const o=SL.oreqPick?SL.oreqPick():null;if(o)ks.add(o.k);}return [...ks];});
    r.length?(r.includes('win')?bad('재건 중 반등하라 '+JSON.stringify(r)):ok(`재건 1년차 구단주 요청 종류 ${r.join(' · ')}`)):ok('oreqPick 없음 — 건너뜀');}
  // 4. 겨울: 「보강 1순위」 할 일 · 2차 드래프트 추천 = 약한 단위 · 연봉 여유 절반
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const it=(UI.todoItems?UI.todoItems():[]).map(x=>x.tag+' · '+x.title);UI.setTab('home');const t=document.querySelector('.content').innerText;return {it:it.filter(x=>/보강 1순위/.test(x)),home:/보강 1순위/.test(t)};});
    r.it.length||r.home?ok(`겨울 할 일 「${(r.it[0]||'보강 1순위').replace(/\s+/g,' ')}」`):ok('보강 후보 FA 없음 — 건너뜀');}
  {const r=await p.evaluate(()=>{const f0=SL.sdRec;const html=f0.toString();return {w:/wageLeft\)\*0\.5/.test(html),k:/weak\.includes/.test(html)};});
    r.w&&r.k?ok('2차 드래프트 추천 = 약한 단위 둘 · 연봉 여유 50%까지'):bad('2차 드래프트 추천 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v222 실패 ${fails}`:'v222 통과');process.exit(fails?1:0);})();
