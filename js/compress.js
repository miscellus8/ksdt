/* 2. 사진 용량 줄이기 */
$$('input[name=cpSz]').forEach(r=>r.onchange=()=>{const c=$('input[name=cpSz]:checked').value=='custom';$('#cpBox').hidden=!c});
async function fitSize(im,type,target){const jpg=type=='image/jpeg';
for(let s=1;;s*=.85){const w=Math.max(1,Math.round(im.width*s)),h=Math.max(1,Math.round(im.height*s)),c=newCanvas(w,h),x=c.getContext('2d'),tiny=w<=16||h<=16;
if(jpg){x.fillStyle='#fff';x.fillRect(0,0,w,h)}x.drawImage(im,0,0,w,h);
if(type=='image/png'){const b=await toBlob(c,type);if(b.size<=target||tiny)return{b,s}}
else{const top=await toBlob(c,type,.92);if(top.type!=type)throw Error('이 브라우저는 선택한 형식으로 저장할 수 없습니다.');if(top.size<=target)return{b:top,s};
let lo=.02,hi=.92,best=null;for(let i=0;i<7;i++){const m=(lo+hi)/2,t=await toBlob(c,type,m);if(t.size<=target){best=t;lo=m}else hi=m}
if(best)return{b:best,s};if(tiny)return{b:await toBlob(c,type,.02),s}}}}
$('#cpAll').onclick=()=>saveAll($('#cpOut'),$('#cpSv').value,'compressed');
$('#cpGo').onclick=async()=>{const fs=[...$('#cpIn').files];if(!fs.length)return st('cpSt','사진을 먼저 선택하세요.');
const v=$('input[name=cpSz]:checked').value,mb=v=='custom'?parseFloat($('#cpCustom').value):+v;
if(!(mb>0))return st('cpSt','목표 용량을 0보다 큰 숫자로 입력하세요.');
const out=$('#cpOut');out.innerHTML='';const type=$('#cpFmt').value,ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[type],bad=[];let a=0,b=0;
for(const [n,f] of fs.entries()){try{st('cpSt',`변환 중… ${n+1}/${fs.length}`);
const im=await loadImg(f),{b:o,s}=await fitSize(im,type,mb*1048576);a+=f.size;b+=o.size;
const r=Math.round((1-o.size/f.size)*100);
card(out,o,`${base(f)}_small.${ext}`,{note:(r>=0?`${r}% 감소`:`${-r}% 증가`)+(o.size>mb*1048576?' · 목표 용량에 맞추지 못함':s<1?' · 크기도 줄임':'')})}
catch(e){bad.push(`${f.name} (${e.message})`)}}
st('cpSt',`완료: ${kb(a)} → ${kb(b)}`+(bad.length?` / 실패: ${bad.join(', ')}`:''))};
