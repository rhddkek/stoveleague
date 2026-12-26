{const o0=onePage;onePage=function(){try{ezHead();}catch(e){console.error(e);}return o0.apply(this,arguments);};
function ezHead(){if(!window.__ez)return;const q=s=>document.querySelector('#app '+s);const mk=h=>{const d=document.createElement('div');d.className='ezr';d.dataset.op='top';d.innerHTML=h;return d;};if(q('.ezr'))return;
 const fl=n=>`<button class="ezf">조건${n?` <b>${n}</b>`:''}</button>`;const sel=t=>`<button class="ezs">${t}<i>▾</i></button>`;
 if(ui.tab==='market'&&q('.fatop')){const v=q('.stvtab'),r=mk(`<div class="ezg"><button class="on">타자</button><button>투수</button></div>${sel('도움순')}${fl('')}`);v.replaceWith(r);for(const s of ['.stvh','.fatop','.stvsort'])q(s)&&q(s).remove();}
 else if(ui.tab==='market'&&q('.bfr')){const r=mk(`${sel('우리 팀에 도움순')}${fl('한도 안')}<span class="ezn">258명</span>`);q('.bfr').replaceWith(r);q('.plh')&&q('.plh').remove();}
 else if(ui.tab==='roster'&&q('.sqchips')){const r=mk(`<div class="ezg"><button class="on">1군 26</button><button>2군</button><button>육성군</button></div>${sel('전체')}<button class="ezf">검색</button>`);q('.grptab').replaceWith(r);q('.sqchips').remove();}}
}
