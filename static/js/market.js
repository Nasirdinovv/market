'use strict';
// Public, read-only catalogue helpers.
window.Market=(()=>{
  const paths={
    grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    cube:'m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10m-4-17 9 5',
    box:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M8 4l9 5v4',
    bag:'M4 7h16l1 14H3z M8 10V6a4 4 0 1 1 8 0v4',
    scan:'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4M3 15v4q0 2 2 2h4m6 0h4q2 0 2-2v-4M3 12h18M8 8h8M8 16h8',
    search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
    filters:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21c0-9 16-9 16 0',
    close:'M6 6l12 12M6 18 18 6',tick:'m4 12 5 5L20 6',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
    arrow:'M3 12h17m-6-6 6 6-6 6',rotate:'M8 6C-1 8 0 16 12 16s13-8 4-10M9 12l4 4-4 4',
    plus:'M12 5v14M5 12h14',minus:'M5 12h14',trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
    chart:'M3 3v18h18M8 17v-5m5 5V6m5 11V9',layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
    van:'M2 17V5h12v12H8m6-9h5l3 5v4h-2M14 17h2m-12 0h-2m6 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    wallet:'M20 8V5L4 7a2 2 0 0 0-1 2v10q0 2 2 2h16V9H4m17 4h-5v4h5',
    team:'M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20c0-9 14-9 14 0M16 4c5 0 5 7 0 7m2 3q4 1 4 6',
    pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
    home:'M3 10l9-8 9 8v11h-6v-7H9v7H3z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    download:'M3 16v5h18v-5M12 3v13m-5-5 5 5 5-5',
    bell:'M3 18q3-2 3-8 0-6 6-6 6 0 6 6 0 6 3 8zM10 21q2 2 4 0M12 2v2',
    exit:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
    copy:'M9 9h11v12H9zM15 6V3H4v12h2',
    edit:'m4 15 12-12 5 5L9 20l-6 1ZM14 5l5 5',
    store:'M3 9l2-6h14l2 6q-2 5-6 1-3 4-6 0-4 4-6-1M5 12v9h14v-9M10 21v-6h4v6',
    shield:'M12 2Q8 5 4 5v7q0 6 8 10 8-4 8-10V5q-4 0-8-3ZM8 12l3 3 5-6'
  };
  const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[k]||'')+'"/></svg>';
  function renderIcons(container=document){container.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon))}
  const num=v=>String(v??0).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
  const uzs=v=>v==null?'—':num(v)+' so‘m';
  const brand=b=>b?.logo?'<img alt="'+esc(b.name)+'" src="'+esc(b.logo)+'">':'<span class="speedMark" aria-hidden="true"><i></i><i></i><i></i></span><strong>'+esc(b?.name||'EPCO')+'</strong>';
  function toast(msg){
    let n=document.getElementById('marketNote');
    if(!n){n=document.createElement('div');n.id='marketNote';n.setAttribute('role','status');document.body.append(n)}
    n.textContent=msg;n.hidden=false;clearTimeout(n.t);n.t=setTimeout(()=>n.hidden=true,3800);
  }
  const read=(key,defaultValue)=>{try{return JSON.parse(localStorage.getItem(key))??defaultValue}catch{return defaultValue}};
  function save(key,data){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
  renderIcons();
  document.addEventListener('click',e=>{const closer=e.target.closest('[data-close]');if(closer)closer.closest('dialog')?.close()});
  return {icon,renderIcons,brand,esc,num,uzs,toast,save,read};
})();
