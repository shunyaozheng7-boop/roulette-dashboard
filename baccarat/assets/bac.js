/* 百家乐断龙模拟：公共函数。纯静态。 */
const $=(s,el=document)=>el.querySelector(s);
async function getJSON(p){const r=await fetch(p,{cache:'no-cache'});if(!r.ok)throw new Error(p+' → HTTP '+r.status);return r.json();}
function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function fmtInt(n){return n==null?'–':Number(n).toLocaleString('en-US');}
function fmtNum(n,d=2){return n==null||Number.isNaN(Number(n))?'–':Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});}
function fmtPct(x,d=1){return x==null?'–':(x*100).toFixed(d)+'%';}
function sgn(n,d=1){if(n==null)return '–';return (n>0?'+':'')+fmtNum(n,d);}
function cls(n){return n>0?'pos':(n<0?'neg':'');}
const SIDE={B:'庄',P:'闲',T:'和'};
function bc(r){return `<span class="bc ${r||'N'}" title="${r?SIDE[r]:'缺失'}">${r?SIDE[r]:'?'}</span>`;}
const OUT={Win:'赢',Loss:'输',Push:'和（退回）',Void:'作废（来源缺口）'};
const REASON={TP:'止盈',SL:'止损',DAY_END:'日切'};
function gmt8ToMs(s){return Date.parse(String(s).replace(' ','T')+'+08:00');}
function ageText(ms){if(ms<120000)return Math.max(0,Math.round(ms/1000))+' 秒前';const m=Math.round(ms/60000);if(m<60)return m+' 分钟前';return (m/60).toFixed(1)+' 小时前';}
function downloadCSV(name,rows){
  const csv='\ufeff'+rows.map(r=>r.map(v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
function curve(el,pts){
  if(!el)return; if(!pts||pts.length<2){el.innerHTML='<p class="mute small">暂无足够数据画曲线</p>';return;}
  const W=600,H=120,p=4, ys=pts.map(x=>x[1]); let lo=Math.min(...ys,0),hi=Math.max(...ys,0); if(lo===hi){lo-=1;hi+=1;}
  const n=pts.length,X=i=>p+(W-2*p)*i/(n-1),Y=v=>p+(H-2*p)*(1-(v-lo)/(hi-lo));
  const end=ys[n-1],c=end<0?'#c0392b':(end>0?'#147a4b':'#6a706c'); let d='';pts.forEach((q,i)=>{d+=(i?'L':'M')+X(i).toFixed(1)+' '+Y(q[1]).toFixed(1);});
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#d8d3ca" stroke-dasharray="3 3"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1.8"/></svg>
  <div class="small mute" style="display:flex;justify-content:space-between"><span>${esc(pts[0][0])}</span><span>最高 ${sgn(Math.max(...ys))} · 最低 ${sgn(Math.min(...ys))}</span><span>${esc(pts[n-1][0])}</span></div>`;
}
function layout(active){
  const pages=[['index.html','实时成绩'],['bets.html','下注记录'],['../index.html','← 轮盘模拟']];
  document.body.insertAdjacentHTML('afterbegin',`<header class="top"><div class="brand"><h1>百家乐断龙模拟</h1><span class="sub">虚拟资金 · GMT+8</span></div>
    <nav>${pages.map(p=>`<a href="${p[0]}" class="${p[0]===active?'on':''}">${p[1]}</a>`).join('')}</nav></header>`);
  document.body.insertAdjacentHTML('beforeend',`<footer>
   <p><b>仅为数据研究与虚拟资金模拟</b>，不涉及真实下注、博彩账户、充值或提款。百家乐庄家优势约 1.06%（押庄）/ 1.24%（押闲），断龙、倍投不会改变每一注的期望值；短期盈利不是长期优势。</p>
   <details open><summary>数据来源与局限</summary>
    <p>数据来源：<a href="https://livecasinodata.com/research-api">LiveCasinoData.com Research API</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>），游戏 slug <code>speed-baccarat</code>。</p>
    <p>①这是<b>单一一路</b>极速百家乐数据，来源没有说明是哪一张 Evolution 桌，也不提供桌号或局号；<b>不代表整个普通百家乐 / 极速百家乐系列</b>。顺耀要求的“只下普通百家乐和极速百家乐系列”目前只能用这一路来实验。②时间是来源写入时间（约每 3.5 分钟批量写入约 7 手），不是精确发牌时间。③实时测试的下注决定在系统<b>读到</b>该手之前锁定，不是在实体发牌之前；决定只用已结算的手，不会用到未来数据。④相邻两手间隔超过 330 秒视为来源缺口：连龙计数清零，进行中的周期作废（不计盈亏）。⑤本页为静态页，约每 10 分钟更新一次。本站公开，知道链接的人都能查看。所有时间为 GMT+8（马来西亚时间）。</p>
   </details></footer>`);
}
