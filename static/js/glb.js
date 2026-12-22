// Read the layout exported by reconstruction.py. Geometry is in metres in the GLB.
const bottleFile=(()=>{
  async function load(id){
    if(!/^[0-9a-f]{64}$/.test(id))throw Error('Model kodi noto‘g‘ri.');
    const res=await fetch('/model/'+id+'.glb');
    if(!res.ok)throw Error('GLB yuklanmadi.');
    const raw=await res.arrayBuffer(),header=new DataView(raw);
    if(header.getUint32(0,true)!==0x46546c67||header.getUint32(8,true)!==raw.byteLength)throw Error('GLB buzilgan.');
    const length=header.getUint32(12,true),offset=28+length;
    const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,length)));
    function slice(id,Type=Uint8Array){
      const v=doc.bufferViews[id];
      return new Type(raw,offset+(v.byteOffset||0),v.byteLength/Type.BYTES_PER_ELEMENT);
    }
    function values(id){const a=doc.accessors[id];return slice(a.bufferView,a.componentType===5125?Uint32Array:Float32Array)}
    const prim=doc.meshes[0].primitives;
    const pos=Float32Array.from(values(prim[0].attributes.POSITION),x=>5000*x);
    const norm=values(prim[0].attributes.NORMAL);
    const indices=prim.map(p=>values(p.indices)),idx=new Uint32Array(indices.reduce((n,a)=>n+a.length,0));
    let start=0;
    for(const a of indices){idx.set(a,start);start+=a.length}
    const images=await Promise.all(doc.images.map(async i=>{
      const img=await createImageBitmap(new Blob([slice(i.bufferView)],{type:i.mimeType}));
      const out=Object.assign(document.createElement('canvas'),{width:792,height:1120});
      out.getContext('2d').drawImage(img,0,0,792,1120);img.close();return out;
    }));
    return {pos,norm,idx,images,...doc.extras};
  }
  return {load};
})();
