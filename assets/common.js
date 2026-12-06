/* 公共函数：加载 JSON、号码属性推导、图表、页眉页脚。纯静态，无外部依赖。 */
const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
function attrs(n){
  if(n===null||n===undefined) return null;
  if(n===0) return {colour:'Green',oe:'Zero',hl:'Zero',dozen:'Zero',col:'Zero'};
  return {colour:RED.has(n)?'Red':'Black',oe:n%2?'Odd':'Even',hl:n<=18?'Low':'High',dozen:'D'+(Math.floor((n-1)/12)+1),col:'C'+(((n-1)%3)+1)};
}
const STATUS = {0:'OK',1:'MISSING',2:'SUSPECT',3:'CONFLICT'};
async function getJSON(path){
  const r = await fetch(path,{cache:'no-cache'});
  if(!r.ok) throw new Error(path+' → HTTP '+r.status);
  return r.json();
}
const $ = (s,el=document)=>el.querySelector(s);
function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function fmtInt(n){return n===null||n===undefined?'–':Number(n).toLocaleString('en-US');}
function fmtNum(n,d=2){return n===null||n===undefined||isNaN(n)?'–':Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});}
function fmtPct(x,d=2){return x===null||x===undefined?'–':(x*100).toFixed(d)+'%';}
function sgn(n,d=2){if(n===null||n===undefined)return '–';const t=fmtNum(n,d);return (n>0?'+':'')+t;}
function cls(n){return n>0?'pos':(n<0?'neg':'');}
function hms(i){const s=String(i).padStart(6,'0');return s.slice(0,2)+':'+s.slice(2,4)+':'+s.slice(4,6);}
function chip(n){const a=attrs(n);return n===null?'<span class="mute">?</span>':`<span class="chip c-${a.colour}">${n}</span>`;}
function gmt8ToMs(s){return Date.parse(s.replace(' ','T')+'+08:00');}
function ageText(ms){const m=Math.round(ms/60000);if(m<60)return m+' 分钟';const h=(m/60);return h.toFixed(1)+' 小时';}
function pill(h,label){return `<span class="pill ${h}">${esc(label)}</span>`;}
function downloadCSV(name,rows){
  const csv='\ufeff'+rows.map(r=>r.map(v=>{v=v===null||v===undefined?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
/* 图表 */
function barChart(el,labels,values,colors,o={}){
  const W=o.w||720,H=o.h||200,pl=38,pb=22,pt=8,pr=6,n=values.length,max=Math.max(...values,1)*1.08;
  const bw=(W-pl-pr)/n;let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">`;
  for(let i=0;i<=4;i++){const y=pt+(H-pt-pb)*(1-i/4);s+=`<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" stroke="#e8ecf0"/><text x="${pl-4}" y="${y+3}" text-anchor="end">${Math.round(max*i/4)}</text>`;}
  values.forEach((v,i)=>{const h=(H-pt-pb)*v/max,x=pl+i*bw;s+=`<rect x="${x+1}" y="${H-pb-h}" width="${Math.max(1,bw-2)}" height="${h}" fill="${colors[i]||'#0b6b4f'}"><title>${esc(labels[i])}: ${v}</title></rect>`;
    if(n<=40||i%Math.ceil(n/20)===0)s+=`<text x="${x+bw/2}" y="${H-6}" text-anchor="middle">${esc(labels[i])}</text>`;});
  if(o.ref!==undefined){const y=pt+(H-pt-pb)*(1-o.ref/max);s+=`<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" stroke="#b7791f" stroke-dasharray="4 3"/><text x="${W-pr}" y="${y-3}" text-anchor="end" fill="#b7791f">${esc(o.refLabel||'')}</text>`;}
  el.innerHTML=s+'</svg>';
}
function lineChart(el,labels,series,o={}){ /* series:[{name,color,values}] */
  const W=o.w||720,H=o.h||220,pl=48,pb=22,pt=8,pr=8;const all=series.flatMap(s=>s.values).filter(v=>v!==null&&v!==undefined);
  if(!all.length){el.innerHTML='<p class="mute">暂无数据</p>';return;}
  let lo=Math.min(...all,0),hi=Math.max(...all,0);if(lo===hi){lo-=1;hi+=1;}const pad=(hi-lo)*.06;lo-=pad;hi+=pad;
  const n=labels.length,X=i=>pl+(n<=1?0:(W-pl-pr)*i/(n-1)),Y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo));
  let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">`;
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,y=Y(v);s+=`<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" stroke="#e8ecf0"/><text x="${pl-4}" y="${y+3}" text-anchor="end">${Math.abs(v)>=1000?Math.round(v):v.toFixed(1)}</text>`;}
  s+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="#9aa5b1"/>`;
  const step=Math.max(1,Math.ceil(n/7));labels.forEach((l,i)=>{if(i%step===0||i===n-1)s+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle">${esc(l)}</text>`;});
  series.forEach(se=>{let d='';se.values.forEach((v,i)=>{if(v===null||v===undefined)return;d+=(d?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);});s+=`<path d="${d}" fill="none" stroke="${se.color||'#0b6b4f'}" stroke-width="1.6"/>`;});
  el.innerHTML=s+'</svg>'+(series.length>1?'<div class="legend">'+series.map(se=>`<span><i style="background:${se.color}"></i>${esc(se.name)}</span>`).join('')+'</div>':'');
}
const PALETTE=['#0b6b4f','#c0392b','#2c6fbb','#b7791f','#7d3c98','#17a2b8','#6c757d','#e67e22'];
/* 页眉/页脚 */
function layout(active){
  const pages=[['index.html','总览 Dashboard'],['history.html','历史开奖'],['strategy.html','策略模拟']];
  document.body.insertAdjacentHTML('afterbegin',`<header class="top"><h1>Evolution Auto Roulette · 数据研究</h1><nav>${pages.map(p=>`<a href="${p[0]}" class="${p[0]===active?'on':''}">${p[1]}</a>`).join('')}</nav></header>`);
  document.body.insertAdjacentHTML('beforeend',`<footer>
<p><b>仅为数据研究与虚拟资金模拟。</b>不涉及任何真实下注、博彩账户、充值或提款。轮盘每局为负期望（单零轮盘庄家优势 2.70%），短期盈利不代表长期优势，历史号码规律不能预测下一局。</p>
<p>数据来源：<a href="https://livecasinodata.com/research-api">LiveCasinoData.com Research API</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>）。游戏：Evolution Auto Roulette。</p>
<p>数据局限：①时间为来源记录写入时间（批量写入，约每 3.4 分钟 5 局），不是精确开奖时间，误差最多约 3.5 分钟；②来源默认约漏 2% 的局数，缺失局不补、不推测；③来源不提供 Round ID，本站以来源时间戳作内部键；④历史数据仍在回补中，较早日期的局数可能不完整；⑤本站为静态页面，每小时更新一次，不是实时。</p>
<p>所有时间均为 GMT+8（马来西亚时间）。本站为公开页面，知道链接的任何人都能查看。</p></footer>`);
}
