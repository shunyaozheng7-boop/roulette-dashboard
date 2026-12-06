layout('history.html');
(async()=>{
let DAYS=[],ROWS=[],FILT=[],page=0;const PS=100;
const msg=t=>$('#msg').textContent=t;
try{const d=await getJSON('data/days.json');DAYS=d.days;$('#gen').textContent='数据生成 '+d.generated_at_gmt8;}catch(e){msg('days.json 加载失败：'+e.message);return;}
const first=DAYS[0].day,last=DAYS[DAYS.length-1].day;
for(const id of['f-from','f-to']){$('#'+id).min=first;$('#'+id).max=last;}
function setToday(){$('#f-from').value=last;$('#f-to').value=last;}
setToday();
function parseNums(s){s=s.trim();if(!s)return null;const set=new Set();for(const p of s.split(/[,\s，]+/)){if(!p)continue;const m=p.match(/^(\d+)-(\d+)$/);if(m){for(let i=+m[1];i<=+m[2];i++)set.add(i);}else if(/^\d+$/.test(p))set.add(+p);}return set;}
async function load(){
  const f=$('#f-from').value,t=$('#f-to').value;if(!f||!t||f>t){msg('日期范围无效');return;}
  const ds=DAYS.filter(d=>d.day>=f&&d.day<=t);if(!ds.length){msg('该范围内没有数据');ROWS=[];render();return;}
  if(ds.length>31){msg('一次最多载入 31 天，请缩小范围');return;}
  msg('载入 '+ds.length+' 天…');$('#b-go').disabled=true;
  try{const res=await Promise.all(ds.map(d=>getJSON('data/rounds/'+d.day+'.json')));
    ROWS=[];res.forEach(r=>r.rows.forEach((x,i)=>ROWS.push({day:r.day,hms:x[0],idx:i+1,n:x[1],st:x[2]})));
  }catch(e){msg('载入失败：'+e.message);$('#b-go').disabled=false;return;}
  $('#b-go').disabled=false;msg('');apply();
}
function apply(){
  const nums=parseNums($('#f-num').value),fc=$('#f-colour').value,oe=$('#f-oe').value,hl=$('#f-hl').value,dz=$('#f-dozen').value,col=$('#f-col').value,st=$('#f-st').value;
  const t1=$('#f-t1').value?+$('#f-t1').value.replace(':','')*100:null,t2=$('#f-t2').value?+$('#f-t2').value.replace(':','')*100+59:null;
  FILT=ROWS.filter(r=>{
    if(st!==''&&String(r.st)!==st)return false;
    if(t1!==null&&r.hms<t1)return false;if(t2!==null&&r.hms>t2)return false;
    if(nums&&!nums.has(r.n))return false;
    const a=attrs(r.n);
    if(fc||oe||hl||dz||col){if(!a)return false;if(fc&&a.colour!==fc)return false;if(oe&&a.oe!==oe)return false;if(hl&&a.hl!==hl)return false;if(dz&&a.dozen!==dz)return false;if(col&&a.col!==col)return false;}
    return true;});
  if($('#f-sort').value==='desc')FILT.reverse();
  page=0;render();
}
function render(){
  const tot=FILT.length;const cnt={Red:0,Black:0,Green:0};FILT.forEach(r=>{const a=attrs(r.n);if(a)cnt[a.colour]++;});
  $('#sum').innerHTML=`<p>载入 ${fmtInt(ROWS.length)} 局，符合筛选 <b>${fmtInt(tot)}</b> 局（红 ${cnt.Red} · 黑 ${cnt.Black} · 绿 ${cnt.Green}）。</p>`;
  const rows=FILT.slice(page*PS,page*PS+PS);
  $('#tb').innerHTML=rows.map(r=>{const a=attrs(r.n)||{};return `<tr><td class="l">${r.day}</td><td>${hms(r.hms)}</td><td>${r.idx}</td><td>${chip(r.n)}</td><td class="txt-${a.colour}">${a.colour||'–'}</td><td>${a.oe||'–'}</td><td>${a.hl||'–'}</td><td>${a.dozen||'–'}</td><td>${a.col||'–'}</td><td>${STATUS[r.st]||r.st}</td></tr>`;}).join('');
  const pages=Math.max(1,Math.ceil(tot/PS));$('#pg').textContent=`第 ${page+1} / ${pages} 页`;
  $('#b-prev').disabled=page<=0;$('#b-next').disabled=page>=pages-1;$('#b-csv').disabled=!tot;
}
$('#b-go').onclick=load;
$('#b-today').onclick=()=>{setToday();load();};
$('#b-prev').onclick=()=>{page--;render();};$('#b-next').onclick=()=>{page++;render();};
for(const id of['f-num','f-colour','f-oe','f-hl','f-dozen','f-col','f-st','f-sort','f-t1','f-t2'])$('#'+id).addEventListener('change',()=>{if(ROWS.length)apply();});
$('#b-csv').onclick=()=>{
  const rows=[['日期','时间(GMT+8)','当日序号','号码','颜色','单双','大小','Dozen','Column','完整性状态']];
  FILT.forEach(r=>{const a=attrs(r.n)||{};rows.push([r.day,hms(r.hms),r.idx,r.n,a.colour,a.oe,a.hl,a.dozen,a.col,STATUS[r.st]]);});
  downloadCSV(`roulette_${$('#f-from').value}_${$('#f-to').value}.csv`,rows);
};
load();
})();
