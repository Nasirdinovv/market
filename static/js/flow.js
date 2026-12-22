// Illustrative liquid. Viscosity controls the strand radius, stretch and speed.
const oilStream=(()=>{
  const canvas=document.querySelector('#flow'), c=canvas.getContext('2d');
  let w,h,ratio;
  const {PI,max,min,sin,cos,sqrt,pow,exp}=Math;
  function resize(width,height){
    w=width;h=height;ratio=min(1.5,devicePixelRatio);
    canvas.width=w*ratio;canvas.height=h*ratio;c.scale(ratio,ratio);
  }
  function ellipse(x,y,a,b,color,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,PI*2);c.fillStyle=color;c.fill();
  }
  function tint(oil,v){
    const hex=parseInt(oil.slice(1),16);
    const rgb=[hex>>16,hex>>8&255,hex&255];
    return 'rgb('+rgb.map(ch=>Math.round(v<0?ch*(1+v):ch+(255-ch)*v)).join(',')+')';
  }
  let cachedDrop, lastOil;
  // Surface of revolution. The radius follows a pendant drop profile. Trace
  // reflected studio lights and transmitted light through its varying thickness.
  function renderDrop(oil){
    const dst=document.createElement('canvas');
    dst.width=344;dst.height=490;
    const g=dst.getContext('2d'),pixels=g.createImageData(344,490);
    const color=parseInt(oil.slice(1),16),channels=[color>>16,(color>>8)&255,color&255];
    const absorption=channels.map(a=>-Math.log(max(.012,a/255)));
    const radius=y=>y<.35?sin(PI*.5*pow(max(0,(y+1.418)/1.768),1.53)):sqrt(max(0,1-((y-.35)/1.064)**2));
    const bell=x=>exp(-x*x);
    for(let row=0;row<490;row++){
      const y=(row-245)/170,r=radius(y),dr=(radius(y+.001)-radius(y-.001))*500;
      if(!r)continue;
      const length=sqrt(1+dr*dr),ny=-dr/length;
      for(let col=0;col<344;col++){
        const x=(col-172)/170;
        if(Math.abs(x)>=r)continue;
        const z=sqrt(r*r-x*x),nx=x/r/length,nz=z/r/length;
        const rx=2*nz*nx,ry=2*nz*ny,rz=2*nz*nz-1;
        const fresnel=.035+.965*pow(1-nz,5);
        const eta=.684,transmit=sqrt(1-eta*eta*(1-nz*nz));
        const tx=nx*(eta*nz-transmit),ty=ny*(eta*nz-transmit);
        const bend=ty*1.8+.21*tx;
        const path=.36+1.08*z*transmit+.21*ny;
        const horizon=.44+.58/(1+exp(14*(bend-.23)));
        const focus=bell((ny-.46+.31*nx*nx)*3.9);
        const sun=bell((x+.19)*3.2)*bell((y-.78)*4.7);
        const flash=bell((nz-.29)*25)*(.14+.67*max(0,ny+.4));
        const shade=1-.79*bell((nz-.405)*10)-.24*bell((nz-.71)*15);
        const light=horizon*shade*(.87+focus*.91+sun*1.3)+flash;
        const box=bell((rx+.84+.21*ry)*10)*max(0,rz+.4)*(.97-.4*ry);
        const strip=bell((rx-.78)*23)*max(0,rz+.12);
        const band=bell((ry+.81-rx*.29)*21)*max(0,rz+.19);
        const shine=box+strip+band+bell((nz-.165)*26)*.64+(.14+.8*max(0,-ry))*fresnel;
        const j=4*(row*344+col);
        for(let k=0;k<3;k++){
          const value=exp(-absorption[k]*path)*light;
          pixels.data[j+k]=255*(value+shine*.94+sun*.23+flash*(k===0?.67:k===1?.32:.05));
        }
        pixels.data[j+3]=255*min(1,(r-Math.abs(x))*170);
      }
    }
    g.putImageData(pixels,0,0);
    for(let i=0;i<37;i++){
      const y=.46+.65*sin(i*21.12),x=.72*cos(i*4.03),size=.75+4.4*(.5+.5*sin(i*4.19))**4;
      if(Math.abs(x)>radius(y)-.085)continue;
      const a=172+x*170,b=245+y*170;
      const shine=g.createRadialGradient(a-size*.34,b-size*.45,0,a,b,size);
      shine.addColorStop(0,'#fffdea');shine.addColorStop(.3,'#fff9df5a');shine.addColorStop(.76,'#80310030');shine.addColorStop(.94,'#58260087');shine.addColorStop(1,'#ffffdf80');
      g.fillStyle=shine;g.beginPath();g.arc(a,b,size,0,2*PI);g.fill();
    }
    return dst;
  }
  function prepare(oil){
    if(lastOil!==oil){cachedDrop=renderDrop(oil);lastOil=oil}
  }
  let visible=false;
  function sample(oil,x,y,r,level){
    liquidJet.hide();visible=true;
    c.clearRect(0,0,w,h);
    if(!level)return;
    prepare(oil);
    c.save();c.globalAlpha=level;
    c.drawImage(cachedDrop,x-r*1.012,y-r*1.441,2.024*r,2.882*r);
    c.restore();
  }
  function draw(lip,target,oil,viscosity,amount,time){
    if(visible)c.clearRect(0,0,w,h);
    visible=!!(lip&&target&&amount>0&&target.y>lip.y);
    if(!visible){liquidJet.hide();return}
    const k=min(1,sqrt(viscosity/110)),length=target.y-lip.y;
    if(length<=0)return;
    const base=min(lip.scale*(33+36*k),target.r*.81)*sqrt(amount);
    const velocity=time*(2.2-1.72*k),dx=target.x-lip.x;
    const stream=t=>{
      const travel=t*(.18+.82*t), flutter=sin(t*17-velocity*10)*.05;
      return {
        x:lip.x+dx*(1-pow(1-t,3.5))+base*flutter*sin(t*PI),
        y:lip.y+length*travel,
        r:base*(1+.22*exp(-14*t)+.032*sin(25*t-velocity*14))/sqrt(1+(2.44-1.1*k)*t)
      };
    };
    const jet=liquidJet.draw(lip,target,oil,k,base,time);
    if(!jet){
    const pts=Array.from({length:65},(_,i)=>stream(i/64));
    const path=new Path2D();
    for(const a of pts)path.lineTo(a.x-a.r,a.y);
    for(let i=64;i>=0;i--)path.lineTo(pts[i].x+pts[i].r,pts[i].y);
    path.closePath();
    c.save();c.clip(path);c.fillStyle=oil;c.fill(path);
    const band=(offset,width,color,phase=0)=>{
      const strip=new Path2D();
      const edge=(i,side)=>{
        const {x,y,r}=pts[i];
        strip.lineTo(x+r*(offset+width*side+.045*sin(phase+i*.15-velocity*4)),y);
      };
      for(let i=0;i<=64;i++)edge(i,1);
      for(let i=64;i>=0;i--)edge(i,-1);
      strip.closePath();c.fillStyle=color;c.fill(strip);
    };
    band(-.89,.27,tint(oil,-.64));band(.89,.26,tint(oil,-.57));
    band(-.22,.46,'#ffc12a7e',1);band(.41,.18,'#ffeb746b',2);
    band(-.53,.095,'#ffffd0e0');band(-.81,.046,'#ffefa6ba');
    band(.66,.051,'#fff8c3cb',1);band(.04,.13,'#fff6bd4d',.5);
    band(.87,.038,'#ffebadb5',1);
    const axial=c.createLinearGradient(0,lip.y,0,target.y);
    for(let i=0;i<=20;i++){
      const light=sin(12*sqrt(i*.05)-velocity*2);
      axial.addColorStop(i/20,light>0?'rgba(255,245,178,'+light*.39+')':'rgba(100,36,1,'+(-light)*.31+')');
    }
    c.fillStyle=axial;c.fill(path);
    for(let i=0;i<8;i++){
      const t=(velocity*.47+i*.127)%1,p=stream(t);
      const a=p.x+p.r*(.31*sin(i*5));
      ellipse(a,p.y,p.r*.082,p.r*(.26+t*.68),'#ffffcda0');
    }
    c.restore();
    }
    // Small meniscus inside the filler. Its radius is clipped to the port.
    const r=min(target.r*.91,base*1.24);
    ellipse(target.x,target.y,r,r*.37,tint(oil,-.33));
    ellipse(target.x,target.y-.31,r*.72,r*.24,oil);
    ellipse(target.x-r*.34,target.y-r*.08,r*.22,r*.058,'#ffec9c');
    c.strokeStyle='#ffe6a293';c.lineWidth=.6;
    c.beginPath();c.ellipse(target.x,target.y,r*(.81+.13*sin(time*8)),r*.33,0,.5,2.71);c.stroke();
  }
  return {resize,draw,sample,prepare};
})();
