'use strict';
// Non-3D browsing needs neither the WebGL engine nor the car and oil renderer.
// Load each local classic script once, in dependency order. A failed fetch can retry.
const graphics=(()=>{
  const loaded=new Map();
  let ready=false;
  function script(path){
    if(loaded.has(path))return loaded.get(path);
    const work=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.src='/static/'+path+'.js';
      tag.onload=()=>resolve();
      tag.onerror=()=>{
        loaded.delete(path);
        tag.remove();
        reject(new Error('3D fayli ochilmadi'));
      };
      document.head.append(tag);
    });
    loaded.set(path,work);
    return work;
  }
  async function bottle(){
    await Promise.all([script('assets/three'),script('js/glb')]);
    await script('js/model');
  }
  async function present(){
    if(ready)return;
    const logo=document.querySelector('#epco img');
    const platform=window.ENOC_BOOT?.platform;
    if(logo&&platform){
      logo.alt=platform.name;
      logo.nextSibling.textContent=' '+platform.name;
      const src=platform.logo||(platform.name==='EPCO'?logo.dataset.logo:'');
      if(src)logo.src=src;
      else logo.hidden=true;
    }else if(logo&&!logo.src)logo.src=logo.dataset.logo;
    await bottle();
    await Promise.all([script('js/car'),script('js/liquid')]);
    ready=true;
  }
  const saveData=!!navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType);
  return {bottle,present,get ready(){return ready},saveData};
})();
