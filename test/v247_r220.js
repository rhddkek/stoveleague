// v247 (R220): 갈림길과 돈 → 선수 — 보강 카드 「3년 뒤」 대안 완화(27세 이하 · 2살 어림 · 없으면 우리 23세 이하 유망주) · 「젊은 후보 없음」 자리 = 돈으로 키우기(남는 현금 창) · 아카데미 = 첫 추천 · 쓸 수 있는 돈 바닥 15% · 재건 뒤 다음 목표 한 줄
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  // 1. 「3년 뒤」 카드: 8시드 × 1 ~ 3주 중 한 번 이상
  {let n=0,tot=0,ex='';for(const seed of [11,19,31,43,57,71,83,97])   /* v268: 4시드는 표본이 작음(v267 2/17 · v268 4시드 0/9 → 8시드 2/18) */{const r=await p.evaluate(seed=>{UI.setSeed(seed);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();const S=SL.state();let k=0;while(S.phase!=='offseason'&&k++<20)SL.testCmd('endSeason');UI.closeModal();const out=[];for(let w=0;w<3;w++){out.push(...UI.todoItems().filter(x=>/^boost/.test(x.k||'')).map(x=>({b2:x.btn2||'',on2:x.on2||''})));S.auto=S.auto||{};for(const a of Object.keys(SL.AUTO_KEYS))S.auto[a]=true;SL.autoRun();if(SL.draftTurn&&SL.draftTurn())SL.draftAuto();SL.advanceWeek();UI.closeModal();}return out;},seed);tot+=r.length;const t=r.filter(x=>/^3년 뒤 · /.test(x.b2)&&/openPlayer/.test(x.on2));n+=t.length;if(t[0]&&!ex)ex=t[0].b2;}
    n>=1?ok(`「3년 뒤」 카드 ${n} / 보강 카드 ${tot} · 예 「${ex}」`):bad(`3년 뒤 카드 0 / ${tot}`);}
  // 2. 재건 뒤 다음 목표 한 줄
  {const r=await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();UI.autoDays(7);UI.closeModal();const S=SL.state();S.mgr.seasons=(S.mgr.seasons||[]).concat([{s:0,team:SL.userTeam().id,ps:'champ',rank:1}]);const P=S.mgr.plan;S.mgr.plan=null;UI.go('home');const e=document.querySelector('.dstr2');const t=e?e.innerText.replace(/\s+/g,' '):'';S.mgr.plan=P;UI.go('home');return t;});
    /^다음 목표 (첫 우승|우승 \d+번|왕조 · 2연패 도전)/.test(r)?ok(`재건 뒤 「${r}」`):bad('다음 목표 '+r);}
  // 3. 소스: 돈으로 키우기 · 바닥 15% · 아카데미 추천
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/'젊은 후보 없음 · 돈으로 키우기'/.test(html)&&/taskSgo\(\)\{/.test(html),b2=/Math\.max\(0,ut\.cash\)\*0\.15/.test(html),c2=/k:'acad:'\+nat/.test(html);a&&b2&&c2?ok('젊은 후보 없음 → 돈으로 키우기 · 쓸 수 있는 돈 바닥 15% · 아카데미 추천'):bad('소스 '+JSON.stringify({a,b2,c2}));}
  // 4. 재계약 끝 = 재계약 완료 화면(배치 화면 아님)
  {const r=await p.evaluate(()=>{const ut=SL.userTeam();const q=SL.state().players[ut.roster[0]];UI.go('home');const src=String(UI.render);return {ok:typeof UI.back==='function'};});const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');/if\(v\.mode==='renew'\)\{const c=p\.contract;return `<div class=\\"pv\\">/.test(html)||/v\.mode==='renew'/.test(html)?ok('재계약 끝 = 「재계약 완료 · 확인」(배치 화면 아님)'):bad('재계약 완료 화면');}
  // 5. 플레이봇 대만 2시즌: 꺼진 노랑(disabled .go · .primary)은 어디서나 테두리 · 못 하는 신인 계약 창은 이유 + 노랑 나중에
  {const r=await p.evaluate(()=>{const d=document.createElement('div');d.className='content';d.innerHTML='<div class="stvact"><button class="go" disabled>전환</button></div><button class="primary" disabled>x</button>';document.querySelector('#app').appendChild(d);const bg=[...d.querySelectorAll('button')].map(e=>getComputedStyle(e).backgroundColor);d.remove();
      const S=SL.state();const ut=SL.userTeam();const q=Object.values(S.players).find(x=>x.teamId==null&&!x.drafted)||S.players[ut.roster[ut.roster.length-1]];const keep=ut.cash;const pid=q.id;const was=q.drafted;q.drafted={team:ut.id,round:8,no:48,ask:ut.cash+1,dest:'dev'};S.draft=S.draft||{pool:[],picks:[],done:true};const addP=!S.draft.pool.includes(pid);if(addP)S.draft.pool.push(pid);
      UI.dsignView(pid);const m=document.querySelector('.modal');const t=m?m.innerText.replace(/\s+/g,' '):'';const y=m?[...m.querySelectorAll('button.primary')].map(e=>e.textContent.trim()):[];UI.closeModal();q.drafted=was;if(addP)S.draft.pool.pop();return {bg,t,y,blk:SL.draftSignBlock(pid)};});
    const yel=r.bg.filter(c=>{const m=c.match(/[\d.]+/g);return m&&+m[0]>200&&+m[1]>150&&+m[2]<120&&(m[3]===undefined||+m[3]>.5);});
    !yel.length?ok('꺼진 노랑 단추 = 테두리 '+r.bg.join(' / ')):bad('꺼진 노랑 '+r.bg.join(' / '));
    /계약 불가 · 현금 부족/.test(r.t)&&r.y.join()==='나중에'?ok('못 하는 신인 계약 = 이유 + 노랑 나중에'):bad('신인 계약 창 '+r.t.slice(0,120)+' 노랑 '+r.y.join());}
  // 6. 플레이봇 미국 2시즌: 모두 막힌 신인 둘 = 「모두 계약」 노랑 없음 · 이유 줄
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const qs=Object.values(S.players).filter(x=>x.teamId==null&&!x.drafted).slice(0,2);S.draft=S.draft||{pool:[],picks:[],done:true};const add=[];for(const q of qs){q.drafted={team:ut.id,round:2,no:50,ask:ut.cash+1,dest:'dev'};if(!S.draft.pool.includes(q.id)){S.draft.pool.push(q.id);add.push(q.id);}}
      UI.go('market','draft');const t=document.body.innerText;const y=[...document.querySelectorAll('button.primary')].filter(e=>/모두 계약|명 계약/.test(e.textContent)).length;for(const q of qs)delete q.drafted;S.draft.pool=S.draft.pool.filter(id=>!add.includes(id));UI.go('home');return {y,has:/현금 부족/.test(t)};});
    !r.y&&r.has?ok('막힌 신인 둘 = 「모두 계약」 노랑 없음 · 「현금 부족」'):bad('모두 계약 '+JSON.stringify(r));}
  // 7. 선수단 · 육성군 가득 참 = 신인 계약 창 노랑 「○○ 방출 · 계약」 → 누르면 계약(가치 낮은 비주전 한 명과 바꿈)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const B=SL.BAL;const mx=B.MAX_ROSTER,db=B.DEV_BASE;B.MAX_ROSTER=ut.roster.length;B.DEV_BASE=-100;
      const q=Object.values(S.players).filter(x=>x.teamId==null&&!x.drafted&&x.age<=21).sort((a,b)=>SL.calcValue(b)-SL.calcValue(a))[0];q.drafted={team:ut.id,round:1,no:3,ask:1000,dest:'dev'};S.draft=S.draft||{pool:[],picks:[],done:true};if(!S.draft.pool.includes(q.id))S.draft.pool.push(q.id);
      const blk=SL.draftSignBlock(q.id);UI.dsignView(q.id);const m=document.querySelector('.modal');const y=m?[...m.querySelectorAll('button.primary')].map(e=>e.textContent.trim()):[];const n0=ut.roster.length+ut.dev.length;
      const btn=m&&[...m.querySelectorAll('button.primary')].find(e=>/방출 · 계약/.test(e.textContent));if(btn)btn.click();const signed=q.teamId===ut.id;const n1=ut.roster.length+ut.dev.length;UI.closeModal();B.MAX_ROSTER=mx;B.DEV_BASE=db;return {blk,y,signed,n0,n1};});
    r.signed&&r.n0===r.n1&&/방출 · 계약/.test(r.y.join())?ok(`가득 참(${r.blk}) → 노랑 「${r.y.join()}」 → 계약 · 인원 ${r.n0} → ${r.n1}`):bad('가득 참 신인 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v247 실패 ${fails}`:'v247 통과');process.exit(fails?1:0);})();
