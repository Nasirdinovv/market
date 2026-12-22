'use strict';
// Shared by the product editor and the batch queue. The file stays in this
// tab. Only an explicitly chosen value is written to the single-product form.
const priceImport=(()=>{
  const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
  const describe=(entry,unit)=>[entry.source,entry.name,entry.price+' '+(entry.currency||unit)].join(' · ');
  async function match(p,book){
    const brand=p.brand||p.cards?.find(x=>x.kind==='brand')?.text||(p.label!=null?'ENOC':'');
    const product={brand,family:p.family||'',name:p.name,grade:p.grade||'',volume:p.litres?p.litres+' L':'',std:p.std||[]};
    return shared.post('match-price',{product,names:book.map(e=>e.name),assist:true});
  }
  function connect({input,hint,panel,unit,run,onload}){
    const initial=hint.textContent;
    let serial=0;
    function clear(){
      serial++;hint.textContent=initial;panel.replaceChildren();panel.hidden=true;
    }
    async function read(columns){
      const id=++serial,file=input.files[0];
      if(!file){clear();await onload([]);return}
      const status=columns?'Ustunlar o‘qilmoqda…':'Excel jadvali tekshirilmoqda…';
      hint.textContent=status;panel.inert=true;
      let parsed;
      try{
        if(file.size>6*1024**2)throw Error('Excel fayli 6 MB gacha bo‘lishi kerak.');
        const res=await fetch('/api/price-list'+(columns?'?columns='+encodeURIComponent(JSON.stringify(columns)):''),
          {method:'POST',headers:{'X-CSRFToken':shared.csrf()},body:file});
        if(res.status===403)throw Error('Admin panelga qayta kiring.');
        if(!res.ok&&res.status!==400)throw Error('Faylni o‘qib bo‘lmadi.');
        const data=await res.json();
        if(id!==serial)return;
        if(!res.ok)throw Error(data.error||'Excel fayli ochilmadi.');
        panel.replaceChildren();panel.hidden=false;
        const maps=data.layouts,choices=Object.create(null);
        const check=maps.some(m=>m.confirm)||!data.entries.length;
        const usd=maps.some(m=>m.suggest==='USD')&&maps.every(m=>!m.unit||m.unit==='USD');
        if(!columns&&usd)unit.value='USD';
        hint.textContent=data.entries.length+' ta narx topildi.'+(usd?' «у.е.» uchun USD taklif qilindi. Valyutani tekshiring.':'');
        for(const m of maps){
          const line=node('div');line.className='sheetLine';
          const info=node('b',m.sheet+' · '+m.method);
          line.append(info);choices[m.sheet]=Object.create(null);
          for(const [key,label] of [['name','Mahsulot nomi'],['price','Narx']]){
            const l=node('label',label),select=node('select');
            for(const opt of m.options){
              const text=opt.id+(opt.hidden?' · yashirin':'')+(opt.header?' · '+opt.header:'');
              select.add(new Option(text,opt.id,false,opt.id===m[key]));
            }
            l.append(select);line.append(l);choices[m.sheet][key]=select;
            select.onchange=()=>{apply.hidden=false;hint.textContent='Tanlangan ustunlarni qo‘llang.';onload([])};
          }
          panel.append(line);
          if(m.warning)panel.append(node('small',m.warning));
        }
        const apply=node('button','Ustunlarni qo‘llash');
        apply.type='button';apply.className='outline';apply.hidden=!check;
        apply.onclick=()=>run(()=>read(Object.fromEntries(Object.entries(choices).map(([key,s])=>[key,{name:s.name.value,price:s.price.value}]))));
        panel.append(apply);
        if(check)hint.textContent='Narx ustuni noaniq. Ustunlarni tanlang va tasdiqlang.';
        parsed=check?[]:data.entries;
      }catch(e){
        if(id===serial){
          if(!columns)clear();
          hint.textContent=e.message;parsed=[];
        }
      }finally{panel.inert=false}
      if(parsed&&id===serial)await onload(parsed);
    }
    input.addEventListener('change',()=>run(()=>read(null)));
    return clear;
  }
  const block=$('#sheetSingle'), input=$('#singleWorkbook'),hint=$('#singleHint'),panel=$('#singleColumns');
  const unit=$('#singleUnit'),matches=$('#singleMatches'),find=$('#singleFind');
  let book=[],generation=0;
  const data=()=>({brand:fields.brand.value.trim(),family:fields.family.value.trim(),name:fields.name.value.trim(),
    grade:fields.grade.value.trim(),litres:fields.litres.value,std:fields.std.value.split(',').map(v=>v.trim()).filter(Boolean),
    label:stagedArt?null:editingItem?.label,cards:studio.cards()||editingItem?.cards});
  function clearMatch(){
    generation++;matches.replaceChildren();find.hidden=!book.length;
  }
  async function run(fn){
    block.inert=true;
    try{await fn()}catch(e){hint.textContent=e.message}
    finally{block.inert=false}
  }
  const clear=connect({input,hint,panel,unit,run,onload(entries){
    book=entries;clearMatch();
    if(book.length&&data().name)return search();
  }});
  block.addEventListener('input',e=>e.stopPropagation());
  form.addEventListener('reset',()=>{book=[];clear();clearMatch();block.open=false;unit.value='UZS'});
  for(const k of ['name','family','brand','litres','grade','std'])fields[k].addEventListener('input',clearMatch);
  unit.onchange=clearMatch;
  async function search(){
    clearMatch();
    const id=generation,p=data();
    if(!p.name){matches.append(node('small','Avval asosiy bo‘limda mahsulot nomini kiriting.'));return}
    matches.append(node('small','Mahsulot va qadoq hajmi solishtirilmoqda…'));
    let result;
    try{result=await match(p,book)}catch(e){result={warning:e.message}}
    if(id!==generation)return;
    matches.replaceChildren();
    const entry=book[result.index]||book[result.suggestion];
    if(result.warning)matches.append(node('small',result.warning));
    if(entry){
      matches.append(node('b',(result.method||'Tekshiring')+' · '+describe(entry,unit.value)));
      const take=node('button',result.index!=null?'Narxni qo‘yish':'Farqni tekshirdim, shu narxni olish');
      take.type='button';take.className='outline';
      take.onclick=()=>{
        if(id!==generation)return;
        if(JSON.stringify(data())!==JSON.stringify(p)){clearMatch();return}
        const cur=entry.currency||unit.value;
        if(cur==='UZS'&&entry.price.includes('.')){matches.append(node('small','Kasrli narx. Valyutani tekshiring.'));return}
        fields.currency.value=cur;fields.price.value=formatPrice(entry.price);
        fields.price.dispatchEvent(new Event('input',{bubbles:true}));quote();
        take.remove();matches.append(node('small','Narx tahrirga qo‘yildi. Saqlashdan oldin tekshiring.'));
      };
      matches.append(take);
    }else matches.append(node('small',result.uncertain?'Bir nechta variant bor. To‘liq nom, SAE va litrni tekshiring.':'Mos narx topilmadi. Mahsulot nomi, SAE va litrni tekshiring.'));
  }
  find.onclick=()=>run(search);
  return {connect,match,describe};
})();
