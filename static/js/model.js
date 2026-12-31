const model = (()=>{
  var { Group, Scene, PerspectiveCamera, BufferAttribute, BufferGeometry, ShaderMaterial, DoubleSide, FrontSide, Mesh, LatheGeometry, Vector2, Float32BufferAttribute, BoxGeometry, CylinderGeometry, CanvasTexture, WebGLRenderer, Vector3, Points } = ENOC_3D;

  // software.js
  function software(canvas3, group2, camera2, tex2, rear2, gold2) {
    const ctx2 = canvas3.getContext("2d"), textures = /* @__PURE__ */ new WeakMap(), scratch = /* @__PURE__ */ new WeakMap();
    const { max: max2, min: min2, floor, ceil, exp: exp2, abs } = Math;
    const pixels = (t) => {
      const c = t.value.image;
      if (!textures.has(c)) textures.set(c, c.getContext("2d").getImageData(0, 0, c.width, c.height).data);
      return textures.get(c);
    };
    const gauss = (x2) => exp2(-x2 * x2);
    let depth2, img;
    return function(w2, h2, x2, y2, size2) {
      const res = min2(1.5, 860 / size2, max2(1, devicePixelRatio)), W = ceil(res * w2), H = ceil(res * h2);
      if (!depth2 || W !== canvas3.width || H !== canvas3.height) {
        canvas3.width = W;
        canvas3.height = H;
        depth2 = new Float32Array(W * H);
        img = ctx2.createImageData(W, H);
      } else {
        depth2.fill(0);
        img.data.fill(0);
      }
      let fg = pixels(tex2), bg = pixels(rear2);
      const image = img.data, scale = res * size2 / 1540, au = gold2.value;
      group2.updateMatrixWorld(true);
      group2.traverseVisible((node) => {
        if (!node.isMesh) return;
        const geo = node.geometry, m = node.matrixWorld.elements, kind = node.material.uniforms.kind.value;
        const positions = geo.attributes.position.array, normals = geo.attributes.normal.array, occ = geo.attributes.ambientOcclusion.array, idx2 = geo.index?.array;
        const nv2 = positions.length / 3;
        if (!scratch.has(geo)) scratch.set(geo, new Float32Array(nv2 * 7));
        const s = scratch.get(geo);
        for (let i = 0; i < nv2; i++) {
          const j = i * 3, k = i * 7, px = positions[j], py = positions[j + 1], pz = positions[j + 2];
          const X = m[0] * px + m[4] * py + m[8] * pz + m[12], Y = m[1] * px + m[5] * py + m[9] * pz + m[13], Z = m[2] * px + m[6] * py + m[10] * pz + m[14];
          const z = 1 / (1 - Z / 4100);
          s[k] = x2 * res + scale * X * z;
          s[k + 1] = y2 * res - scale * Y * z;
          s[k + 2] = z;
          let a = normals[j], b = normals[j + 1], c = normals[j + 2];
          const nx = m[0] * a + m[4] * b + m[8] * c, ny = m[1] * a + m[5] * b + m[9] * c, nz = m[2] * a + m[6] * b + m[10] * c;
          const rx = 2 * nx * nz + X / 4100, ry = 2 * ny * nz + Y / 4100;
          let l = max2(0, -nx * 0.41 + ny * 0.7 + nz * 0.6), shine = (gauss((rx + 0.65) * 5) * 0.18 + gauss((rx - 0.58) * 6) * 0.24 + gauss((ry - 0.79) * 6) * 0.23 + gauss((ry + 0.73) * 9) * 0.12) * max2(0, nz);
          let lit = 0.325 + 0.39 * l + 0.11 * nz + 0.086 * ny + 0.12 * max2(nx, 0) + shine + 0.28 * max2(0, nx) ** 8 + 0.28 * max2(0, -nx) ** 8;
          if (kind === 1) lit += 0.05;
          if (kind === 3) lit *= 0.8;
          if (kind === 4) lit = 0.125;
          s[k + 3] = lit * occ[i];
          s[k + 4] = 0.72 + l * 0.32 + shine * 0.18;
          s[k + 5] = px;
          s[k + 6] = py;
        }
        const count = idx2 ? idx2.length : nv2;
        for (let i = 0; i < count; i += 3) {
          let a = (idx2 ? idx2[i] : i) * 7, b = (idx2 ? idx2[i + 1] : i + 1) * 7, c = (idx2 ? idx2[i + 2] : i + 2) * 7;
          const ax = s[a], ay = s[a + 1], bx = s[b], by = s[b + 1], cx = s[c], cy = s[c + 1];
          let x1 = bx - ax, y1 = by - ay, x22 = cx - ax, y22 = cy - ay, det = x1 * y22 - x22 * y1;
          if (det >= 0 && kind !== 2 && kind !== 5 || abs(det) < 1e-4) continue;
          const x0 = max2(0, ceil(min2(ax, bx, cx))), y0 = max2(0, ceil(min2(ay, by, cy))), x3 = min2(W - 1, floor(max2(ax, bx, cx))), y3 = min2(H - 1, floor(max2(ay, by, cy)));
          if (x3 < x0 || y3 < y0) continue;
          const pz = positions[a / 7 * 3 + 2], sticker = kind === 0 && abs(pz) > (shape?shape.depth*.36:157), atlas = pz > 0 ? fg : bg;
          const inv = 1 / det;
          for (let iy = y0; iy <= y3; iy++) {
            const left = (iy - ay) * x22, right = (iy - ay) * x1;
            for (let ix = x0; ix <= x3; ix++) {
              const k = iy * W + ix, v = ((ix - ax) * y22 - left) * inv, u = (right - (ix - ax) * y1) * inv, t = 1 - v - u;
              if (v < -1e-5 || u < -1e-5 || t < -1e-5) continue;
              const z = t * s[a + 2] + v * s[b + 2] + u * s[c + 2];
              if (z <= depth2[k]) continue;
              depth2[k] = z;
              const off = 4 * k, lit = t * s[a + 3] + v * s[b + 3] + u * s[c + 3];
              let r = lit * (au ? 285 : 213), g = lit * 235, bl = lit * (au ? 123 : 248);
              if(shape?.views===1 && kind===0 && pz<0){
                const shine=Math.max(0,lit-.8)*70;
                r=shape.paint[0]*lit+shine;g=shape.paint[1]*lit+shine;bl=shape.paint[2]*lit+shine;
              }else if (sticker) {
                let X = t * s[a + 5] + v * s[b + 5] + u * s[c + 5] + 460, Y = 532 - (t * s[a + 6] + v * s[b + 6] + u * s[c + 6]);
                if(shape){X=792*(.5+(X-460)/shape.width);Y=1120*(.5+(Y-532)/1540)}
                if (X >= 0 && Y >= 0 && X < 792 && Y < 1120) {
                  const j = 4 * (floor(Y) * 792 + (pz < 0 ? 791 - floor(X) : floor(X)));
                  if (atlas[j + 3] > 80) {
                    const power = t * s[a + 4] + v * s[b + 4] + u * s[c + 4];
                    r = atlas[j] * power;
                    g = atlas[j + 1] * power;
                    bl = atlas[j + 2] * power;
                  }
                }
              } else if (kind === 2) {
                const U = (ix + 0.4 * iy) / size2;
                r = 218 + 35 * Math.sin(24 * U);
                g = 111 + 53 * Math.sin(24 * U);
                bl = 12;
              }
              if(reveal.value>0 && (kind===0||kind===4)){
                const {x:cr,y:cg,z:cb}=fluid.value;
                const X=(ix-x2*res)/scale/485,Y=(y2*res-iy)/scale;
                const level=Y-fill.value+motion.value.y*X+(.9+Math.min(12,abs(motion.value.y)*.36))*Math.sin(X*6+motion.value.x);
                const shine=Math.exp(-abs(level)/17)*125+Math.max(0,lit-.72)*120;
                const power=kind===4?.59+.29*Math.sin(14*X+motion.value.x):.7+.16*Math.sin(X*6+motion.value.x*.15);
                const amount=reveal.value*(kind===4?.95:.81);
                const liquid=level<0||kind===4;
                r+=(shine+(liquid?cr*power*303:185)-r)*amount;
                g+=(shine+(liquid?cg*power*230:204)-g)*amount;
                bl+=(shine+(liquid?cb*power*151:209)-bl)*amount;
              }
              image[off] = r;
              image[off + 1] = g;
              image[off + 2] = bl;
              image[off + 3] = 255;
            }
          }
        }
      });
      ctx2.putImageData(img, 0, 0);
    };
  }

  // scene.js
  var pi = Math.PI;
  var $ = (s) => document.querySelector(s);
  // Fetch the legacy container only for a product without its own GLB.
  // Keep a single promise while several shelf slots request the same model.
  let housing;
  function baseMesh(){
    return housing??=fetch('/static/assets/housing-1.bin',{cache:'force-cache'}).then(async r=>{
      if(!r.ok)throw Error('Model ochilmadi');
      const buf=await r.arrayBuffer();
      const [nv,ni]=new Uint32Array(buf,0,2);
      if(nv<1||nv>65535||ni%3||8+nv*13+ni*2!==buf.byteLength)throw Error('Modelning o‘lchami mos kelmadi');
      const pos=Float32Array.from(new Int16Array(buf,8,nv*3),x=>x/32);
      const norm=Float32Array.from(new Int16Array(buf,8+nv*6,nv*3),x=>x/32767);
      const ao=Float32Array.from(new Uint8Array(buf,8+nv*12,nv),x=>x/255);
      mainGeo=geometry(pos,norm,ao,new Uint16Array(buf.slice(8+nv*13)));
    }).catch(e=>{housing=null;throw e});
  }
  var group = new Group();
  var scene = new Scene();
  var camera = new PerspectiveCamera(25, 1, 100, 14e3);
  scene.add(group);
  var stat = (name, n, geo) => geo.setAttribute(name, new BufferAttribute(n, name === "ambientOcclusion" ? 1 : 3));
  function geometry(data, normal, occ, indices) {
    const geo = new BufferGeometry();
    stat("position", data, geo);
    stat("normal", normal, geo);
    stat("ambientOcclusion", occ, geo);
    if (indices) geo.setIndex(new BufferAttribute(indices, 1));
    return geo;
  }
  const fill={value:445},photoWidth={value:0},paint={value:new Vector3()},thickness={value:201};
  let shape=null;
  let mainGeo;
  const fluid={value:new Vector3(1,.5,.05)}, motion={value:new Vector3()}, reveal={value:0};
  var tex = { value: null };
  const sideR={value:null},sideL={value:null},upper={value:null},lower={value:null},multi={value:0};
  var rear = { value: null };
  var gold = { value: 0 };
  var depth = { value: 0 };
  var phaseUniform = { value: 0 };
  const shelfLight = { value: 0 };
  var vertexShader = `
 attribute float ambientOcclusion;
 varying vec3 surface;
 varying vec3 point, norm, view;
 varying float occ;
 void main(){
   surface=normal;point=position;
   norm=normalMatrix*normal;
   occ=ambientOcclusion;
   vec4 p=modelViewMatrix*vec4(position,1.);
   view=-p.xyz;
   gl_Position=projectionMatrix*p;
 }`;
  var fragmentShader = `
 varying vec3 surface;
 varying vec3 point,norm,view;
 varying float occ;
 uniform sampler2D sticker;
 uniform sampler2D info,sideR,sideL,upper,lower;
 uniform float multi;
 uniform float gold,kind,depth,scatter,reveal,shelfLight;
 uniform vec3 fluid, motion, paint;
 uniform float fill,photoWidth,thickness;
 // World-height liquid surface with damped lateral slosh and a bright meniscus.
 float noise(vec2 p);
 vec3 liquid(vec3 eye,vec3 n,vec3 wall,float shine,float facing){
   float x=-eye.x/485., z=(4100.-eye.z)/257.;
   float phase=motion.x;
   float energy=min(1.,(abs(motion.y)+abs(motion.z))*.028);
   float ripple=sin(5.5*x+phase*2.1+z)*(.6+10.*energy)+cos(4.*z-phase*1.4+x*3.)*(.48+5.*energy);
   float level=-eye.y-fill+motion.y*x+motion.z*z+ripple-7.*pow(abs(n.x),3.);
   float side=abs(n.x);
   float rim=pow(1.-facing,2.);
   float caustic=sin(5.*x+z+sin(phase+x*7.)*.16)*.5+.5;
   vec3 deep=fluid*vec3(.32,.09,.03);
   vec3 amber=mix(deep,fluid,clamp(.43+.38*caustic+.21*side,0.,1.));
   amber+=vec3(.25,.15,.014)*exp(-pow(abs(level+160.)/241.,2.));
   amber+=vec3(.97,.68,.25)*exp(-abs(level)/21.);
   amber+=vec3(.94,.81,.51)*exp(-abs(level-4.)/3.);
   amber+=vec3(.26,.15,.03)*pow(caustic,19.);
   amber*=.72+.28*smoothstep(-740.,-171.,level);
   amber+=vec3(.82,.58,.11)*exp(-abs(level+fill+621.)/123.);
   float bubble=length(fract(vec2(eye.x*.018,level*.013+phase*.06))-.5);
   amber+=vec3(.85,.57,.22)*exp(-abs(bubble-.053)*170.)*step(.88,noise(floor(vec2(eye.x*.018,level*.013+phase*.06))));
   amber+=vec3(.66,.38,.10)*exp(-abs(level+8.)/2.4);
   vec3 empty=vec3(.67,.76,.77)+vec3(.14,.16,.18)*n.y;
   vec3 layer=mix(amber,empty,smoothstep(3.,14.,level));
   float edge=pow(max(0.,1.-abs(n.z)),1.5);
   return mix(layer,wall,.12+rim*.45)+vec3(.79,.95,1.)*(shine*.86+edge*.11);
 }
 float gauss(float x){return exp(-x*x);}
 float noise(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 void main(){
  vec3 n=normalize(norm),v=normalize(view),r=reflect(-v,n);
  float grain=noise(gl_FragCoord.xy)-.5;
  if(kind>4.5){
    float a=atan(point.z,point.x);
    float brush=sin(a*9.+.1*sin(point.z*.24)+r.y*6.)*.12;
    float stripe=pow(abs(sin(a*2.+r.x*2.)),8.);
    float rim=smoothstep(88.,97.,length(point.xz));
    float metal=.72+brush+stripe*.24+grain*.14+.13*r.y;
    metal+=rim*(.06+.1*sin(a*98.));
    gl_FragColor=vec4(vec3(.94,.975,1.)*metal,1.);
    return;
  }
  if(scatter>0.&&grain+.5<scatter)discard;
  float facing=clamp(dot(v,n),0.,1.);
  float fres=pow(1.-facing,3.);
  float top=dot(n,normalize(vec3(-.43+shelfLight,.72,.63)));
  float edge=dot(n,normalize(vec3(.86,.35,-.55)));
  float side=dot(n,normalize(vec3(-.9,.25,-.62)));
  float base=.285+.39*max(top,0.)+.084*n.y+.108*n.z+.12*max(n.x,0.);
  float strip=gauss((r.x+.62)*6.)*smoothstep(-.4,.35,r.z);
  float key=gauss((r.x-.60+shelfLight)*7.)*smoothstep(-.4,.35,r.z);
  float panel=gauss((r.y-.79)*7.)*smoothstep(-.27,.6,r.z);
  float bounce=gauss((r.y+.69)*9.)*smoothstep(-.6,.45,r.z);
  float soft=gauss((r.x+.56)*2.5)*gauss((r.y-.14)*1.35)*smoothstep(-.31,.3,r.z);
  float shine=.137*strip+.23*key+.26*panel+.105*bounce+.145*soft;
  float rim=.42*pow(max(edge,0.),5.)+.53*pow(max(side,0.),6.)+.21*fres;
  vec3 steel=mix(vec3(.80,.91,.96),vec3(1.07,.89,.42),gold);
  if(photoWidth>0.)steel=mix(steel,paint,.95);
  vec3 col=steel*(base+shine*.57)+vec3(1.,1.,.995)*shine*.43;
  col+=vec3(.80,1.,1.)*rim;
  col+=grain*.036;
  float light=occ;
  if(kind<.5){
    vec2 uv=vec2((point.x+460.)/792.,(point.y+588.)/1120.);
    if(photoWidth>0.)uv=vec2(.5+point.x/photoWidth,.5+point.y/1540.);
    if(point.z<0.)uv.x=1.-uv.x;
    vec4 atlas=point.z>0.?texture2D(sticker,uv):texture2D(info,uv);
    if(abs(point.z)>(photoWidth>0.?thickness*.22:168.)&&all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.)))){
     vec3 printColor=atlas.rgb*(.68+.30*max(top,0.)+.07*n.z)+vec3(.21*shine+.1*rim+.017*grain);
     if(photoWidth>0.){
       printColor=atlas.rgb*(.975+.025*max(top,0.))+.033*shine+.022*rim;
       col=mix(col,printColor,atlas.a*smoothstep(.22,.46,abs(point.z)/thickness));
     }else col=mix(col,printColor,atlas.a);
    }
    if(multi>.5){
      vec3 axes=abs(normalize(surface));
      float z=point.z/(2.*thickness);
      vec2 sideUV=vec2(.5-sign(surface.x)*z,.5+point.y/1540.);
      vec2 endUV=vec2(.5+sign(surface.y)*point.x/photoWidth,.5-z);
      vec3 sideColor=surface.x>0.?texture2D(sideR,sideUV).rgb:texture2D(sideL,sideUV).rgb;
      vec3 endColor=surface.y>0.?texture2D(upper,endUV).rgb:texture2D(lower,endUV).rgb;
      vec3 wrap=mix(sideColor,endColor,smoothstep(-.14,.14,axes.y-axes.x));
      col=mix(col,wrap*(.965+.035*max(top,0.))+.032*shine,smoothstep(-.12,.12,max(axes.x,axes.y)-axes.z));
    }
    if(reveal>.001){
      float body=1.-smoothstep(515.,692.,point.y);
      float pane=body*(.97-(photoWidth>0.?.21:.42)*atlas.a*step(160.,abs(point.z)))*reveal;
      col=mix(col,liquid(view,n,col,shine,facing),pane);
      light=mix(light,1.,.42*pane);
    }
    float collar=1.-smoothstep(128.,200.,length(point.xz+vec2(347.,0.)));
    light*=1.-.4*collar*smoothstep(620.,685.,point.y)*(1.-depth);
  }else if(kind<1.5){
   col+=vec3(.037+shine*.46);
   if(point.y<-24.)col*=.77;
  }else if(kind<2.5){
    float xx=point.x+point.y*.62+point.z*.51;
    float honey=.5+.5*sin(xx*.010+sin(point.z*.03)*.18);
    float gleam=gauss((xx+75.)*.018)+gauss((xx-335.)*.04);
    col=mix(vec3(.49,.155,.01),vec3(1.,.68,.075),honey)+gleam*vec3(.31,.3,.26);
    col*=.69+.31*smoothstep(0.,.4,occ);
    col+=.15*gauss((occ-.12)*48.)+vec3(.14,.075,0.)*fres;
    col=mix(steel*(base+.12+shine),col,smoothstep(.047,.067,occ));
    light=1.;
  }else if(kind<3.5){col*=.82;}
  else {
    vec2 p=point.xz/99.;
    float a=.51*sin(3.*p.x+motion.x*.74+.015*motion.y)+.31*cos(5.*length(p)+sin(motion.x*.7+p.x)*2.);
    float meniscus=length(p)+a*.036;
    float glint=.59*exp(-abs(a-.47)*19.)+.62*exp(-abs(meniscus-.88)*36.);
    glint+=.29*exp(-abs(p.x+.75+p.y*.17+a*.052)*24.);
    col=mix(vec3(.09,.10,.09),fluid*(.50+.29*a-.28*smoothstep(.6,1.,meniscus))+vec3(1.,.8,.34)*glint*.68,depth);
  }
  col*=clamp(light,0.24,1.);
  gl_FragColor=vec4(col,1.);
 }`;
  function material(kind) {
    return new ShaderMaterial({ uniforms: { kind: { value: kind }, sticker: tex, info: rear, sideR,sideL,upper,lower,multi, gold, depth, fluid, motion, reveal, fill, photoWidth, paint, thickness, shelfLight, scatter: phaseUniform }, vertexShader, fragmentShader, side: kind === 2 || kind === 5 ? DoubleSide : FrontSide });
  }
  var shell = material(0);
  var plastic = material(1);
  const lid=material(1);lid.uniforms.paint={value:new Vector3()};
  var oil = material(2);
  var grey = material(3);
  var black = material(4);
  function add(parent, g, m, x2 = 0, y2 = 0, z = 0) {
    if (!g.attributes.ambientOcclusion) stat("ambientOcclusion", new Float32Array(g.attributes.position.count).fill(1), g);
    const o = new Mesh(g, m);
    o.position.set(x2, y2, z);
    parent.add(o);
    return o;
  }
  var solid=new Mesh(new BufferGeometry(),shell);
  group.add(solid);
  var head = new Group();
  group.add(head);
  var turn = (parent, profile, m, x2, y2) => add(parent, new LatheGeometry(profile.map(([r, h2]) => new Vector2(r, h2)), 96), m, x2, y2, 0);
  turn(head, [[0, 30], [107, 30], [113, 28], [116, -31], [127, -31], [130, -27], [130, -22], [125, -18], [124, 34], [122, 38], [113, 41], [104, 41], [101, 39], [0, 39]], lid, 0, 0);
  function ribGeometry() {
    let p = [], indices = [];
    const profile = [[124, -19], [127, -17], [126, 32], [123, 37]], count = 72;
    for (let k = 0; k < 4; k++) for (let j = 0; j < count * 4; j++) {
      const a = pi * 2 * (j + 0.15) / count / 4, r = profile[k][0] + (j % 4 < 2 ? 2 : -3), n = p.length / 3, u = n + 1 - (j === count * 4 - 1 ? count * 4 : 0);
      p.push(r * Math.sin(a), profile[k][1], r * Math.cos(a));
      if (k < 3) indices.push(n, u, n + count * 4, u, u + count * 4, n + count * 4);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  add(head, ribGeometry(), lid);
  var ring = new Group();
  group.add(ring);
  turn(ring, [[118, -11], [129, -11], [130, -9], [130, 7], [128, 10], [119, 10], [118, -11]], grey, 0, 0);
  for (let i = 0; i < 9; i++) {
    const a = i * pi * 2 / 9;
    const pad = add(ring, new BoxGeometry(31, 8, 3), plastic, 130 * Math.sin(a), 5, 130 * Math.cos(a));
    pad.rotation.y = a;
  }
  // A circular membrane made of parallel strips. The rolling fold travels
  // across the rim, leaving a narrow bonded edge on the left.
  const strips=54,across=24,foilGeo=new BufferGeometry(),foilIndex=[];
  const foilPos=new BufferAttribute(new Float32Array((strips+1)*(across+1)*3),3);
  foilGeo.setAttribute('position',foilPos);
  for(let i=0;i<strips;i++)for(let j=0;j<across;j++){
    const a=i*(across+1)+j,b=a+across+1;
    foilIndex.push(a,a+1,b,b,a+1,b+1);
  }
  foilGeo.setIndex(foilIndex);
  const foil=add(group,foilGeo,material(5));foil.frustumCulled=false;
  let lastPeel=-1;
  function foldFoil(t){
    if(t===lastPeel)return;
    lastPeel=t;
    const hinge=99-193*t,angle=2.88*Math.min(1,3*t),radius=12;
    for(let i=0;i<=strips;i++){
      const u=198*i/strips-99,span=Math.sqrt(99*99-u*u);
      for(let j=0;j<=across;j++){
        const z=span*(2*j/across-1);
        const d=Math.max(0,u-hinge+Math.sin(.28*z)*t*3);
        const bend=Math.min(angle,d/radius),tail=d-radius*bend;
        const ripple=.45*Math.sin(z*.22+u*.19)+.28*Math.cos(z*.56-u*.23);
        const lifted=radius*(1-Math.cos(bend))+tail*Math.sin(bend);
        foilPos.setXYZ(i*(across+1)+j,u-d+radius*Math.sin(bend)+tail*Math.cos(bend),
          lifted+ripple*(1+4*bend/3)+t*2*Math.sin(z*.1),z);
      }
    }
    foilPos.needsUpdate=true;foilGeo.computeVertexNormals();
  }
  const neck=new Group();group.add(neck);
  turn(neck, [[105, 688], [105, 736], [102, 740], [98, 740], [96, 735], [96, 680]], grey, -347, 0);
  for (let i = 0; i < 4; i++) turn(neck, [[103, 0], [110, 4], [110, 6], [104, 8]], plastic, -347, 697 + i * 10);
  add(neck, new CylinderGeometry(94, 94, 4, 64), black, -347, 707, 0);
  var makeCanvas = (w2, h2) => Object.assign(document.createElement("canvas"), { width: w2, height: h2 });
  function texture(c) {
    if(tightMemory&&c.height>800){
      const smaller=makeCanvas(528,747);
      smaller.getContext('2d').drawImage(c,0,0,528,747);
      c=smaller;
    }
    const m = new CanvasTexture(c);
    m.anisotropy = 4;
    return m;
  }
  var lineName = (p) => p.name.startsWith(p.family) ? p.name : p.family + " " + p.name;
  // The GLB path contains the reconstruction digest. A price change does not
  // invalidate it. Generated labels are scoped to the current product object.
  const tightMemory=navigator.deviceMemory<=2;
  const handheld=matchMedia('(pointer:coarse), (max-width:760px)').matches;
  const MiB=1024*1024;
  const cpuLimit=(tightMemory?34:handheld?58:96)*MiB;
  const gpuLimit=(tightMemory?18:handheld?34:64)*MiB;
  const decoded=new Map(),resident=new Map(),pending=new Map();
  const assetKey=i=>items[i]?.glb&&shared.online?'/model/'+items[i].glb+'.glb':items[i];
  const cached=i=>decoded.get(assetKey(i));
  function touch(pool,key,v){
    pool.delete(key);
    pool.set(key,v);
  }
  function releaseGPU(key){
    const maps=resident.get(key);
    if(!maps)return;
    resident.delete(key);
    maps.shape?.geo.dispose();
    for(const t of maps)t.dispose();
  }
  function trim(pool,limit,max,keep){
    const cpu=pool===decoded;
    let bytes=0;
    for(const maps of pool.values())bytes+=cpu?maps.cpuBytes:maps.gpuBytes;
    for(const [key,maps] of pool){
      if(bytes<=limit&&pool.size<=max)break;
      if(key===keep||key===boundKey)continue;
      bytes-=cpu?maps.cpuBytes:maps.gpuBytes;
      releaseGPU(key);
      if(cpu)decoded.delete(key);
    }
  }
  function prepare(i){
    const key=assetKey(i),hit=decoded.get(key);
    if(hit){
      touch(decoded,key,hit);
      return Promise.resolve(hit);
    }
    if(!pending.has(key)){
      const work=loadTextures(i).then(maps=>{
        const b=maps.shape;
        const mesh=b?b.pos.byteLength+b.norm.byteLength+b.idx.byteLength+b.pos.length/3*4:0;
        const pixels=maps.reduce((total,t)=>total+t.image.width*t.image.height*4,0);
        maps.cpuBytes=mesh+pixels;
        maps.gpuBytes=mesh+Math.ceil(pixels*4/3); // includes mip levels
        decoded.set(key,maps);
        trim(decoded,cpuLimit,handheld?8:12,key);
        return maps;
      }).finally(()=>pending.delete(key));
      pending.set(key,work);
    }
    return pending.get(key);
  }
  async function loadTextures(i) {
    const p = items[i];
    if(p.glb&&shared.online){
      try{
        const b=await bottleFile.load(p.glb);
        const maps=b.images.map(texture);
        // A front-only GLB uses the plastic material on its unprinted back.
        if(b.views===1)maps.push(texture(makeCanvas(1,1)));
        b.geo=geometry(b.pos,b.norm,new Float32Array(b.pos.length/3).fill(1),b.idx);
        b.images=maps.slice(0,b.images.length).map(t=>t.image);
        maps.shape=b;return maps;
      }catch(e){throw new Error('3D model yuklanmadi.',{cause:e})}
    }
    const im = new Image();
    const src=p.front || (Number.isInteger(p.label)&&p.label>=0&&p.label<6?'/static/assets/atlas-1-'+p.label+'.webp':'');
    if(src)im.src=src;
    await Promise.all([baseMesh(),src&&im.decode()]);
    const front = makeCanvas(792, 1120), c = front.getContext("2d");
    const path = new Path2D(p.label === 0 ? "M31 164 Q31 118 50 110 Q156 59 365 19 Q395 14 404 29 Q546 204 675 467 L277 693 C239 718 244 779 293 780 L729 789 L711 1084 Q711 1100 690 1100 L61 1102 Q43 1102 43 1085 L40 841 C40 801 88 815 88 778 C88 743 39 769 39 736 Z" : "M40 158 Q41 120 64 110 Q205 46 378 22 Q411 16 432 48 Q580 232 692 478 L296 710 Q262 744 298 763 L738 772 L724 1082 Q723 1097 703 1097 L89 1097 Q48 1097 48 1061 L48 852 Q48 804 104 778 Q46 772 46 727 Z");
    c.save();
    if(!p.front)c.clip(path);
    if(im.naturalWidth) c.drawImage(im,0,0,792,1120);
    else {
      const grad=c.createLinearGradient(0,200,550,960);
      grad.addColorStop(0,'#102932'); grad.addColorStop(.55,p.color); grad.addColorStop(1,'#102932');
      c.fillStyle=grad; c.fillRect(0,0,792,1120);
      c.fillStyle='white'; c.font='800 74px Manrope'; c.fillText(p.brand||p.company?.name||p.family,82,235,520);
      c.font='600 42px Manrope'; c.fillText(p.family.toUpperCase(),82,356,430);
      c.font='800 78px Manrope'; c.fillText(p.name,82,460,510);
      c.font='700 50px Manrope'; c.fillText((p.std[0]||''),82,546,355);
      c.fillStyle=p.oil; c.fillRect(0,810,792,14);
      c.fillStyle='white'; c.font='800 132px Manrope'; c.fillText(p.grade,90,1000,580);
    }
    c.restore();
    const back = makeCanvas(792, 1120), g = back.getContext("2d");
    g.fillStyle = p.color;
    g.beginPath();
    g.roundRect(68, 465, 670, 630, 31);
    g.fill();
    g.fillStyle = "white";
    g.font = "800 46px Manrope, sans-serif";
    g.fillText(lineName(p).toUpperCase(), 104, 542, 595);
    g.font = "700 36px Manrope, sans-serif";
    g.fillText("SAE " + p.grade + "   /   " + (p.std[0]||''), 104, 599);
    g.font = "600 20px Manrope, sans-serif";
    const specs = [["MOTOR MOYI", fmt(p.litres??(defaultsFor(p)?4:null)," L")], ["Asosi", p.type], ["Dvigatel", p.motor], ["40 °C dagi qovushqoqlik", fmt(p.values[1]," mm²/s")], ["100 °C dagi qovushqoqlik", fmt(p.values[2]," mm²/s")], ["Chaqnash harorati", fmt(p.values[3]," °C")], ["Qotish harorati", fmt(p.values[4]," °C")]];
    specs.forEach(([k, v], j) => {
      let y2 = 665 + j * 52;
      g.textAlign = "left";
      g.fillText(k, 105, y2);
      g.textAlign = "right";
      g.fillText(v, 703, y2);
      g.fillRect(105, y2 + 14, 598, 1);
    });
    g.textAlign = "left";
    g.fillText((p.brand||p.company?.name||"") + "     /     " + p.family.toUpperCase() + "     •     " + p.grade, 105, 1055);
    if(p.back){
      const backImg=new Image();backImg.src=p.back;
      try{await backImg.decode();g.clearRect(0,0,792,1120);g.drawImage(backImg,0,0,792,1120)}catch{}
    }
    return [texture(front), texture(back)];
  }

  var canvas = $("#product");
  var renderer;

  var lowPower = false;
  try {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (gl) {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      lowPower = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    }
    if (gl) renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, context: gl });
  } catch {
  }
  var useCPU = !renderer;

  var cpu;
  if (!renderer) cpu = software(canvas, group, camera, tex, rear, gold);
  var economical = lowPower || useCPU || navigator.deviceMemory<=3 || navigator.hardwareConcurrency<=3;
  let selected, active, boundKey, w, h, lost=false;
  if(renderer){
    // Three restores the context itself. Request fresh draws of the current
    // view after its internal programs and buffers have been reinitialised.
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();lost=true;
      window.dispatchEvent(new Event('enoc:gl-lost'));
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      lost=false;
      window.dispatchEvent(new Event('enoc:gl-restored'));
    });
  }
  async function select(i) {
    const key=assetKey(i);
    if(i===selected&&active===i&&boundKey===key)return;
    selected=i;
    let textures;
    try{textures=cached(i)||await prepare(i)}catch(e){if(selected===i)selected=null;throw e}
    if(i!==selected||key!==assetKey(i))return;
    bindProduct(i,textures);
    trim(decoded,cpuLimit,handheld?8:12,key);
  }
  function bindProduct(i,textures){
    boundKey=assetKey(i);
    touch(decoded,boundKey,textures);
    if(renderer){
      touch(resident,boundKey,textures);
      trim(resident,gpuLimit,handheld?4:7,boundKey);
    }
    [tex.value,rear.value]=textures;
    multi.value=+(textures.length===6);
    [sideR,sideL,upper,lower].forEach((u,j)=>u.value=textures[j+2]||null);
    shape=textures.shape||null;solid.geometry=shape?.geo||mainGeo;
    photoWidth.value=shape?.width||0;thickness.value=shape?.depth||201;
    if(shape){
      paint.value.fromArray(shape.paint).multiplyScalar(1/255);
      lid.uniforms.paint.value.fromArray(shape.capPaint||shape.paint).multiplyScalar(1/255);
    }
    active=i;
    gold.value=+(items[i].label===5);
  }
  // Visibility controls new work, not the lifetime of a decoded asset.
  let shelfWindow=new Set(),shelfViewport;
  function retainShelf(ids){shelfWindow=new Set(ids)}
  function finishShelf(){
    if(shelfViewport){
      const [width,height]=shelfViewport;shelfViewport=null;
      if(width&&height)resize(width,height);
    }
  }
  async function warmShelf(i){
    if(!renderer||lost||!shelfWindow.has(i))return false;
    await prepare(i);
    return !lost&&!!cached(i)&&shelfWindow.has(i);
  }
  function drawShelf(i,output,rotation,light,dolly){
    if(!renderer||lost||!cached(i)||!shelfWindow.has(i)||!document.body.classList.contains('atStore'))return false;
    try{
      bindProduct(i,cached(i));
      shelfViewport??=[w,h];
      if(w!==output.width||h!==output.height||canvas.width!==w||canvas.height!==h){
        w=output.width;h=output.height;
        camera.aspect=w/h;
        renderer.setDrawingBufferSize(w,h,1);
      }
      camera.position.z=4100+dolly;
      shelfLight.value=light;
      render(i,w/2,h*.502,h*.921,.067,rotation,0,0,0);
      const ctx=output.getContext('2d');
      ctx.clearRect(0,0,output.width,output.height);
      ctx.drawImage(canvas,0,0,output.width,output.height);
      return true;
    }finally{
      shelfLight.value=0;camera.position.z=4100;
      // The presentation binds its own selection before drawing. Leaving
      // the shelf bottle bound avoids switching back to a stale texture.
      selected=null;
    }
  }
  function resize(width,height){
    shelfViewport=null;
    w=width; h=height;
    camera.aspect=w/h;
    camera.position.z=4100;
    renderer?.setDrawingBufferSize(w,h,Math.min(economical?1:handheld?1.45:1.6,devicePixelRatio,Math.sqrt((handheld?1050000:1850000)/w/h)));
  }
  function render(i,x,y,size,tilt,spin,roll,open,away){
    if(active!==i||lost) return;
    const options=arguments[9]||{};
    const oilColor=parseInt(items[i].oil.slice(1),16);
    fluid.value.set((oilColor>>16)/255,((oilColor>>8)&255)/255,(oilColor&255)/255);
    reveal.value=options.reveal||0;
    motion.value.set(options.clock||0,options.wave||0,options.surge||0);
    group.rotation.set(tilt,spin,roll,"ZXY");
    const ratio=Number(items[i].litres||4)/Number(items[i].capacity||items[i].litres||4);
    const level=Math.max(-730,Math.min(570,1214*ratio-770));
    fill.value=level*Math.sqrt(Math.cos(tilt)**2+.115*Math.sin(tilt)**2);
    const cx=shape?.cx??-347, baseY=shape?.base??691, k=(shape?.radius||130)/130;
    neck.scale.set(k,k,k);neck.position.set(cx+347*k,baseY-691*k,0);
    foil.visible=!!options.inspect&&open>.02&&(options.peel??0)<1;
    if(foil.visible){
      foil.position.set(cx,baseY+51*k,0);foil.scale.setScalar(k);
      foldFoil(options.peel||0);
    }
    depth.value=open;
    head.position.set(-347-285*away,735+open*290+away*490,0);
    head.rotation.set(.24*open,open*3.6*pi,.24*open);
    if(options.inspect){
      const lift=Math.max(0,(open-.48)/.52),fly=lift*lift*(3-2*lift);
      head.position.set(-347-202*fly,735+open*96+100*fly+43*Math.sin(pi*fly),-65*fly);
      head.rotation.set(.38*fly,pi*(4.9*open-.48*fly),.37*fly);
    }
    head.position.x+=cx+347;
    head.position.y+=baseY-691+44*(k-1);
    if(options.pierce){
      // Touch the near edge with the underside of the inclined cap.
      const t=options.pierce;
      head.position.lerp(new Vector3(cx+117*k,baseY+142*k,0),t);
      head.rotation.set(.38*(1-t),pi*4.42+.42*t,.37+.22*t);
    }
    head.scale.setScalar((1-away)*k);
    head.visible=away<.999;
    ring.position.set(cx,baseY,0);ring.scale.setScalar(k);
    if(renderer){
      camera.fov=360/pi*Math.atan(1540*h/size/8200);
      camera.setViewOffset(w,h,w/2-x,h/2-y,w,h);
      renderer.render(scene,camera);
    } else cpu(w,h,x,y,size);
    // Project the spout through the same transform as the bottle.
    const lip=new Vector3(cx,baseY+47*k,0).applyEuler(group.rotation);
    const scale=size/1540/(1-lip.z/4100);
    const project=(point)=>{
      const q=point.clone().applyEuler(group.rotation),k=size/1540/(1-q.z/4100);
      return {x:x+q.x*k,y:y-q.y*k,scale:k};
    };
    return {x:x+lip.x*scale,y:y-lip.y*scale,scale,mouth:project(new Vector3(cx,baseY+51*k,0)),opening:k,head:project(head.position),
      atlas:tex.value.image,project:(u,v)=>project(shape?new Vector3((u/792-.5)*shape.width,(.5-v/1120)*1540,shape.depth):new Vector3(u-460,532-v,201))};
  }
  let queue=Promise.resolve();
  function demo(p){queue=queue.catch(()=>{}).then(()=>loadDemo(p));return queue}
  async function loadDemo(p){
    if(!document.getElementById('demo'))return;
    const old=assetKey(-1);
    if(old!==undefined){releaseGPU(old);decoded.delete(old)}
    selected=null;items[-1]=p;await select(-1);
    return cached(-1)?.shape?.images[0];
  }
  function rearPreview(){
    const back=cached(active)?.shape?.images[1];
    if(!back)return null;
    const c=active===-1?makeCanvas(110,156):makeCanvas(560,792);c.getContext('2d').drawImage(back,0,0,c.width,c.height);return c.toDataURL('image/webp');
  }
  // Render a clean high-resolution frame, then restore the interactive viewport.
  function packshot(i,angle){
    if(i!==active)return null;
    const width=w,height=h,result=document.createElement('canvas');
    result.width=result.height=1400;
    try{
      resize(1400,1400);renderer?.setDrawingBufferSize(1400,1400,1);
      render(i,700,700,1150,.106,angle,-.112,0,0);
      result.getContext('2d').drawImage(canvas,0,0,1400,1400);
      return result;
    }finally{resize(width,height);invalidate()}
  }
  return {select,resize,render,assetKey,ready:i=>!lost&&!!cached(i),get lost(){return lost},retainShelf,finishShelf,warmShelf,drawShelf,demo,rearPreview,packshot,economical,spout:()=>shape?.cx??-347};
})();
