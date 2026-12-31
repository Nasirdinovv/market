// Parametric presentation models. X is across the car, Y up, Z towards the nose.
const automobile=(()=>{
  const T=ENOC_3D, canvas=document.querySelector('#carView');
  const bodyKind=p=>{const v=bodyFor(p);return Object.hasOwn(bodies,v)?v:'onix'};
  const {sin,cos,sqrt,abs,PI,min,max,pow}=Math, TAU=2*PI;
  const add=(a,b)=>a.map((v,i)=>v+b[i]), mul=(a,k)=>a.map(v=>v*k);
  const sub=(a,b)=>add(a,mul(b,-1)), lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const mat=(c,f=.08)=>[c>>16,(c>>8)&255,c&255,255*f].map(v=>v/255);
  const rubber=mat(0x16191f,.025), dark=mat(0x0a1018,.03), trim=mat(0x2d353f,.1),
    black=mat(0x080d12,0), glass=mat(0x142435,.66), chrome=mat(0x939da4,.94),
    alloy=mat(0xa2aeb9,.49), lamp=mat(0xe0faff,1.3), amber=mat(0xffad16,.25),
    red=mat(0x9b1423,.3), gasket=mat(0x434c56,.07);
  // Half-length, half-width, height, wheel radius, wheelbase, windshield base,
  // belt height and rear of roof. Local coordinates in metres.
  const bodies={
    damas:[1.65,.70,1.85,.265,1.84,1.57,.991,-1.61],
    matiz:[1.749,.755,1.485,.272,2.34,.825,.893,-1.329],
    malibu:[2.462,.927,1.465,.343,2.829,.96,.989,-1.266],
    gentra:[2.257,.863,1.443,.304,2.60,.79,.884,-1.236],
    nexia:[2.165,.845,1.505,.29,2.48,.78,.94,-1.195],
    onix:[2.237,.866,1.474,.312,2.60,.81,.956,-1.185],
    cobalt:[2.24,.869,1.514,.318,2.62,.84,.978,-1.233],
    lacetti:[2.257,.863,1.443,.304,2.60,.79,.884,-1.236],
    granta:[2.134,.85,1.5,.302,2.476,.795,.928,-1.218],
    vesta:[2.205,.882,1.497,.323,2.635,.851,.959,-1.105],
    mazda:[2.285,.90,1.45,.325,2.70,.85,.921,-1.27],
    swift:[1.92,.866,1.49,.31,2.45,.76,.93,-1.39],
    golf:[2.13,.897,1.46,.32,2.64,.82,.942,-1.51],
    cx5:[2.275,.931,1.68,.367,2.70,.85,1.066,-1.56]
  };
  let scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,.05,60),gpu;
  try{
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(gl)gpu=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  }catch{}
  const hemi=new T.HemisphereLight(0xf8fcff,0xd2dfed,1.95);
  const keyLight=new T.DirectionalLight(0xfff7ea,2.23);
  keyLight.position.set(-4,7,4);scene.add(hemi,keyLight);
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      attribute vec4 paint;
      varying vec4 color;
      varying vec3 N,V,P;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal; V=-p.xyz; color=paint; P=position;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 color;
      varying vec3 N,V,P;
      float band(float x,float w){return exp(-x*x*w*w);}
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        if(dot(n,v)<0.) n=-n;
        vec3 r=reflect(-v,n);
        float gloss=color.a;
        float edge=pow(1.-max(0.,dot(n,v)),3.);
        float diff=.46+.52*max(0.,dot(n,normalize(vec3(-.5,.9,.47))))+.115*n.y;
        float sky=smoothstep(-.13,.56,r.y);
        float H=r.y-.094*r.x+.028*sin(P.z*2.75+.65*P.x);
        float panel=band(H-.5,6.)*.25+band(H-.56,31.)*.25+band(H-.035,37.)*.17;
        float strip=band(r.x+.77,14.)*.38+band(r.x-.61,18.)*.29;
        vec3 reflection=vec3(.79,.91,1.)*(sky*.215+panel+strip*max(0.,r.z)+edge*.39);
        reflection+=vec3(1.,.89,.765)*(.16*band(H+.35,11.)+.08*band(H+.24,41.));
        vec3 c=color.rgb*diff+reflection*gloss;
        if(gloss>.39 && gloss<.45){
          float sparkle=.012*fract(sin(dot(gl_FragCoord.xy,vec2(16.7,89.31)))*153.743);
          c=color.rgb*(.48+.40*diff+.12*sky)*(.91-.21*band(H+.13,3.))+reflection*(.36+.28*edge)+sparkle;
          c+=vec3(.98,.99,1.)*.108*band(H-.83,13.)*band(r.x+.4,3.);
          c*=.65+.35*smoothstep(.11,.67,P.y+step(P.y,.1));
          c+=vec3(.13,.15,.17)*band(H-.31,27.)*smoothstep(.1,.7,abs(r.x));
          c+=vec3(.12,.13,.14)*band(H-.73,12.)*band(r.x-.27,3.);
        }
        if(gloss>.64 && gloss<.68){
          float skyLine=smoothstep(.13,.69,H);
          float beam=band(r.x+.05*P.z-.18,3.8);
          c=vec3(.035,.061,.085)+vec3(.24,.285,.335)*(skyLine*.71+beam*.37+edge*.48);
          c+=reflection*.29+vec3(.17)*band(P.y-1.12-.093*P.z,17.)*beam;
          c*=1.-.14*band(P.y-1.2,8.);
          c+=vec3(.16,.20,.22)*band(H-.39,11.)*smoothstep(-.8,.44,r.x);
          c*=.84+.16*smoothstep(-.6,.8,r.x);
        }
        // Softbox streaks follow the curvature of the glass and clear coat.
        if(gloss>.64 && gloss<.68){
          float horizon=band(P.y+.16*P.z-1.42,.9);
          c+=vec3(.19,.22,.24)*(.32+.68*sky)*horizon;
          c+=vec3(.12,.14,.15)*band(H-.33,19.)*band(P.x+.3,2.);
          c*=.79+.21*smoothstep(.93,1.65,P.y);
        }
        if(gloss>.88&&gloss<1.04)c=vec3(.11,.125,.142)+reflection*1.16+vec3(.43)*band(H-.34,3.);
        if(gloss>1.1)c=color.rgb*(.43+.44*sky+panel+edge*.15)+.16*strip;
        c=1.-exp(-pow(max(c,vec3(.0)),vec3(1.19))*1.94);
        gl_FragColor=vec4(c,1.);
      }`
  });
  let wheels=[];
  let root,seat,funnel,hinge,cap,port,styleKey,dimensions,ground,w,h,parts;
  function build(kind,bodyColor,diesel){
    if(root){root.traverse(o=>o.geometry?.dispose());scene.remove(root)}
    wheels=[];seat=funnel=null;root=new T.Group();scene.add(root);
    hinge=new T.Group();cap=new T.Group();root.add(hinge,cap);
    const [L,B,H,R,wb,A,Y,rear]=dimensions=bodies[kind];
    const matiz=kind==='matiz',malibu=kind==='malibu',swift=kind==='swift'||matiz,golf=kind==='golf',suv=kind==='cx5',sedan=kind==='mazda'||!!localNames[kind]&&!matiz;
    const cobalt=kind==='cobalt',lacetti=kind==='lacetti'||kind==='gentra',onix=kind==='onix',lada=kind==='vesta'||kind==='granta',chevy=cobalt||lacetti||onix||malibu;
    const trimHeight=malibu?.083:cobalt?.166: lacetti?.142:.102;
    const paint=mat(bodyColor,.42),metal=mat(bodyColor,.17);
    const front=wb/2+(swift?.015:sedan?.037:0),back=front-wb, bottom=suv?.204:.145;
    let points=[],colors=[],faces=[];
    parts=[];
    function finish(parent){
      // Taper the ends around the wheels. The hood uses the same surface
      // in assembly coordinates, so the shut line stays aligned as it opens.
      if(parent===root||parent===hinge){
        const van=kind==='damas',pivot=parent.position;
        for(let i=0;i<points.length;i+=3){
          const x=points[i]+pivot.x,y=points[i+1]+pivot.y,z=points[i+2]+pivot.z;
          if(van){
            const crown=max(0,(y-1.03)/.87);
            points[i]-=x*(.076*crown*crown+.034*max(0,abs(z)-1.17)**2);
            points[i+2]-=max(0,abs(x)-.32)**2*.42*max(0,min(1,(z-1.11)*2));
            points[i+1]-=.043*Math.min(1,abs(x/B)**4)*crown;
          }else{
            const nose=max(0,min(1,(z-L+.58)/.58)),tail=max(0,min(1,(-z-L+.59)/.59));
            const shoulder=max(0,y-.44);
            points[i+2]-=(matiz?1.36:.57)*shoulder**2*nose**2;
            points[i+2]+=tail*tail*(.24*(abs(x)/B)**3+.35*(y-.58)**2);
            points[i]-=x*((matiz?.10:.052)*nose*nose+.048*tail*tail);
            points[i+1]-=max(0,y-Y)*(.068*max(0,-z-.83)**2+.065*max(0,z-.19)**2);
          }
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setAttribute('paint',new T.Float32BufferAttribute(colors,4));
      g.setIndex(faces);g.computeVertexNormals();
      const mesh=new T.Mesh(g,material);
      parent.add(mesh);parts.push(mesh);points=[];colors=[];faces=[];
    }
    function surface(c,nu,nv,fn){
      let k=points.length/3;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++,k++){
        points.push(...fn(i/nu,j/nv)); colors.push(...c);
        if(i&&j)faces.push(k-nu-2,k-nu-1,k,k-nu-2,k,k-1);
      }
    }
    function quad(c,a,b,d,e){surface(c,1,1,(u,v)=>lerp(lerp(a,b,u),lerp(e,d,u),v))}
    function line(c,path,r,n=4){
      const p=path.map((a,i)=>{
        const t=unit(sub(path[min(i+1,path.length-1)],path[max(i-1,0)]));
        const ref=abs(t[1])>.94?[1,0,0]:[0,1,0];
        const x=unit(cross(t,ref));return [a,x,cross(x,t)];
      });
      surface(c,n,path.length-1,(u,v)=>{
        const [a,x,y]=p[Math.round(v*(path.length-1))];
        return add(a,add(mul(x,r*cos(TAU*u)),mul(y,r*sin(TAU*u))));
      });
    }
    function path(c,steps,fn,r,n){steps=Math.max(5,Math.round(steps*.51));line(c,Array.from({length:steps+1},(_,i)=>fn(i/steps)),r,n)}
    function ell(c,x,y,z,a,b,d,n=12){
      if(n<12)n=7;
      surface(c,n,n<12?4:6,(u,v)=>[x+a*cos(TAU*u)*sin(PI*v),y+b*cos(PI*v),z+d*sin(TAU*u)*sin(PI*v)]);
    }
    function solid(c,x,y,z,a,b,d,bevel=.012){
      const r=min(bevel,a*.44,b*.44,d*.44);
      
      const perimeter=[[-1,-1,1,0],[-1,-1,0,1],[-1,1,0,-1],[-1,1,1,0],[1,1,-1,0],[1,1,0,-1],[1,-1,0,1],[1,-1,-1,0]];
      const pt=(i,j)=>{
        const [dx,dz,bx,bz]=perimeter[i%8],inset=j===0||j===3?r:0;
        return [x+dx*(a/2-inset)+bx*r,y+[-b/2,-b/2+r,b/2-r,b/2][j],z+dz*(d/2-inset)+bz*r];
      };
      for(let j=0;j<3;j++)for(let i=0;i<8;i++)quad(c,pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1));
      for(const j of [0,3])for(let i=0;i<8;i++)quad(c,pt(i,j),pt(i+1,j),[x,pt(i,j)[1],z],[x,pt(i,j)[1],z]);
    }
    const circle=(c,x,y,z,r,s,thick)=>path(c,32,t=>[x+r*cos(t*TAU),y+s*sin(t*TAU),z],thick);
    const ring=(c,x,y,z,r,thick)=>surface(c,24,5,(u,v)=>[x+(r+thick*cos(TAU*v))*cos(TAU*u),y+thick*sin(TAU*v),z+(r+thick*cos(TAU*v))*sin(TAU*u)]);
    // Rounded rectangles in a plane, for reflectors, bezels and side glass.
    function panel(c,x,y,z,width,height,r,side=0,slant=0){
      const edge=(a,t)=>{
        const step=Math.round(a*24)%24,j=Math.floor(step/6),ang=(j+(step%6)/5)*PI/2,dx=j===0||j===3?1:-1,dy=j<2?1:-1;
        const u=t*((width/2-r)*dx+r*cos(ang)),v=t*((height/2-r)*dy+r*sin(ang));
        return side?[x+side*.009*(1-t*t),y+v,z+u-slant*v]:[x+u,y+v,z+.015*(1-t*t)-slant*v];
      };
      surface(c,24,2,edge);
    }
    const tire=(side,z)=>{
      const cx=B-(kind==='damas'?.056:.122);
      function wheelSurface(c,profile){
        surface(c,24,profile.length-1,(u,v)=>{
          const [x,r]=profile[Math.round(v*(profile.length-1))];
          return [side*(cx+x),R+cos(u*TAU)*R*r,z+sin(u*TAU)*R*r];
        });
      }
      wheelSurface(rubber,[[-.105,.59],[-.108,.85],[-.095,.98],[-.07,1],[.07,1],[.092,.98],[.107,.9],[.111,.78],[.106,.69],[.089,.65],[-.105,.59]]);
      wheelSurface(gasket,[[.108,.71],[.111,.746]]);
      wheelSurface(dark,[[.111,.797],[.11,.835]]);
      if(matiz||kind==='damas'){
        wheelSurface(trim,[[.118,0],[.11,.28],[.107,.5],[.099,.54],[.119,.641],[.123,.68]]);
        wheelSurface(gasket,[[.122,.659],[.125,.688]]);
        for(let i=0;i<12;i++){
          const a=TAU*i/12;
          // Recessed steel rim holes face outwards and never expose the back.
          surface(black,8,1,(u,v)=>[side*(cx+.113-.003*v),R+.114*cos(a)+.018*v*cos(TAU*u),z+.114*sin(a)+.018*v*sin(TAU*u)]);
        }
        if(kind==='damas'){
          for(let i=0;i<5;i++){
            const a=TAU*i/5;
            const pt=(r,t)=>[side*(cx+.143-.019*r),R+r*R*cos(a+t),z+r*R*sin(a+t)];
            quad(alloy,pt(.12,-.46),pt(.65,-.24),pt(.65,.24),pt(.12,.46));
          }
          wheelSurface(alloy,[[.128,.59],[.128,.66],[.12,.69]]);
        }
        ell(matiz?trim:alloy,side*(cx+.142),R,z,.024,.056,.056);
        return;
      }
      wheelSurface(trim,[[.074,0],[.074,.65],[.09,.71]]);
      wheelSurface(alloy,[[.105,.642],[.109,.69],[.1,.71]]);
      wheelSurface(gasket,[[.077,0],[.077,.52],[.079,.54]]);
      wheelSurface(chrome,[[.112,0],[.115,.112],[.104,.16]]);
      wheelSurface(dark,[[.117,0],[.117,.09]]);
      for(let i=0;i<10;i++){
        const a=TAU*i/10+(i%2?.079:-.079);
        const rim=(r,t,d)=>[side*(cx+d),R+R*r*cos(a+t),z+R*r*sin(a+t)];
        quad(alloy,rim(.12,-.27,.104),rim(.67,-.113,.107),rim(.67,.113,.105),rim(.12,.25,.104));
        quad(chrome,rim(.12,.25,.104),rim(.67,.11,.105),rim(.67,.16,.096),rim(.12,.3,.1));
        if(i%2===0)surface(chrome,6,1,(u,v)=>rim(.17+.023*v*cos(TAU*u),.14*v*sin(TAU*u),.116-.007*v));
      }
    };
    function wheel(side,z){
      const saved=[points,colors,faces];points=[];colors=[];faces=[];
      tire(side,z);
      const axle=new T.Group();axle.position.set(0,R,z);
      axle.name='Wheel_'+(side<0?'L':'R')+(z>0?'F':'R');
      root.add(axle);wheels.push(axle);finish(axle);
      axle.children[0].position.set(0,-R,-z);
      [points,colors,faces]=saved;
    }
    if(kind==='damas'){
      // Microvan with a side service opening under the front seat.
      const west=-B;
      solid(dark,0,.32,0,1.16,.27,3.05);
      solid(paint,0,.37,.398,1.376,.28,.496,.024);
      for(const s of [-1,1]){
        surface(paint,19,2,(u,v)=>{
          const a=u*PI;return [s*.697,.279+(.295*sin(a))*(1-v)+.314*v,front+.313*cos(a)];
        });
        solid(paint,s*.683,.392,1.292,.039,.331,.108);
      }
      solid(paint,0,.983,-.742,2*B,1.516,1.83,.078);
      solid(paint,0,.58,1.406,2*B,.738,.47,.06);
      surface(paint,21,23,(u,v)=>{
        const z=-1.66+2.85*v,x=(2*u-1)*.693;
        return [x,1.73+.139*pow(max(0,1-pow(abs(x/.693),4)),.46)*pow(max(0,1-pow(abs(2*v-1),12)),.38),z];
      });
      solid(paint,0,1.732,-.23,1.366,.051,2.79,.024);
      // Rounded, continuous metal above the windscreen and rain gutters.
      surface(paint,17,4,(u,v)=>{
        const x=(u*2-1)*.691;
        return [x,1.701+(.049+.127*max(0,1-(x/.693)**4)**.52)*sin(v*PI*.5),1.195+.024*sin(u*PI)-.253*(1-cos(v*PI*.5))];
      });
      solid(paint,.35,.599,.68,.684,.82,1.15);
      solid(trim,.34,1.058,.656,.594,.094,.748,.036);
      solid(rubber,.34,1.305,.302,.599,.523,.128,.042);
      solid(trim,.34,1.632,.319,.36,.173,.119,.034);
      quad(glass,[B,.979,.183],[B,.979,1.56],[B,1.74,1.112],[B,1.74,.183]);
      solid(trim,B,1.357,1.066,.022,.776,.023);
      solid(gasket,0,.901,1.264,1.307,.11,.39);
      line(trim,[[-.355,.867,1.27],[-.355,1.17,1.04]],.032);
      circle(rubber,-.355,1.17,1.04,.182,.152,.021);
      line(trim,[[-.52,1.17,1.04],[-.193,1.17,1.04]],.02);
      solid(trim,0,.39,.61,1.28,.25,1.28);
      solid(dark,-.308,.58,.69,.69,.18,.94);
      solid(gasket,-.31,.692,.674,.563,.098,.662);
      for(let j=-2;j<=2;j++)solid(alloy,-.315,.746,.677+j*.082,.42,.015,.025);
      port=[-.546,.797,.66];
      ell(black,-.546,.76,.66,.098,.04,.098);
      ring(chrome,...port,.076,.012);
      for(const side of [-1,1]){
        for(const z of [front,back]){
          wheel(side,z);
          ell(black,side*(B+.014),R,z,.024,R+.028,R+.028);
          path(trim,32,t=>[side*(B+.038),R+.298*sin(t*PI),z+.298*cos(t*PI)],.02);
        }
        const X=side*(B+.011);
        for(const z of [-1.173,-.286]){
          panel(rubber,X,1.351,z,.823,.63,.081,side,z<-.9?-.109:.02);
          panel(glass,X+side*.011,1.35,z,.782,.586,.071,side,z<-.9?-.109:.02);
          if(z>-.9)solid(trim,X+side*.029,1.347,z-.087,.015,.59,.02);
          for(let j=0;j<3;j++)line(metal,[[X,.431+j*.043,z-.38],[X,.431+j*.043,z+.38]],.008);
        }
        line(paint,[[X,1.77,1.127],[X,.941,1.596]],.042);
        solid(paint,X,1.348,.15,.085,.853,.072);
        line(trim,[[X,1.055,1.428],[X*1.207,1.07,1.396]],.021);
        solid(rubber,X*1.22,1.134,1.38,.133,.201,.097,.03);
        solid(metal,X,1.739,-.206,.03,.019,2.841);
        panel(trim,X+side*.022,.881,-.086,.062,.178,.024,side);
        solid(rubber,X+side*.03,.88,-.086,.025,.112,.031);
        line(trim,[[X,.299,.126],[X,1.03,.126]],.006);
        solid(paint,X,.55,-.311,.026,.033,2.63);
        solid(amber,X+side*.024,1.278,.156,.019,.084,.033);
        line(dark,[[X,.328,-.719],[X,.96,-.719]],.006);
        const bar=(c,y,z1,z2,h)=>quad(c,[X,y,z1],[X,y,z2],[X,y-h,z2-.1],[X,y-h,z1]);
        bar(mat(0xef7821),.85,-1.579,-.545,.107);
        bar(dark,.734,-1.58,-.653,.061);
        bar(mat(0x135985),.738,-.693,-.593,.171);
        bar(mat(0xf58621),.66,-.855,-.736,.087);
        solid(red,X*.92,.614,-1.657,.114,.427,.046);
        panel(rubber,side*.45,.747,1.666,.433,.203,.078);
        panel(chrome,side*.45,.747,1.674,.412,.18,.071);
        for(const off of [-.076,.076]){
          ell(lamp,side*(.45+off),.746,1.691,.093,.068,.025);
          circle(alloy,side*(.45+off),.746,1.708,.073,.061,.005);
        }
        panel(trim,side*.505,.432,1.728,.237,.106,.037);
        panel(amber,side*.505,.432,1.739,.195,.064,.031);
        for(const j of [-1,1])line(lamp,[[side*.353,.746+j*.032,1.719],[side*.55,.746+j*.032,1.718]],.004);
        line(trim,[[side*.51,.963,1.6],[side*.14,1.03,1.58]],.013);
      }
      const wind=(u,v)=>[(2*u-1)*.673,.93+.79*v,1.599-.45*v+.054*sin(u*PI)];
      for(const end of [0,1])path(rubber,10,t=>wind(end,t),.018);
      for(const off of [.085,.53]){
        path(trim,13,u=>add(wind(off+.379*u,.084+.031*u),[0,0,.02]),.012);
        line(trim,[wind(off+.373,0),add(wind(off+.179,.09),[0,0,.019])],.009);
      }
      surface(glass,12,5,wind);
      for(const v of [0,1])path(rubber,16,u=>wind(u,v),.027);
      solid(glass,0,1.33,-1.662,1.247,.672,.034);
      solid(rubber,0,.401,1.635,1.42,.345,.172,.055);
      solid(gasket,0,.567,1.635,1.415,.037,.164,.016);
      panel(mat(0x989994,.31),0,.73,1.646,1.379,.261,.08);
      solid(black,0,.294,1.72,1.093,.076,.024);
      solid(dark,0,.451,1.728,.531,.118,.018);
      for(let j=0;j<3;j++)solid(trim,0,.273+j*.019,1.734,1.033,.007,.005);
      solid(amber,0,.716,1.689,.178,.039,.025);
      solid(amber,0,.716,1.689,.077,.074,.026);
      solid(alloy,0,.45,1.744,.483,.096,.017);
      finish(root);
      // Front door and window rotate clear of the service bay.
      hinge.position.set(west,0,1.506);
      solid(paint,0,.778,-.68,.05,.456,1.285);
      quad(glass,[0,.993,-1.29],[0,.993,.036],[0,1.714,-.349],[0,1.714,-1.29]);
      line(metal,[[0,.997,.033],[0,1.727,-.35],[0,1.727,-1.298],[0,.997,-1.298],[0,.997,.033]],.026);
      solid(trim,-.031,.912,-1.151,.018,.052,.133);
      solid(trim,-.012,1.349,-.443,.024,.72,.021);
      solid(paint,-.029,.964,-.64,.026,.067,1.28);
      solid(trim,-.038,.934,-1.12,.025,.05,.133);
      line(dark,[[-.026,.551,-1.298],[-.026,.994,-1.298]],.007);
      finish(hinge);
      seat=new T.Group();root.add(seat);seat.position.set(-.36,.844,.211);
      solid(rubber,0,.045,.405,.623,.122,.817,.041);
      solid(trim,0,.382,.062,.602,.65,.103,.038);
      finish(seat);
      // A flexible extension enters the engine bay from outside the roof.
      funnel=new T.Group();root.add(funnel);
      line(gasket,[[0,0,0],[0,.08,0],[-.09,.15,0],[-.48,.21,0],[-.66,.31,0],[-.66,.39,0]],.036,16);
      for(let i=1;i<9;i++)ring(alloy,-.66,.32+.008*i,0,.039,.002);
      surface(amber,19,1,(u,v)=>[-.66+(.04+.105*v)*cos(TAU*u),.386+.181*v,(.04+.105*v)*sin(TAU*u)]);
      ring(amber,-.66,.567,0,.145,.011);
      ell(mat(0x673606),-.66,.555,0,.136,.005,.136);
      finish(funnel);
      ell(trim,0,.036,0,.091,.041,.091);solid(amber,0,.081,0,.132,.018,.033);finish(cap);
      return;
    }
    const width=z=>B-(matiz?.115:.136)*pow(abs(z/L),8);
    const belt=z=>Y+.045*max(0,-z/L)-(matiz?.201:.086)*pow(max(0,z/L),4);
    const hoodWidth=z=>(matiz?.637:.724)-.121*pow(max(0,(z-A)/(L-A)),1.63);
    const hoodHeight=(x,z)=>Y+.028-.041*x*x-(matiz?.222:.107)*pow(max(0,(z-A)/(L-A)),matiz?1.72:2.25)+.016*Math.exp(-((abs(x)-.49)**2)*110);
    const nose=(x,y)=>L-.205*x*x-.042*pow((y-Y*.55)/.5,2);
    const hoodEnd=x=>L-.205*x*x-.061;
    solid(black,0,.27,-.02,1.5,.21,wb-.52);
    for(const s of [-1,1]){
      wheel(s,front);wheel(s,back);
      const arch=R+.041;
      const floor=z=>{
        const dz=min(abs(z-front),abs(z-back));
        return dz<arch?R+sqrt(arch*arch-dz*dz):bottom;
      };
      const wall=(y,z)=>{
        const v=(y-bottom)/(belt(z)-bottom);
        const arch=sin(v*PI),crease=.016*Math.exp(-((v-.77)**2)*90)-.009*Math.exp(-((v-.35)**2)*30);
        return [s*(width(z)+.04*arch+crease-.071*Math.exp(-v*9)-.03*v**12),y,z];
      };
      const lower=[-L,back-arch,back+arch,front-arch,front+arch,L-.255];
      for(let j=0;j<5;j++){
        const a=lower[j],b=lower[j+1];
        surface(paint,23,5,(u,v)=>{
          const z=j%2?a+(b-a)*(.5-.5*cos(PI*u)):a+(b-a)*u;
          const y=j%2?R+(arch*sin(PI*u)):bottom;
          return wall(y+(belt(z)-y)*v,z);
        });
      }
      for(const z of [front,back]){
        path(suv?trim:metal,42,u=>wall(R+arch*sin(u*PI),z+arch*cos(u*PI)),suv?.027:.012);
        surface(black,24,1,(u,v)=>[s*(width(z+arch*cos(PI*u))-.21*v),R+arch*sin(PI*u),z+arch*cos(PI*u)]);
      }
      solid(suv?trim:metal,s*(B-.049),bottom+.045,0,.088,.1,wb-2*arch);
      path(matiz?metal:chrome,20,u=>wall(bottom+.088,(u-.5)*(wb-2*arch)),.008);
      path(metal,66,u=>{const z=u*(2*L-.255)-L;return add(wall(belt(z)-.075,z),[s*.003,0,0])},.005);
      for(const z of [-.27,front-arch-.085,back+.45]){
        path(dark,14,u=>wall(bottom+.102+u*(belt(z)-bottom-.1),z+.03*sin(u*PI)),.0055);
      }
      for(const z of [-.105,back+.59]){
        const y=belt(z)-.116;ell(matiz?rubber:metal,s*(width(z)+.029),y,z,.028,.025,.102);
        line(matiz?rubber:chrome,[[s*(width(z)+.053),y,z-.077],[s*(width(z)+.035),y,z+.077]],.009);
      }
      // Wing panels wrap the front wheels and meet the movable bonnet.
      surface(paint,23,6,(u,v)=>{
        const z=A+(L-A-.14)*u;
        const x=hoodWidth(z)+.005;
        return lerp([s*x,hoodHeight(x,z),z],wall(belt(z-.115*u**6),z-.115*u**6),v).map((a,i)=>a+(i===1?.025*sin(PI*v):0));
      });
    }
    // Glasshouse, A/B/C pillars and roof.
    const roofFront=malibu?-.11:matiz?.171:swift?.11:golf?.075:cobalt?.124:lada?.076:0;
    const roofWidth=matiz?.563:swift?.68:malibu?.631:.601, baseWidth=B-.098;
    const baseRear=sedan?-L+(cobalt?.46:lacetti?.52:.392):-L+.112;
    const roofY=z=>H-(matiz?.093:sedan?.084:.051)*((z-(rear+roofFront)/2)/((roofFront-rear)/2))**2;
    const cab=(s,u,v)=>{
      const z=(baseRear+(A-baseRear)*u)*(1-v)+(rear+(roofFront-rear)*u)*v+.037*sin(v*PI)*(2*u-1);
      const bow=sin(v*PI),sweep=(matiz?.099:.063)*(u*2-1)*bow;
      return [s*(baseWidth+(roofWidth-baseWidth)*v+.047*bow),belt(z)+(roofY(z)-belt(z))*v+.055*bow,z+sweep];
    };
    surface(paint,17,10,(u,v)=>{const z=rear+(roofFront-rear)*v;return [(u*2-1)*roofWidth,roofY(z)+.034*sin(u*PI),z]});
    for(const end of [0,1]){
      surface(glass,15,8,(u,v)=>{
        const p=lerp(cab(-1,end,v),cab(1,end,v),u);
        p[2]+=(end?.073:-.055)*sin(PI*u)*(1-v);
        p[1]+=.034*sin(PI*u)*v;return p;
      });
      for(const v of [0,1])path(rubber,26,u=>{
        const p=lerp(cab(-1,end,v),cab(1,end,v),u);
        p[2]+=(end?.073:-.055)*sin(PI*u)*(1-v);p[1]+=.034*sin(PI*u)*v;return p;
      },.016);
    }
    for(const j of [0,1]){
      const wipe=(u,v)=>{
        const a=.047+j*.45+.416*u,b=.039+.035*u+v;
        return add(lerp(cab(-1,1,b),cab(1,1,b),a),[0,.016+.034*sin(PI*a)*b,.073*sin(PI*a)*(1-b)+.009]);
      };
      path(trim,14,u=>wipe(u,0),.012);
      line(trim,[wipe(.87,-.055),wipe(.48,.003)],.009);
    }
    for(const s of [-1,1]){
      surface(paint,14,1,(u,v)=>{
        const z=baseRear+(A-baseRear)*u;
        return lerp(cab(s,u,0),[s*(width(z)-.03),belt(z),z],v);
      });
      surface(glass,19,8,(u,v)=>cab(s,u,v));
      for(const [u,r] of [[0,.065],[1,.037]])path(paint,16,t=>cab(s,u,t),r);
      const pillarY=v=>{const a=cab(s,0,v),b=cab(s,1,v);return (-.27-a[2])/(b[2]-a[2])};
      surface(black,2,7,(u,v)=>add(cab(s,pillarY(v)+(u-.5)*.064,v),[s*.005,0,0]));
      surface(paint,3,9,(u,v)=>add(cab(s,u*(swift?.22:sedan?.18:.117)*(1-.6*v),v),[s*.009,0,0]));
      path(paint,36,t=>cab(s,t,1),.031);
      path(matiz?rubber:chrome,36,t=>cab(s,t,0),.011);
      path(trim,28,t=>add(cab(s,t,.94),[s*.011,0,0]),.008);
      path(trim,12,t=>add(cab(s,.164-.042*t,t),[s*.013,0,0]),.012);
      if(matiz){
        path(trim,14,t=>add(cab(s,.857+.053*t,t*.582),[s*.011,0,0]),.011);
        for(const t of [.01,.988])path(metal,12,v=>cab(s,t,v),.021);
        path(black,18,u=>[s*(B+.034),.481+.028*u,(u-.5)*(wb-.725)],.014);
      }
      if(chevy)path(chrome,32,t=>add(cab(s,t,1),[s*.027,-.006,0]),.007);
      const mirror=[s*(B+.096),Y+.089,A-.196];
      line(dark,[cab(s,.883,.056),mirror],.035);
      ell(trim,...mirror,.143,.065,.078);
      ell(matiz?trim:paint,...add(mirror,[0,.027,.004]),.144,.053,.078);
      line(lamp,[[mirror[0],mirror[1],mirror[2]+.078],[s*(B+.21),Y+.089,A-.157]],.007);
      if(suv)path(chrome,24,t=>add(cab(s,t,1),[-s*.049,.052,0]),.016);
    }
    surface(paint,12,7,(u,v)=>{
      const z=baseRear+(-L-baseRear)*u;
      return [(v*2-1)*width(z),belt(z)+.02*sin(v*PI),z];
    });
    solid(paint,0,(bottom+belt(-L))/2,-L+.037,B*1.74,belt(-L)-bottom,.1);
    for(const s of [-1,1]){
      ell(red,s*(B-.219),Y-.062,-L-.012,.187,.068,.044);
      if(matiz){
        ell(red,s*(B-.137),Y-.125,-L+.091,.067,.145,.129);
        ell(amber,s*(B-.137),Y-.163,-L+.091,.069,.038,.133);
      }else{
        path(red,20,t=>[s*(width(-L+t*.339)+.001),Y-.066+.041*t,-L+t*.339],.042);
        path(lamp,20,t=>[s*(width(-L+t*.33)+.04),Y-.061+.039*t,-L+t*.33],.006);
      }
      path(lamp,12,u=>[s*(B-.365+u*.253),Y-.074+.026*u,-L-.053+.009*u*u],.007);
      ell(chrome,s*.51,bottom+.102,-L-.031,.071,.034,.05);
      ell(black,s*.51,bottom+.102,-L-.063,.061,.028,.031);
    }
    solid(trim,0,bottom+.052,-L-.016,matiz?1.235:1.423,.107,.09);
    solid(dark,0,Y-.26,-L-.023,.516,.125,.024);
    solid(alloy,0,Y-.26,-L-.04,.464,.092,.01);
    circle(chrome,0,Y-.074,-L-.025,.07,.054,.009);
    // Sculpted fascia and the three families of grilles.
    const bumper=(x,y,d=0)=>[x,y,nose(x,y)+d];
    const top=x=>hoodHeight(x,hoodEnd(x))-.003;
    surface(paint,32,8,(u,v)=>{
      const x=(u*2-1)*(B-.114);
      const y=bottom+(top(x)-bottom)*v;return bumper(x,y);
    });
    surface(paint,23,2,(u,v)=>{
      const x=(u*2-1)*.68;
      return lerp(bumper(x,top(x)),[x,top(x),hoodEnd(x)-.008],v);
    });
    for(const s of [-1,1]){
      surface(paint,7,4,(u,v)=>{
        const x=s*(B-.114),y=bottom+(top(x)-bottom)*v;
        const z=L-.255, yy=bottom+(belt(z)-bottom)*v;
        const end=[s*(width(z)+.04*sin(v*PI)-.071*Math.exp(-v*9)-.03*v**12),yy,z];
        const a=bumper(x,y);
        const control=[s*abs(end[0]),yy-.026,a[2]-.013];
        return lerp(lerp(a,control,u),lerp(control,end,u),u);
      });
      surface(paint,7,3,(u,v)=>{
        const x=s*(B-.114),z=L-.255;
        const e=[s*(width(z)-.03),belt(z),z], a=bumper(x,top(x));
        const ctrl=[e[0],e[1]-.026,a[2]-.013];
        const side=lerp(lerp(a,ctrl,u),lerp(ctrl,e,u),u);
        const q=s*hoodWidth(L-.14);
        return lerp(side,[q,hoodHeight(q,L-.14),L-.14],v);
      });
      if(matiz){
        const x=s*.505,y=Y-.241,z=nose(x,y)+.024;
        const oval=(a,k,d)=>[x+.119*k*cos(a)+s*.051*k*sin(a),y+.122*k*sin(a),z-.028*k*sin(a)-.031*s*k*cos(a)+d];
        surface(chrome,22,4,(u,v)=>oval(TAU*u,v,.017+.028*(1-v*v)));
        path(gasket,42,t=>oval(TAU*t,1,.018),.009);
        path(lamp,42,t=>oval(TAU*t,.87,.029),.008);
        surface(alloy,21,3,(u,v)=>oval(TAU*u,v*.75,.052-.01*v*v));
        path(chrome,36,t=>oval(TAU*t,.64,.056),.007);
        ell(lamp,x,y,z+.058,.067,.049,.018);
        path(lamp,16,t=>oval(.27+t*2.25,.75,.049),.008);
        for(let j=-2;j<=2;j++)line(alloy,[[-.058+x,y+j*.014,z+.063-j*.01],[.058+x,y+j*.014,z+.062-j*.01]],.004);
        ell(chrome,...bumper(s*.351,y-.083,.024),.054,.06,.028);
        ell(amber,...bumper(s*.351,y-.083,.033),.044,.05,.037);
        ell(dark,...bumper(s*.492,bottom+.132,.02),.052,.064,.018);
        continue;
      }
      if(malibu||onix){
        const lens=(u,v,d=0)=>{
          const x=s*(.374+.425*u+(1-v)*.042);
          const y=Y-(malibu?.269:.294)+.074*u+.026*u*u+(.088+.045*sin(PI*u))*v;
          return bumper(x,y,.019+d-.07*u**4);
        };
        surface(black,16,3,(u,v)=>lens(u,v));
        surface(glass,16,3,(u,v)=>lens(.024+.953*u,.054+.86*v,.009));
        path(chrome,22,u=>lens(u,.018,.016),.009);
        path(lamp,22,u=>lens(.065+.88*u,.14+.51*u**5,.021),.007);
        for(const u of [.24,.53]){
          const [x,y,z]=lens(u,.49,.022);
          ell(chrome,x,y,z,.049,.045,.024);
          ell(glass,x,y,z+.016,.039,.035,.021);
          ell(lamp,x-.009,y+.01,z+.036,.018,.013,.006);
        }
        line(amber,[lens(.78,.68,.024),lens(.91,.78,.022)],.008);
        const vent=(u,v)=>bumper(s*(.498+.228*u+.048*v),bottom+.109+.066*u+.138*v*(.25+.75*sin(PI*u)),.024);
        surface(rubber,14,3,(u,v)=>vent(u,v));
        path(chrome,24,u=>vent(u,.02),.012);
        for(let j=1;j<4;j++)path(trim,18,u=>add(vent(u,.22*j),[0,0,.006]),.007);
        continue;
      }
      const lens=(u,v,d=0)=>{
        const x=s*((golf?.383:.419)+(B-(golf?.435:.462))*u);
        const y=Y-(golf?.293:.26)+.105*u+(golf?.139:swift?.135:trimHeight)*v-.06*u*u;
        return bumper(x,y,.021+d-.045*u**6);
      };
      surface(black,9,2,(u,v)=>lens(u,v));
      surface(glass,9,2,(u,v)=>lens(u*.94+.03,.11+v*.8,.007));
      path(lamp,20,t=>lens(t*.86+.065,.19+.66*t**6,.023),.01);
      path(chrome,20,t=>lens(t,.02,.018),.009);
      const [x,y,z]=lens(.44,.59,.025);
      circle(alloy,x,y,z,.043,.036,.008);ell(lamp,x,y,z,.032,.024,.013);
      ell(trim,...bumper(s*.652,bottom+.151),.121,.064,.037);
      line(lamp,[bumper(s*.575,bottom+.151,.04),bumper(s*.71,bottom+.152,.04)],.008);
    }
    const grille=(u,v,d=0)=>{
      const x=(u*2-1)*(matiz?.296+.027*sin(PI*v):malibu?.384+.127*sin(v*PI)-.017*v:onix?.305+.143*sin(v**.72*PI)+.036*v:golf?.397:swift?.405+.032*sin(v*PI):lacetti?.341+.082*v:chevy?.41+.04*sin(PI*v)-.031*v:lada?.36+.088*v:.3+.185*v);
      const y=matiz?bottom+.053+.112*v:malibu?bottom+.166+.112*abs(2*u-1)**4+v*(Y-bottom-.336-.105*abs(2*u-1)**4):golf?Y-.295+.154*v:lacetti?Y-.356+.184*v:bottom+.136+.043*abs(2*u-1)**3+v*(Y-bottom-.28-.046*abs(2*u-1)**3);
      return bumper(x,y,.019+d);
    };
    surface(black,17,6,(u,v)=>grille(u,v));
    for(const a of [0,1]){
      path(chrome,24,u=>grille(u,a,.008),.013);
      path(chrome,16,v=>grille(a,v,.008),.014);
    }
    for(let i=1;i<(golf?3:9);i++) path(golf?alloy:trim,30,u=>grille(u,i/(golf?3:9),.006),.007);
    if(golf)solid(dark,0,bottom+.163,L-.056,1.03,.155,.133);
    path(trim,30,u=>bumper((u*2-1)*(B-.093),bottom+.031,.009),.033);
    const [bx,by,bz]=grille(.5,golf?.5:lacetti?.54:.74,.034);
    if(chevy){
      if(!lacetti)path(cobalt?paint:trim,32,t=>grille(t,.741,.029),.032);
      path(chrome,32,t=>grille(t,.803,.031),.008);
      for(const [metallic,k,z] of [[chrome,1.16,.067],[mat(0xe49a25,.38),1,.073]]){
        const q=(x,y)=>[x*k,by+y*k,bz+z];
        quad(metallic,q(-.126,-.023),q(.111,-.023),q(.126,.023),q(-.111,.023));
        quad(metallic,q(-.057,-.051),q(.036,-.051),q(.057,.051),q(-.036,.051));
      }
      if(!malibu&&!onix)for(const side of [-1,1]){
        path(chrome,18,t=>[side*(.43+.17*t),bottom+.284-.072*t,L-.031-.078*t],.012);
        path(gasket,16,t=>[side*(.522+.25*t),Y-.189+.047*t,L-.205*(.522+.25*t)**2+.015],.008);
      }
    }else if(matiz){
      path(black,20,u=>bumper(.521*(u-.5),Y-.343,.013),.014);
      path(metal,36,u=>bumper(1.23*(u-.5),Y-.424,.027),.019);
      path(paint,36,u=>bumper(1.23*(u-.5),Y-.448,.018),.022);
      solid(amber,0,Y-.277,L+.025,.114,.026,.016);
      solid(amber,0,Y-.277,L+.028,.057,.056,.012);
    }else if(lada){
      ell(dark,0,by,bz,.127,.063,.026);
      circle(chrome,0,by,bz+.018,.117,.062,.009);
      line(chrome,[[-.066,by-.01,bz+.04],[.037,by+.041,bz+.04],[.007,by-.016,bz+.04],[.065,by-.014,bz+.04]],.01);
      for(const side of [-1,1])path(chrome,24,t=>bumper(side*(.423+.229*Math.abs(t-.5)*1.68),bottom+.121+t*.459,.032),.019);
    }else{
    ell(dark,bx,by,bz,.117,.091,.02);
    if(swift){
      line(chrome,[[.049,.049],[-.021,.062],[-.06,.028],[.057,-.027],[.01,-.058],[-.05,-.048]].map(([x,y])=>[x,y+by,bz+.032]),.017);
    } else {
      circle(chrome,0,by,bz+.02,golf?.081:.101,.077,.011);
      const badge=golf?[[-.064,.039],[-.027,-.05],[0,-.006],[.028,-.05],[.064,.039]]:[[-.093,.029],[-.041,.012],[0,-.031],[.041,.012],[.093,.029]];
      line(chrome,badge.map(([x,y])=>[x,y+by,bz+.029]),.01);
      if(golf)line(chrome,[[-.036,by+.07,bz+.032],[0,by+.005,bz+.032],[.036,by+.07,bz+.032]],.009);
    }
    }
    solid(trim,0,bottom+(matiz?.263:.21),L+.025,.503,.122,.042);
    solid(alloy,0,bottom+(matiz?.263:.21),L+.048,.481,.097,.011);
    // Printed model identifier on the registration plate.
    const glyphs={
      U:'55557',N:'57775',B:'65656',R:'65655',V:'55552',E:'74647',A:'25755',M:'57755',Z:'71247',D:'65556',3:'71717',C:'74447',X:'55255',5:'74717',
      G:'34553',O:'75557',L:'44447',F:'74644',S:'74717',W:'55775',I:'72227',T:'72222'
    };
    const title=localNames[kind]?kind.toUpperCase():swift?'SWIFT':golf?'GOLF':suv?'CX5':'MAZDA3';
    [...title].forEach((ch,i)=>[...glyphs[ch]].forEach((row,j)=>{
      for(let k=0;k<3;k++)if(+row & (4>>k)){
        const x=(i-(title.length-1)/2)*.052+(k-1)*.012,y=bottom+(matiz?.263:.21)+(2-j)*.012,z=L+.056;
        quad(black,[x,y,z],[x+.012,y,z],[x+.012,y+.012,z],[x,y+.012,z]);
      }
    }));
    // Engine bay and powertrain-specific details.
    const E=(L+A)/2,deck=Y-(matiz?.384:.292),neckX=swift?-.12:golf?.188:chevy?.19:lada?.084:.143,neckZ=E+(diesel?.14:.076);
    const center=swift?.092:golf?-.056:0, span=swift?.655:diesel?.844:.782;
    solid(black,0,deck-.199,E,1.416,.245,L-A-.39);
    for(const s of [-1,1]){
      solid(dark,s*.668,deck-.053,E,.086,.17,L-A-.39);
      solid(trim,s*.54,deck-.026,E-.026,.235,.21,.53);
      for(let i=-3;i<=3;i++)solid(gasket,s*.54,deck+.088,E+i*.065,.207,.015,.015);
      solid(s===1?red:alloy,s*.565,deck+.111,E-.192,.089,.04,.069);
      path(rubber,23,t=>[s*(.305+.176*sin(PI*t)),deck+.061*sin(t*PI),E-.37+.79*t],.037);
      path(chrome,23,t=>[s*(.371+.22*sin(PI*t)),deck+.043*sin(t*PI),E-.32+.85*t],.014);
      ring(alloy,s*.537,deck+.019,A+.148,.081,.011);
    }
    solid(trim,0,deck+.006,A+.027,1.43,.154,.146);
    solid(dark,0,deck+.014,L-.209,1.31,.096,.096);
    solid(gasket,center,deck,E,span+.056,.171,.681,.038);
    solid(trim,center,deck+.086,E,span,.086,.589,.035);
    for(let j=0;j<4;j++){
      const x=center-.24+j*.16;
      path(gasket,12,u=>[x,deck+.081-.102*u+.038*sin(PI*u),E+.246+.201*u],.058);
      solid(diesel?alloy:gasket,center-.226,deck+.135,E-.114+j*.061,.199,.014,.022);
    }
    if(golf){
      for(const j of [-1,1])solid(alloy,center+.09,deck+.135,E-.143+j*.04,.29,.009,.018);
    }else ring(chrome,center+.019,deck+.133,E-.127,.042,.007);
    port=[neckX,deck+.165,neckZ];
    const [px,py,pz]=port;
    ell(black,px,py-.024,pz,.112,.032,.112);
    ring(chrome,px,py,pz,.086,.012);
    ell(black,px,py,pz,.077,.009,.077);
    ring(amber,center-.295,deck+.129,E+.188,.035,.009);
    finish(root);
    hinge.position.set(0,Y,A);
    const hoodPoint=(u,v,d=0)=>{
      let x=(2*u-1)*.636;
      let z=A+v*(hoodEnd(x)-A);
      x=(2*u-1)*hoodWidth(z);z=A+v*(hoodEnd(x)-A);
      return [x,hoodHeight(x,z)-Y+d,z-A];
    };
    surface(paint,30,13,(u,v)=>hoodPoint(u,v));
    surface(metal,22,12,(u,v)=>hoodPoint(u,v,-.038));
    surface(trim,17,10,(u,v)=>hoodPoint(.067+u*.866,.09+v*.808,-.045));
    for(const s of [0,1]){
      surface(metal,17,1,(u,v)=>hoodPoint(u,s,-v*.038));
      surface(metal,9,1,(u,v)=>hoodPoint(s,u,-v*.038));
      path(gasket,24,u=>hoodPoint(.12+s*.76+(.5-s)*u*.37,.16+.648*u,-.05),.016);
      path(gasket,20,u=>hoodPoint(.11+s*.78,.18+.62*u,-.05),.015);
    }
    finish(hinge);
    surface(dark,22,1,(u,v)=>[.101*cos(u*TAU),.054*v,.101*sin(u*TAU)]);
    ell(trim,0,.052,0,.104,.018,.104);
    solid(amber,0,.074,0,.14,.025,.03);
    finish(cap);
  }
  // A depth-buffered triangle path for browsers with WebGL disabled.
  const ctx=gpu?null:canvas.getContext('2d');
  let pixels,depth;
  function software(){
    const W=canvas.width,H=canvas.height;
    if(pixels?.width!==W||pixels.height!==H){
      pixels=ctx.createImageData(W,H);depth=new Float32Array(W*H);
    }
    depth.fill(-1);pixels.data.fill(0);
    const buf=pixels.data,pt=new T.Vector3();
    for(const mesh of parts){
      if(!mesh.parent.visible)continue;
      const geo=mesh.geometry, data=geo.attributes.position.array, col=geo.attributes.paint.array,faces=geo.index.array;
      const xyz=new Float32Array(data.length);
      for(let j=0;j<data.length;j+=3){
        pt.fromArray(data,j).applyMatrix4(mesh.matrixWorld).project(camera);
        xyz[j]=(pt.x+1)*W/2;xyz[j+1]=(1-pt.y)*H/2;xyz[j+2]=-pt.z;
      }
      for(let j=0;j<faces.length;j+=3){
        const a=faces[j]*3,b=faces[j+1]*3,c=faces[j+2]*3;
        const x=xyz[a],y=xyz[a+1],z=xyz[a+2];
        const u=xyz[b]-x,v=xyz[b+1]-y,p=xyz[c]-x,q=xyz[c+1]-y;
        const det=u*q-p*v;if(abs(det)<.015)continue;
        const x0=max(0,Math.ceil(min(x,x+u,x+p))),x1=min(W-1,Math.floor(max(x,x+u,x+p)));
        const y0=max(0,Math.ceil(min(y,y+v,y+q))),y1=min(H-1,Math.floor(max(y,y+v,y+q)));
        if(x1<x0||y1<y0)continue;
        const off=faces[j]*4, normal=mesh.geometry.attributes.normal.array,m=mesh.matrixWorld.elements;
        const ny=m[1]*normal[a]+m[5]*normal[a+1]+m[9]*normal[a+2];
        const light=.67+.41*abs(ny),spec=col[off+3]*.34*Math.exp(-((abs(ny)-.46)**2)*70);
        const rgb=[0,1,2].map(k=>(light*col[off+k]+spec)*255);
        for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){
          const t=((ix-x)*q-(iy-y)*p)/det,s=((iy-y)*u-(ix-x)*v)/det;
          if(t<0||s<0||t+s>1) continue;
          const d=z+(xyz[b+2]-z)*t+(xyz[c+2]-z)*s,i=iy*W+ix;
          if(d<=depth[i])continue;
          depth[i]=d;buf[4*i]=rgb[0];buf[4*i+1]=rgb[1];buf[4*i+2]=rgb[2];buf[4*i+3]=255;
        }
      }
    }
    ctx.putImageData(pixels,0,0);
  }
  const contact=document.querySelector('#contact'),shadow=contact.getContext('2d');
  function resize(width,height){
    contact.width=width;contact.height=height;
    w=width;h=height;
    const ratio=min(devicePixelRatio,model.economical?1:1.55,sqrt(1550000/(w*h)));
    if(gpu)gpu.setDrawingBufferSize(w,h,ratio);
    else{canvas.width=w;canvas.height=h}
    camera.aspect=w/h;camera.position.z=11;
  }
  let imported,activeFile,abort;
  const report=message=>{
    const hint=document.getElementById('modelHint');
    if(hint)hint.textContent=message;
  };
  function dispose(obj){
    if(!obj)return;
    scene.remove(obj);
    obj.traverse(node=>{
      node.geometry?.dispose();
      for(const mat of [node.material].flat().filter(Boolean)){
        for(const v of Object.values(mat))if(v?.isTexture){v.image?.close?.();v.dispose()}
        mat.dispose();
      }
    });
  }
  async function loadCar(p){
    const id=p.vehicleGlb;
    const builtIn=!id && bodyKind(p)==='nexia';
    const tag=id?[id,p.vehicleAxis,bodyKind(p)].join():builtIn?'nexia-2021':null;
    if(!gpu){report('WebGL o‘chiq · servis modeli');return}
    if(activeFile===tag)return;
    activeFile=tag;abort?.abort();dispose(imported);imported=null;
    if(!tag){report('Servis modeli · aylantirish uchun suring');return}
    report('GLB yuklanmoqda…');
    abort=new AbortController();
    try{
      const res=await fetch(builtIn?'/static/cars/nexia.glb':'/car/'+id+'.glb',{signal:abort.signal});
      if(!res.ok)throw Error('GLB ochilmadi');
      const asset=(await new T.GLTFLoader().parseAsync(await res.arrayBuffer(),'')).scene;
      if(activeFile!==tag){dispose(asset);return}
      const oriented=new T.Group();oriented.add(asset);
      if(!builtIn)oriented.rotation.y=({x:-PI/2,'-x':PI/2,'-z':PI})[p.vehicleAxis]||0;
      const box=new T.Box3().setFromObject(oriented),center=box.getCenter(new T.Vector3());
      const size=box.getSize(new T.Vector3()),[L,B,H]=bodies[bodyKind(p)];
      const factor=min(2*L/size.z,2.5*B/size.x,1.24*H/size.y);
      if(!(factor>0&&isFinite(factor))){dispose(asset);throw Error('Model o‘lchami yaroqsiz')}
      if(!builtIn){
        oriented.scale.setScalar(factor);oriented.position.set(-center.x,-box.min.y,-center.z).multiplyScalar(factor);
      }
      const lid=asset.getObjectByName('Hood'),stopper=asset.getObjectByName('OilCap'),hole=asset.getObjectByName('OilPort');
      imported=new T.Group();imported.add(oriented);scene.add(imported);
      imported.userData.wheels=[];
      if(lid&&stopper&&hole){
        imported.userData.rig={lid,stopper,hole,base:stopper.position.clone()};
      }
      oriented.traverse(node=>{
        if(/^Wheel_[LR][FR]$/.test(node.name))imported.userData.wheels.push(node);
      });
      report('GLB · aylantirish uchun suring');
      if(document.getElementById('carSample'))garage.preview();else invalidate();
    }catch(e){if(e.name!=='AbortError'){report('GLB ochilmadi · servis modeli');console.warn('Servis modeli ishlatiladi.',e.message)}}
  }
  function prepare(p){
    const kind=bodyKind(p);
    const color=p.carColor?parseInt(p.carColor.slice(1),16):[0xdde5ed,0x256196,0x9bafbc,0xa3261a,0xdce0e7,0x354254][+p.id]||0x176673;
    const diesel=/TDI|activ-d/i.test(p.detail);
    const key=[kind,color,diesel].join();
    if(styleKey!==key){build(kind,color,diesel);styleKey=key}
    loadCar(p);
  }
  function draw(p,{x,y,scale,yaw,tilt,open,unseal,travel=0,external=true}){
    prepare(p);
    for(const axle of wheels)axle.rotation.x=travel*54;
    if(seat){
      hinge.rotation.y=1.53*min(1,1.52*open);
      const show=max(0,(unseal-.51)/.49);
      funnel.scale.setScalar(show);funnel.visible=show>.01;funnel.position.fromArray(port);
      seat.rotation.x=-1.42*max(0,(open-.28)/.72);
    }else hinge.rotation.x=-1.27*open;
    cap.position.fromArray(port);cap.position.y+=unseal*.37;cap.rotation.y=unseal*8;
    cap.visible=unseal<1;cap.scale.setScalar(1-unseal**3);
    root.rotation.set(tilt,yaw,0,'XYZ');
    root.position.set(0,-dimensions[2]*.46,0).applyEuler(root.rotation);
    root.updateMatrixWorld(true);
    camera.fov=360/PI*Math.atan(h/scale/22);
    camera.setViewOffset(w,h,w/2-x,h/2-y,w,h);
    camera.updateMatrixWorld(true);
    const rig=imported?.userData.rig;
    root.visible=!(imported&&(external||rig));
    if(imported){
      imported.visible=!root.visible;
      imported.rotation.copy(root.rotation);
      imported.position.copy(root.position);
      if(rig){
        rig.lid.rotation.x=-1.27*open;
        rig.stopper.position.copy(rig.base);
        rig.stopper.position.y+=unseal*.37;
        rig.stopper.rotation.y=unseal*8;
        rig.stopper.scale.setScalar(1-unseal**3);
        rig.stopper.visible=unseal<1;
      }
      if(imported.visible)for(const wheel of imported.userData.wheels)wheel.rotation.x=travel*54;
    }
    if(gpu)gpu.render(scene,camera);else software();
    function project(pos){
      const v=new T.Vector3(...pos).applyMatrix4(root.matrixWorld).project(camera);
      return {x:w*(1+v.x)*.5,y:h*(1-v.y)*.5};
    }
    shadow.clearRect(0,0,w,h);
    const [L,B,H,R,wb]=dimensions;
    const s0=project([0,0,-L]),s1=project([0,0,L]),ang=Math.atan2(s1.y-s0.y,s1.x-s0.x);
    function spot(x,y,a,b,opacity){
      shadow.save();shadow.translate(x,y);shadow.rotate(ang);shadow.scale(a,b);
      const g=shadow.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba(7,18,26,'+opacity+')');g.addColorStop(.48,'rgba(15,25,30,'+(opacity*.66)+')');
      g.addColorStop(1,'rgba(25,38,42,0)');shadow.fillStyle=g;shadow.fillRect(-1,-1,2,2);shadow.restore();
    }
    const mid=project([0,0,0]);
    spot(mid.x,mid.y,scale*L*1.25,scale*B*(.42+tilt),.48);
    for(const s of [-1,1])for(const j of [-1,1]){
      const v=project([s*(B-.09),0,j*wb*.5+.026]);
      spot(v.x,v.y,scale*.61,scale*.132,.58);
      spot(v.x,v.y,scale*.256,scale*.071,.92);
    }
    const point=project(seat&&unseal>=.999?add(port,[-.66,.567,0]):port);
    if(rig){
      const v=rig.hole.getWorldPosition(new T.Vector3()).project(camera);
      point.x=w*(1+v.x)*.5;point.y=h*(1-v.y)*.5;
    }
    point.r=scale*.071;return point;
  }
  return {resize,draw,prepare};
})();
