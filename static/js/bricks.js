// AI maps printed regions to an annotated atlas. Card positions are relative
// to the stage, separately for each product and viewport orientation.
const labelBricks=(()=>{
  const canvas=document.querySelector('#bricks'),ctx=canvas.getContext('2d');
  const notes=document.querySelector('#notes'),reset=document.querySelector('#resetNotes');
  const icons={
    brand:'M12 2C9 7 5 10 5 15a7 7 0 1 0 14 0C19 10 15 7 12 2Z M9 15q0 3 3 3',
    api:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6L12 2 M8 12l3 3 5-6',
    grade:'M3 17a10 10 0 1 1 18 0 M12 15l5-7 M5 19h14 M12 7v1 M6 10l1 1',
    name:'M3 3h9l10 10-9 9L3 12Z M8 8h.1',
    engine:'M5 8h4l2-2h6l2 4h2v9h-9l-3-3H5Z M2 9v7 M2 12h3 M10 3h6',
    certification:'M5 9a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M8 15l-1 7 5-3 5 3-1-7 M9 9l2 2 4-4',
    volume:'M7 3h6v4l5 4v10H5V8l2-1Z M7 6h6 M14 14h4 M14 17h4',
    base:'M12 3 2 8l10 5 10-5Z M2 12l10 5 10-5 M2 16l10 5 10-5',
    economy:'M4 21V3h10v18 M2 21h14 M6 6h6v4H6Z M14 12q4 0 4 4v1a2 2 0 0 0 4 0V9l-4-4',
    car:'M3 17v-6l3-6h12l3 6v6Z M3 11h18 M6 14h2m8 0h2 M5 17v2m14-2v2',
    origin:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M3 12h18M12 3q-8 9 0 18 8-9 0-18'
  };
  let activeKey='',blocks=[],drag=null,lastW=0,lastH=0,itemsKey='',current=[],lastAtlas;
  const constrain=(x,a,b)=>Math.max(a,Math.min(b,x));
  const positions=p=>p.cards??labelMaps[p.label]??[];
  const count=p=>Math.max(1,Math.ceil(positions(p).length/3));
  const boundary=(p,i)=>i===0?.096:count(p)===1?.377:.186+(i-1)*.191/(count(p)-1);
  function page(p,t){
    let i=0;
    while(i<count(p)-1&&t>=boundary(p,i+1))i++;
    return i;
  }
  const next=(p,t)=>{
    const i=(page(p,t)+1)%count(p);
    return .42*boundary(p,i)+.58*boundary(p,i+1);
  };
  const titles={brand:'Brend',logo:'Logotip',family:'Seriya',name:'Mahsulot',grade:'SAE klassi',api:'Standart',engine:'Dvigatel',ilsac:'Tasnif',acea:'Tasnif',volume:'Hajm',base:'Moy turi',certification:'Sertifikat',origin:'Kelib chiqishi',economy:'Tejamkorlik',protection:'Himoya',car:'Avtomobil'};
  function details(p,atlas){
    const a=positions(p).slice();
    const priority=k=>({brand:0,api:1,grade:2})[k]??3;
    a.sort((x,y)=>priority(x.kind)-priority(y.kind));
    if(a.some(c=>/^lubrent$/i.test(c.text)))a.sort((x,y)=>Number(/^lubrent$/i.test(y.text))-Number(/^lubrent$/i.test(x.text)));
    return a.map(c=>{
      let [t,l,b,r]=c.box;const k=c.kind;
      // Two legacy EPSENT maps locate the short text below the symbol.
      if(!c.manual&&p.glb&&/^epsent$/i.test(c.text)&&b-t<75&&l>380&&r<580&&b>405&&b<445){
        t=Math.max(0,b-174);l+=6;r-=6;
      }
      const valid=c.icon&&/^[Mm][MmLlHhVvCcQqSsTtZzAa0-9.,+ -]{4,950}$/.test(c.icon);
      return {identifier:k,value:c.text,description:c.note||titles[k]||'Xususiyat',icon:valid?c.icon:icons[k]||icons.certification,
        filled:!!valid,xy:[(l+r)/2,(t+b)/2],anchor:true,brand:k==='brand',box:[t,l,b,r],
        sample:atlas&&(c.manual||!valid&&((r-l)>20&&(b-t)>10))?atlas:null};
    });
  }
  function cropIcon(info){
    const [t,l,b,r]=info.box,img=info.sample;
    const w=img.width,h=img.height;
    const dx=Math.max(5,(r-l)*.04),dy=Math.max(4,(b-t)*.08);
    const x=Math.max(0,l-dx),y=Math.max(0,t-dy);
    const width=(Math.min(1000,r+dx)-x)*w/1000,height=(Math.min(1000,b+dy)-y)*h/1000;
    const tile=document.createElement('canvas');tile.width=192;tile.height=192;
    const g=tile.getContext('2d'),scale=Math.min(184/width,184/height),sw=width*scale,sh=height*scale;
    g.drawImage(img,x*w/1000,y*h/1000,width,height,(192-sw)/2,(192-sh)/2,sw,sh);
    return tile;
  }
  function makeNote(info){
    const b=document.createElement('button');b.type='button';b.className='annotation';
    const tipLabel=info.description+' '+info.value+' · Izohni ochish';
    b.title='Izoh uchun bosing, joyini o‘zgartirish uchun suring';
    b.setAttribute('aria-label',tipLabel);b.setAttribute('aria-haspopup','dialog');
    const pin=document.createElement('button');
    pin.className='pointHit';pin.type='button';pin.setAttribute('aria-label',tipLabel);
    pin.setAttribute('aria-haspopup','dialog');pin.tabIndex=-1;pin.title=tipLabel;
    pin.onclick=()=>showPoint(info,pin);
    notes.append(pin);b.pin=pin;
    let moved=false;
    b.onclick=e=>{if(!moved||e.detail===0)showPoint(info,b)};
    const badge=document.createElement('i'),copy=document.createElement('span');
    if(info.brand&&/enoc/i.test(info.value))badge.classList.add('mark');
    else if(info.sample){badge.classList.add('sample');badge.append(cropIcon(info))}
    else{
      const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
      svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',info.icon);
      if(info.filled){path.setAttribute("fill","currentColor");path.setAttribute("stroke","none");path.setAttribute("fill-rule","evenodd")}
      svg.append(path);badge.append(svg);
    }
    const title=document.createElement('b'),sub=document.createElement('small');
    title.textContent=info.value;sub.textContent=info.description;copy.append(title,sub);
    const dots=document.createElement('em');dots.setAttribute('aria-hidden','true');
    b.append(badge,copy,dots);notes.append(b);
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      moved=false;
      e.stopPropagation();e.preventDefault();b.setPointerCapture(e.pointerId);
      const box=b.getBoundingClientRect();
      drag={id:info.identifier,key:activeKey,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,dx:box.x+box.width/2-e.clientX,dy:box.y+box.height/2-e.clientY};
      b.classList.add('held');
    };
    b.onpointermove=e=>{
      if(drag?.id!==info.identifier||!b.hasPointerCapture(e.pointerId))return;
      if(!moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6)return;
      moved=true;drag.x=e.clientX;drag.y=e.clientY;invalidate();
    };
    b.onlostpointercapture=()=>{
      b.classList.remove('held');
      if(drag&&drag.key===activeKey&&drag.id===info.identifier){
        if(moved){
          const [x,y]=dragLocation(b);
          shared.move(activeKey,{...shared.positions(activeKey),[info.identifier]:[x/lastW,y/lastH]});
        }
        drag=null;invalidate();
      }
    };
    b.onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();e.stopPropagation();
      const dx=e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0;
      const dy=e.key==='ArrowUp'?-12:e.key==='ArrowDown'?12:0;
      shared.move(activeKey,{...shared.positions(activeKey),[info.identifier]:[clamp((parseFloat(b.style.left)+dx)/lastW),clamp((parseFloat(b.style.top)+dy)/lastH)]});invalidate();
    };
    return b;
  }
  function dragLocation(b){
    const r=notes.getBoundingClientRect(),x=b.offsetWidth/2+4,y=b.offsetHeight/2+4;
    return [constrain(drag.x-r.left+drag.dx,x,lastW-x),constrain(drag.y-r.top+drag.dy,y,lastH-y)];
  }
  reset.onclick=()=>{shared.move(activeKey,{});invalidate()};
  function draw(lip,p,w,h,phone,t){
    const group=page(p,t),pages=count(p);
    const nextText='Yorliq '+(group+1)+'/'+pages+' ↻';
    const button=document.querySelector('#patches');
    button.hidden=pages<=1;
    if(button.textContent!==nextText)button.textContent=nextText;
    if(!positions(p).length||t<.095||t>.377||!lip){
      if(blocks.length){ctx.clearRect(0,0,lastW,lastH);notes.replaceChildren();blocks=[];drag=null}
      return;
    }
    if(w!==lastW||h!==lastH){
      const ratio=Math.min(devicePixelRatio,1.5);
      canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);lastW=w;lastH=h;
    }
    ctx.clearRect(0,0,w,h);
    activeKey=p.id+'-'+(phone?'phone':'wide');
    const saved=shared.positions(activeKey);reset.hidden=!Object.keys(saved).length;
    const key=activeKey+'-'+group;
    if(itemsKey!==key||!blocks.length||lastAtlas!==lip.atlas){
      itemsKey=key;drag=null;notes.replaceChildren();
      lastAtlas=lip.atlas;current=details(p,lastAtlas).slice(group*3,group*3+3);blocks=current.map(makeNote);
      notes.style.setProperty('--accent',p.color);
    }
    const rect=blocks[0],bw=rect.offsetWidth,bh=rect.offsetHeight;
    const space=phone?Math.min(h*.128,bh+17):Math.min(h*.18,bh+21);
    const start=boundary(p,group),end=boundary(p,group+1),step=end-start;
    const placed=[];
    blocks.forEach((b,i)=>{
      const info=current[i],point=lip.project(info.xy[0]*.792,info.xy[1]*1.12);
      const f=ease((t-start-.035*step*i)/Math.min(.026,step*.3))*(1-ease((t-end+step*.14)/(step*.14)));
      const held=drag?.id===info.identifier;
      const defaultX=phone?w*.748:w*.84+(i===1?14:0);
      const defaultY=(phone?.725:.485)*h+(i-1)*space;
      const pos=saved[info.identifier];
      let [x,y]=held?dragLocation(b):[constrain(pos?pos[0]*w:defaultX,bw/2+4,w-bw/2-4),constrain(pos?pos[1]*h:defaultY,bh/2+5,h-bh/2-5)];
      if(!held){
        const clear=ny=>placed.every(([px,py])=>Math.abs(x-px)>bw+5||Math.abs(ny-py)>bh+5);
        if(!clear(y)){
          const options=placed.flatMap(([,py])=>[py+bh+10,py-bh-10]).filter(n=>n>bh/2&&n<h-bh/2&&clear(n));
          y=options.sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0]??defaultY;
        }
      }
      placed.push([x,y]);
      const progress=held?1:f;
      const xx=mix(point.x,x,progress),yy=mix(point.y,y,progress)-Math.sin(progress*Math.PI)*h*.077;
      Object.assign(b.style,{left:xx+'px',top:yy+'px',opacity:Math.min(1,progress*2.1),
        transform:'translate(-50%,-50%) rotate('+(1-progress)*(i%2?-14:15)+'deg) scale('+(.23+.77*progress)+')',pointerEvents:progress>.76?'auto':'none'});
      b.tabIndex=progress>.76?0:-1;
      b.pin.hidden=progress<=.76;
      b.pin.style.transform='translate(-50%,-50%) translate('+point.x+'px,'+point.y+'px)';
      if(info.anchor&&progress>.01){
        ctx.save();ctx.globalAlpha=.85*progress;
        ctx.strokeStyle='#df423b';ctx.lineWidth=phone?1.15:1.55;ctx.lineJoin='round';
        const elbow=xx+Math.sign(point.x-xx)*(bw/2+Math.min(w*.02,22))*progress;
        ctx.beginPath();ctx.moveTo(point.x,point.y);ctx.lineTo(elbow,yy);ctx.lineTo(xx,yy);ctx.stroke();
        ctx.beginPath();ctx.arc(point.x,point.y,phone?2.3:3.3,0,Math.PI*2);ctx.fillStyle='#e74034';ctx.fill();ctx.restore();
      }
    });
  }
  return {draw,next};
})();
