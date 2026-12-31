// Both the scroll sequence and the manual viewer share the same model and lid.
const inspection=(()=>{
  const get=id=>document.getElementById(id);
  const view=get('viewer'), lid=get('lid'), cap=get('lidHit'), inside=get('lookIn');
  let enabled=false,open=false,looking=false,lift=0,rotation=0,lean=0,bank=0,drag;
  let target=0,targetLean=0,spinStart=0,spinFrom=0,previous=0,slosh=0,speed=0,surge=0;
  let twist=null,zoom=0,tear=0,tearing=false;
  const seal=get('sealHit');
  const sealed=()=>tear<1;
  function unseal(){
    if(!open||tearing||!sealed())return;
    stopSpin();drag=twist=null;targetLean=.86;
    target=Math.round(rotation/(Math.PI*2))*Math.PI*2-.14;
    tearing=true;update();invalidate();
  }
  seal.onclick=unseal;
  function enter(){
    cap.hidden=false;seal.hidden=true;tear=0;tearing=false;
    if(enabled||index<0)return;
    enabled=true;open=looking=false;lift=slosh=speed=surge=bank=0;previous=0;
    lean=targetLean=.095;rotation=target=-.34;spinStart=0;
    zoom=0;twist=null;
    get('journey').classList.add('inspect');
    view.hidden=false;document.documentElement.style.overflow='hidden';
    view.querySelector('h2').textContent=titleOf(items[index]);
    update();layout();get('exitView').focus({preventScroll:true});
    if(!reduced.matches)spin();
  }
  function close(){
    enabled=false;drag=null;spinStart=0;
    view.hidden=true;get('journey').classList.remove('inspect');
    document.documentElement.style.overflow='';
    layout();get('turn').focus({preventScroll:true});invalidate();window.dispatchEvent(new Event('enoc:closed'));
  }
  function update(){
    lid.textContent=open?'Qopqoqni yopish':'Qopqoqni ochish';
    lid.setAttribute('aria-pressed',open);inside.hidden=!open;
    cap.setAttribute('aria-label',lid.textContent);
    lid.disabled=inside.disabled=cap.disabled=get('spin').disabled=tearing;
    seal.hidden=!open||tearing||!sealed();
    if(open&&sealed()){
      inside.textContent=tearing?'Ochilmoqda…':'Folgani ochish';
      get('hint').textContent=tearing?'Qopqoq folgani teshmoqda…':'Folga ustiga bosing yoki «Folgani ochish»ni tanlang';
      return;
    }
    inside.textContent=looking?'Orqaga':'Ichini ko‘rish';
    get('hint').textContent=open?'Moy harakatini ko‘rish uchun kanistrni burang':'Aylantirish uchun suring yoki qopqoqni bosing';
  }
  function stopSpin(){spinStart=0;target=rotation}
  function toggle(){
    stopSpin();open=!open;looking=false;
    targetLean=open?(sealed()?.76:.38):.09;
    target=Math.round(rotation/(Math.PI*2))*Math.PI*2-.26;
    speed+=open?120:-110;update();invalidate();
  }
  function spin(){
    spinFrom=rotation;spinStart=performance.now();looking=false;
    targetLean=open?.24:.09;update();invalidate();
  }
  get('exitView').onclick=close;
  lid.onclick=toggle;
  cap.onclick=e=>{if(!e.detail)toggle()};
  cap.onpointerdown=e=>{
    stopSpin();cap.setPointerCapture(e.pointerId);
    twist={x:e.clientX,y:e.clientY,initial:lift,direction:open?-1:1,moved:0};
  };
  cap.onpointermove=e=>{
    if(!twist)return;
    twist.moved=Math.max(twist.moved,Math.hypot(e.clientX-twist.x,e.clientY-twist.y));
    lift=clamp(twist.initial+twist.direction*twist.moved/Math.min(180,w*.32));
    invalidate();
  };
  cap.onpointerup=()=>{
    if(!twist)return;
    twist=null;toggle();
  };
  cap.onpointercancel=()=>{twist=null;invalidate()};
  get('spin').onclick=spin;
  inside.onclick=()=>{
    if(sealed())return unseal();
    stopSpin();looking=!looking;
    targetLean=looking?1.36:.32;
    target=Math.round(rotation/(Math.PI*2))*Math.PI*2-.19;
    update();invalidate();
  };
  view.onpointerdown=e=>{
    if(tearing||e.target.closest('button'))return;
    stopSpin();view.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,rotation,lean};
  };
  view.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const prev=target,priorLean=targetLean;
    target=drag.rotation+dx*(mobile?.0062:.007);
    targetLean=Math.min(1.47,Math.max(-1.15,drag.lean+dy*(mobile?.004:.005)));
    speed+=Math.min(140,Math.max(-140,(target-prev)*494));
    surge=Math.max(-78,Math.min(78,surge+(targetLean-priorLean)*112));
    if(looking){looking=false;update()}
    invalidate();
  };
  view.onlostpointercapture=()=>drag=null;
  view.onkeydown=e=>{
    if(tearing||!e.key.startsWith('Arrow'))return;
    e.preventDefault();spinStart=0;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')target+=(e.key==='ArrowLeft'?-.23:.23);
    else targetLean=Math.max(-1.1,Math.min(1.4,targetLean+(e.key==='ArrowDown'?.14:-.14)));
    invalidate();
  };
  function paint(now){
    const dt=Math.min(.05,(now-previous)/1000||.016);previous=now;
    const blend=1-Math.exp(-dt*10);
    if(spinStart){
      const t=(now-spinStart)/3200;
      target=spinFrom+ease(t)*Math.PI*2;
      if(t>=1)spinStart=0;
    }
    const dx=target-rotation,dy=targetLean-lean;
    rotation+=dx*blend;lean+=dy*blend;
    if(!twist)lift=clamp(lift+(open?1:-1)*dt*(reduced.matches?10:.75));
    const level=ease(lift);
    if(tearing&&lift===1){
      tear=reduced.matches?1:clamp(tear+dt/2.05);
      if(tear===1){tearing=false;looking=true;targetLean=1.36;update()}
    }
    const pierce=ease((tear-.08)/.22)*(1-ease((tear-.31)/.2));
    const peel=ease((tear-.34)/.65);
    // Viscous damping. The wave lags a direction change and settles after release.
    const damping=3.3+Math.min(5,(numberOf(items[index].values[1])||65)/30);
    speed+=(Math.max(-2,Math.min(2,dx))*690-58*slosh-speed*damping)*dt;
    slosh=Math.min(97,Math.max(-97,slosh+speed*dt));
    surge+=(Math.min(95,Math.max(-95,dy*131))-surge)*dt*5.6;
    bank+=(Math.max(-.155,Math.min(.155,-dx*.3))-bank)*blend;
    const zoomGoal=looking?1:tearing?.33*ease(tear/.25):0;
    zoom+=(zoomGoal-zoom)*(1-Math.exp(-dt*5.8));
    const size=Math.min(w*(mobile?1.006:.741),h*(mobile?.615:.696))*(1-.09*level)*(1+zoom*(mobile?1.36:1.53));
    const centerY=h*(mobile?.49:.46)+level*size*.047;
    const lip=model.render(index,w*.5-zoom*size*model.spout()/1213,centerY+zoom*size*.125,size,lean,rotation,bank,level,0,
      {inspect:true,pierce,peel,reveal:ease((level-.27)/.66)*peel,wave:slosh,surge,clock:reduced.matches?0:now*.0018});
    if(lip){
      seal.hidden=level<.75||!open||tearing||!sealed();
      if(!seal.hidden){
        const d=Math.max(42,lip.mouth.scale*lip.opening*210);
        Object.assign(seal.style,{left:lip.mouth.x+'px',top:lip.mouth.y+'px',width:d+'px',height:Math.max(40,d*Math.abs(Math.sin(lean)))+'px'});
      }
      cap.hidden=zoom>.4||tearing;
      const diameter=Math.max(46,lip.head.scale*298);
      Object.assign(cap.style,{left:lip.head.x+'px',top:lip.head.y+'px',width:diameter+'px',height:diameter*.74+'px'});
    }
    Object.assign(get('shadow').style,{top:(centerY+size*.532)+'px',left:'50%',width:size*.82+'px',opacity:1-Math.min(.86,Math.abs(lean)*.6)});
    dirty=false;
    return tearing||spinStart||Math.abs(zoomGoal-zoom)>.0004||Math.abs(dx)+Math.abs(dy)>.0004||Math.abs(slosh)+Math.abs(speed)>.02||lift!==Number(open)||(open&&!reduced.matches);
  }
  return {enter,close,paint,active:()=>enabled};
})();

// Avoid platform fling acceleration. Apply a limited, short momentum tail.
(()=>{
  let pointer=null,last,velocity=0,tail=0,desired=0,origin;
  function stop(){cancelAnimationFrame(tail);tail=0;pointer=null}
  addEventListener('touchstart',e=>{
    stop();
    if(inspection.active()||dialog.open||e.touches.length!==1||e.target.closest('#strip,dialog,#notes,button'))return;
    const p=e.touches[0];pointer=p.identifier;origin=[p.clientX,p.clientY];
    last=[p.clientY,performance.now()];velocity=0;desired=scrollY;
  },{passive:true});
  addEventListener('touchmove',e=>{
    if(pointer===null||e.touches.length!==1)return;
    const p=e.touches[0];if(p.identifier!==pointer)return;
    if(Math.abs(p.clientX-origin[0])>1.3*Math.abs(p.clientY-origin[1])){last=[p.clientY,performance.now()];return}
    if(e.cancelable)e.preventDefault();
    const now=performance.now(),delta=(last[0]-p.clientY)*(mobile?.97:.85);
    velocity=.5*velocity+.5*Math.min(25,Math.max(-25,delta*16/Math.max(8,now-last[1])));
    last=[p.clientY,now];
    if(Math.abs(desired-scrollY)>1000)desired=scrollY;
    desired+=delta;scrollTo(0,desired);
  },{passive:false});
  addEventListener('touchend',()=>{
    if(pointer===null)return;
    pointer=null;if(reduced.matches||performance.now()-last[1]>75)return;
    function glide(){
      if(Math.abs(velocity)<.8||inspection.active()||dialog.open)return;
      scrollBy(0,velocity);velocity*=.82;tail=requestAnimationFrame(glide);
    }
    glide();
  },{passive:true});
  addEventListener('touchcancel',stop);
  addEventListener('wheel',stop,{passive:true});
})();
