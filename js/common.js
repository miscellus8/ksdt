const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const kb=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const base=f=>f.name.replace(/\.[^.]+$/,''),pad=n=>String(n).padStart(2,'0'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const st=(id,t)=>{$('#'+id).textContent=t};
const toBlob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
const loadImg=f=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('이미지를 읽을 수 없습니다.'));i.src=URL.createObjectURL(f)});
const dlP=(()=>{try{return window.claude&&claude.use?Promise.resolve(claude.use('downloads')):Promise.resolve(null)}catch(e){return Promise.resolve(null)}})().catch(()=>null);
function saveLink(b,n){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
async function save(b,n){const dl=await Promise.race([dlP,wait(2500).then(()=>null)]);
if(dl){for(let k=0;k<2;k++){try{await dl.save({filename:n,data:b});return true}catch(e){const c=e&&e.code;if(c=='declined')return false;if(c=='rate_limited'&&k==0){await wait(1500);continue}break}}}
saveLink(b,n);return true}
function card(box,b,n,o={}){const d=document.createElement('div');d.className='card';const m=document.createElement(o.video?'video':'img');m.src=URL.createObjectURL(o.thumb||b);if(o.video){m.controls=true;m.muted=true}else{m.alt='';m.title='크게 보기';m.onclick=()=>{$('#pvImg').src=m.src;$('#pv').hidden=false}}const s=document.createElement('span'),q=document.createElement('span');s.className='nm';s.textContent=n;s.title=n;q.className='mt';q.textContent=kb(b.size)+(o.note?' · '+o.note:'');const x=document.createElement('button');x.textContent='저장';x.onclick=()=>save(b,n);d.append(m,s,q,x);if(o.label){const t=document.createElement('div');t.className='bd';t.textContent=o.label;d.prepend(t)}d._b=b;d._n=n;box.append(d)}
const crcT=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=d=>{let c=-1;for(let i=0;i<d.length;i++)c=crcT[(c^d[i])&255]^(c>>>8);return(c^-1)>>>0};
async function makeZip(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0,cs=0;
for(const {n,b} of files){const d=new Uint8Array(await b.arrayBuffer()),nm=enc.encode(n),crc=crc32(d),h=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46));
h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
parts.push(h,nm,d);cen.push(c,nm);off+=30+nm.length+d.length;cs+=46+nm.length}
const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
return new Blob([...parts,...cen,e],{type:'application/zip'})}
async function saveFiles(list,mode,zname){if(!list.length)return;if(mode=='each'){for(const d of list){if(await save(d.b,d.n)===false)break;await wait(350)}return}
const seen=new Map(),fl=list.map(d=>{let n=d.n;const k=seen.get(n)||0;seen.set(n,k+1);if(k){const i=n.lastIndexOf('.');n=`${n.slice(0,i)}(${k+1})${n.slice(i)}`}return{n,b:d.b}});
save(await makeZip(fl),(zname||'files')+'.zip')}
const saveAll=(box,mode,zname)=>saveFiles([...box.children].map(d=>({n:d._n,b:d._b})),mode,zname);
const newCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};

$('#pv').onclick=()=>{$('#pv').hidden=true};addEventListener('keydown',e=>{if(e.key=='Escape')$('#pv').hidden=true});
/* 공통: 끌어놓기, 슬라이더 값 표시, 페이지 이동 */
$$('.drop').forEach(z=>{const i=$('input',z),b=$('b',z),t=b.textContent;
['dragover','dragenter'].forEach(e=>z.addEventListener(e,v=>{v.preventDefault();z.classList.add('on')}));
['dragleave','drop'].forEach(e=>z.addEventListener(e,v=>{v.preventDefault();z.classList.remove('on')}));
z.addEventListener('drop',v=>{i.files=v.dataTransfer.files;i.dispatchEvent(new Event('change'))});
i.addEventListener('change',()=>{b.textContent=[...i.files].map(f=>f.name).join(', ')||t})});
$$('input[type=range]').forEach(r=>{const o=r.previousElementSibling;const u=()=>{if(o&&o.tagName=='OUTPUT')o.textContent=r.value+(r.dataset.u||'')};r.addEventListener('input',u);u()});
