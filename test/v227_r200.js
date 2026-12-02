// v227 (R200): 숙제 = 이득 — 콜업 계획 한 함수(SL.callPlan: 올릴 선수 ≥ 내릴 선수 +2 · 그 자리 주전 이상 · 최근 30일 콜업 · 영입 선수는 안 내림 · 숙제로 내린 선수 30일 재콜업 없음) · 숙제 문구 = 실행 · 반기 ↓에 이번 시즌 콜업 선수 없음 · 셋업 = 불펜 6위 안 · 결산 「숙제가 바꾼 것」 첫 줄 = 결과 · 전력
const {chromium}=require('playwright');const path=require('path');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<5;i++){UI.autoDays(7);UI.closeModal();}});await p.waitForTimeout(400);await p.evaluate(()=>UI.closeModal());
  // 1. 모든 콜업 계획: 올릴 선수 ≥ 내릴 선수 +2 · 그 자리 이상 · 내릴 선수는 주전 · 최근 콜업이 아님
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const ent=new Set(ut.entry);const st=new Set(ut.lineup.concat(ut.rotation,ut.closer!=null?[ut.closer]:[]));const out=[];
      // 2군 젊은 투수 하나를 확실히 낫게 만들어 계획이 하나는 나오게
      const q=ut.roster.map(id=>S.players[id]).filter(x=>x&&!ent.has(x.id)&&!x.inj&&x.age<=25&&SL.isPitcher(x)&&x.pos==='RP')[0];if(q){for(const k in q.attrs)q.attrs[k]=Math.min(99,q.attrs[k]+18);q.res={pG:9,pOuts:30,pER:6,pSO:10,pW:1};}
      for(const id of ut.roster){if(ent.has(id))continue;const pl=SL.callPlan(id);if(!pl)continue;const oq=SL.calcOvr(pl.q);out.push({n:pl.q.name,oq:Math.round(oq),o:Math.round(pl.o),sv:Math.round(pl.slot.v),ko:pl.slot.ko,dn:pl.down?pl.down.name:null,od:pl.down?Math.round(SL.calcOvr(pl.down)):null,dst:pl.down?st.has(pl.down.id):false,drec:pl.down?SL.callRecent(pl.down.id):false,gapOk:!pl.down||SL.calcOvr(pl.down)<=oq-SL.CALL_FX.gap,slotOk:pl.slot.ko==='불펜'?oq>=pl.slot.v+SL.CALL_FX.gap:pl.o>=pl.slot.v});}
      return {q:q&&q.id,out};});
    const allOk=r.out.length&&r.out.every(x=>x.gapOk&&x.slotOk&&!x.dst&&!x.drec);allOk?ok(`콜업 계획 ${r.out.length}개 모두 올릴 ≥ 내릴 +2 · 자리 이상 · 주전 · 최근 콜업 안 내림 — 예 ${r.out[0].n} ${r.out[0].oq} · ${r.out[0].ko} ${r.out[0].sv} · 내림 ${r.out[0].dn||'-'} ${r.out[0].od||''}`):bad('콜업 계획 '+JSON.stringify(r).slice(0,600));
    // 2. 숙제 문구 = 실행: 숙제 후보 문구의 자리 · 내릴 선수 → UI.callDo → 그 선수가 2군 · 올린 선수 1군 · 내린 선수 30일 재콜업 없음 · 올린 선수는 다른 계획의 내릴 선수가 아님
    const r2=await p.evaluate(qid=>{const S=SL.state();const ut=SL.userTeam();const x=UI.hwCands().find(y=>y.kind==='call'&&y.pid===qid);if(!x)return {none:1};const pl=SL.callPlan(qid);const dn=pl.down;const slot=pl.slot.cur;const txtOk=x.s.includes(slot.name)&&(!dn||x.s.includes(dn.name));
      UI.callDo(qid);UI.closeModal();const q=S.players[qid];const ent=new Set(ut.entry);const inQ=ent.has(qid);const dnOut=dn?!ent.has(dn.id):true;const back=dn?SL.callPlan(dn.id):null;const role=ut.bullpen.includes(qid)||ut.closer===qid||ut.rotation.includes(qid)||ut.lineup.includes(qid);
      let asDown=false;for(const id of ut.roster){if(ent.has(id))continue;const p2=SL.callPlan(id);if(p2&&p2.down&&p2.down.id===qid)asDown=true;}
      return {s:x.s,b:x.b,txtOk,inQ,dnOut,back:!!back,role,asDown,dn:dn&&dn.name,cdn:dn?!!dn.cdn:true};},r.q);
    r2.none?bad('콜업 숙제 후보 없음 '+JSON.stringify(r2)):(r2.txtOk&&r2.inQ&&r2.dnOut&&!r2.back&&r2.role&&!r2.asDown&&r2.cdn?ok(`숙제 「${r2.s}」 · 「${r2.b}」 → 그대로 실행(${r2.dn||'빈자리'} 2군) · 내린 선수 30일 재콜업 없음 · 올린 선수는 내릴 후보 아님`):bad('문구 = 실행 '+JSON.stringify(r2)));
    // 3. 반기 과제 ↓에 이번 시즌 콜업 선수 없음
    const r3=await p.evaluate(qid=>{const q=SL.state().players[qid];const h=UI.halfHtml();const t=h.replace(/<[^>]+>/g,' ');return {down:t.includes(q.name+' ↓'),len:t.length};},r.q);
    !r3.down?ok('반기 과제 「↓」에 숙제로 올린 선수 없음'):bad('반기 ↓ '+JSON.stringify(r3));}
  // 4. 셋업 배치 = 불펜 6위 안만 · 아니면 배치 제안 없음(→ 25세 이하는 기본 2군)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const bp=ut.bullpen.filter(id=>id!==ut.closer).map(id=>S.players[id]).filter(q=>q&&!q.inj).map(SL.calcOvr).sort((a,b)=>b-a);const six=bp[5];
      const lo=ut.roster.map(id=>S.players[id]).filter(q=>q&&q.pos==='RP'&&!ut.bullpen.includes(q.id)&&ut.closer!==q.id&&!q.inj&&SL.calcOvr(q)<six-1)[0];if(!lo)return {skip:1};const pl=SL.placePlan(lo.id);return {six:Math.round(six),o:Math.round(SL.calcOvr(lo)),k:pl&&pl.kind,none:pl&&pl.none,t:pl&&pl.text};});
    r.skip?ok('불펜 6위 밖 투수 없음 — 건너뜀'):(r.k==='pen'&&r.none?ok(`종합 ${r.o} RP(불펜 6위 ${r.six}) → 「${r.t}」 · 기본 2군`):bad('셋업 배치 '+JSON.stringify(r)));}
  // 5. 결산 「숙제가 바꾼 것」 첫 줄 = 결과(순위 · 예상) · 둘째 = 팀 전력(투수 포함) · 훈련 줄은 그 밖 선수와 같이
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();S.hw=S.hw||{};Object.assign(S.hw,{s:S.season,set:4,done:3,log:[{kind:'train',t:'x',d:3},{kind:'call',t:'y',d:10,pid:ut.lineup[0]}]});S.mgr.seasons.push({s:S.season,team:ut.id,expRank:10,rank:7,powerStart:500.2,powerEnd:521.6});const e=UI.hwEff();S.mgr.seasons.pop();return e&&e.rows;});
    r&&r[0][0]==='결과'&&/7위 · 개막 예상 10위 · 3계단 위/.test(r[0][1])&&r[1][0]==='팀 전력(투수 포함)'&&/500 → 522/.test(r[1][1])&&r.some(x=>/그 밖 \d+명 중 \d+명/.test(x[1]))?ok(`결산 첫 줄 「${r[0].join(' · ')}」 · 「${r[1].join(' · ')}」 · 훈련 「${(r.find(x=>/그 밖/.test(x[1]))||[])[1]}」`):bad('숙제가 바꾼 것 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v227 실패 ${fails}`:'v227 통과');process.exit(fails?1:0);})();
