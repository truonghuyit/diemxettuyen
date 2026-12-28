(()=>{
document.getElementById('print-sheet')?.addEventListener('click',()=>print());
const config=document.getElementById('activity-data');if(!config)return;
const d=JSON.parse(config.textContent),$=id=>document.getElementById(id);
let v=d.value,count=0,pos=0,steps=0,phase=0,timer=null,records=[];
const key='stem.activity.'+d.slug;
const obstacles=d.kind==='maze'?[1,6,8,11,13,16,18]:[7,12,17];
function save(){try{localStorage.setItem(key,JSON.stringify({records,prediction:$('prediction').value,conclusion:$('conclusion').value}));$('saved').textContent='Đã lưu trên thiết bị này.'}catch{$('saved').textContent='Không lưu được. Hãy tải ghi chép.'}}
function list(){$('records').replaceChildren(...records.map(text=>{const li=document.createElement('li');li.textContent=text;return li}))}
try{const s=JSON.parse(localStorage.getItem(key));if(s){records=Array.isArray(s.records)?s.records.slice(-30):[];$('prediction').value=s.prediction||'';$('conclusion').value=s.conclusion||'';list()}}catch{}
function button(text,fn){const b=document.createElement('button');b.className='btn';b.textContent=text;b.onclick=fn;$('actions').append(b)}
function render(){
 $('setting').textContent=v;let text='',visual='';
 if(d.kind==='traffic'){text=['Xe được đi. Bấm nút để yêu cầu sang đường.','Đèn vàng — xe chuẩn bị dừng.','Đèn đỏ — người đi bộ được sang đường.'][phase];visual='<div class="traffic">'+['red','amber','green'].map((c,i)=>'<i class="lamp '+c+((2-i)===phase?' active':'')+'"></i>').join('')+'</div>'}
 if(d.kind==='light'){const on=v<40;text=on?'Đèn bật vì ánh sáng dưới 40%.':'Đèn tắt vì đủ ánh sáng.';visual='<div class="bulb '+(on?'lit':'')+'">☀</div>'}
 if(d.kind==='distance'){text=v<20?'Gần — cần dừng.':v<50?'Cần chú ý.':'Khoảng cách thông thoáng.';visual='<div class="act-meter"><span style="width:'+v/150*100+'%"></span></div>'}
 if(d.kind==='greenhouse'){text=v>30?'Quạt đang bật.':'Quạt đang tắt.';visual='<div class="bulb '+(v>30?'lit':'')+'">❋</div>'}
 if(d.kind==='delivery'||d.kind==='maze'){text=pos===24?'Đã đến đích sau '+steps+' bước!':'Đã đi '+steps+'/'+v+' bước. Đích ở góc dưới bên phải.';visual='<div class="robot-grid">'+Array.from({length:25},(_,i)=>'<span class="'+(obstacles.includes(i)?'wall':'')+'">'+(i===pos?'🤖':i===24?'⚑':'')+'</span>').join('')+'</div>'}
 if(d.kind==='parking'){count=Math.min(count,v);text='Có '+count+' xe, còn '+(v-count)+' chỗ trống.';visual='<div class="parking">'+Array.from({length:v},(_,i)=>'<span class="'+(i<count?'occupied':'')+'">'+(i<count?'Xe':'Trống')+'</span>').join('')+'</div>'}
 if(d.kind==='bridge'){text=v+' nếp gấp. Hãy ghi số đồng xu đo được trên cầu thật ở ô bên dưới.';visual='<svg viewBox="0 0 320 120" role="img" aria-label="Mặt cắt giấy gấp"><path d="M20 100V70H50M270 70h30v30" fill="none" stroke="#173f35" stroke-width="12"/><path d="'+(v?'M50 70 '+Array.from({length:v*2},(_,i)=>'L'+(50+(i+1)*220/(v*2))+' '+(i%2?70:45)).join(' '):'M50 70H270')+'" fill="none" stroke="#cd853b" stroke-width="3"/></svg>'}
 if(d.kind==='balloon'){text='Quãng đường mô hình '+(v/100*2).toFixed(2)+' m. Đây là giả định minh họa, chưa phải số đo thật.';visual='<div class="act-track"><span style="margin-left:'+v*.7+'%">🚙</span></div>'}
 if(d.kind==='gear'){text='Tỷ số truyền '+(v/10).toFixed(1)+'; tốc độ ra '+(600/v).toFixed(1)+' vòng/phút; moment lý tưởng gấp '+(v/10).toFixed(1)+' lần.';visual='<div class="gears"><span>⚙</span><span style="font-size:'+(45+v)+'px">⚙</span></div>'}
 $('scene').innerHTML=visual;$('result').textContent=text;
}
$('parameter').oninput=e=>{v=Number(e.target.value);render()};
if(d.kind==='traffic')button('Yêu cầu sang đường',()=>{if(timer)return;$('result').textContent='Đã nhận yêu cầu. Chờ hết pha xanh ('+v+' giây).';timer=setTimeout(()=>{phase=1;render();timer=setTimeout(()=>{phase=2;render();timer=setTimeout(()=>{phase=0;timer=null;render()},5000)},2000)},v*1000)});
if(['delivery','maze'].includes(d.kind))for(const [name,delta] of [['↑',-5],['←',-1],['↓',5],['→',1]])button(name,()=>{if(steps>=v||pos===24)return;const next=pos+delta;if(next<0||next>=25||Math.abs(delta)===1&&Math.floor(next/5)!==Math.floor(pos/5)||obstacles.includes(next)){$('result').textContent='Có vật cản hoặc mép lưới. Chọn hướng khác.';return}pos=next;steps++;render()});
if(d.kind==='parking'){button('Xe vào',()=>{if(count>=v){$('result').textContent='Bãi đã đầy. Không nhận thêm xe.';return}count++;render()});button('Xe ra',()=>{if(count===0){$('result').textContent='Bãi đang trống.';return}count--;render()})}
if(d.kind==='bridge'){const input=document.createElement('input');input.id='load-measured';input.type='number';input.min='0';input.step='1';input.placeholder='Số đồng xu đo được';input.setAttribute('aria-label','Số đồng xu cầu chịu được');$('actions').append(input)}
$('reset-exp').onclick=()=>{clearTimeout(timer);timer=null;phase=count=pos=steps=0;render()};
$('record').onclick=()=>{let result=$('result').textContent;if(d.kind==='bridge'){const value=Number($('load-measured').value);if(!$('load-measured').value||!Number.isInteger(value)||value<0){$('result').textContent='Nhập số đồng xu nguyên không âm đã đo được.';return}result=v+' nếp gấp — chịu được '+value+' đồng xu.'}records.push(result);records=records.slice(-30);list();save()};
for(const id of ['prediction','conclusion'])$(id).oninput=save;
$('export').onclick=()=>{const text=d.name+'\n\nDự đoán\n'+$('prediction').value+'\n\nKết quả\n'+records.join('\n')+'\n\nKết luận\n'+$('conclusion').value;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=d.slug+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
render();
})();
