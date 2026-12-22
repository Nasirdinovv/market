// The two readers share the native dialog, not its position or size.
const readers=(()=>{
  const box=document.querySelector('dialog'),bar=box.querySelector('.top');
  const heading=box.querySelector('h2'),body=box.querySelector('#content');
  const reset=box.querySelector('#resetWindow');
  let kind,origin,drag,current,preferred,storageKey,resizeTask;
  const limit=(n,a,b)=>Math.min(Math.max(a,n),b);
  const device=()=>matchMedia('(pointer:coarse),(max-width:760px)').matches?'phone':'wide';
  function bounds(){
    const view=window.visualViewport;
    const w=Math.max(1,(view?.width||innerWidth)-16),h=Math.max(1,(view?.height||innerHeight)-16);
    return {x:(view?.offsetLeft||0)+8,y:(view?.offsetTop||0)+8,w,h,minW:Math.min(w,274),minH:Math.min(h,186)};
  }
  function place(r){
    const b=bounds(),w=limit(r.w,b.minW,b.w),h=limit(r.h,b.minH,b.h);
    const x=limit(r.x,b.x,b.x+b.w-w),y=limit(r.y,b.y,b.y+b.h-h);
    current={x,y,w,h};
    Object.assign(box.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  }
  function key(){return 'enoc.reader.1.'+kind+'.'+device()}
  function fit(){
    if(!box.open||!kind)return;
    const b=bounds();
    if(storageKey!==key()){
      storageKey=key();preferred=null;
      try{
        const r=JSON.parse(localStorage.getItem(storageKey));
        if(r&&['x','y','w','h'].every(k=>Number.isFinite(r[k])))preferred=r;
      }catch{}
    }
    if(preferred){place(preferred);return}
    const w=Math.min(b.w-6,kind==='point'?508:612);
    place({...b,w});
    body.style.flex='none';
    const h=Math.min(b.h*.91,body.scrollHeight+bar.offsetHeight+14);
    body.style.removeProperty('flex');
    place({x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,w,h});
  }
  function save(){
    preferred=current;
    try{localStorage.setItem(storageKey,JSON.stringify(preferred))}catch{}
  }
  reset.onclick=()=>{
    try{localStorage.removeItem(storageKey)}catch{}
    preferred=null;fit();heading.focus({preventScroll:true});
  };
  function update(r,edge,dx,dy){
    if(!edge)return place({...r,x:r.x+dx,y:r.y+dy});
    const b=bounds();
    const x=edge.includes('w')?limit(r.x+dx,b.x,r.x+r.w-b.minW):r.x;
    const y=edge.includes('n')?limit(r.y+dy,b.y,r.y+r.h-b.minH):r.y;
    const right=edge.includes('e')?limit(r.x+r.w+dx,x+b.minW,b.x+b.w):r.x+r.w;
    const bottom=edge.includes('s')?limit(r.y+r.h+dy,y+b.minH,b.y+b.h):r.y+r.h;
    place({x,y,w:right-x,h:bottom-y});
  }
  for(const dir of ['n','s','e','w','nw','ne','sw','se']){
    const grip=document.createElement('i');grip.className='grip '+dir;
    grip.dataset.edge=dir;grip.setAttribute('aria-hidden','true');box.append(grip);
  }
  box.addEventListener('pointerdown',e=>{
    if(!kind||!e.isPrimary||e.button!==0||e.target.closest('button'))return;
    if(!e.target.closest('.top,.grip'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,rect:current,edge:e.target.dataset.edge};
    e.target.setPointerCapture(e.pointerId);
    heading.focus({preventScroll:true});
  });
  box.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId)update(drag.rect,drag.edge,e.clientX-drag.x,e.clientY-drag.y);
  });
  box.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId){if(current!==drag.rect)save();drag=null}
  });
  box.addEventListener('keydown',e=>{
    if(!kind||e.altKey||e.metaKey||e.ctrlKey||!e.key.startsWith('Arrow')||e.target!==heading)return;
    e.preventDefault();e.stopPropagation();
    const dx=e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0;
    const dy=e.key==='ArrowUp'?-12:e.key==='ArrowDown'?12:0;
    if(e.shiftKey)place({...current,w:current.w+dx,h:current.h+dy});
    else update(current,null,dx,dy);
    save();
  });
  function refit(){
    cancelAnimationFrame(resizeTask);
    resizeTask=requestAnimationFrame(()=>{drag=null;fit()});
  }
  window.addEventListener('resize',refit);
  window.visualViewport?.addEventListener('resize',refit);
  window.visualViewport?.addEventListener('scroll',refit);
  document.fonts.ready.then(refit);
  box.addEventListener('close',()=>{
    drag=null;kind=null;
    if(origin?.isConnected)origin.focus({preventScroll:true});
  });
  return {open(type,trigger){
    origin=trigger||document.activeElement;kind=type;storageKey=null;
    box.removeAttribute('style');box.dataset.reader=type||'';
    box.classList.toggle('reader',!!kind);reset.hidden=!kind;
    heading.tabIndex=kind?0:-1;
    if(kind){
      heading.title='Surish — strelkalar. O‘lcham — Shift va strelkalar';
      heading.setAttribute('aria-describedby','readerKeys');
    }else{heading.removeAttribute('title');heading.removeAttribute('aria-describedby')}
    box.showModal();fit();box.scrollTop=body.scrollTop=0;
    if(kind)heading.focus({preventScroll:true});
  }};
})();
