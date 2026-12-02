// v220 (R193): 경기 보기 · 길 끝 — 결과 창 「다음 경기 · 언더독 기회」 · 언더독 큰 컷 아래 기록 줄 · 진단 「트레이드 ›」 = 그 단위 목록 · 선발 투수 영입 역할 「5선발」 · 결산 줄 띄움 · 배치 뒤 다음 할 일
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();UI.autoDays(7);UI.closeModal();});
  // 1. 언더독 기회: 장비 낀 주전이 상대 선발보다 종합 10 낮으면 결과 창 줄
  {const r=await p.evaluate(async()=>{const S=SL.state();const ut=SL.userTeam();const gi=S.schedule.findIndex(g=>!g.res&&g.day>=S.day&&(g.home===ut.id||g.away===ut.id));const M=SL.preMatch(gi);if(!M||!M.op.sp)return {skip:1};const sp=S.players[M.op.sp.pid];const o1=SL.calcOvr(sp);
      const B=ut.lineup.map(id=>S.players[id]).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b))[0];const e0=B.eq;B.eq=['b_bat1'];const a0=JSON.stringify(sp.attrs);if(o1-SL.calcOvr(B)<10||o1<70)for(const k in sp.attrs)sp.attrs[k]=Math.min(99,sp.attrs[k]+15);const x=UI.udChance();sp.attrs=JSON.parse(a0);B.eq=e0;return {x:x&&{t:x.t,s:x.s,b:x.b}};});
    r.skip?ok('상대 선발 없음 — 건너뜀'):(r.x&&/언더독 기회/.test(r.x.t)&&/장비 vs/.test(r.x.s)?ok(`결과 창 줄 「${r.x.t} · ${r.x.s}」${r.x.b?' · '+r.x.b:''}`):bad('언더독 기회 '+JSON.stringify(r)));}
  // 2. 언더독 큰 컷 아래 기록 줄(시즌 누계 · 상대)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const o=SL.krTeams().find(t=>!t.isUser);const v=S.players[o.lineup[0]];const q=S.players[ut.lineup[0]];window.__cutTest=true;S.cuts=null;S.gup=[];S.ud=(S.ud||[]).concat([{s:S.season,pid:q.id,vp:v.id,g0:'B',o0:62,g1:'A',o1:76,k:'홈런',it:[Object.keys(SL.EQUIP)[0]]}]);UI.render();const d=document.getElementById('bigcut');const rows=d?[...d.querySelectorAll('.bcr>div')].map(e=>e.innerText.replace(/\s+/g,' ')):[];window.__cutTest=false;UI.cutClose&&UI.cutClose(1);return {rows};});
    r.rows.length>=2&&/이번 시즌 언더독/.test(r.rows[0])?ok(`큰 컷 아래 ${r.rows.length}줄 「${r.rows.join(' / ')}」`):bad('큰 컷 줄 '+JSON.stringify(r));}
  // 3. 진단 「트레이드 ›」 = 그 단위만
  {const r=await p.evaluate(()=>{UI.buyUnit('of');const S=SL.state();const ids=[...new Set([...document.querySelectorAll('.content [onclick*="openPlayer"]')].map(e=>+((e.getAttribute('onclick').match(/openPlayer\((\d+)/)||[])[1])).filter(Boolean))];const pos=[...new Set(ids.map(id=>S.players[id]&&S.players[id].pos).filter(Boolean))];UI.setBuyF&&UI.setBuyF('pos','ALL');return {pos};});
    r.pos.length&&r.pos.every(x=>['LF','CF','RF'].includes(x))?ok(`외야 트레이드 목록 포지션 ${r.pos.join(' · ')}`):bad('트레이드 단위 '+JSON.stringify(r));}
  // 4. 선발 투수 영입 완료: 역할 칸에 「5선발」
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const sp=SL.krTeams().filter(t=>!t.isUser).flatMap(t=>t.roster.map(id=>S.players[id])).find(q=>q&&q.pos==='SP'&&SL.calcOvr(q)<SL.calcOvr(S.players[ut.rotation[4]])-3&&!SL.isFgn(q));if(!sp)return {skip:1};const sv={team:sp.teamId};SL.testCmd&&0;const from=S.teams[sp.teamId];from.roster=from.roster.filter(x=>x!==sp.id);from.rotation=from.rotation.filter(x=>x!==sp.id);from.bullpen=from.bullpen.filter(x=>x!==sp.id);sp.teamId=ut.id;ut.roster.push(sp.id);
      UI.placeView(sp.id);const t=document.querySelector('.mktabs3')?document.querySelector('.mktabs3').innerText:'';return {t,id:sp.id};});
    r.skip?ok('건너뜀'):(/5선발/.test(r.t)?ok(`영입 완료 역할 「${r.t.replace(/\s+/g,' · ')}」`):bad('5선발 칸 '+JSON.stringify(r)));}
  // 5. 결산 줄: 이름 · 기록 사이 띄움(flex)
  {const r=await p.evaluate(()=>{const d=document.createElement('div');d.innerHTML='<div class="grkv lines rcacts"><div class="rline"><span>서기범 · 장비 후 6경기</span><b>밸런스 배트 · 25타수 11안타</b></div></div>';document.body.appendChild(d);const e=d.querySelector('.rline');const disp=getComputedStyle(e).display;const a=e.querySelector('span').getBoundingClientRect(),b2=e.querySelector('b').getBoundingClientRect();d.remove();return {disp,gap:Math.round(b2.left-a.right),wrap:b2.top>a.top+2};});
    r.disp==='flex'&&(r.gap>=8||r.wrap)?ok(`결산 줄 flex · 사이 ${r.gap}px${r.wrap?' (줄바꿈)':''}`):bad('결산 줄 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v220 실패 ${fails}`:'v220 통과');process.exit(fails?1:0);})();
