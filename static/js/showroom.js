'use strict';
window.showroom=(()=>{
  const {icon,brand,esc,uzs,toast,read,save}=Market;
  const shop=$('#store'),rack=$('#cabinet'),shelves=$('#shelves'),filters=$('#filterForm'),drawer=$('#filterDrawer');
  const journey=$('#journey'),query=$('#findOil'),grid=$('#oilGrid'),feature=$('#featured');
  const boot=window.ENOC_BOOT||{},params=new URLSearchParams(location.search),snapshot=!!boot.snapshot;
  const company=shopTenant;
  const productBrand=p=>(p.brand||p.company?.name||'').toUpperCase();
  const title=p=>titleOf(p).replace(new RegExp('^'+productBrand(p).replace(/[.*+?^$()|[\]\\]/g,'\\$&')+'\\s+','i'),'')||titleOf(p);
  let logoRevision;
  function branding(){
    if(logoRevision===boot.revision&&logoRevision!=null)return;
    logoRevision=boot.revision;
    const current=company&&boot.companies?.find(c=>c.id===company.id);
    const platform=boot.platform||{name:'EPCO'};
    const header=$('#storeBrand');
    header.innerHTML=brand(platform);
    header.setAttribute('aria-label',platform.name+' · Bosh sahifa');
    if(platform.logo)header.append(element('strong',platform.name));
    if(current){
      const heading=$('#storeTitle');
      heading.textContent=current.name;
      if(current.logo){
        const logo=new Image();
        logo.src=current.logo;logo.alt='';heading.prepend(logo);
      }
    }
    if(platform.revision!=null)document.querySelector('link[rel=icon]').href='/favicon.png?v='+encodeURIComponent(platform.revision);
  }
  const allProducts=items.map((p,i)=>i).filter(i=>!company||items[i].company?.id===company.id);
  const readFilter=(p,k)=>k==='brand'?productBrand(p):p[k]||'';
  const selection=read('epco.choice','');
  const selectedId=params.get('product')||selection;
  let active=allProducts.find(i=>String(items[i].id)===selectedId)??allProducts[0];
  let cards=read('epco.grid',false),filtered=allProducts.slice(),filter={},shown=false;
  let gesture=null,suppressClick=false,returnToShelf=false,lastWheel=-Infinity,lastDelta=0,wheelDelta=0,opening=false;
  let transition=null,returning=false,route=0;
  const shelfUrl=company?'/?company='+encodeURIComponent(company.slug):'/';
  const status=p=>({in:'Omborda bor',out:'Tugagan',unknown:'Qoldiq kiritilmagan'})[p.availability]||'';
  const mark=p=>p.amounts?.discount&&+p.amounts.discount>0?'<span class="discount">−'+esc(p.amounts.discount)+'%</span>':'';
  function pricingBlock(p,compact=false){
    const a=p.amounts;
    if(!a)return '<div class="rackPrice"><strong>Narx so‘rov asosida</strong></div>';
    const current=a.uzs!=null?uzs(a.uzs):a.usd+' USD';
    return '<div class="rackPrice"><div><strong>'+esc(current)+'</strong>'+mark(p)+'</div>'+
      '<small>'+[a.usd!=null&&a.uzs!=null&&esc(a.usd)+' USD',!compact&&a.perL!=null&&'1 L ≈ '+esc(uzs(a.perL))].filter(Boolean).join('<b>·</b>')+'</small></div>';
  }
  function purchase(){return "";}
  function companyLink(p){
    const c=p.company;
    if(!c)return '';
    const logo=c.logo?'<img alt="" src="'+esc(c.logo)+'">':icon('store');
    return '<a class="seller" href="/?company='+encodeURIComponent(c.slug)+'" title="Kompaniya sahifasi">'+logo+'Sotuvchi · '+esc(c.name)+'</a>';
  }
  function brandLine(p){
    const name=p.brand||'';
    if(!name)return '';
    const logo=p.brandLogo||(name.toLowerCase()==='enoc'?'/static/assets/enoc.svg':'');
    return '<span class="productBrand">'+(logo?'<img alt="" src="'+esc(logo)+'">':'')+'Brend · '+esc(name.toUpperCase())+'</span>';
  }
  function featureInfo(){
    if(active==null||!filtered.length)return;
    const p=items[active];
    feature.innerHTML='<div class="featureName"><div>'+[brandLine(p),esc(p.volume),esc(p.std?.[0])].filter(Boolean).join('<em></em>')+'</div>'+
      '<h2>'+esc(title(p))+'</h2><p>'+[companyLink(p),...[p.type,p.origin,p.available?status(p):''].filter(Boolean).map(esc)].filter(Boolean).join(' · ')+'</p></div>'+
      pricingBlock(p)+'<div class="featureActions">'+purchase(p,active)+
      '<button class="'+(p.available?'shopLine':'shopMint')+'" data-select="'+active+'">Batafsil'+icon('arrow')+'</button></div>';
    const n=filtered.indexOf(active);
    $('#rackNumber').textContent=pad(n+1);
    $('#rackTotal').value=pad(filtered.length);
    const start=Math.max(0,Math.min(n-4,filtered.length-9));
    $('#rackTicks').innerHTML=filtered.slice(start,start+9).map((i,j)=>'<button aria-label="'+esc(titleOf(items[i]))+'" data-focus="'+i+'" aria-pressed="'+(i===active)+'"></button>').join('');
    for(const btn of [$('#leftCan'),$('#rightCan')])btn.hidden=filtered.length<2;
    $('#rackInspect').disabled=false;
    document.title=(company?.name||boot.platform?.name||'EPCO')+' · '+title(p);
  }
  // A continuous coordinate on the circular rack. Commands move the target,
  // never the rendered position. Reversing direction keeps the current velocity.
  // Detach finished poses as a small LRU. Reattaching the actual canvas
  // avoids a blank frame and a second WebGL -> 2D readback while scrolling.
  const parked=new Map(),poseLimit=navigator.deviceMemory<=2?7:9;
  const touch=matchMedia('(pointer:coarse)').matches;
  let inView=true,preloadTimer;
  const slots=new Map(),glare=$('.rackGlare');
  let cursor=0,target=0,velocity=0,frameId=0,lastFrame=0,spacing=1,half=1,size=1;
  let timer,epoch=0,slowFrames=0,simple=false,engine=null;
  const visible=()=>shown&&!cards&&filtered.length>0;
  const slotIndex=k=>filtered[(k%filtered.length+filtered.length)%filtered.length];
  const damping=(dt,speed)=>1-Math.exp(-dt*speed);

  const canDraw=()=>visible()&&inView&&!document.hidden;
  function stopShelf(clear=true){
    ++epoch;clearTimeout(timer);clearTimeout(preloadTimer);cancelAnimationFrame(frameId);
    frameId=lastFrame=0;gesture=null;
    if(clear)engine?.retainShelf([]);
    engine?.finishShelf();
  }
  function measure(){
    const width=rack.clientWidth,height=rack.clientHeight;
    if(!width||!height)return;
    const small=width<620;
    half=Math.max(1,Math.min(width<920?1:width<1630?2:3,Math.floor((filtered.length-1)/2)));
    spacing=small?width*.545:width/(half*2+(half===1?.9:1.3));
    const available=height-parseFloat(getComputedStyle(rack).getPropertyValue('--ledge'));
    size=Math.max(92,Math.min(available*.93,spacing*(small?1.57:1.41),560));
    shelves.style.setProperty('--size',size+'px');
  }
  function getSlot(i){
    const previous=slots.get(i)||parked.get(i);
    if(previous){
      parked.delete(i);
      if(!previous.canvas||previous.key===engine.assetKey(i)){
        if(!slots.has(i)){
          slots.set(i,previous);
          previous.image.classList.add('restored');
          shelves.append(previous.node);
        }
        return previous;
      }
      previous.node.remove();slots.delete(i);
      previous.canvas.width=0;
    }
    const p=items[i],node=element('button',null,'canister');
    node.type='button';node.dataset.can=i;node.setAttribute('aria-label',titleOf(p));
    node.innerHTML='<div class="canShadow"></div><div class="canImage"><img alt="" decoding="async" draggable="false" src="'+esc(thumbOf(p))+'"></div>';
    const slot={node,image:node.lastElementChild,canvas:null,pose:null,x:0};
    slots.set(i,slot);shelves.append(node);
    return slot;
  }
  function renderSlot(i,slot,x,pan,force=false){
    const canvas=slot.canvas;
    if(!canvas||!canDraw()||engine.lost||(!force&&(simple||Math.abs(x)>1.1||transition)))return;
    const side=Math.tanh(1.8*x),yaw=-.21-.305*side+.15*side*side-.09*pan;
    const light=.14*side+.09*pan,dolly=125*Math.abs(side)+72*Math.abs(pan);
    if(!force&&Math.abs(slot.pose-yaw)<.001)return;
    if(engine.drawShelf(i,canvas,yaw,light,dolly))slot.pose=yaw;
  }
  function project(){
    const n=filtered.length,seen=new Set(),pan=Math.tanh(velocity/6);
    const start=n<3?0:Math.round(cursor)-half-1;
    const end=n<3?n-1:Math.round(cursor)+half+1;
    const fade=Math.min(.88,n/2-half);
    glare.style.transform='translate3d('+(-3.5*pan)+'%,0,0)';
    glare.style.opacity=1-.15*Math.abs(pan);
    for(let k=start;k<=end;k++){
      const x=k-cursor,d=Math.abs(x);
      if(n>=3&&d>=half+fade)continue;
      const i=slotIndex(k),slot=getSlot(i),{node,image}=slot;
      slot.x=x;
      seen.add(i);
      const depth=Math.hypot(x,.2)-.2;
      const zoom=1/(1+.366*depth+.017*Math.abs(pan));
      const shift=spacing*(x*(1-.042*ease(d-1))-.019*pan);
      const lift=-11*Math.log1p(depth*1.8);
      node.style.transform='translate3d(calc(-50% + '+shift+'px),'+lift+'px,0) scale('+zoom+')';
      node.style.opacity=n<3?1:1-ease((d-half)/fade);
      node.style.zIndex=d<.5?4:d<1.5?3:d<2.5?2:1;
      if(node.ariaPressed!==String(i===active))node.ariaPressed=String(i===active);
      image.style.opacity=1/(1+.224*depth);
      // On software WebGL and slow devices reuse the real rendered pose and
      // move it in perspective without blocking input on a GPU readback.
      const angle=(simple||!slot.canvas)?-.33*Math.tanh(x)-.09*pan:0;
      image.style.transform='perspective(900px) rotateY('+angle+'rad)';
      renderSlot(i,slot,x,pan);
    }
    for(const [i,slot] of slots)if(!seen.has(i)){
      slot.node.remove();slots.delete(i);
      if(slot.canvas)parked.set(i,slot);
    }
    while(parked.size&&parked.size+slots.size>poseLimit){
      const [id,slot]=parked.entries().next().value;
      parked.delete(id);
      slot.canvas.width=0;
    }
  }
  function tick(now){
    frameId=0;
    if(!canDraw())return;
    const elapsed=lastFrame?now-lastFrame:16.7;
    lastFrame=now;
    if(!simple&&engine&&elapsed>30&&++slowFrames>=4)simple=true;
    const dt=Math.max(.001,Math.min(elapsed,46)*.001);
    const dragging=gesture?.dragging;
    const goal=dragging?gesture.position:target;
    if(reduced.matches){velocity=0;cursor=goal}
    else if(dragging){
      const delta=(goal-cursor)*damping(dt,42);
      cursor+=delta;velocity=delta/dt;
    }else{
      // Exact critically damped spring, with bounded travel after a long frame.
      const omega=18,error=cursor-goal,decay=Math.exp(-omega*dt);
      const slope=velocity+omega*error;
      const delta=(error+slope*dt)*decay-error;
      cursor+=Math.max(-10*dt,Math.min(10*dt,delta));
      velocity=Math.max(-10,Math.min(10,(velocity-omega*slope*dt)*decay));
    }
    const done=Math.abs(cursor-goal)<.001&&Math.abs(velocity)<.02;
    if(done){cursor=goal;velocity=0;lastFrame=0}
    project();
    if(!done)wake();
    else if(!dragging)prepareShelf();
  }
  function wake(){
    if(!frameId&&canDraw())frameId=requestAnimationFrame(tick);
  }
  function prepareShelf(){
    clearTimeout(timer);
    if(!canDraw())return;
    const revision=++epoch;
    const current=()=>revision===epoch&&canDraw()&&!frameId&&!gesture?.dragging;
    const center=active;
    const ids=[...new Set([center,slotIndex(target+1),slotIndex(target-1)])];
    if(graphics.saveData)ids.length=1;
    else for(const [i,slot] of slots){
      // The older ENOC miniatures include a white background. Use the
      // shared housing mesh for these visible bottles as soon as idle.
      if(items[i].label!=null&&!slot.canvas&&!ids.includes(i))ids.push(i);
    }
    async function warm(i){
      const slot=slots.get(i);
      if(!slot||!current())return;
      if(simple&&slot.settled&&engine.ready(i))return;
      try{
        if(!await engine.warmShelf(i)||!current()||slot!==slots.get(i))return;
        if(slot.canvas&&simple&&slot.settled)return;
        const height=Math.min(simple?(navigator.deviceMemory<=2?380:500):760,
          Math.max(300,Math.round(size*Math.min(simple?1.65:2,devicePixelRatio*1.35))));
        const canvas=slot.canvas||Object.assign(document.createElement('canvas'),{height,width:Math.round(height*.88)});
        slot.canvas=canvas;slot.key=engine.assetKey(i);
        renderSlot(i,slot,simple?0:slot.x,0,true);
        if(slot.pose==null){slot.canvas=null;return}
        slot.settled=simple;
        if(!simple)slot.image.style.transform='none';
        if(!canvas.isConnected){
          slot.image.append(canvas);
          slot.image.classList.add('ready');
        }
      }catch{
        if(current()&&i===center)toast('3D yuklanmadi. Qadoq surati ko‘rsatilmoqda.');
      }
    }
    // Never compile a new shader or decode a neighbouring GLB inside tick().
    timer=setTimeout(async()=>{
      if(!current())return;
      if(!engine){
        try{await graphics.bottle();engine=model;simple=touch||engine.economical}
        catch{if(current())toast('3D ochilmadi. Qadoq surati ko‘rsatilmoqda.');return}
      }
      if(!current()||engine.lost)return;
      engine.retainShelf(ids);
      await warm(center);
      if(!current()||ids.length<2)return;
      idle(async()=>{
        for(const i of ids.slice(1)){
          if(!current())return;
          await warm(i);
          await new Promise(requestAnimationFrame);
        }
      });
    },document.body.classList.contains('changingView')?430:engine?65:0);
  }
  function setScene(){
    stopShelf(!visible());
    if(!visible())return;
    featureInfo();measure();
    cursor=target=filtered.indexOf(active);velocity=0;
    project();prepareShelf();
  }
  function productGrid(){
    grid.innerHTML=filtered.map(i=>{
      const p=items[i];
      return '<article class="gridOil"><button data-select="'+i+'" class="gridPhoto"><img loading="lazy" decoding="async" src="'+esc(thumbOf(p))+'" alt="'+esc(titleOf(p))+'"></button>'+
        '<div class="gridCopy"><small>'+brandLine(p)+' · '+esc(p.volume||p.grade||'')+'</small>'+companyLink(p)+
        '<button data-select="'+i+'">'+esc(title(p))+icon('arrow')+'</button>'+pricingBlock(p,true)+
        purchase(p,i)+'</div></article>';
    }).join('');
  }
  function refresh(){
    branding();
    if(!shown)return;
    const normalize=s=>s.toLowerCase().replace(/[^\p{N}\p{L}]/gu,'');
    const term=normalize(query.value);
    filtered=allProducts.filter(i=>{
      const p=items[i],price=p.amounts?.uzs;
      if(term&&!normalize([productBrand(p),titleOf(p),p.sku,p.origin,p.company?.name,p.type,p.motor,...(p.std||[])].join(' ')).includes(term))return false;
      if(filter.min&&(price==null||price<+filter.min)||filter.max&&(price==null||price>+filter.max))return false;
      return ['category','fuel','brand','grade','volume','availability'].every(k=>!filter[k]||readFilter(p,k)===filter[k]);
    });
    if(filter.sort==='name')filtered.sort((a,b)=>titleOf(items[a]).localeCompare(titleOf(items[b])));
    else if(filter.sort){
      const sign=filter.sort==='low'?1:-1;
      filtered.sort((a,b)=>(items[a].amounts?.uzs??Infinity*sign)*sign-(items[b].amounts?.uzs??Infinity*sign)*sign);
    }
    const n=Object.values(filter).filter(Boolean).length;
    $('#filtersBtn b').hidden=!n;$('#filtersBtn b').textContent=n;
    $('#matches').textContent=filtered.length;
    $('#listBtn').setAttribute('aria-pressed',cards);
    $('#rackBtn').setAttribute('aria-pressed',!cards);
    grid.hidden=!cards||!filtered.length;
    $('#showroom').hidden=cards||!filtered.length;
    $('#shopEmpty').hidden=!!filtered.length;
    if(!filtered.length){
      document.title=(company?.name||boot.platform?.name||'EPCO')+' · Motor moylari';
      $('#emptyReset').hidden=!allProducts.length;
      $('#shopEmpty h2').textContent=allProducts.length?'Mahsulot topilmadi':'Hozircha mahsulot qo‘shilmagan';
    }
    if(!filtered.includes(active))active=filtered[0];
    if(cards){stopShelf();productGrid()}else setScene();
  }
  function focus(i,step){
    const n=filtered.length;
    if(!visible()||!filtered.includes(i)||i===active)return;
    let delta=step??(filtered.indexOf(i)-filtered.indexOf(active));
    if(n<3)target=filtered.indexOf(i);
    else{
      if(Math.abs(delta)>n/2)delta-=Math.sign(delta)*n;
      target+=delta;
    }
    active=i;save('epco.choice',String(items[i].id));
    ++epoch;featureInfo();wake();
    // Prioritise the selected GLB after a short dwell. Never start decoding
    // all the products crossed by a fast fling. Drawing waits for the spring.
    clearTimeout(preloadTimer);
    if(engine&&items[i].glb&&!engine.ready(i)&&!graphics.saveData){
      preloadTimer=setTimeout(()=>{
        if(active!==i||!canDraw()||engine.lost)return;
        engine.retainShelf([i]);
        engine.warmShelf(i).catch(()=>{}); // settled path handles errors
      },130);
    }
  }
  function move(step){
    if(filtered.length>1)focus(slotIndex(target+step),step);
  }
  function shelfState(){
    return {view:'shelf',product:items[active]?.id,filter,query:query.value,cards,top:shop.scrollTop};
  }
  function restore(state){
    cards=!!state.cards;filter=state.filter||{};query.value=state.query||'';
    for(const field of filters.elements)if(field.name)field.value=filter[field.name]||'';
    active=allProducts.find(i=>String(items[i].id)===String(state.product))??allProducts[0];
  }
  function fade(toShelf,animate=true){
    // The bright presentation is already laid out behind the dark shop.
    // Reverse from the current opacity if Back arrives in mid-transition.
    const start=transition?Number(getComputedStyle(shop).opacity):Number(!toShelf);
    transition?.cancel();transition=null;
    const finish=()=>{
      shop.hidden=!toShelf;
      document.body.classList.remove('changingView');
      transition=null;
    };
    if(!animate||reduced.matches||!shop.animate){finish();return}
    document.body.classList.add('changingView');
    const key=opacity=>({opacity,transform:'translate3d(0,'+(-16*(1-opacity))+'px,0)'});
    transition=shop.animate([key(start),key(+toShelf)],{duration:400,easing:'cubic-bezier(.35,0,.18,1)'});
    const running=transition;
    running.onfinish=()=>{if(transition===running)finish()};
  }
  function showShelf(state,animate=true){
    ++route;opening=returnToShelf=returning=false;shop.removeAttribute('aria-busy');
    if(inspection.active())inspection.close();
    if(dialog.open)dialog.close();
    if(state)restore(state);
    shown=true;shop.hidden=false;shop.inert=false;journey.inert=true;
    document.body.classList.add('atStore');
    if(animate&&!reduced.matches)document.body.classList.add('changingView');
    document.documentElement.style.overflow='hidden';
    document.title=(company?.name||boot.platform?.name||'EPCO')+' · Motor moylari';
    refresh();
    shop.scrollTop=state?.top||0;
    if(animate){
      const trigger=cards?grid.querySelector('[data-select="'+active+'"]'):feature.querySelector('[data-select]');
      trigger?.focus({preventScroll:true});
    }
    fade(true,animate);
  }
  function open(i){
    if(shown||returning)return;
    if(!snapshot&&history.state?.view==='product'&&history.state.shelf){
      returning=true;history.back();return;
    }
    if(allProducts.includes(i))active=i;
    const state=shelfState();
    showShelf(state);
    if(!snapshot)history.replaceState(state,'',shelfUrl);
  }
  async function enter(i,inspect=false,fromHistory=false){
    if(i==null||!items[i]||opening)return false;
    const ticket=++route;
    opening=true;
    const source=active;
    shop.setAttribute('aria-busy','true');
    try{await graphics.present()}
    catch{
      if(ticket!==route)return false;
      opening=false;index=i;$('#stillProduct').hidden=false;
      if(!shown)showShelf(null,false);
      toast('3D ochilmadi. Internetni tekshirib qaytadan urinib ko‘ring.');
      showDialog(false,document.activeElement);
      return false;
    }finally{if(ticket===route)shop.removeAttribute('aria-busy')}
    if(ticket!==route)return false;
    if(active!==source){opening=false;return false}
    const previous=shown;
    if(filtered.includes(i))active=i;
    save('epco.choice',String(items[i].id));
    if(!snapshot&&!fromHistory&&previous){
      const shelf=shelfState();
      history.replaceState(shelf,'',shelfUrl);
      history.pushState({view:'product',shelf,inspect},'',productUrl(items[i]));
    }
    stopShelf(false);shown=false;shop.inert=true;journey.inert=false;
    document.body.classList.remove('atStore');
    document.documentElement.style.overflow='';
    layout();
    const ready=choose(i);
    $('#home').focus({preventScroll:true});
    if(inspect){
      const loaded=await ready;
      if(ticket!==route)return false;
      if(loaded){returnToShelf=true;inspection.enter()}
      else toast('3D model ochilmadi.');
    }
    if(ticket!==route)return false;
    fade(false,previous);
    opening=false;return true;
  }
  if(!snapshot)addEventListener('popstate',e=>{
    const id=new URLSearchParams(location.search).get('product');
    const i=allProducts.find(i=>String(items[i].id)===id);
    if(id&&i!=null)enter(i,!!e.state?.inspect,true);
    else showShelf(e.state?.view==='shelf'?e.state:null);
  });
  window.addEventListener('enoc:closed',()=>{if(returnToShelf){returnToShelf=false;open(active)}});
  $('#home').onclick=$('#catalog').onclick=()=>open(index);
  $('#leftCan').onclick=()=>move(-1);$('#rightCan').onclick=()=>move(1);
  $('#rackInspect').onclick=()=>enter(active,true);
  $('#filtersBtn').onclick=()=>drawer.showModal();
  $('#emptyReset').onclick=()=>filters.reset();
  filters.onsubmit=e=>{e.preventDefault();filter=Object.fromEntries(new FormData(filters));drawer.close();refresh()};
  filters.onreset=()=>{filter={};query.value='';drawer.close();refresh()};
  for(const [key,label] of [['category','Toifa'],['fuel','Yoqilg‘i'],['brand','Brend'],['grade','SAE'],['volume','Hajm']]){
    const row=element('label',label),select=element('select');select.name=key;select.append(new Option('Barchasi',''));
    for(const v of new Set(allProducts.map(i=>readFilter(items[i],key)).filter(Boolean)))select.append(new Option(v,v));
    row.append(select);$('#filterFields').append(row);
  }
  query.oninput=refresh;
  for(const [id,grid] of [['listBtn',true],['rackBtn',false]]){
    $('#'+id).onclick=()=>{cards=grid;save('epco.grid',cards);refresh()};
  }
  shop.addEventListener('click',async e=>{
    if(suppressClick)return;
    const btn=e.target.closest('button');
    if(!btn)return;
    const d=btn.dataset;
    if(d.focus!=null)focus(+d.focus);
    if(d.can!=null)+d.can===active?enter(active,true):focus(+d.can);
    if(d.select!=null)enter(+d.select);
  });
  shelves.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||filtered.length<2)return;
    gesture={x:e.clientX,y:e.clientY,id:e.pointerId,start:cursor,time:e.timeStamp};
    suppressClick=false;
  };
  shelves.onpointermove=e=>{
    if(gesture?.id!==e.pointerId)return;
    const dx=e.clientX-gesture.x;
    if(!gesture.dragging){
      if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(e.clientY-gesture.y))return;
      if(e.isTrusted)shelves.setPointerCapture(e.pointerId);
      gesture.dragging=suppressClick=true;++epoch;
    }
    const value=gesture.start-Math.tanh(dx/spacing);
    gesture.position=filtered.length===2?clamp(value):value;
    wake();
  };
  shelves.onpointerup=shelves.onpointercancel=shelves.onlostpointercapture=e=>{
    if(gesture?.id!==e.pointerId)return;
    // Touch implicitly captures the button first. Its capture is lost when
    // the horizontal drag transfers to the rack, before the actual release.
    if(e.type==='lostpointercapture'&&e.target!==shelves)return;
    const dx=e.clientX-gesture.x;
    const flick=Math.abs(dx)/Math.max(1,e.timeStamp-gesture.time)>.46;
    const shift=gesture.dragging&&e.type==='pointerup'&&Math.abs(dx)>(flick?14:Math.min(42,.2*spacing));
    gesture=null;
    if(shift)move(dx<0?1:-1);
    wake();setTimeout(()=>suppressClick=false,80);
  };
  // Vertical scrolling belongs to the store, even over empty shelf space.
  shop.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  rack.addEventListener('wheel',e=>{
    if(!visible()||filtered.length<2||e.ctrlKey||e.metaKey)return;
    const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY);
    // Let the page scroll on short phones where the price is below the fold.
    if(!horizontal&&shop.scrollHeight>shop.clientHeight+2)return;
    const delta=(horizontal?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?rack.clientWidth:1);
    if(!delta)return;
    e.preventDefault();
    const now=performance.now();
    if(now-lastDelta>180||Math.sign(wheelDelta)!==Math.sign(delta))wheelDelta=0;
    lastDelta=now;wheelDelta+=delta;
    if(Math.abs(wheelDelta)>=46&&now-lastWheel>115){
      move(Math.sign(delta));wheelDelta=0;lastWheel=now;
    }
  },{passive:false});
  addEventListener('keydown',e=>{
    if(!shown||cards||document.querySelector('dialog[open]')||e.target.matches('input,textarea,select')||e.metaKey||e.ctrlKey)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
  });
  function resume(){
    if(!canDraw()){stopShelf();return}
    measure();project();wake();
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      if(inView===entry.isIntersecting)return;
      inView=entry.isIntersecting;
      if(visible())resume();
    },{root:shop}).observe(rack);
  }
  document.addEventListener('visibilitychange',()=>{if(visible())resume()});
  addEventListener('enoc:gl-restored',()=>{if(canDraw())resume()});
  new ResizeObserver(()=>{if(canDraw()){measure();project()}}).observe(rack);
  if(params.has('product')&&active!=null)enter(active,!!history.state?.inspect,true);
  else showShelf(history.state?.view==='shelf'?history.state:null,false);
  return {open,refresh,enter,products:allProducts};
})();
