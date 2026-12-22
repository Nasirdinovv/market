const originalProducts = [
  {
    "name": "Premium",
    "family": "Protec",
    "grade": "5W-30",
    "color": "#99384f",
    "type": "Yarim sintetik",
    "motor": "Benzin va gibrid",
    "std": [
      "API SP",
      "ILSAC GF-6A"
    ],
    "values": [
      154,
      "67,11",
      "10,9",
      226,
      -39
    ],
    "page": 13,
    "use": "Benzinli va gibrid avtomobillar uchun. Ishqalanishni kamaytiruvchi formula yoqilg‘ini tejashga yordam beradi.",
    "benefit": "Shahar tirbandligida dvigatel tez-tez ishga tushadi. Moy cho‘kma hosil bo‘lishini kamaytirib, dvigatelni toza saqlashga yordam beradi.",
    "id": "0",
    "label": 0,
    "car": "Chevrolet Onix",
    "detail": "Turbo · SAE 5W-30 · API SP, ILSAC GF-6A",
    "reference": "https://chevrolet.uz/storage/images/file_uz/6/ox9qMeKU5C8WvsejahzvZO8qjcnCGcmBurPixS6V.pdf#page=216",
    "oil": "#d58713",
    "tint": "Oltin qahrabo",
    "price": ""
  },
  {
    "name": "Flex Energy",
    "family": "Protec",
    "grade": "0W-20",
    "color": "#18365c",
    "type": "To‘liq sintetik",
    "motor": "Benzin va gibrid",
    "std": [
      "API SP",
      "ILSAC GF-6A",
      "GM dexos1 Gen 3"
    ],
    "values": [
      170,
      "42,9",
      "8,2",
      220,
      -45
    ],
    "page": 14,
    "use": "Past qovushqoqlikdagi moy talab qiladigan zamonaviy benzinli va gibrid avtomobillar uchun.",
    "benefit": "Triple Shield formulasi ishqalanishni kamaytirishga, yeyilishdan himoyalashga va cho‘kmalar to‘planishining oldini olishga yordam beradi.",
    "id": "1",
    "label": 1,
    "car": "Chevrolet Malibu",
    "carColor": "#262930",
    "detail": "1.5 Turbo LFV · SAE 0W-20 · dexos1",
    "reference": "https://chevrolet.uz/storage/images/exp_files/19/rukovodstvo-po-ekspluatacii-model-malibu.pdf#page=183",
    "oil": "#e6a72a",
    "tint": "Och oltin",
    "price": ""
  },
  {
    "name": "Ultra",
    "family": "Protec",
    "grade": "10W-40",
    "color": "#4c3265",
    "type": "Sintetik asosli",
    "motor": "Benzin va gibrid",
    "std": [
      "API SP"
    ],
    "values": [
      151,
      "95,5",
      "14,1",
      232,
      -39
    ],
    "page": 8,
    "use": "SAE 10W-40 talab qiladigan benzinli yengil avtomobillar va yengil tijorat transporti uchun.",
    "benefit": "Sintetik bazaviy moy va qo‘shimchalar turbo hamda oddiy benzinli dvigatellarda yeyilish va cho‘kmalarni kamaytirishga yordam beradi.",
    "id": "2",
    "label": 2,
    "car": "Chevrolet Damas",
    "detail": "Faqat 3D namoyish. Damas uchun 10W-40 mosligi tasdiqlanmagan.",
    "reference": "https://chevrolet.uz/storage/images/exp_files_uz/14/CX6TIKfPdzMg6L0JySFHnz8VrJzoCc4136JwJomn.pdf#page=113",
    "oil": "#b9620b",
    "tint": "To‘q qahrabo",
    "price": "",
    "carColor": "#f7f6ef"
  },
  {
    "name": "X-Treme",
    "family": "Protec",
    "grade": "5W-40",
    "color": "#24221c",
    "type": "To‘liq sintetik",
    "motor": "Benzin va dizel",
    "std": [
      "API SP",
      "ACEA A3/B4",
      "MB 229.5",
      "BMW LL-01",
      "VW 502.00 / 505.00",
      "Porsche A40",
      "PSA B71 2296",
      "Renault RN0700 / 0710"
    ],
    "values": [
      170,
      "84,25",
      "14,1",
      228,
      -39
    ],
    "page": 9,
    "use": "Yuqori quvvatli benzinli dvigatellar va zarracha filtri (DPF) o‘rnatilmagan yengil dizel avtomobillari uchun.",
    "benefit": "Yuqori haroratda moy qatlami dvigatel qismlarini yeyilishdan himoyalashga yordam beradi. Formula cho‘kmalar hosil bo‘lishini kamaytiradi.",
    "id": "3",
    "label": 3,
    "car": "Daewoo Matiz",
    "carColor": "#bec4c9",
    "detail": "Faqat 3D namoyish. Matiz uchun 5W-40 mosligi tasdiqlanmagan.",
    "reference": "",
    "oil": "#be7010",
    "tint": "Qahrabo",
    "price": ""
  },
  {
    "name": "Green C3",
    "family": "Protec",
    "grade": "5W-30",
    "color": "#548542",
    "type": "Sintetik",
    "motor": "Benzin va dizel",
    "std": [
      "API SP",
      "ACEA C3",
      "MB 229.52",
      "Opel OV 0401547",
      "BMW LL-04"
    ],
    "values": [
      161,
      "69,1",
      "11,5",
      228,
      -39
    ],
    "page": 9,
    "use": "ACEA C3 talab qiladigan benzinli va dizel dvigatellar, jumladan, turbinali va bevosita yonilg‘i purkaydigan modellar uchun.",
    "benefit": "Formula turbina ichida cho‘kma hosil bo‘lishini kamaytirishga va chiqindi gazlarni tozalash tizimining ishlashini saqlashga yordam beradi.",
    "id": "4",
    "label": 4,
    "car": "Chevrolet Cobalt",
    "detail": "dexos topilmasa, ACEA C3 bilan faqat bir marta, ko‘pi bilan 1 litr to‘ldirish mumkin.",
    "reference": "https://chevrolet.uz/storage/images/exp_files_uz/17/gtUbSsqgxGKTYDVaC2TOyK8ZHnfeJvk4hiiR23wU.pdf#page=140",
    "oil": "#d49018",
    "tint": "Oltin",
    "price": ""
  },
  {
    "name": "Kuwa Speed",
    "family": "Kuwa",
    "grade": "5W-30",
    "color": "#532e3a",
    "type": "Sintetik",
    "motor": "Benzin va dizel",
    "std": [
      "API SN",
      "ACEA C3",
      "VW 504.00 / 507.00",
      "MB 229.51",
      "BMW LL-04",
      "Porsche C30"
    ],
    "values": [
      null,
      "71,84",
      "12,3",
      226,
      -42
    ],
    "page": 11,
    "use": "Benzin va dizelda ishlaydigan avtomobillar, jumladan, VW 504.00 yoki 507.00 talab qiladigan modellar uchun.",
    "benefit": "Kam kulli formula zarracha filtri va katalitik neytrallagichli dvigatellarga mos. Moy yuqori yuklamada yeyilishni kamaytirishga yordam beradi.",
    "id": "5",
    "label": 5,
    "car": "Chevrolet Gentra",
    "detail": "dexos topilmasa, ACEA C3 bilan faqat bir marta, ko‘pi bilan 1 litr to‘ldirish mumkin.",
    "reference": "https://chevrolet.uz/storage/images/file_ru/5/rb0wrtalQWVcfqpz6HBfEUDorcUTJsSlZrjyrKNi.pdf#page=162",
    "oil": "#c57b11",
    "tint": "Asalrang",
    "price": ""
  }
];

// Update only unmodified vehicle examples in previous local catalogs.
const previousExamples=[["Mazda3 · 2018", "Benzin, Meksika bozori · SAE 5W-30"], ["Mazda3 · 2018", "Benzin, AQSH bozori · API, SAE 0W-20"], ["Suzuki Swift", "Benzin · 10W-40 ruxsat etilgan haroratlarda"], ["VW Golf · 2015", "1.8 TSI · VW 502 00"], ["Mazda CX-5", "SKYACTIV-D 2.2 · ACEA C3"], ["VW Golf · 2015", "2.0 TDI CRUA · VW 507 00"]];
const defaultsFor=p=>originalProducts.find(x=>x.id===p.id);
const money=(n,code)=>n.toLocaleString('en-US',{minimumFractionDigits:code==='USD'?2:0,maximumFractionDigits:code==='USD'?2:0}).replaceAll(',',' ')+(code==='USD'?' USD':' so‘m');
function pricing(p){
  if(p.price==null||p.price===''||!Number.isFinite(+p.price))return null;
  const usd=p.currency==='USD',unit=usd?100:1,code=usd?'USD':'UZS';
  const percent=Math.min(100,Math.max(0,+p.discount||0)),rate=window.ENOC_BOOT?.rate?.value;
  const minor=BigInt(Math.round(Number(p.price)*unit));
  const final=Number((minor*BigInt(10000-Math.round(percent*100))+5000n)/10000n)/unit;
  const other=rate?money(usd?final*rate:final/rate,usd?'UZS':'USD'):'';
  return {percent,old:money(Number(p.price),code),now:money(final,code),other};
}
function priceOf(p){
  const v=pricing(p);
  return v?[v.now,v.other,v.percent?'−'+v.percent+'%':''].filter(Boolean).join(' · '):'';
}
function paintPrice(el,p){
  const v=pricing(p);
  el.hidden=!v;el.replaceChildren();
  if(!v)return;
  if(v.percent){
    const del=document.createElement('del'),badge=document.createElement('small');
    del.textContent=v.old;badge.textContent='−'+v.percent+'%';el.append(del,badge,document.createElement('br'));
  }
  const current=document.createElement('strong');current.textContent=v.now;el.append(current);
  if(v.other){const alt=document.createElement('span');alt.textContent=' · '+v.other;el.append(alt)}
}
const storageKey = 'enoc.products.v1';
function readProducts(){
  if(window.ENOC_BOOT)return structuredClone(window.ENOC_BOOT.products||originalProducts);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved) && saved.length) return saved.map(p=>{
      const old=previousExamples[p.id], current=defaultsFor(p);
      if(current && old && old[0]===p.car && old[1]===p.detail && (!p.body||p.body==='auto')){
        return {...p,car:current.car,detail:current.detail,reference:current.reference};
      }
      return p;
    });
  } catch {}
  return structuredClone(originalProducts);
}
const items = readProducts();
const cleanName = text => text.trim().replace(/\s+/g,' ');
const titleOf = p => cleanName((p.name.startsWith(p.family) ? p.name : p.family+' '+p.name)+(p.grade?' '+p.grade:''));
const thumbOf = p => p.label==null ? (p.thumb||p.front||customThumb(p)) : '/static/assets/'+p.label+'.webp';
const numberOf = n => Number(String(n).replace(',','.'));
const fmt = (n,unit='') => n == null || n==='' ? '—' : String(n).replace('.',',')+unit;

function customThumb(p){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 146"><defs><linearGradient id="g"><stop stop-color="#7c8f98"/><stop offset=".22" stop-color="#edf4f6"/><stop offset=".84" stop-color="#a4b6bf"/><stop offset="1" stop-color="#51636d"/></linearGradient></defs><path fill="url(#g)" stroke="#677e89" fill-rule="evenodd" d="M8 141V24l5-8V4h23v10l9-8h17q6 0 9 7l23 49v79ZM53 16l23 49 9-4-24-46Z"/><path fill="'+p.color+'" d="M14 38 43 26 69 68 44 86H14Zm0 54h72v40H14Z"/><path stroke="white" stroke-width="4" d="M19 53h25M19 63h30M20 105h49M20 115h35"/></svg>';
  return 'data:image/svg+xml,'+encodeURIComponent(svg);
}

const localNames={onixna:'Onix 1.2 atmosferali',damas:'Chevrolet Damas',matiz:'Daewoo Matiz',malibu:'Chevrolet Malibu',gentra:'Chevrolet Gentra',onix:'Chevrolet Onix',cobalt:'Chevrolet Cobalt',lacetti:'Chevrolet Lacetti',granta:'Lada Granta',vesta:'Lada Vesta'};
function bodyFor(p){
  if(Object.hasOwn(localNames,p.body))return p.body;
  if(!p.body||p.body==='auto'){
    for(const key in localNames)if(p.car.toLowerCase().includes(key))return key;
    if(/jentra/i.test(p.car))return 'gentra';
  }
  if(['mazda','swift','golf','cx5'].includes(p.body))return p.body;
  if(/swift/i.test(p.car))return 'swift';
  if(/golf/i.test(p.car))return 'golf';
  if(/cx[ -]?5/i.test(p.car))return 'cx5';
  return p.car?"mazda":"onix";
}

// Evaluate only requirements supplied for this exact product and engine.
// A matching viscosity alone is never an approval.
const showcaseCars=['matiz','damas','malibu','gentra','onix'];
const carProfiles=window.ENOC_BOOT?.profiles||{};
function serviceFor(p){
  const v=p.oilInterval;
  return v?{...v,source:v.url||null}:{end:0};
}
function fitFor(product,kind){
  const rule=product.fitRules?.[kind], note=rule?.note||'';
  const grades=value=>(String(value||'').toUpperCase().match(/\b\d{1,2}\s*W\s*[-–]?\s*\d{2}\b/g)||[]).map(s=>s.replace(/[^0-9W]/g,''));
  const allowed=grades(rule?.grades), listed=grades(product.grade);
  const conflict=allowed.length&&listed.length&&!listed.some(g=>allowed.includes(g));
  if(conflict||rule?.status==='no')return {state:'blocked',label:'Mos emas · quyish to‘xtatildi',note:conflict?'Talab etilgan SAE — '+rule.grades:note||'Boshqa moy tanlang.'};
  if(rule?.status==='yes'&&note)return {state:'confirmed',label:'Mosligi tasdiqlangan',note};
  const f=carProfiles[kind],v=product.insight?.vehicles?.[kind];
  if(!f||rule)return {state:'demo',label:'Namoyish · moslik aniqlanmagan',note};
  const required=grades(f.grade);
  const reason=['SAE '+f.grade,f.requires].join(' · ');
  if(grades(f.excluded).some(g=>listed.includes(g)))
    return {state:'blocked',label:'SAE mos emas · quyish to‘xtatildi',note:'Bu SAE sinfi tanlangan dvigatel qo‘llanmasida istisno qilingan.'};
  if(required.length&&listed.length&&!listed.some(g=>required.includes(g)))
    return {state:'blocked',label:'SAE mos emas · quyish to‘xtatildi',note:'Talab — '+reason};
  if(v?.status==='yes'&&required.some(g=>listed.includes(g)))
    return {state:'confirmed',label:'Yorliq talablarga mos',note:reason+(f.note?' · '+f.note:'')};
  return {state:'demo',label:'Moslik aniqlanmadi · namoyish',note:f.note||'Tekshiring — '+reason};

}
