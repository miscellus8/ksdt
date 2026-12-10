/* 1. PDF → 이미지 */
try{pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js'}catch(e){}
const openPdf=async(buf,pw)=>{if(typeof pdfjsLib=='undefined')throw Error('PDF 도구를 불러오지 못했습니다. 페이지를 새로고침하세요.');return await pdfjsLib.getDocument({data:new Uint8Array(buf.slice(0)),password:pw}).promise};
const pwErr=e=>!!e&&e.name=='PasswordException';
let pdfDoc=null;
$$('input[name=pdfPg]').forEach(r=>r.onchange=()=>{const v=$('input[name=pdfPg]:checked').value;$('#pdfRange').hidden=v!='range';$('#pdfList').hidden=v!='list'});
$('#pdfIn').addEventListener('change',async()=>{const f=$('#pdfIn').files[0];pdfDoc=null;$('#pdfOut').innerHTML='';st('pdfSt','');if(!f)return st('pdfInfo','-');
st('pdfInfo','페이지 수 확인 중…');
try{const d=await openPdf(await f.arrayBuffer());if($('#pdfIn').files[0]!==f)return;pdfDoc=d;st('pdfInfo',`${d.numPages}쪽`);$('#pdfFrom').max=$('#pdfTo').max=d.numPages;$('#pdfFrom').value=1;$('#pdfTo').value=d.numPages}
catch(e){st('pdfInfo',pwErr(e)?'암호가 걸린 PDF입니다. "PDF 암호 제거"에서 먼저 암호를 푸세요.':'PDF를 읽을 수 없습니다: '+e.message)}});
function parsePages(txt,N,u='페이지'){const s=new Set();for(const t of txt.split(/[,\s]+/).filter(Boolean)){const m=t.match(/^(\d+)(?:-(\d+))?$/);if(!m)throw Error(`'${t}'은(는) 올바른 ${u} 번호가 아닙니다.`);let a=+m[1],b=m[2]?+m[2]:a;if(a>b)[a,b]=[b,a];if(a<1||b>N)throw Error(`${u} 번호는 1~${N} 사이여야 합니다.`);for(let i=a;i<=b;i++)s.add(i)}return[...s].sort((x,y)=>x-y)}
$('#pdfAll').onclick=()=>saveAll($('#pdfOut'),$('#pdfSv').value,($('#pdfIn').files[0]?base($('#pdfIn').files[0]):'pdf')+'_pages');
$('#pdfGo').onclick=async()=>{const f=$('#pdfIn').files[0];if(!f)return st('pdfSt','PDF 파일을 먼저 선택하세요.');
if(!pdfDoc)return st('pdfSt','이 PDF는 변환할 수 없습니다. 위의 안내를 확인하세요.');
const N=pdfDoc.numPages,m=$('input[name=pdfPg]:checked').value;let pages;
try{if(m=='all')pages=Array.from({length:N},(_,i)=>i+1);else if(m=='range')pages=parsePages(`${$('#pdfFrom').value}-${$('#pdfTo').value}`,N);else{pages=parsePages($('#pdfNums').value,N);if(!pages.length)throw Error('페이지 번호를 입력하세요.')}}catch(e){return st('pdfSt',e.message)}
const out=$('#pdfOut');out.innerHTML='';const fmt=$('#pdfFmt').value;
try{for(const [k,p] of pages.entries()){st('pdfSt',`변환 중… ${k+1}/${pages.length}쪽`);
const pg=await pdfDoc.getPage(p),vp=pg.getViewport({scale:1}),c=newCanvas(Math.ceil(vp.width),Math.ceil(vp.height)),x=c.getContext('2d');
x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:vp}).promise;
card(out,await toBlob(c,fmt=='jpg'?'image/jpeg':'image/png',.92),`${base(f)}_${pad(p)}.${fmt}`,{label:`${p}쪽`})}
st('pdfSt',`완료: ${pages.length}쪽 (이미지를 누르면 크게 볼 수 있습니다)`)}catch(e){st('pdfSt','변환하지 못했습니다: '+e.message)}};
