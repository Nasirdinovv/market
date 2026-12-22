// A tapered 3D jet. Screen-space end points come from two different perspective
// cameras (spout and filler). Only rasterise a small strip between them.
const liquidJet=(()=>{
  const T=ENOC_3D,canvas=document.getElementById('jet');
  let renderer,scene,cam,uniforms,failed=false;
  function prepare(){
    if(renderer||failed)return;
    try{
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
      if(!gl){failed=true;return}
      scene=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,.01,500);cam.position.z=180;
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
      const geo=new T.BufferGeometry(),positions=[],triangles=[],cols=20;
      for(let i=0;i<=60;i++)for(let j=0;j<=cols;j++){
        const a=2*Math.PI*j/cols,k=i*(cols+1)+j;
        positions.push(Math.cos(a),i/60,Math.sin(a));
        if(i&&j)triangles.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
      }
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(triangles);
      uniforms={oil:{value:new T.Vector3()},start:{value:new T.Vector2()},delta:{value:new T.Vector2()},
        radius:{value:0},visc:{value:0},clock:{value:0}};
      const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
        vertexShader:`
          uniform vec2 start,delta;
          uniform float radius,visc,clock;
          varying vec3 N;
          varying vec2 sampleAt;
          varying float thickness;
          void main(){
            float t=position.y;
            // Project a free jet with initial horizontal velocity and rising fall speed.
            float phase=t*15.-clock;
            float x=t*(1.4-.4*t);
            float y=t*(.18+.82*t);
            float bow=radius*1.4;
            float run=delta.x*(1.4-.8*t)-bow*(1.-2.*t);
            float fall=delta.y*(.18+1.64*t);
            vec2 centre=start+vec2(x,y)*delta;
            centre.x+=radius*.068*sin(phase)*sin(3.14159*t)-bow*t*(1.-t);
            vec2 across=normalize(vec2(fall,-run));
            float velocity=length(vec2(run,fall));
            float initial=length(vec2(delta.x*1.4-bow,delta.y*.18));
            float neck=sqrt(initial/max(initial,velocity));
            thickness=mix(neck,sqrt(neck),visc*.7)*(1.+.065*sin(phase)+.035*cos(phase*2.4)+.20*exp(-24.*t));
            float r=radius*thickness;
            vec3 p=vec3(centre+across*r*position.x,r*position.z);
            N=vec3(across.x*position.x,-across.y*position.x,position.z);
            sampleAt=vec2(position.x,t);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,-p.y,p.z,1.);
          }`,
        fragmentShader:`
          uniform vec3 oil;
          uniform float clock;
          varying vec3 N;
          varying vec2 sampleAt;
          varying float thickness;
          float band(float x,float s){return exp(-x*x*s);}
          void main(){
            vec3 n=normalize(N);
            float t=sampleAt.y;
            float u=sampleAt.x+.042*sin(17.*t-clock);
            float fresnel=pow(1.-abs(n.z),2.);
            float width=thickness*(.92+.22*sin(t*12.-clock));
            vec3 amber=pow(max(vec3(.018),oil),vec3(.65+.92*width));
            vec3 color=amber*(.74+.26*n.z)+vec3(.34,.097,.008)*band(u-.17,9.);
            color*=1.-.71*fresnel;
            color+=vec3(1.,.82,.43)*(.65*band(u+.57,162.)+.37*band(u-.72,220.)+.16*band(u+.27,22.));
            float glint=band(u+.58,800.)+band(u-.80,800.);
            color+=vec3(1.,.98,.86)*glint*(.57+.31*cos(t*13.-clock));
            color+=vec3(.8,.53,.19)*band(u-.18*sin(15.*t),175.)*pow(max(0.,cos(32.*t-clock*2.)),30.);
            gl_FragColor=vec4(color,1.);
          }`});
      const jet=new T.Mesh(geo,material);jet.frustumCulled=false;scene.add(jet);
      renderer.setSize(160,540,false);renderer.compile(scene,cam);
    }catch{failed=true}
  }
  function draw(a,b,oil,k,r,time){
    prepare();if(!renderer||failed)return false;
    const dx=b.x-a.x,dy=b.y-a.y,pad=22,W=Math.abs(dx)+2*pad,H=dy+2*pad;
    const hex=parseInt(oil.slice(1),16);
    uniforms.oil.value.set(hex>>16,(hex>>8)&255,hex&255).multiplyScalar(1/255);
    uniforms.start.value.set(pad+Math.max(0,-dx),pad);
    uniforms.delta.value.set(dx,dy);
    uniforms.radius.value=r;uniforms.visc.value=k;uniforms.clock.value=time*(6.8-k*4.6);
    cam.left=0;cam.right=W;cam.top=0;cam.bottom=-H;cam.updateProjectionMatrix();
    canvas.hidden=false;
    Object.assign(canvas.style,{width:W+'px',height:H+'px',left:(Math.min(a.x,b.x)-pad)+'px',top:(a.y-pad)+'px'});
    renderer.render(scene,cam);return true;
  }
  return {prepare,draw,hide(){canvas.hidden=true}};
})();
