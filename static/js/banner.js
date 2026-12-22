// Compose a clean advertisement locally from the selected bottle and approved text.
(()=>{
  const sizes=[
    ['Keng ekran',1920,1080],['Kvadrat',1080,1080],['Portret',1080,1350],
    ['Hikoya',1080,1920],['Sayt banneri',1200,628],['4K',3840,2160],['Saytdagi ko‘rinish',1917,735]
  ];
  const trigger=$('#banner');
  if(!trigger)return;
  trigger.onclick=async()=>{
    const i=index,p=items[i];
    if(!p)return;
    const content=$('#content'),panel=element('div',null,'poster');
    const select=element('select'),canvas=element('canvas'),save=element('button','PNG yuklash ↓','primary');
    const price=element('input'),label=element('label','Narxni ko‘rsatish');
    price.type='checkbox';price.checked=true;label.prepend(price);label.hidden=!pricing(p);
    select.setAttribute('aria-label','Banner o‘lchami');
    sizes.forEach(([name,w,h],j)=>select.add(new Option(name+' · '+w+' × '+h,j)));
    select.selectedIndex=sizes.length-1;
    panel.append(select,canvas,label,save);content.replaceChildren(panel);
    $('#dialogTitle').textContent='Reklama banneri';readers.open(null,trigger);
    save.disabled=true;

    let bottle;
    try{
      await document.fonts.ready;
      await $('#epco img').decode().catch(()=>{});

      if(!dialog.open||index!==i)return;
      bottle=model.packshot(i,-.37+yaw);
      if(!bottle){bottle=thumb(p);await bottle.decode()}
    }catch{bottle=thumb(p);await bottle.decode()}
    const green='#007c78',ink='#112f36',muted='#506870';
    const facts=all('#facts>div').filter(row=>!row.hidden).map(row=>({
      paths:Array.from(row.querySelectorAll('path'),a=>new Path2D(a.getAttribute('d'))),
      label:row.querySelector('section').firstChild.textContent,
      value:row.querySelector('b').textContent
    }));
    function draw(){
      const [,width,height]=sizes[select.selectedIndex];
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d'),wide=width/height>1.45;
      // The reference is the store's central product view, without any navigation.
      const W=wide?1920:1080,H=height*W/width;
      ctx.scale(width/W,width/W);
      const bg=ctx.createLinearGradient(0,0,W,H*.74);
      bg.addColorStop(0,'#f6fbfb');bg.addColorStop(.67,'#dceff1');bg.addColorStop(1,'#ebf7f6');
      ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
      ctx.save();ctx.translate(W*.52,H*.4);ctx.scale(W,H);
      const glow=ctx.createRadialGradient(0,0,0,0,0,.55);
      glow.addColorStop(0,'white');glow.addColorStop(1,'#ffffff00');
      ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();

      const x=wide?1066:765,y=wide?H*.46:H*.455;
      const size=wide?Math.min(H*.794,820):Math.min(H*.545,733);
      const water=element('canvas'),air=element('canvas');
      createWaves(W,H,false,water,air)(0,0,x,y,size);
      ctx.drawImage(water,0,-H*.02,W,H*1.12);ctx.drawImage(air,0,0,W,H);
      ctx.save();ctx.translate(x,y+size*.53);ctx.scale(1,.15);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,size*.38);
      shadow.addColorStop(0,'#16434d45');shadow.addColorStop(1,'#16434d00');
      ctx.fillStyle=shadow;ctx.fillRect(-size,-size,2*size,2*size);ctx.restore();
      const ratio=bottle.width/bottle.height;
      const side=bottle.naturalHeight?size*1.06:size*1400/1150;
      ctx.drawImage(bottle,x-ratio*side/2,y-side/2,side*ratio,side);

      const left=wide?134:55,max=wide?605:435;
      function line(value,x,y,size,weight,color,limit=max,font='Manrope',spacing=0){
        if(!value)return 0;
        ctx.save();ctx.letterSpacing=spacing+'px';
        ctx.font=weight+' '+size+'px '+font;
        const k=Math.min(1,limit/ctx.measureText(value).width);
        ctx.font=weight+' '+size*k+'px '+font;
        ctx.fillStyle=color;ctx.fillText(value,x,y,limit);
        const w=Math.min(limit,ctx.measureText(value).width);ctx.restore();return w;
      }
      function stroke(x,y,w,color,thickness=1){
        ctx.fillStyle=color;ctx.fillRect(x,y,w,thickness);
      }
      const offer=price.checked&&pricing(p);
      const title=$('#name').textContent,family=$('#family').textContent.toUpperCase();
      const lines=[];
      ctx.font='500 21px Manrope';
      for(const word of (p.use||'').trim().split(/\s+/)){
        if(!word)continue;
        const text=lines.length?lines.at(-1)+' '+word:word;
        if(!lines.length||ctx.measureText(text).width>(wide?483:max))lines.push(word);
        else lines[lines.length-1]=text;
      }
      const limit=wide?3:5;
      if(lines.length>limit){lines.length=limit;lines[limit-1]+='…'}
      const titleSize=wide?106:78;
      let top=0;
      function copy(paint){
        if(family){
          if(paint){
            stroke(left,top+10,38,green,2);
            line(family,left+52,top+16,18,500,green,max-52,'Plex',2.7);
          }
          top+=wide?64:58;
        }
        if(paint)line(title,left,top+titleSize*.76,titleSize,800,ink,max,'Manrope',-2.5);
        top+=titleSize*1.09;
        if(p.grade){
          if(paint)line(p.grade,left,top+titleSize*.76,titleSize,700,green,max,'Manrope',-3.5);
          top+=titleSize*1.09;
        }
        if(lines.length){
          top+=13;
          for(const text of lines){if(paint)line(text,left,top+22,21,500,muted);top+=35}
        }
        if(offer){
          top+=18;
          if(offer.percent){
            if(paint){
              const w=line(offer.old,left,top+28,30,600,muted,max-99);
              stroke(left,top+16,w,'#d82c40',1.5);
              const badge='−'+offer.percent+'%';
              ctx.font='800 18px Manrope';
              const bw=ctx.measureText(badge).width+22;
              ctx.beginPath();ctx.roundRect(left+w+10,top+5,bw,30,16);ctx.fillStyle='#ffedf0';ctx.fill();
              line(badge,left+w+21,top+27,18,800,'#c3203e');
            }
            top+=44;
          }
          if(paint)line(offer.now,left,top+28,30,800,green);
          top+=44;
          if(offer.other){if(paint)line('· '+offer.other,left,top+28,22,600,muted);top+=36}
        }
        top+=27;
        if(paint){
          ctx.fillStyle=green;ctx.beginPath();ctx.roundRect(left,top,256,61,31);ctx.fill();
          line('Texnik ma’lumotlar',left+25,top+37,18,700,'white',171);
          ctx.save();ctx.translate(left+212,top+21);ctx.scale(.84,.84);
          ctx.strokeStyle='white';ctx.lineWidth=1.7;
          ctx.stroke(new Path2D($('#spec path').getAttribute('d')));ctx.restore();
        }
        top+=61;
      }
      copy(false);
      const room=wide?H:H-215;
      top=Math.max(15,room*.48-top/2);copy(true);
      for(const [j,f] of facts.entries()){
        const fx=wide?1525:(W-320*facts.length)/2+j*320;
        const fy=wide?H*.48+(j-(facts.length-1)/2)*119:H-126;
        if(wide&&j)stroke(fx,fy-59,295,'#134a502b');
        if(!wide)stroke(fx,fy-67,300,'#134a502b');
        ctx.save();ctx.translate(fx,fy-21);ctx.scale(42/32,42/32);
        ctx.strokeStyle=green;ctx.lineWidth=1.7;ctx.lineJoin=ctx.lineCap='round';
        for(const path of f.paths)ctx.stroke(path);ctx.restore();
        line(f.label,fx+66,fy-11,16,500,muted,231);
        line(f.value,fx+66,fy+21,22,700,ink,231);
      }
      const epco=$('#epco img');
      if(epco.naturalWidth){
        const x=wide?1680:947,y=wide?H-65:H-41,r=wide?41:29;
        ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
        ctx.drawImage(epco,x-r,y-r,2*r,2*r);ctx.restore();
        line('LLC',x+r+12,y+9,wide?32:25,800,ink,90);
      }
      save.disabled=false;
    }
    select.onchange=price.onchange=draw;draw();
    save.onclick=()=>{
      save.disabled=true;
      canvas.toBlob(blob=>{
        save.disabled=false;
        if(!blob){save.textContent='Qayta urining';return}
        const link=document.createElement('a');link.href=URL.createObjectURL(blob);
        link.download=(p.brand+'-'+p.name+'-'+canvas.width+'x'+canvas.height+'.png').replace(/[^A-Za-z0-9._-]/g,'-');
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      },'image/png');
    };
  };
})();
