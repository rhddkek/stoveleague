// v233 (R206): 편성 구멍 · 숙제 몫이 숫자로 — 빈 선발 = 선발 값 순(SP +3까지 · 1군 하한 미만 21세 이하는 맨 뒤) · 복귀 때 선발 값 가장 낮은 선발이 빠짐 · 약한 선발 코치 추천(rotWeak → rotSwap) · 추천 훈련 = 종합 많이 오르는 집중(focusBest) · 성장 기록에 숙제 몫(h) · 결산 「득실 · 숙제 몫 성장 · 숙제 없었으면」 · 「직접」 = 그 선수에게 고른 일만
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<3;i++){UI.autoDays(7);UI.closeModal();}});await p.waitForTimeout(400);await p.evaluate(()=>UI.closeModal());
  // 공통: 18세 하한 미만 SP 하나를 만들어 둠(2군)
  const kid=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const ent=new Set(ut.entry);const q=ut.roster.map(id=>S.players[id]).filter(x=>x&&SL.isPitcher(x)&&!ent.has(x.id)&&!x.inj)[0];q.age=18;q.pos='SP';for(const k in q.attrs)q.attrs[k]=40;q.attrs.stamina=60;return {id:q.id,o:Math.round(SL.calcOvr(q)),fl:SL.entryFloor(ut),kid:SL.lowKid(ut,q)};});
  kid.kid?ok(`하한 ${kid.fl} · 18세 SP ${kid.o} = 하한 미만`):bad('lowKid '+JSON.stringify(kid));
  // 1. 빈 선발 채우기: 선발 하나를 다치게 → 그 자리에 18세가 아닌 투수 · 선발 값 순
  {const r=await p.evaluate(kid=>{const S=SL.state();const ut=SL.userTeam();const w=S.players[ut.rotation[4]];const sv=w.inj;w.inj={left:20,total:20,type:'x',role:'rot',ent:true};
      ut.entry=ut.entry.filter(x=>x!==w.id);ut.rotation=ut.rotation.filter(x=>x!==w.id);SL.fixLineup(ut);
      const nw=ut.rotation.map(id=>S.players[id]);const has=ut.rotation.includes(kid);const lows=nw.filter(q=>SL.lowKid(ut,q)).length;
      return {n:ut.rotation.length,has,lows,names:nw.map(q=>`${q.name} ${q.pos} ${Math.round(SL.spVal(q))}`)};},kid.id);
    r.n===5&&!r.has&&!r.lows?ok(`빈 선발 채움 · 18세 없음 (${r.names.join(' · ')})`):bad('빈 선발 '+JSON.stringify(r));}
  // 2. 자동 편성(우리 구단): 18세 SP를 1군 SP 하나보다 좋게 보이게 둬도(포지션만 SP) 하한 미만이면 로테이션 밖
  {const r=await p.evaluate(kid=>{const S=SL.state();const ut=SL.userTeam();SL.autoLineup(ut);const q=S.players[kid];return {rot:ut.rotation.includes(kid),ent:ut.entry.includes(kid),n:ut.rotation.length};},kid.id);
    !r.rot&&!r.ent&&r.n===5?ok('자동 편성 · 하한 미만 18세 SP 로테이션 · 1군 밖'):bad('자동 편성 '+JSON.stringify(r));}
  // 3. 약한 선발 코치 추천: 18세를 직접 5선발로 → rotWeak → 「교체」 = rotSwap(18세 2군)
  {const r=await p.evaluate(kid=>{const S=SL.state();const ut=SL.userTeam();const w5=ut.rotation[4];SL.entryUp(kid,ut.entry.length>=SL.entryCap(ut)?ut.entry.find(id=>!ut.lineup.includes(id)&&!ut.rotation.includes(id)&&id!==ut.closer&&SL.isPitcher(S.players[id])):undefined);ut.bullpen=ut.bullpen.filter(x=>x!==kid);ut.rotation[4]=kid;ut.bullpen.push(w5);
      const rw=SL.rotWeak(ut);const recs=UI.recList?UI.recList():null;const t=rw?`${rw.slot}선발 ${rw.w.name} → ${rw.alt.name}`:null;const e=rw?SL.rotSwap(rw.w.id,rw.alt.id):'none';return {t,e,rot:ut.rotation.includes(kid),ent:ut.entry.includes(kid),alt:rw&&rw.alt.name,in:rw&&ut.rotation.includes(rw.alt.id)};},kid.id);
    r.t&&!r.e&&!r.rot&&!r.ent&&r.in?ok(`코치 추천 「${r.t}」 → 교체 · 18세 2군`):bad('약한 선발 '+JSON.stringify(r));}
  // 4. 복귀: 5선발 자리에 18세 · 3선발 자리에 RP 대체 선발이 있을 때 선발이 복귀하면 18세가 빠짐(포지션 RP 대체 선발보다 먼저)
  {const r=await p.evaluate(kid=>{const S=SL.state();const ut=SL.userTeam();const q=S.players[kid];
      if(!ut.entry.includes(kid)){const dn=ut.entry.find(id=>SL.isPitcher(S.players[id])&&!ut.rotation.includes(id)&&id!==ut.closer);SL.entryUp(kid,dn);}
      ut.bullpen=ut.bullpen.filter(x=>x!==kid);const old5=ut.rotation[4];ut.rotation[4]=kid;if(!ut.bullpen.includes(old5))ut.bullpen.push(old5);
      const s3=S.players[ut.rotation[2]];const rp=ut.bullpen.map(id=>S.players[id]).filter(x=>x&&x.pos==='RP'&&x.id!==ut.closer).sort((a,b)=>SL.calcOvr(b)-SL.calcOvr(a))[0];ut.rotation[2]=rp.id;ut.bullpen=ut.bullpen.filter(x=>x!==rp.id);ut.entry=ut.entry.filter(x=>x!==s3.id);
      const out=SL.injReturn(s3,ut,{role:'rot',ent:true});return {out,hasKid:ut.rotation.includes(kid),hasRp:ut.rotation.includes(rp.id),hasS3:ut.rotation.includes(s3.id),rp:`${rp.name} ${Math.round(SL.spVal(rp))}`,kid:Math.round(SL.spVal(q))};},kid.id);
    r.hasS3&&!r.hasKid&&r.hasRp?ok(`선발 복귀 「${r.out}」 · 18세(선발 값 ${r.kid}) 빠짐 · RP 대체 선발 ${r.rp} 남음`):bad('복귀 '+JSON.stringify(r));}
  // 5. 추천 훈련 = 종합이 가장 많이 오르는 집중(균형보다 5% 이상) · 「종합 성장 ×」 문구
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const L=ut.roster.concat(ut.dev).map(id=>S.players[id]).filter(q=>q&&q.age<=25).slice(0,12);let n=0,okN=0,ex=null;for(const q of L){const fb=SL.focusBest(q);if(!fb)continue;n++;const e0=SL.focusE(q,null,ut,null),e1=SL.focusE(q,fb.k,ut,null);const F=SL.isPitcher(q)?SL.FOCUS_PIT:SL.FOCUS_BAT;const all=Object.keys(F).filter(k=>k!=='balance').every(k=>SL.focusE(q,k,ut,null)<=e1+1e-9);if(e1>=e0*1.05-1e-9&&all)okN++;if(!ex)ex=`${q.name} ${fb.ko} ×${fb.r}`;}
      UI.go('dev','train');const t=(document.querySelector('.trrecb')||{}).innerText||'';return {n,okN,ex,t:t.replace(/\s+/g,' ').slice(0,90)};});
    r.n&&r.n===r.okN&&!/약한 능력/.test(r.t)?ok(`추천 훈련 ${r.n}명 모두 종합 최대 집중 (예 ${r.ex}) · 「${r.t}」`):bad('추천 훈련 '+JSON.stringify(r));}
  // 6. 성장 기록의 숙제 몫(h): 추천 훈련 · 멘토를 건 25세 이하 → 몇 주 뒤 ledger에 h > 0 · 맡김 자동 지정(auto)은 h 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.go('home');const L=ut.roster.map(id=>S.players[id]).filter(q=>q&&q.age<=25&&!q.inj&&(q.focus||'balance')==='balance'&&SL.focusBest(q));const a=L[0],z=L[1];if(!a||!z)return {none:1};UI.setFocus(a.id,SL.focusBest(a).k,'rec');z.focus=SL.focusBest(z).k;z.focusBy='auto';
      for(let i=0;i<3;i++){UI.autoDays(7);UI.closeModal();}const hs=q=>(q.ledger||[]).filter(e=>e.s===S.season&&e.h).reduce((x,e)=>x+e.h,0);return {a:a.name,ha:Math.round(hs(a)*100)/100,hz:Math.round(hs(z)*100)/100,da:(a.ledger||[]).filter(e=>e.s===S.season).length};});
    r.none?bad('25세 이하 후보 없음'):(r.ha>0&&r.hz===0?ok(`${r.a} 추천 훈련 → 성장 기록 숙제 몫 +${r.ha} · 맡김 자동 지정 0`):bad('숙제 몫 '+JSON.stringify(r)));}
  // 7. 결산 「숙제가 바꾼 것」: 득실 줄 · 숙제 몫 성장 줄 · 훈련 「숙제 없었으면」 · 대조군 비교 없음
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const H0=S.hw;S.hw={s:S.season,set:6,done:3,log:[{kind:'train',t:'x',d:3}],seen:{}};const e=UI.hwEff();S.hw=H0;return e&&e.rows;});
    const rs=r||[];const dd=rs.find(x=>x[0]==='득실'),hw=rs.find(x=>x[0]==='숙제 몫 성장'),tr=rs.find(x=>/훈련 숙제/.test(x[0]));
    dd&&/득실로 본 승 \d+ · 실제 \d+승/.test(dd[1])&&hw&&tr&&/성장 \+[\d.]+ · 숙제 없었으면 \+[\d.]+/.test(tr[1])&&!rs.some(x=>/안 바꾼/.test(x[1]))?ok(`결산 「${dd[1]}」 · 「${hw[1]}」 · 「${tr[1]}」`):bad('결산 '+JSON.stringify(rs));}
  // 8. 「직접」 = 그 선수에게 고른 일만(시설 · 코치진 · 캠프 · 맡김 파견 빼기)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&x.age<=25);const sv=q.ledger;q.ledger=[{s:S.season,l:'t',d:3,f:['훈련장 Lv.3 효과','코치진 지도 (+8%)','스프링캠프 · 집중']},{s:S.season,l:'t',d:3,f:['멕시코 리그 파견 · 맡김 (주전)']},{s:S.season,l:'t',d:2,f:['멘토 강타자 (+10%)']}];const w=SL.growWhy(q);q.ledger=sv;return w.map(x=>`${x.t}:${x.direct?1:0}`);});
    r.filter(x=>/:1$/.test(x)).length===1&&r.some(x=>/^멘토.*:1$/.test(x))?ok(`직접 = 멘토만 (${r.join(' · ')})`):bad('직접 '+JSON.stringify(r));}
  // 9. 장비 숙제 · 멘토 숙제: 1군 수준 −10 미만 선발은 대상 아님 · 소스: 맡김 신인 계약 focusBy auto · 맡김 파견 표시
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const lo=SL.entryFloor(ut)+SL.ENTRY_FX.floor-SL.ENTRY_FX.eqFloor;const T=UI.hwCands();const bad=T.filter(x=>(x.kind==='eq'||x.kind==='mentor')&&ut.rotation.includes(x.pid)&&SL.calcOvr(S.players[x.pid])<lo);return {n:T.length,bad:bad.map(x=>x.t)};});
    const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const s1=/if\(k\)\{q\.focus=k;q\.focusBy='auto';\}out\.push\(`신인/.test(html)&&(html.match(/q\.focusBy='auto'/g)||[]).length>=2,s2=/if\(q\.dispatch\)q\.dispatch\.auto=1/.test(html)&&/파견\$\{dd\.auto\?' · 맡김':''\}/.test(html);
    !r.bad.length&&s1&&s2?ok(`숙제 후보 ${r.n}개 · 하한 아래 선발 대상 0 · 맡김 신인 · 파견 = 맡김 표시`):bad('숙제 하한 '+JSON.stringify({r,s1,s2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v233 실패 ${fails}`:'v233 통과');process.exit(fails?1:0);})();
