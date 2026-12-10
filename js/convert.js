/* 4. WebP · MP4 변환 */
async function wpDecode(f){const buf=await f.arrayBuffer(),fr=[];
if('ImageDecoder' in window){const dec=new ImageDecoder({data:buf,type:'image/webp'});await dec.completed;await dec.tracks.ready;
const n=dec.tracks.selectedTrack.frameCount;
for(let i=0;i<n;i++){const{image}=await dec.decode({frameIndex:i}),c=newCanvas(image.displayWidth,image.displayHeight);c.getContext('2d').drawImage(image,0,0);fr.push({c,d:(image.duration||100000)/1000});image.close()}
return{fr,full:true}}
const bm=await createImageBitmap(f),c=newCanvas(bm.width,bm.height);c.getContext('2d').drawImage(bm,0,0);return{fr:[{c,d:2000}],full:false}}
async function wpVideo(fr,f,out,label){
const w=fr[0].c.width&~1,h=fr[0].c.height&~1,c=newCanvas(w,h),x=c.getContext('2d');
if(typeof MediaRecorder=='undefined')throw Error('이 브라우저는 MP4 만들기를 지원하지 않습니다.');
const mt=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
if(!mt)throw Error('이 브라우저는 MP4 만들기를 지원하지 않습니다.');
const ext=mt.startsWith('video/mp4')?'mp4':'webm',stream=c.captureStream(0),tr=stream.getVideoTracks()[0],ch=[],rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:4e6});
rec.ondataavailable=e=>ch.push(e.data);const done=new Promise(r=>rec.onstop=r);rec.start();
for(const [i,fm] of fr.entries()){st('cvSt',`${label} MP4 만드는 중… ${i+1}/${fr.length}프레임`);x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(fm.c,0,0);tr.requestFrame();await wait(Math.max(fm.d,30))}
rec.stop();await done;
out(new Blob(ch,{type:mt}),`${base(f)}.${ext}`);
return ext=='mp4'?'':'이 브라우저는 MP4 저장을 지원하지 않아 WebM으로 저장했습니다. 최신 Chrome이나 Edge에서는 MP4로 저장됩니다.'}

/* 4. MP4 → WebP / GIF */
function lzw(px){const out=[];let bits=0,nb=0,cs=9;const emit=c=>{bits|=c<<nb;nb+=cs;while(nb>=8){out.push(bits&255);bits>>=8;nb-=8}};
let dict=new Map(),next=258,w=px[0];emit(256);
for(let i=1;i<px.length;i++){const k=w*256+px[i],v=dict.get(k);
if(v!==undefined)w=v;else{emit(w);dict.set(k,next++);if(next>(1<<cs)&&cs<12)cs++;if(next>=4096){emit(256);dict.clear();next=258;cs=9}w=px[i]}}
emit(w);emit(257);if(nb)out.push(bits&255);return Uint8Array.from(out)}
function gifFrame(d){const p=new Uint8Array(d.length/4);for(let i=0,j=0;i<p.length;i++,j+=4)p[i]=(d[j]&224)|((d[j+1]&224)>>3)|(d[j+2]>>6);return lzw(p)}
function gifBuild(fr,w,h,dl){const hd=[71,73,70,56,57,97,w&255,w>>8,h&255,h>>8,0xF7,0,0];
for(let i=0;i<256;i++)hd.push(Math.round((i>>5)*255/7),Math.round(((i>>2)&7)*255/7),(i&3)*85);
hd.push(33,255,11,...[...'NETSCAPE2.0'].map(c=>c.charCodeAt(0)),3,1,0,0,0);const parts=[new Uint8Array(hd)];
fr.forEach(d=>{parts.push(new Uint8Array([33,249,4,0,dl&255,dl>>8,0,0,44,0,0,0,0,w&255,w>>8,h&255,h>>8,0,8]));
const b=new Uint8Array(d.length+Math.ceil(d.length/255)+1);let o=0;for(let i=0;i<d.length;i+=255){const n=Math.min(255,d.length-i);b[o++]=n;b.set(d.subarray(i,i+n),o);o+=n}parts.push(b)});
parts.push(new Uint8Array([59]));return new Blob(parts,{type:'image/gif'})}
function imgData(f){const o=[];let q=12,len=0;while(q+8<=f.length){const t=String.fromCharCode(f[q],f[q+1],f[q+2],f[q+3]),n=(f[q+4]|f[q+5]<<8|f[q+6]<<16|f[q+7]<<24)>>>0;
if(t=='VP8 '||t=='VP8L'||t=='ALPH'){const c=new Uint8Array(8+n+(n&1));c.set(f.subarray(q,q+8+n));o.push(c);len+=c.length}q+=8+n+(n&1)}
const r=new Uint8Array(len);let k=0;o.forEach(c=>{r.set(c,k);k+=c.length});return r}
function muxWebp(fr,w,h,dl){const u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255],u24=n=>[n&255,(n>>8)&255,(n>>16)&255],t=s=>[...s].map(c=>c.charCodeAt(0)),U=a=>new Uint8Array(a);
const ck=(n,d)=>[U([...t(n),...u32(d.length)]),d,...(d.length&1?[U([0])]:[])];
const parts=[U(t('WEBP')),...ck('VP8X',U([2,0,0,0,...u24(w-1),...u24(h-1)])),...ck('ANIM',U([0,0,0,0,0,0]))];
fr.forEach(f=>{const d=imgData(f),hd=U([0,0,0,0,0,0,...u24(w-1),...u24(h-1),...u24(dl),2]),p=new Uint8Array(hd.length+d.length);p.set(hd);p.set(d,hd.length);parts.push(...ck('ANMF',p))});
const size=parts.reduce((s,p)=>s+p.length,0);return new Blob([U([...t('RIFF'),...u32(size)]),...parts],{type:'image/webp'})}
function detectFps(v){if(!('requestVideoFrameCallback' in v))return Promise.resolve(30);
return new Promise(res=>{const t=[];let done=false;
const fin=()=>{if(done)return;done=true;v.pause();let m=1e9;for(let i=1;i<t.length;i++){const d=t[i]-t[i-1];if(d>1e-4&&d<m)m=d}res(m<1e9?Math.max(1,Math.min(60,Math.round(1/m))):30)};
const cb=(_,md)=>{t.push(md.mediaTime);if(t.length>=15||md.mediaTime>=v.duration-.05)fin();else v.requestVideoFrameCallback(cb)};
v.requestVideoFrameCallback(cb);v.play().catch(fin);setTimeout(fin,3000)})}
async function openVideo(url){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(Error('이 동영상을 읽을 수 없습니다.'))});return v}
async function probe(f){const url=URL.createObjectURL(f);try{const v=await openVideo(url),fps=await detectFps(v);return{fps,n:Math.max(1,Math.floor(v.duration*fps))}}finally{URL.revokeObjectURL(url)}}
async function eachFrame(f,label,pr,idx,cb){const url=URL.createObjectURL(f);
try{const v=await openVideo(url),{fps,n}=pr,w=v.videoWidth,h=v.videoHeight,c=newCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true}),list=idx||Array.from({length:n},(_,i)=>i);
for(const [k,i] of list.entries()){st('cvSt',`${label} 변환 중… ${k+1}/${list.length}프레임`);
await new Promise(r=>{v.onseeked=r;v.currentTime=Math.min(i/fps+.001,v.duration)});x.drawImage(v,0,0,w,h);await cb(c,i)}
return{w,h,fps}}finally{URL.revokeObjectURL(url)}}
const FM=[['jpg','JPG'],['png','PNG'],['webp','WebP'],['mp4','MP4']],KN={jpg:'JPG',png:'PNG',webp:'WebP',mp4:'MP4'},MT={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
const kindOf=f=>{const n=f.name.toLowerCase(),t=f.type;return/\.webp$/.test(n)||t=='image/webp'?'webp':/\.mp4$/.test(n)||t=='video/mp4'?'mp4':/\.jpe?g$/.test(n)||t=='image/jpeg'?'jpg':/\.png$/.test(n)||t=='image/png'?'png':null};
const canTo=(k,v)=>v!=k&&!(v=='mp4'&&(k=='jpg'||k=='png'));
async function shrink(src,w,h){const s=Math.min(1,480/Math.max(w,h)),c=newCanvas(Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)));c.getContext('2d').drawImage(src,0,0,c.width,c.height);return await toBlob(c,'image/png')}
async function thumbOf(it){if(it.kind=='mp4'){const url=URL.createObjectURL(it.f);try{const v=await openVideo(url);await new Promise(r=>{v.onseeked=r;v.currentTime=Math.min(.05,v.duration||0)});return await shrink(v,v.videoWidth,v.videoHeight)}finally{URL.revokeObjectURL(url)}}
const im=await loadImg(it.f);return await shrink(im,im.width,im.height)}
function startThumb(it){const th=it.th,k=it.kind;if(!k)return;th.textContent='…';
thumbOf(it).then(b=>{if(it.removed)return;it.thUrl=URL.createObjectURL(b);const im=document.createElement('img');im.alt='';im.src=it.thUrl;th.textContent='';th.append(im);th.disabled=false;th.title='크게 보기';th.setAttribute('aria-label',it.f.name+' 크게 보기');th.onclick=()=>{$('#pvImg').src=it.thUrl;$('#pv').hidden=false}})
.catch(e=>{th.textContent=KN[k];})}
const DROP='JPG · PNG · WebP · MP4 파일 선택 또는 끌어놓기';
let cvItems=[],cvBusy=false,cvSeq=0;
function setStat(it,t,c){it.stt.textContent=t;it.stt.className='stt'+(c?' '+c:'');if(it.sv)it.sv.disabled=!it.done}
function updSel(){const en=cvItems.filter(i=>i.kind),a=$('#cvSelAll');$('#cvBar').hidden=!cvItems.length;a.disabled=!en.length;a.checked=!!en.length&&en.every(i=>i.sel.checked)}
$('#cvSelAll').onchange=e=>{cvItems.forEach(i=>{if(i.kind)i.sel.checked=e.target.checked})};
function setErr(it,m){const t=it.sm.textContent.split(' · 실패')[0];it.sm.textContent=m?t+' · 실패: '+m:t}
function addItem(f){const k=cvSeq++,it={f,kind:kindOf(f),outs:[],done:false},r=document.createElement('div'),n=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');
r.className='frow';n.className='fn';b.textContent=f.name;s.textContent=it.kind?`원본 형식: ${KN[it.kind]}`:'지원하지 않는 형식입니다 (JPG, PNG, WebP, MP4만 가능)';n.append(b,s);r.append(n);it.row=r;it.sm=s;const th=document.createElement('button');th.type='button';th.className='th';th.disabled=true;th.textContent=(f.name.split('.').pop()||'').slice(0,4).toUpperCase();r.prepend(th);it.th=th;startThumb(it);
if(it.kind){const g=document.createElement('div');g.className='chips';
for(const [v,l] of FM){const c=document.createElement('label'),i=document.createElement('input');c.className='chip';i.type='checkbox';i.value=v;i.disabled=!canTo(it.kind,v);c.append(i,l);g.append(c)}
r.append(g);it.el=g}
it.stt=document.createElement('span');it.sv=document.createElement('button');it.sv.className='sub sv1';it.sv.textContent='저장';it.sv.disabled=true;it.sv.setAttribute('aria-label',f.name+' 저장');
it.sv.onclick=()=>{if(!it.done||!it.outs.length)return;if(it.outs.length==1)save(it.outs[0].b,it.outs[0].n);else saveFiles(it.outs,$('#cvSv').value,base(f))};
r.append(it.stt,it.sv);setStat(it,it.kind?'형식 선택':'변환 불가');
const sel=document.createElement('input');sel.type='checkbox';sel.className='sel';sel.disabled=!it.kind;sel.setAttribute('aria-label',f.name+' 선택');sel.onchange=updSel;it.sel=sel;r.prepend(sel);
const del=document.createElement('button');del.className='sub del';del.textContent='삭제';del.onclick=()=>{it.removed=true;if(it.thUrl)URL.revokeObjectURL(it.thUrl);cvItems.splice(cvItems.indexOf(it),1);r.remove();updSel()};r.append(del);
if(it.kind=='mp4'){s.textContent+=' · 프레임 확인 중…';it.pp=probe(f);it.pp.then(p=>{s.textContent=`원본 형식: MP4 · ${p.fps}fps, 총 ${p.n}프레임`}).catch(()=>{s.textContent='원본 형식: MP4 · 영상을 읽을 수 없습니다'});
const o=document.createElement('div');o.className='fopt';o.innerHTML=`<span>JPG·PNG로 저장할 프레임</span><label><input type="radio" name="fr${k}" value="first" checked>첫 장면만</label><label><input type="radio" name="fr${k}" value="pick">프레임 선택</label><label><input type="radio" name="fr${k}" value="all">모든 프레임</label><span class="cu" hidden><input type="text" placeholder="예: 1, 24, 30-35" aria-label="프레임 번호">번</span>`;
const sync=()=>{o.hidden=!(it.el.querySelector('input[value=jpg]').checked||it.el.querySelector('input[value=png]').checked);o.querySelector('.cu').hidden=!o.querySelector('input[value=pick]').checked};
r.addEventListener('change',sync);sync();r.append(o)}
if(it.kind)['change','input'].forEach(ev=>r.addEventListener(ev,e=>{if(e.target.classList.contains('sel')||it.busy)return;if(it.done){it.done=false;it.outs=[]}const n=it.el.querySelectorAll('input:checked').length;setStat(it,n?'대기':'형식 선택')}));
cvItems.push(it);$('#cvList').append(r);updSel()}
$('#cvIn').addEventListener('change',()=>{const i=$('#cvIn'),fs=[...i.files];i.value='';$('b',i.closest('.drop')).textContent=DROP;fs.forEach(addItem)});
$('#cvAll').onclick=()=>{const sel=cvItems.filter(i=>i.sel.checked);if(!sel.length)return st('cvSt','저장할 파일을 왼쪽 선택 버튼으로 고르세요.');
const dn=sel.filter(i=>i.done&&i.outs.length);if(!dn.length)return st('cvSt','선택한 파일 중 변환이 끝난 파일이 없습니다. 먼저 변환하기를 누르세요.');
st('cvSt',dn.length<sel.length?`변환이 끝나지 않은 ${sel.length-dn.length}개 파일은 제외하고 저장합니다.`:'');
saveFiles(dn.flatMap(i=>i.outs),$('#cvSv').value,'converted')};
$('#cvGo').onclick=async()=>{if(cvBusy)return st('cvSt','변환 중입니다. 끝난 뒤 다시 눌러 주세요.');if(!cvItems.length)return st('cvSt','파일을 먼저 추가하세요.');
const todo=cvItems.filter(i=>i.kind&&!i.done);if(!todo.length)return st('cvSt',cvItems.some(i=>i.done)?'새로 변환할 파일이 없습니다. "모두 저장"으로 받으세요.':'변환할 수 있는 파일이 없습니다.');
cvBusy=true;const notes=new Set();let ok=0,bad=0,skip=0;
for(const [ji,j] of todo.entries()){if(j.removed)continue;const t=[...j.el.querySelectorAll('input:checked')].map(c=>c.value);
if(!t.length){setStat(j,'형식 선택','warn');skip++;continue}
const label=`파일 ${ji+1}/${todo.length}`,b0=base(j.f),outs=[],sink=(b,n)=>outs.push({n,b});j.busy=true;setStat(j,'변환 중');setErr(j,'');
try{if(j.kind=='jpg'||j.kind=='png'){const im=await loadImg(j.f);
for(const tt of t){st('cvSt',`${label} ${KN[tt]} 변환 중…`);const c=newCanvas(im.width,im.height),x=c.getContext('2d');if(tt=='jpg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(im,0,0);
const b=await toBlob(c,MT[tt],tt=='png'?undefined:.92);if(b.type!=MT[tt])throw Error('이 브라우저는 선택한 형식으로 저장할 수 없습니다.');sink(b,`${b0}.${tt}`)}}
else if(j.kind=='webp'){st('cvSt',`${label} 읽는 중…`);const{fr,full}=await wpDecode(j.f);
if(!full)notes.add('이 브라우저는 움직이는 WebP의 프레임을 읽지 못해 첫 장면만 변환했습니다. 최신 Chrome이나 Edge를 사용하세요.');
for(const tt of t){if(tt=='mp4'){const nt=await wpVideo(fr,j.f,sink,label);if(nt)notes.add(nt)}
else for(const [i,fm] of fr.entries()){st('cvSt',`${label} ${KN[tt]} 변환 중… ${i+1}/${fr.length}프레임`);
const c=newCanvas(fm.c.width,fm.c.height),x=c.getContext('2d');if(tt=='jpg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(fm.c,0,0);
sink(await toBlob(c,MT[tt],.92),`${b0}${fr.length>1?'_'+pad(i+1):''}.${tt}`)}}}
else{const fo=j.row.querySelector('.fopt'),mode=fo.querySelector('input[type=radio]:checked').value,txt=fo.querySelector('input[type=text]').value,pr=await j.pp,imgT=t.filter(x=>x!='webp'),wf=t.includes('webp')?[]:null,w=String(pr.n).length;let want=null;
if(imgT.length&&mode=='first')want=new Set([0]);
if(imgT.length&&mode=='pick'){want=new Set(parsePages(txt,pr.n,'프레임').map(i=>i-1));if(!want.size)throw Error('프레임 번호를 입력하세요.')}
const idx=(wf||!imgT.length||!want)?null:[...want].sort((a,b)=>a-b);
const r=await eachFrame(j.f,label,pr,idx,async(c,i)=>{
if(imgT.length&&(!want||want.has(i)))for(const tt of imgT)sink(await toBlob(c,MT[tt],.92),`${b0}${mode=='first'?'':'_'+String(i+1).padStart(w,'0')}.${tt}`);
if(wf){const b=await toBlob(c,'image/webp',.95);if(b.type!='image/webp')throw Error('이 브라우저는 WebP 저장을 지원하지 않습니다. Chrome, Edge, Firefox를 사용하세요.');wf.push(new Uint8Array(await b.arrayBuffer()))}});
if(wf)sink(muxWebp(wf,r.w,r.h,Math.round(1000/r.fps)),`${b0}.webp`)}
if(!j.removed){j.outs=outs;j.done=true;setStat(j,'완료','ok');ok++}}
catch(e){setStat(j,'실패','bad');setErr(j,e.message);bad++}finally{j.busy=false}}
cvBusy=false;st('cvSt',`변환 완료 ${ok}개`+(bad?` / 실패 ${bad}개`:'')+(skip?` / 변환 형식을 고르지 않아 건너뜀 ${skip}개`:'')+(notes.size?' / '+[...notes].join(' '):''))};
