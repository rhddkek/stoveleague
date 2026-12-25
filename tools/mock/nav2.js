// 둘째 시안(v2) 「화면 사이」: 게임 파일은 그대로 두고, 브라우저의 화면 전환(View Transitions)으로 같은 누름을 감싸서 찍음 → N2/
// 쓰임: NODE_PATH=$(npm root -g) node tools/mock/nav2.js   (지금 쪽은 film.js 4 → L4)
// 게임에 넣을 때 드는 것: 아래 CSS 한 덩어리 + 화면을 바꾸는 자리(UI.navTap · 선수 카드 열기/닫기)를 startViewTransition으로 한 번 감싸기
const {open}=require('./open.js');const fs=require('fs'),path=require('path');const d=path.join(__dirname,'N2');fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});
const CSS=`::view-transition-group(*){animation-duration:.3s;animation-timing-function:cubic-bezier(.2,.8,.2,1)}
::view-transition-old(root),::view-transition-new(root){animation-duration:.2s}::view-transition-group(pface){z-index:5}
@keyframes vOL{to{transform:translateX(-22%);opacity:0}}@keyframes vIR{from{transform:translateX(100%)}}@keyframes vOR{to{transform:translateX(22%);opacity:0}}@keyframes vIL{from{transform:translateX(-100%)}}
@keyframes vUp{from{transform:translateY(46px);opacity:0}}@keyframes vDn{to{transform:translateY(46px);opacity:0}}
html.vt-l .nav,html.vt-r .nav{view-transition-name:nav}html.vt-l .club,html.vt-r .club{view-transition-name:hdr}
html.vt-l::view-transition-old(root){animation:vOL .3s cubic-bezier(.2,.8,.2,1) both}html.vt-l::view-transition-new(root){animation:vIR .3s cubic-bezier(.2,.8,.2,1) both}
html.vt-r::view-transition-old(root){animation:vOR .3s cubic-bezier(.2,.8,.2,1) both}html.vt-r::view-transition-new(root){animation:vIL .3s cubic-bezier(.2,.8,.2,1) both}
html.vt-m .modal,html.vt-c .modal{animation:none!important;view-transition-name:card}html.vt-m #modal,html.vt-c #modal{animation:none!important}
html.vt-m::view-transition-new(card):only-child{animation:vUp .3s cubic-bezier(.2,.8,.2,1) both}html.vt-m::view-transition-old(card):only-child{animation:vDn .26s cubic-bezier(.4,0,.6,1) both}
html.vt-c::view-transition-old(card){animation:vOL .28s cubic-bezier(.2,.8,.2,1) both}html.vt-c::view-transition-new(card){animation:vIR .28s cubic-bezier(.2,.8,.2,1) both}`;
(async()=>{const o=await open({state:'season'}),p=o.p;const man=[];console.log('화면 전환 기능',await p.evaluate(()=>typeof document.startViewTransition));
 await p.evaluate(css=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);
  const vis=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
  window.__find=re=>{const m=document.querySelector('#modal .modal');const R=m&&vis(m)?m:document.body;return [...R.querySelectorAll('button,[onclick],select,summary')].filter(vis).find(e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2&&r.top>0&&r.top<innerHeight&&re.test((e.innerText||'').replace(/\s+/g,' ').trim());});};
  window.__face=()=>{const m=document.querySelector('#modal .modal');if(m&&vis(m))return [...m.querySelectorAll('img')].filter(vis).sort((a,b)=>b.getBoundingClientRect().width-a.getBoundingClientRect().width)[0];const x=[...document.querySelectorAll('img.av,img.px')].filter(vis).filter(e=>{const r=e.getBoundingClientRect();return r.width>=40&&r.top>250&&r.top<420&&r.left<80;});return x[0]||null;};
  window.__go=async(src,flags,cls,face)=>{const re=new RegExp(src,flags);const el=window.__find(re);if(!el)return '없음 '+src;const H=document.documentElement;const r=el.getBoundingClientRect();if(cls)H.classList.add(cls);let f0=face?window.__face():null;if(f0)f0.style.viewTransitionName='pface';
   const t=document.startViewTransition(()=>{el.click();if(f0)f0.style.viewTransitionName='';if(face){const f1=window.__face();if(f1){f1.style.viewTransitionName='pface';window.__f1=f1;}}});await t.ready;document.getAnimations().forEach(a=>a.pause());window.__t=t;window.__cls=cls;return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2),document.getAnimations().length];};
  window.__seek=ms=>{document.getAnimations().forEach(a=>{try{const T=a.effect.getComputedTiming();a.currentTime=Math.min(ms,T.endTime-.01);}catch(e){}});};
  window.__end=async()=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});try{await window.__t.finished;}catch(e){}if(window.__cls)document.documentElement.classList.remove(window.__cls);if(window.__f1){window.__f1.style.viewTransitionName='';window.__f1=null;}};},CSS);
 const step=async(nm,src,cls,face,n=8)=>{const r=await p.evaluate(a=>window.__go(...a),[src,'',cls,face]);if(typeof r==='string'){console.log(nm,r);return;}for(let i=0;i<n;i++){await p.evaluate(ms=>window.__seek(ms),i*50);await p.screenshot({path:`${d}/${nm}_${String(i).padStart(2,'0')}.png`});}await p.evaluate(()=>window.__end());await p.waitForTimeout(80);await o.fin();await p.screenshot({path:`${d}/${nm}_end.png`});man.push({nm,x:r[0],y:r[1],n,anim:r[2]});console.log(nm,r.join(' '));};
 await o.tap(/^선수단/);await p.waitForTimeout(300);await o.fin();await p.screenshot({path:d+'/a_roster.png'});
 await step('c','^이우석','',false,5);await step('d','선수 카드','vt-m',true);
 const nx=await p.evaluate(()=>{const e=document.elementFromPoint(97,197);return e?[e.tagName,e.className,(e.innerText||'').slice(0,10)]:null;});console.log('다음 선수 단추',nx);
 await p.evaluate(()=>{window.__find0=window.__find;window.__find=re=>re.source==='__next'?document.elementFromPoint(97,197).closest('button,[onclick]'):window.__find0(re);});
 await step('n','__next','vt-c',false);await step('e','^닫기$','vt-m',true);await step('g','^육성$','vt-l',false);await step('h','^감독실$','vt-r',false);
 fs.writeFileSync(d+'/man.json',JSON.stringify(man));await o.close();})();
