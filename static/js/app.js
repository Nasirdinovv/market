'use strict';
const $ = selector=>document.querySelector(selector);
const all = selector=>[...document.querySelectorAll(selector)];
const clamp = x=>Math.min(1,Math.max(0,x));
const ease = x=>clamp(x)**2*(3-2*clamp(x));
const mix = (a,b,t)=>a+(b-a)*t;
const pad = n=>String(n).padStart(2,'0');
const count=items.length, wrap=n=>(n%count+count)%count;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const stage=$('main'), dialog=$('dialog'), grab=$('#drag');
let w,h,mobile,distance,base,cycle,waves,position=0,goal=0,index=-1,hot=1;
let redrawFlow;
let yaw=0,pitch=0,dragging=null,dirty=true,request=0,prevTime=0;
const stops=[0,.164,.415,.710];
const idle=window.requestIdleCallback?fn=>requestIdleCallback(fn,{timeout:1800}):fn=>setTimeout(fn,120);
function updateText(node,text){if(node.textContent!==text)node.textContent=text}
let orbitTime=0,orbitAngle=0,orbitPitch=0,inspecting=false,carDrag=null;
const orbit=$('#orbit'),carView=$('#carView');
function resetOrbit(){
  orbitTime=orbitAngle=orbitPitch=0;inspecting=false;carDrag=null;
  orbit.querySelector('span').textContent='360°';
  orbit.setAttribute('aria-label','Avtomobilni 360 daraja aylantirish');
}
orbit.onclick=()=>{
  if(inspecting||orbitTime)resetOrbit();
  else{
    orbitTime=performance.now();
    orbit.querySelector('span').textContent='Qaytish';
    orbit.setAttribute('aria-label','Sahnaga qaytish');
  }
  invalidate();
};
carView.onpointerdown=e=>{
  if(orbit.hidden)return;
  carView.setPointerCapture(e.pointerId);
  carDrag={x:e.clientX,y:e.clientY,angle:orbitAngle,pitch:orbitPitch};
};
carView.onpointermove=e=>{
  if(!carDrag)return;
  const dx=e.clientX-carDrag.x;
  if(!inspecting&&Math.abs(dx)<5)return;
  inspecting=true;orbitTime=0;
  orbitAngle=carDrag.angle+dx*(mobile?.0045:.009);
  orbitPitch=Math.max(-.18,Math.min(.52,carDrag.pitch+(e.clientY-carDrag.y)*.005));
  orbit.querySelector('span').textContent='Qaytish';
  orbit.setAttribute('aria-label','Sahnaga qaytish');invalidate();
};
carView.onlostpointercapture=()=>carDrag=null;

function element(tag,text,cls){
  const el=document.createElement(tag);
  if(text!=null) el.textContent=text;
  if(cls) el.className=cls;
  return el;
}
function thumb(p){
  const image=new Image();image.src=thumbOf(p);image.alt='';return image;
}
function rows(dl,p,full=false){
  const [vi,cold,warm,flash,freeze]=p.values;
  const list=[
    ['Qovushqoqlik · 40 °C',fmt(cold,' mm²/s')],['Qovushqoqlik · 100 °C',fmt(warm,' mm²/s')],
    ['Qovushqoqlik indeksi',fmt(vi)],['Chaqnash harorati',fmt(flash,' °C')],
    ['Qotish harorati',fmt(freeze,' °C')],['Moy rangi (taxminiy)',p.tint]
  ];
  if(full) list.unshift(['Ishlab chiqarilgan joy',p.origin],['Toifa',p.category],['Qadoq',p.volume||fmt(p.litres,' L')],['1 L hisobida',p.amounts?.perL!=null?Market.uzs(p.amounts.perL)+(p.amounts.perLUsd?' · '+p.amounts.perLUsd+' USD':''):''],['Kurs',p.amounts?.rate?[p.amounts.rate.value+' UZS / USD',p.amounts.rate.date,p.amounts.rate.source].join(' · '):''],['SKU',p.sku],['Moy turi',p.type],['Dvigatel',p.motor],['SAE',p.grade],['Standartlar',p.std.join(' · ')]);
  if(full&&priceOf(p)){
    list.unshift(['Narxi',priceOf(p)]);
    if(p.discount)list.unshift(['Asl narx',pricing(p).old]);
  }
  dl.replaceChildren();
  for(const [key,val] of list){
    if(!val||val==='—')continue;
    const row=element('div');row.append(element('dt',key),element('dd',val));dl.append(row);
  }
}
function showPoint(info,trigger){
  const product=items[index],record=product.insight?.points?.[info.identifier];
  const point=record?.term===info.value.trim().replace(/\s+/g,' ')?record:null;
  const content=$('#content');
  $('#dialogTitle').textContent=info.value;
  const card=element('section',null,'pointDetail');
  card.append(element('small',[titleOf(product),info.description].filter(Boolean).join(' · ')));
  if(point){
    if(point.summary)card.append(element('h3',point.summary));
    if(point.detail)card.append(element('p',point.detail));
    if(point.context)card.append(element('p',point.context));
    if(point.tip)card.append(element('p',point.tip,'pointTip'));
    if(point.specs)card.append(element('p',point.specs,'pointSpecs'));
    if(point.source?.startsWith('https://')){
      const link=element('a','Standart manbasi ↗','pointSource');
      link.href=point.source;link.target='_blank';link.rel='noopener noreferrer';card.append(link);
    }
    card.append(element('div',(!point.editorial&&product.insight?.model?'Gemini izohi':'Yorliq izohi')+' · Yorliq va qo‘llanmani solishtiring.','pointCredit'));
  }else{
    card.append(element('h3',info.description),element('p',info.value+' · '+titleOf(product)));
    const text=[product.grade,...(product.std||[]),product.litres&&product.litres+' L'].filter(Boolean).join(' · ');
    if(text)card.append(element('p',text,'pointSpecs'));
    card.append(element('p','To‘liq nom va standartlarni mahsulotning texnik hujjati bilan solishtiring.','pointTip'));
  }
  content.replaceChildren(card);
  readers.open('point',trigger);
}
const previewMeta=window.ENOC_BOOT?.preview;
function productUrl(p){return '/?product='+encodeURIComponent(p.id)+(shopTenant?'&company='+encodeURIComponent(shopTenant.slug):'')}
let refreshResults;
function browse(content){
  const query=element('input'),filters=element('div',null,'gradeFilters');
  query.type='search';query.id='catalogSearch';query.placeholder='Mahsulot nomi yoki brend';
  query.setAttribute('aria-label',query.placeholder);
  const number=element('small'),list=element('div',null,'results');
  number.setAttribute('role','status');
  content.append(query,filters,number,list);
  let grade='';
  const normalized=text=>text.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  refreshResults=()=>{
    list.replaceChildren();
    const search=normalized(query.value);
    for(const [i,p] of items.entries()){
      const brand=p.brand||p.cards?.find(c=>c.kind==='brand')?.text||(p.label!=null?'ENOC':'');
      if((grade&&p.grade!==grade)||!normalized(brand+titleOf(p)).includes(search))continue;
      const row=element('div',null,'resultRow');
      const button=element('button',null,'item'+(i===index?' active':''));
      const name=element('span',titleOf(p));
      if(priceOf(p))name.append(element('small',priceOf(p)));
      button.append(thumb(p),name);
      button.onclick=()=>{dialog.close();choose(i)};
      row.append(button);
      if(!previewMeta){
        const link=element('a','Havola ↗','productLink');
        link.href=productUrl(p);link.title=titleOf(p)+' · Ulashish havolasi';
        link.onclick=async e=>{
          if(e.metaKey||e.ctrlKey||e.shiftKey||!navigator.clipboard)return;
          e.preventDefault();
          try{await navigator.clipboard.writeText(link.href);link.textContent='Nusxalandi';setTimeout(()=>link.textContent='Havola ↗',2000)}
          catch{location.href=link.href}
        };
        row.append(link);
      }
      list.append(row);
    }
    number.textContent=list.childElementCount+' ta mahsulot';
    for(const b of filters.children)b.setAttribute('aria-pressed',b.value===grade);
  };
  for(const g of ['',...new Set(items.map(p=>p.grade).filter(Boolean))]){
    const b=element('button',g||'Barchasi');b.value=g;
    b.onclick=()=>{grade=g;refreshResults()};filters.append(b);
  }
  query.oninput=refreshResults;refreshResults();
}
function showDialog(catalog,trigger){
  const p=items[index],content=$('#content');
  content.replaceChildren();
  $('#dialogTitle').textContent=catalog?'Motor moylari':titleOf(p);
  if(catalog)browse(content);
  else{
    const image=thumb(p),cover=element('div',null,'specCover');
    image.alt=titleOf(p);cover.append(image);
    if(p.glb)cover.append(element('small',Number(p.views)===1?'1 surat · Orqa shakli taxminiy, yorliqsiz':Number(p.views)===6?'6 surat: qo‘shimcha rakursli model':'2 surat: taxminiy 3D model'));
    content.append(cover);
    if(p.oilInterval){
      const oil=p.oilInterval;
      content.append(element('p','Moy almashtirish · '+oilRange(oil)+' · '+oilOrigin(oil)),element('p',oil.line));
      if(oil.url){const link=element('a','Manbani ochish ↗','docLink');link.href=oil.url;link.target='_blank';link.rel='noopener';content.append(link)}
    }
    if(!p.oilInterval&&p.grade)content.append(element('p','Moy almashtirish masofasi tasdiqlanmagan. Avtomobil qo‘llanmasiga qarang.'));
    if(p.rearCards?.length){
      const details=element('details',null,'rearMarks');
      details.append(element('summary','Orqa yorliq · '+p.rearCards.length+' ta belgi'));
      const surface=element('div'),rear=p.rearImage||($('#stillProduct').hidden?model.rearPreview():null);
      if(rear){
        const img=new Image();img.src=rear;img.alt='Orqa yorliq';surface.append(img);details.append(surface);
      }
      const marks=element('ol');details.append(marks);
      p.rearCards.forEach(({box:[t,l,b,r],text},j)=>{
        const button=element('button',String(j+1));
        button.style.left=(r+l)/20+'%';button.style.top=(b+t)/20+'%';button.title=text;
        const li=element('li',text);
        button.onclick=()=>{for(const el of marks.children)el.classList.toggle('active',el===li);li.scrollIntoView({block:'nearest'})};
        surface.append(button);marks.append(li);
      });
      content.append(details);
    }
    const dl=element('dl');rows(dl,p,true);
    content.append(dl);
    if(p.specSource){
      const reference=element('a',p.tds||p.pdfIsTds?'Texnik ma’lumotlar · TDS ↗':'Texnik ma’lumotlar · katalog ↗','docLink');
      reference.href=p.specSource;reference.target='_blank';reference.rel='noopener';content.append(reference);
    }
    for(const text of new Set([p.use,p.benefit,p.reference?[p.car,p.detail].filter(Boolean).join(' · '):''])){
      if(text)content.append(element('p',text));
    }
    if(p.values[1]||p.values[2])content.append(element('p','40 °C va 100 °C dagi sonlar moyning kinematik qovushqoqligini ko‘rsatadi. Bir xil haroratda kichikroq qiymat suyuqroq moyni bildiradi.'));
    if(p.reference&&p.car){
      const manual=element('a','Avtomobil qo‘llanmasi ↗','docLink');
      manual.href=p.reference;manual.target='_blank';manual.rel='noopener';content.append(manual);
    }
    if(p.pdf&&shared.online){const doc=element("a","PDF hujjatni ochish ↗","docLink");doc.href="/document/"+p.pdf.id+".pdf";doc.target="_blank";doc.rel="noopener";content.append(doc)}
    if(p.page&&p.specSource&&!p.specSource.includes('#page=')) {
      const a=element('a','ENOC katalogi, '+p.page+'-bet');
      a.href='https://ru.enoc-lub.com/uploads/ENOC_RUS_2024_Final.pdf#page='+p.page;
      a.target='_blank';a.rel='noopener';content.append(element('p'),a);
    }
  }
  readers.open(catalog?null:'spec',trigger);
  if(catalog)$('#catalogSearch').focus({preventScroll:true});
}
$('#catalog').onclick=e=>showDialog(true,e.currentTarget);
$('#more').onclick=$('#spec').onclick=e=>showDialog(false,e.currentTarget);
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{
  const box=dialog.getBoundingClientRect();
  if(e.target===dialog && (e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)) dialog.close();
};
dialog.onclose=()=>document.documentElement.style.overflow='';
dialog.addEventListener('beforetoggle',e=>{if(e.newState==='open') document.documentElement.style.overflow='hidden'});
$('#full').onclick=async()=>{
  if(document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
$('#full').hidden=!document.fullscreenEnabled;
items.forEach((p,i)=>{
  const button=element('button');
  button.title=titleOf(p);button.setAttribute('aria-label',button.title);
  button.append(thumb(p));button.onclick=()=>choose(i);$('#strip').append(button);
});
$('#count span').textContent=pad(count);
function changeTemperature(n){
  hot=n;
  all('#temperature button').forEach((button,i)=>{
    button.classList.toggle('active',i===n-1);
    button.setAttribute('aria-pressed',i===n-1);
  });
  $('#viscosity').textContent=fmt(items[index].values[n],' mm²/s');
  invalidate();
}
all('#temperature button').forEach((button,i)=>button.onclick=()=>changeTemperature(i+1));
const picker=$('#vehicleChoice');
let sceneCar,compatibility,selected,serviceRange;
function selectVehicle(p,kind){
  const original=!!p.car&&kind===bodyFor(p);
  selected=!!kind;
  sceneCar=original?p:{...p,vehicleGlb:null,body:kind==='onixna'?'onix':kind||'onix',car:localNames[kind]||'Avtomobil tanlang',carColor:({malibu:'#262930',onix:'#e6e9ea',matiz:'#bec4c9',damas:'#f7f6ef'})[kind]||'#bec7ce',detail:''};
  compatibility=fitFor(p,kind);
  const blocked=compatibility.state==='blocked';
  serviceRange=serviceFor(p,kind);
  const source=$('#serviceSource');
  source.hidden=!serviceRange.source;
  if(!source.hidden)source.href=serviceRange.source;
  $('#vehicle').dataset.fit=compatibility.state;
  $('#vehicle').classList.toggle('topup',/1 litr|namoyish/.test(sceneCar.detail));
  $('#car').textContent=[carProfiles[kind]?.title||sceneCar.car,compatibility.year].filter(Boolean).join(' · ');
  $('#fitStatus').textContent=selected?compatibility.label+'  ⓘ':'Avtomobil ixtiyoriy';
  $('#fitStatus').disabled=!selected;
  $('#detail').textContent=compatibility.note||sceneCar.detail||(!selected?'Quyishni ko‘rish uchun ro‘yxatdan mashina tanlang.':'');
  $('#detail').hidden=!$('#detail').textContent;
  $('#drive').hidden=compatibility.state!=='confirmed'||!selected;
  $('#temperature').hidden=blocked||(!p.values[1]&&!p.values[2]);
  $('.tint').hidden=blocked||!p.tint;
  carView.setAttribute('aria-label',sceneCar.car+' — 3D model');
  if(compatibility.guide)$('#guide').href=compatibility.guide;
  else if(p.fitRules?.[kind]&&p.reference)$('#guide').href=p.reference;
  else if(carProfiles[kind]?.guide)$('#guide').href=carProfiles[kind].guide;
  else if(original&&p.reference)$('#guide').href=p.reference;
  else $('#guide').removeAttribute('href');
  $('#guide').hidden=!$('#guide').hasAttribute('href');
  const pending=sceneCar;
  if(selected)idle(()=>{if(sceneCar===pending&&!document.hidden)automobile.prepare(sceneCar)});
  resetOrbit();invalidate();
}
function distanceLabel(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' km'}
const oilRange=o=>(o.start?distanceLabel(o.start).replace(' km','')+' – ':'')+distanceLabel(o.end);
const oilOrigin=o=>({front:'Old yorliq',back:'Orqa yorliq',web:'Veb manba',pdf:'Texnik PDF'}[o.side]||'Qadoq');
function driveStage(amount,travel,view){
  const show=amount>.36&&!view,road=$('#road'),odometer=$('#odometer');
  $('#service').hidden=!show;$('#pourControls').hidden=show;
  odometer.hidden=road.hidden=!show;
  if(!show)return;
  const {start,end}=serviceRange;
  const km=Math.floor(travel*end),due=travel>=.9999,soon=start&&km>=start;
  updateText($('#meterLabel'),end?'Moy muddati':'Namoyish');
  updateText($('#meterKm'),end?distanceLabel(km):'Yo‘lda');
  updateText($('#reminder'),!end?'Masofa ko‘rsatilmagan':due?'Moy muddati tugadi':soon?'Almashtirish vaqti yaqin':'Safar davom etmoqda');
  updateText($('#interval'),(end?oilRange(serviceRange)+' · '+oilOrigin(serviceRange)+'. ':'Moy uchun tasdiqlangan km topilmadi. ')+'Avtomobil qo‘llanmasidagi qisqaroq muddatga amal qiling.');
  odometer.classList.toggle('due',!!end&&due);
  odometer.querySelector('i').style.transform='scaleX('+travel+')';
  road.style.setProperty('--lane',(-travel*1440)+'px');
  road.style.opacity=amount;
}
$('#fitStatus').onclick=()=>{
  const p=items[index],kind=picker.value,ref=carProfiles[kind];
  $('#dialogTitle').textContent=ref?.title||sceneCar.car;
  const card=element('section',null,'pointDetail');
  card.append(element('small',titleOf(p)),element('h3',compatibility.label));
  const list=element('dl');
  const row=(name,value)=>{
    if(!value)return;
    const line=element('div');
    line.append(element('dt',name),element('dd',value));list.append(line);
  };
  row('Moy', [p.grade,...p.std].filter(Boolean).join(' · '));
  row('Model yili',compatibility.year);row('Dvigatel',compatibility.engine);
  row('Dvigatel talabi',compatibility.requires||p.fitRules?.[kind]?.grades||[ref?.grade,ref?.requires].filter(Boolean).join(' · '));
  if(serviceRange.end)row('Moy muddati · '+oilOrigin(serviceRange),oilRange(serviceRange));
  card.append(list);
  if(compatibility.state!=='confirmed'&&compatibility.note)card.append(element('p',compatibility.note));
  card.append(element('p','Avtomobil yili, dvigatel turi va foydalanish sharoitini tekshiring. Masofa yoki muddatdan qaysi biri oldin kelsa, o‘sha hisobga olinadi.','pointTip'));
  if(serviceRange.line)card.append(element('p',serviceRange.line));
  for(const [url,label] of [[$('#guide').href!==serviceRange.source?$('#guide').getAttribute('href'):null,'Talablar ↗'],[serviceRange.source,'Moy manbasi ↗']]){
    if(!url)continue;
    const link=element('a',label);link.href=url;link.target='_blank';link.rel='noopener';card.append(link);
  }
  const basis=p.fitRules?.[kind]?'Admin kiritgan talablar':p.insight?.vehicles?.[kind]?'Gemini va Chevrolet Uzbekistan':'Qo‘llanma bo‘yicha tekshiring';
  card.append(element('div',basis,'pointCredit'));
  $('#content').replaceChildren(card);readers.open('fit',$('#fitStatus'));
};
picker.onchange=()=>{
  selectVehicle(items[index],picker.value);
  if(position-Math.floor(position+.075)>.56)jump(Math.floor(position+.075)+.546);
};
// Measure the rendered type only when the product, fonts or available space change.
function placePrice(p){
  const cost=$('#cost'), pos=p.priceLayout?.[mobile?'phone':'wide'];
  cost.removeAttribute('style');paintPrice(cost,p);
  if(!pos||cost.hidden){$('#spec').before(cost);return}
  stage.append(cost);
  cost.style.fontSize=(mobile?Math.min(21,Math.max(16,innerHeight*.023)):Math.min(32,Math.max(18,w*.019)))*pos.scale+'px';
  cost.style.left=(8+pos.x*Math.max(0,w-cost.offsetWidth-16))+'px';
  cost.style.top=(8+pos.y*Math.max(0,h-cost.offsetHeight-16))+'px';
}
function fitHero(){
  if(index<0||!h)return;
  const hero=$('#hero'),title=hero.querySelector('h1');
  const available=h*(mobile?.405:.90);
  hero.classList.remove('compact','tight','inline','break-long');
  title.style.removeProperty('font-size');
  const maximum=parseFloat(getComputedStyle(title).fontSize);
  const minimum=Math.min(maximum,Math.max(18,Math.min(maximum*.54,32)));
  function fits(size,single=false){
    title.style.fontSize=size+'px';
    return title.scrollWidth<=title.clientWidth&&hero.offsetHeight<=available&&
      (!single||title.offsetHeight<=size*1.1+1);
  }
  // Prefer one line for short names, then allow complete words to wrap.
  hero.classList.toggle('inline',mobile);
  const single=fits(maximum*.81,true);
  if(!single)hero.classList.remove('inline');
  let low=single?maximum*.81:minimum,high=maximum;
  if(!fits(low,single)){
    if(title.scrollWidth>title.clientWidth)hero.classList.add('break-long');
    if(!fits(low))hero.classList.add('compact');
    if(!fits(low))hero.classList.add('tight');
  }
  if(!fits(high,single)){
    while(high-low>.5){
      const mid=(low+high)/2;
      if(fits(mid,single))low=mid;else high=mid;
    }
    title.style.fontSize=Math.max(minimum,low-.5)+'px';
  }
}
document.fonts.addEventListener('loadingdone',fitHero);
function purchaseState(){const buy=$('#buySelected');buy.hidden=true;buy.disabled=true;}
function setProduct(i){
  index=i;const p=items[i];
  const brand=(p.brand||'').toUpperCase();
  const home=$('#home');
  const company=p.company?.name||brand||p.family||p.name;
  home.setAttribute('aria-label',company+' · Javonga qaytish');
  home.title=company+' · Javonga qaytish';
  home.replaceChildren();
  const mark=p.company?.logo||(company.toUpperCase()===brand&&p.brandLogo)||
    (company.toUpperCase()==='ENOC'||(!p.company&&!brand&&p.label!=null)?'/static/assets/enoc.svg':'');
  if(mark){
    const logo=new Image();logo.className='logo';logo.alt=company;logo.src=mark;
    logo.onerror=()=>home.replaceChildren(company);home.append(logo);
  }else home.textContent=company;
  home.dataset.brand=brand.toLowerCase();
  purchaseState(p);
  document.title=[brand,titleOf(p)].filter(Boolean).join(' — ');
  $('#family').textContent=[brand,p.family].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' ');
  $('#name').textContent=cleanName(p.name);
  $('#grade').textContent=p.grade;
  $('#description').textContent=p.use;
  placePrice(p);
  $('#type').textContent=p.type;
  $('#motor').textContent=p.motor;
  $('#standard').textContent=p.std[0]||'';
  for(const fact of all('#facts>div'))fact.hidden=!fact.querySelector('b').textContent;
  $('#description').hidden=!p.use;
  $('#family').hidden=!$('#family').textContent;
  fitHero();
  $('#swatch').hidden=!p.tint&&!p.values[1];
  $('#count b').textContent=pad(i+1);
  all('.identity').forEach(e=>e.textContent=titleOf(p));
  rows($('#values'),p);
  for(const a of all('.specSource')){
    a.hidden=!p.specSource;
    if(!a.hidden){a.href=p.specSource;a.textContent=p.tds||p.pdfIsTds?'TDS ↗':'Katalog ↗'}
  }
  $('#properties .identity').textContent=[titleOf(p),priceOf(p)].filter(Boolean).join(' · ');
  const chosen=p.car?bodyFor(p):'';
  const cars=[...new Set([...showcaseCars,'onixna','cobalt','lacetti',chosen,...Object.keys(p.fitRules||{})].filter(Boolean))];
  const confirmed=cars.filter(k=>p.vehicleFit?.[k]?.state==='confirmed');
  const kind=confirmed.includes(chosen)?chosen:(!chosen&&confirmed.length===1?confirmed[0]:'');
  picker.replaceChildren(new Option('Avtomobil tanlang',''),...cars.map(k=>{
    const fit=p.vehicleFit?.[k];
    const label=[carProfiles[k]?.title||localNames[k]||p.car,fit?.year,fit?.state==='confirmed'?'Mos':''].filter(Boolean).join(' · ');
    return new Option(label,k,false,k===kind)
  }));
  picker.value=kind;
  selectVehicle(p,kind);
  $('#benefit').textContent=p.benefit||p.use;
  const thermal=$('#thermal');thermal.replaceChildren();
  const info=[['Qotish',fmt(p.values[4],' °C')],['Chaqnash',fmt(p.values[3],' °C')],['Indeks',fmt(p.values[0])],['Hajm',fmt(p.litres??(defaultsFor(p)?4:null),' L')]];
  for(const [k,v] of info)if(v&&v!=='—'&&thermal.childElementCount<3){
    const item=element('div');item.append(element('small',k),element('b',v));thermal.append(item);
  }
  idle(()=>{if(i===index)oilStream.prepare(p.oil)});
  idle(()=>{if(i===index)liquidJet.prepare()});
  $('#standards').replaceChildren(...p.std.map(v=>element('span',v)));

  $('.tint span').textContent=p.tint;
  $('#swatch b').textContent=p.tint;
  $('#swatch span').textContent=p.values[1]?'40 °C · '+fmt(p.values[1],' mm²/s'):'Taxminiy rang';
  $('.tint').style.setProperty('--oil',p.oil);

  all('#strip button').forEach((b,j)=>{
    b.setAttribute('aria-pressed',i===j);b.classList.toggle('active',i===j);
    if(i===j) $('#strip').scrollLeft=b.offsetLeft+b.offsetWidth/2-$('#strip').clientWidth/2;
  });
  yaw=pitch=0;
  all('#temperature button').forEach((button,k)=>button.disabled=p.values[k+1]==null);
  changeTemperature(p.values[hot]!=null?hot:p.values[1]?1:2);
  return loadModel(i);
}
let modelTask=0,reviewSent=false;
function showPoster(i){
  const still=$('#stillProduct');
  $('#product').style.visibility='hidden';
  still.src=thumbOf(items[i]);still.alt=titleOf(items[i]);still.hidden=false;invalidate();
}
addEventListener('enoc:gl-lost',()=>{
  if(index<0||document.body.classList.contains('atStore'))return;
  ++modelTask;$('#turn').disabled=true;showPoster(index);
});
addEventListener('enoc:gl-restored',()=>{
  if(index>=0&&!document.body.classList.contains('atStore'))loadModel(index);
});
async function loadModel(i){
  const task=++modelTask,still=$('#stillProduct'),canvas=$('#product'),turn=$('#turn');
  turn.disabled=true;
  if(!model.ready(i))showPoster(i);
  if(model.lost)return false;
  try{
    await model.select(i);
    if(task!==modelTask)return;
    canvas.style.visibility='';still.hidden=true;
    turn.title='360° ko‘rish';
  }catch{
    if(task!==modelTask)return;
    showPoster(i);
    shared.note('3D yuklanmadi. Qayta urinish uchun 360° ni bosing.');
    turn.title='3D modelni qayta yuklash';
    await still.decode().catch(()=>{});
  }
  if(task!==modelTask)return false;
  turn.disabled=false;invalidate();
  if(previewMeta&&!reviewSent){
    if(!still.hidden){shared.note('3D model ochilmadi. Nashrdan oldin 360° orqali qayta urinib ko‘ring.');return}
    reviewSent=true;
    requestAnimationFrame(()=>requestAnimationFrame(()=>shared.post('review',previewMeta).catch(e=>shared.note(e.message))));
  }
  return still.hidden;
}

// Recenter the native scrollbar by whole turns of the selected product.
history.scrollRestoration='manual';
// Native scroll and all jumps share one reversible timeline, including negative laps.
const roadStart=.78,roadEnd=.88,stretch=1.65,extra=(roadEnd-roadStart)*stretch;
function units(t){
  const lap=Math.floor(t);
  return t+lap*extra+stretch*Math.max(0,Math.min(roadEnd-roadStart,t-lap-roadStart));
}
function phase(u){
  const lap=Math.floor(u/(1+extra)),x=u-lap*(1+extra);
  return lap+(x<roadStart?x:x<=roadEnd+extra?roadStart+(x-roadStart)/(1+stretch):x-extra);
}
function layout(){
  if(!graphics.ready)return;
  if(w===stage.clientWidth&&h===stage.clientHeight)return;
  w=stage.clientWidth; h=stage.clientHeight;
  mobile=matchMedia('(max-width:760px) and (orientation:portrait),(max-aspect-ratio:4/5)').matches;
  if(index>=0)placePrice(items[index]);
  fitHero();
  distance=Math.round(mobile||matchMedia('(pointer:coarse)').matches?Math.max(4400,innerHeight*7):Math.max(10300,innerHeight*14.5));
  cycle=distance*(1+extra);base=cycle*4;
  document.body.style.height=(base*2+innerHeight)+'px';
  scrollTo(0,base+units(goal)*distance);
  model.resize(w,h);automobile.resize(w,h);oilStream.resize(w,h);waves=createWaves(w,h,model.economical);
  invalidate();
}
window.addEventListener('scroll',()=>{
  if(!graphics.ready||document.body.classList.contains('atStore'))return;
  let y=scrollY;
  if(y<cycle*1.5 || y>cycle*6.5){
    const offset=y<base?cycle*4:-cycle*4;
    y+=offset;position+=offset/cycle;scrollTo(0,y);
  }
  if((inspecting||orbitTime)&&Math.abs(phase((y-base)/distance)-goal)>.0005)resetOrbit();
  goal=phase((y-base)/distance);
  if(goal>=.925&&window.showroom&&!inspection.active()){window.showroom.open(index);return}
  invalidate();
},{passive:true});
function jump(value,immediate=false){
  if(!count)return;
  resetOrbit();
  if(value>=.925&&window.showroom){window.showroom.open(index);return}
  if(immediate)position=value;
  goal=value;scrollTo(0,base+distance*units(value));invalidate();
}
function choose(i){
  if(!count)return;
  const id=wrap(i);
  if(!previewMeta)try{
    localStorage.setItem('enoc.selection',items[id].id);
    if(shared.online)history.replaceState(history.state,'',productUrl(items[id]));
  }catch{}
  const ready=setProduct(id);jump(0,true);return ready;
}
function nextScene(){
  const n=Math.floor(position+.075), t=position-n;
  const next=[...stops,.546,.623,.799,.831,.864,1].sort((a,b)=>a-b).find(v=>v>t+.022);
  jump(n+(next??1));
}
$('#home').onclick=()=>jump(0,true);
$('#next').onclick=()=>choose(index+1);
$('#prev').onclick=()=>choose(index-1);
$('#down').onclick=nextScene;
$('#patches').onclick=()=>{
  const n=Math.floor(position+.075);
  jump(n+labelBricks.next(items[index],position-n));
};
$('#pour').onclick=()=>jump(Math.floor(position+.075)+stops[3]);
$('#drive').onclick=()=>jump(Math.floor(position+.075)+.81);
$('#refill').onclick=()=>jump(Math.floor(position+.075)+.546);
all('nav button').forEach((b,i)=>b.onclick=()=>jump(Math.floor(position+.075)+stops[i]));
addEventListener('keydown',e=>{
  if(!graphics.ready||document.body.classList.contains('atStore'))return;
  if(inspection.active()){
    if(e.key==='Escape')inspection.close();
    return;
  }
  if(e.target===picker||dialog.open||e.altKey||e.ctrlKey||e.metaKey) return;
  if(e.target===grab && e.key.startsWith('Arrow')){
    e.preventDefault();yaw+=e.key==='ArrowRight'||e.key==='ArrowUp'?.2:-.2;invalidate();return;
  }
  if(e.key==='ArrowLeft') choose(index-1);
  if(e.key==='ArrowRight') choose(index+1);
  if(e.key==='Home'){e.preventDefault();jump(0,true)}
  if(e.key==='End'){e.preventDefault();jump(stops[3],true)}
});
grab.onpointerdown=e=>{
  if(inspection.active())return;
  grab.setPointerCapture(e.pointerId);
  dragging={x:e.clientX,y:e.clientY,spin:yaw,tilt:pitch};
};
grab.onpointermove=e=>{
  if(!dragging) return;
  yaw=dragging.spin+(e.clientX-dragging.x)*(mobile?.0045:.009);
  pitch=Math.max(-.42,Math.min(.42,dragging.tilt+(e.clientY-dragging.y)*(mobile?.0028:.006)));
  invalidate();
};
grab.onlostpointercapture=()=>dragging=null;
$('#turn').onclick=()=>$('#stillProduct').hidden?inspection.enter():loadModel(index);
const panels=[$('#hero'),$('#properties'),$('#protection'),$('#vehicle')];
function draw(now){
  if(inspection.active())return inspection.paint(now);
  const n=Math.floor(position+.075), t=position-n;
  if(index<0){
    let id;
    try{id=localStorage.getItem('enoc.selection')}catch{}
    id=new URLSearchParams(location.search).get('product')||id;
    setProduct(Math.max(0,items.findIndex(p=>String(p.id)===id)));
  }
  const range=(a,b)=>ease((t-a)/(b-a));
  const first=range(.037,.129), second=range(.322,.398), third=range(.458,.55);
  const leave=range(.883,.925), arrive=1-range(-.075,0);
  const enter=1-range(-.105,.002);
  const phase=third>.5?3:second>.5?2:first>.5?1:0;
  all('nav button').forEach((b,i)=>b.classList.toggle('active',phase===i));
  const move=(el,v)=>{
    el.inert=Math.abs(v)>.5;
    el.style.opacity=1-ease((Math.abs(v)-.22)/.76);
    el.style.transform='translateY(calc(-50% + '+(v*h*(mobile?.45:.84))+'px))';
  };
  const floating=stage.querySelector(':scope > #cost');
  if(floating){
    floating.style.opacity=1-ease((Math.abs(arrive-first)-.22)/.76);
    floating.style.transform='translateY('+((arrive-first)*h*.6)+'px)';
  }
  move(panels[0],arrive-first);move(panels[1],1-first-second);move(panels[2],1-second-third);move(panels[3],1-third-leave);
  move($('#facts'),arrive-range(.043,.102));
  $('#epco').style.opacity=$('#facts').style.opacity;
  $('#track').style.width=clamp(t/.925)*100+'%';
  const open=range(.305,.432),away=range(.435,.529);
  const blocked=compatibility.state==='blocked',canPour=selected&&compatibility.state==='confirmed';
  const approach=range(.46,.547), hood=canPour?range(.553,.638)*(1-range(.749,.79)):0;
  const unseal=canPour?range(.602,.656)*(1-range(.747,.768)):0;
  const tilt=canPour?range(.596,.677)*(1-range(.739,.781)):0, departure=range(.884,.925);
  const service=canPour?range(.768,.795):0,travel=canPour?range(.792,.856):0;
  const p=items[index];
  if(orbitTime){
    const u=(now-orbitTime)/4200;
    orbitAngle=ease(u)*Math.PI*2;
    if(u>=1)resetOrbit();
  }
  const view=inspecting||!!orbitTime;
  driveStage(service*(1-departure),travel,view);
  orbit.hidden=!selected||approach<.8||leave>.06;
  carView.style.pointerEvents=orbit.hidden?'none':'auto';
  const cut=sceneCar.vehicleGlb&&!view&&canPour?1-Math.max(0,1-Math.abs(hood-.12)/.12):1;
  carView.style.opacity=selected?approach*(1-departure)*cut:0;
  const van=bodyFor(sceneCar)==='damas';
  const carScale=(mobile&&h<500?.91:1)*(bodyFor(sceneCar)==='malibu'?.935:1)*Math.min(w*(mobile?.173:.109),h*(mobile?.188:.238))*(view?.914:1);
  const carX=w*((mobile?.499:.664)+(1-approach)*.25-(view?0:hood)*(mobile?.046:.029)+(view?0:service*(travel-.5)*(mobile?.18:.21)));
  const carY=h*((mobile?.767:.571)+(1-approach)*.41+departure*.68+(view?0:hood)*(mobile?.024:.032));
  const target=selected&&approach>0?automobile.draw(sceneCar,{
    x:carX,y:carY-service*h*(mobile?.057:0),scale:carScale*(1-.11*service),yaw:.681+.081*approach+(view?orbitAngle:(van?.583:.01)*hood+.55*service),
    tilt:view?.245+orbitPitch:.115+(van?.233:.315)*hood,open:view?0:hood,unseal:view?0:unseal,travel,external:view||hood<.12
  }):null;
  $('#contact').style.opacity=carView.style.opacity;
  const message=view?'Avtomobilni aylantiring':!selected?'':blocked?'Boshqa moy yoki mashina tanlang':!canPour?'Moslik tasdiqlanmagan':t>.737?'Quyish yakunlandi':tilt>.975?'Moy quyilmoqda':hood<.08?'Pastga aylantiring':van?'O‘rindiq ostidagi dvigatel':hood<.985?'Kapot ochilmoqda':'Moy quyish og‘zi';
  updateText($('#sceneStep'),message);
  carView.classList.toggle('warning',blocked&&t>.62&&t<.765);

  const drop=range(.002,.38);
  const resting=mobile?Math.min(.535*h,w*.82):Math.min(.794*h,.477*w);
  const size=mix(resting*(1-drop*(mobile?.21:.18))*(mobile?1-.235*first*(1-second):1),selected?Math.min(h*(mobile?.21:.337),w*(mobile?.31:.186)):resting*.78,approach);
  const center=mix(mobile?.696:.46,mobile?.723:.572,drop);
  const px=target?Math.min(w-size*.655,target.x+(.421-(model.spout()+347)*.33/1540)*size):w*.81;
  const x=mix(w*(mobile?.5-.14*second-.168*first*(1-second):.555),mix(w*(!selected?(mobile?.5:.63):mobile?.781:.851),px,tilt),approach);
  const y=h*(mix(center,!selected?.689:mobile?.535-.038*hood:.224,approach)+tilt*(mobile?.032:.043)+departure*.98-enter*(mobile?.57:.94));
  const loop=t>.843;
  $('#product').style.opacity=view?0:loop?range(.864,.91):1-(selected?range(.743,.79):range(.794,.843));
  $('#product').style.clipPath=mobile&&(loop||enter>0)?'inset(43% 0 0)':'none';
  const interactive=1-range(.15,.31);
  const spin=mix(-.37+.63*drop+yaw*interactive+.22*second,-.14,tilt);
  const roll=mix(-.112+.2*drop,2.025+.135*range(.714,.84),tilt);
  const sample=second*(1-third);
  const visibleOil=range(.347,.41)*(1-range(.45,.528));
  let lip;
  const still=$('#stillProduct');
  if(!still.hidden){
    Object.assign(still.style,{width:size*.76+'px',height:size+'px',left:x+'px',top:y+'px',opacity:$('#product').style.opacity});
  }else if(loop){
    const shift=1-range(.895,1.002);
    lip=model.render(index,w*(mobile?.5:.555),h*((mobile?.696:.46)-shift*(mobile?.57:.94)),resting,.106,-.37,-.112,0,0);
  }else if(!view&&t<(selected?.79:.843)){
    lip=model.render(index,x,y,size,mix(.106+.18*drop+pitch*interactive,-.105,tilt),spin,roll,open,away,
      {reveal:visibleOil*.91,wave:visibleOil*.22,surge:visibleOil*.18,clock:t*27});
  }
  const flow=view||!canPour||!lip?0:range(.674,.695)*(1-range(.727,.742));
  labelBricks.draw(lip,p,w,h,mobile,t);
  const metrics=$('#thermal').children;
  for(let i=0;i<metrics.length;i++){
    const f=range(.351+.012*i,.39+.012*i);
    metrics[i].style.opacity=f;
    metrics[i].style.transform='translate('+(1-f)*(mobile?12:64)+'px,'+(1-f)*24+'px)';
  }
  const centerX=w*(mobile?.79:.842), centerY=h*(mobile?.634:.414);
  const radius=Math.min(h*(mobile?.041:.107),w*(mobile?.081:.063));
  Object.assign($('#swatch').style,{opacity:sample,left:centerX+'px',top:(centerY+radius*1.79)+'px'});
  redrawFlow=ms=>{
    if(sample>.001&&!$('#swatch').hidden)oilStream.sample(p.oil,centerX,centerY,radius,sample);
    else oilStream.draw(lip,target,p.oil,numberOf(p.values[hot])||(hot===1?65:11),flow,reduced.matches?0:ms/1000);
  };
  redrawFlow(now);
  Object.assign($('#shadow').style,{left:x+'px',top:(y+size*.523)+'px',width:size*.88+'px',opacity:(1-approach)*(1-arrive)});
  Object.assign(grab.style,{left:x+'px',top:y+'px',width:size*.76+'px',height:size+'px'});
  grab.inert=interactive<.5;grab.setAttribute('aria-valuenow',Math.round(((spin*180/Math.PI)%360+360)%360));
  $('#turn').style.opacity=(1-approach)*(1-arrive);
  $('#turn').inert=approach>.1||arrive>.5;
  if(now-lastWave>=32||position===goal){
    waves(0,t*3,x,y,size);lastWave=now;
  }
  dirty=false;
  return flow>0 && !reduced.matches;
}
function invalidate(){dirty=true;if(!request) request=requestAnimationFrame(frame)}
let flowActive=false,lastFlow=0,lastWave=0;
function frame(now){
  request=0;
  if(document.hidden||!count||!graphics.ready||document.body.classList.contains('atStore'))return;
  const dt=Math.min(83,now-prevTime);prevTime=now;
  position=mix(position,goal,reduced.matches?1:1-Math.exp(-dt/(mobile?110:192)));
  if(Math.abs(position-goal)<.00013) position=goal;
  if(!dirty && position===goal && !orbitTime && redrawFlow && flowActive){
    if(now-lastFlow>=1000/35){redrawFlow(now);lastFlow=now}
    request=requestAnimationFrame(frame);return;
  }
  if(inspection.active()){
    const running=draw(now);flowActive=false;
    if(running&&!request)request=requestAnimationFrame(frame);
    return;
  }
  const flowing=draw(now);
  flowActive=flowing && position===goal;
  if((flowing||orbitTime||position!==goal)&&!request) request=requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancelAnimationFrame(request);request=0}
  else if(graphics.ready)invalidate();
});
if(count)addEventListener('resize',layout);
addEventListener('storage',e=>{if(e.key===storageKey) location.reload()});
addEventListener('pageshow',e=>{if(!shared.online&&e.persisted && JSON.stringify(readProducts())!==JSON.stringify(items)) location.reload()});
shared.follow(async data=>{
  const next=visibleProducts(data);
  if(shopTenant&&!data.companies?.some(c=>c.id===shopTenant.id&&c.slug===shopTenant.slug)){location.reload();return}
  const noPrice=arr=>JSON.stringify(arr.map(({price,currency,discount,original,amounts,availability,available,...p})=>p));
  if(noPrice(items)!==noPrice(next)){location.reload();return}
  next.forEach((p,i)=>Object.assign(items[i],p));window.showroom?.refresh();
  if(index<0)return;
  purchaseState(items[index]);
  const cost=priceOf(items[index]);
  $('#properties .identity').textContent=[titleOf(items[index]),cost].filter(Boolean).join(' · ');
  placePrice(items[index]);
  fitHero();
  if(dialog.open){
    const dl=dialog.querySelector('#content>dl');
    if(dl)rows(dl,items[index],true);
    else if($('#catalogSearch'))refreshResults();
  }
},()=>invalidate());
if(!count)$('#journey').hidden=true;
else if(previewMeta)graphics.present().then(layout).catch(()=>shared.note('3D ochilmadi. Internetni tekshirib, sahifani yangilang.'));
