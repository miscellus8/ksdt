/* 1. PDF → 이미지 */
try{pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js'}catch(e){}
const openPdf=async(buf,pw)=>{if(typeof pdfjsLib=='undefined')throw Error('PDF 도구를 불러오지 못했습니다. 페이지를 새로고침하세요.');return await pdfjsLib.getDocument({data:new Uint8Array(buf.slice(0)),password:pw}).promise};
const pwErr=e=>!!e&&e.name=='PasswordException';
/* PDF 암호 제거 */
function buildPdf(pg){const parts=[],offs=[];let off=0;const enc=t=>new TextEncoder().encode(t),add=x=>{const b=typeof x=='string'?enc(x):x;parts.push(b);off+=b.length};
const obj=(id,dict,st)=>{offs[id]=off;add(`${id} 0 obj\n<<${dict}${st?` /Length ${st.length}`:''}>>\n`);if(st){add('stream\n');add(st);add('\nendstream\n')}add('endobj\n')};
add('%PDF-1.4\n');obj(1,'/Type/Catalog/Pages 2 0 R');obj(2,`/Type/Pages/Count ${pg.length}/Kids[${pg.map((_,i)=>`${3+3*i} 0 R`).join(' ')}]`);
pg.forEach((p,i)=>{const a=3+3*i;obj(a,`/Type/Page/Parent 2 0 R/MediaBox[0 0 ${p.pw} ${p.ph}]/Resources<</XObject<</I ${a+2} 0 R>>>>/Contents ${a+1} 0 R`);
obj(a+1,'',enc(`q ${p.pw} 0 0 ${p.ph} 0 0 cm /I Do Q`));obj(a+2,`/Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`,p.jpg)});
const xo=off;add(`xref\n0 ${offs.length}\n0000000000 65535 f \n`);for(let i=1;i<offs.length;i++)add(String(offs[i]).padStart(10,'0')+' 00000 n \n');
add(`trailer\n<</Size ${offs.length}/Root 1 0 R>>\nstartxref\n${xo}\n%%EOF`);return new Blob(parts,{type:'application/pdf'})}
$('#ulGo').onclick=async()=>{const f=$('#ulIn').files[0],pw=$('#ulPw').value;if(!f)return st('ulSt','PDF 파일을 먼저 선택하세요.');if(!pw)return st('ulSt','PDF 암호를 입력하세요.');
const out=$('#ulOut');out.innerHTML='';
try{const buf=await f.arrayBuffer();
try{const d0=await openPdf(buf);d0.destroy();return st('ulSt','이 PDF는 암호 없이 열 수 있어 변환하지 않았습니다.')}catch(e){if(!pwErr(e))throw e}
let d;try{d=await openPdf(buf,pw)}catch(e){if(pwErr(e))return st('ulSt','암호가 맞지 않습니다. 변환하지 않았습니다.');throw e}
const pg=[];let thumb;
for(let p=1;p<=d.numPages;p++){st('ulSt',`암호 제거 중… ${p}/${d.numPages}쪽`);
const page=await d.getPage(p),v1=page.getViewport({scale:1}),vp=page.getViewport({scale:2}),c=newCanvas(Math.ceil(vp.width),Math.ceil(vp.height)),x=c.getContext('2d');
x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await page.render({canvasContext:x,viewport:vp}).promise;
const jb=await toBlob(c,'image/jpeg',.92);if(p==1)thumb=jb;pg.push({jpg:new Uint8Array(await jb.arrayBuffer()),w:c.width,h:c.height,pw:+v1.width.toFixed(2),ph:+v1.height.toFixed(2)})}
d.destroy();card(out,buildPdf(pg),`${base(f)}_unlocked.pdf`,{thumb});st('ulSt',`완료: ${pg.length}쪽, 암호를 제거했습니다.`)}
catch(e){st('ulSt','변환하지 못했습니다: '+e.message)}};
