/* 公共函数：加载 JSON、号码属性、迷你图、页眉页脚。纯静态，无外部依赖。 */
const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const GROUP_NAME = {FA:'Front A', MA:'Mid A', BA:'Back A'};
/* 实时版 = 顺耀电脑上的服务器（非 github.io）：每 30 秒自动刷新；GitHub Pages 版约每 10 分钟更新 */
const IS_LIVE = !/\.github\.io$/i.test(location.hostname);
const REFRESH_MS = 30000;
const STATIC_URL = 'https://shunyaozheng7-boop.github.io/roulette-dashboard/';
const LIVE_LINK = STATIC_URL + 'live.html';
function attrs(n){
  if(n===null||n===undefined) return null;
  if(n===0) return {colour:'Green',oe:'Zero',hl:'Zero',dozen:'Zero',col:'Zero'};
  return {colour:RED.has(n)?'Red':'Black',oe:n%2?'Odd':'Even',hl:n<=18?'Low':'High',dozen:'D'+(Math.floor((n-1)/12)+1),col:'C'+(((n-1)%3)+1)};
}
async function getJSON(path){
  const r = await fetch(path,{cache:'no-cache'});
  if(!r.ok) throw new Error(path+' → HTTP '+r.status);
  return r.json();
}
const $ = (s,el=document)=>el.querySelector(s);
function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function fmtInt(n){return n===null||n===undefined?'–':Number(n).toLocaleString('en-US');}
function fmtNum(n,d=2){return n===null||n===undefined||Number.isNaN(Number(n))?'–':Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});}
function fmtPct(x,d=1){return x===null||x===undefined?'–':(x*100).toFixed(d)+'%';}
function sgn(n,d=1){if(n===null||n===undefined||Number.isNaN(Number(n)))return '–';const t=fmtNum(n,d);return (n>0?'+':'')+t;}
function cls(n){return n>0?'pos':(n<0?'neg':'');}
function chip(n){const a=attrs(n);return n===null||n===undefined?'<span class="mute">?</span>':`<span class="chip c-${a.colour}">${n}</span>`;}
function gmt8ToMs(s){return Date.parse(String(s).replace(' ','T')+'+08:00');}
function ageText(ms){if(ms<120000)return Math.max(0,Math.round(ms/1000))+' 秒前';const m=Math.round(ms/60000);if(m<60)return m+' 分钟前';const h=m/60;return h.toFixed(1)+' 小时前';}
function downloadCSV(name,rows){
  const csv='\ufeff'+rows.map(r=>r.map(v=>{v=v===null||v===undefined?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
function vMeta(id){
  const fam=id.startsWith('RS2-')?'v2':'v1';
  if(id.includes('FrontA')) return {fam, name:'Front A 固定', short:fam+' FrontA'};
  const m=id.match(/N(\d+)/);
  return {fam, name:m?'N'+m[1]:id, short:fam+' '+(m?'N'+m[1]:id)};
}
function groupLabel(g){return GROUP_NAME[g]||g||'–';}
function groupOfPos(pos){
  if(!pos) return '–';
  if(/^Front/.test(pos)) return 'Front A';
  if(/^Mid/.test(pos)) return 'Mid A';
  if(/^Back/.test(pos)) return 'Back A';
  return (pos.split(':')[0]||pos).trim();
}
function stageLabel(s){
  if(s==='BASE') return '基础注';
  if(s==='MARTINGALE') return '马丁';
  if(s==='SKIP') return '跳过';
  return s||'–';
}
function stateText(st){
  if(!st) return '–';
  if(st.idle) return '今日已结束';
  const g=groupLabel(st.group);
  if(st.phase==='SKIP') return '跳过'+(st.skips!=null?' '+st.skips+' 场':'')+' · '+g;
  if(st.phase==='MARTINGALE') return '马丁 RM205 · '+g;
  if(st.phase==='BASE') return '基础注 · '+g;
  return (st.stage||st.phase||'')+' · '+g;
}

/* 迷你累计盈亏折线，points: [[time, cum_pl, bal], ...] */
function spark(el, points, ending){
  if(!el) return;
  if(!points||points.length<2){el.innerHTML='<p class="mute" style="font-size:12px;margin:8px 0 0">暂无曲线</p>';return;}
  const W=320,H=56,pl=2,pr=2,pt=6,pb=4;
  const ys=points.map(p=>p[1]);
  let lo=Math.min(...ys,0), hi=Math.max(...ys,0);
  if(lo===hi){lo-=1;hi+=1;}
  const pad=(hi-lo)*.12;lo-=pad;hi+=pad;
  const n=points.length, X=i=>pl+(W-pl-pr)*i/(n-1), Y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo));
  const color=ending<0?'#c0392b':(ending>0?'#147a4b':'#6a706c');
  let d=''; points.forEach((p,i)=>{d+=(i?'L':'M')+X(i).toFixed(1)+' '+Y(p[1]).toFixed(1);});
  const area=d+'L'+X(n-1).toFixed(1)+' '+(H-pb)+'L'+X(0).toFixed(1)+' '+(H-pb)+'Z';
  const y0=Y(0);
  const lastX=X(n-1), lastY=Y(points[n-1][1]);
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <line x1="${pl}" x2="${W-pr}" y1="${y0}" y2="${y0}" stroke="#d8d3ca" stroke-dasharray="3 3"/>
    <path d="${area}" fill="${color}" fill-opacity=".12"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${lastX}" cy="${lastY}" r="2.4" fill="${color}"/>
  </svg>`;
}

function layout(active){
  const pages=[['index.html','实时成绩'],['bets.html','下注记录']];
  document.body.insertAdjacentHTML('afterbegin',
    `<header class="top"><div class="brand"><h1>轮盘模拟</h1><span class="sub">虚拟资金 · GMT+8</span></div>
     <nav>${pages.map(p=>`<a href="${p[0]}" class="${p[0]===active?'on':''}">${p[1]}</a>`).join('')}</nav></header>`);
  if(!IS_LIVE) document.querySelector('header.top').insertAdjacentHTML('afterend',
    `<div class="live-link"><a href="${LIVE_LINK}">⚡ 打开实时版（约每 30 秒自动刷新）→</a><span class="mute">本页为静态版，约每 10 分钟更新</span></div>`);
  document.body.insertAdjacentHTML('beforeend', `<footer>
    <p>仅为数据研究与虚拟资金模拟，不涉及真实下注、博彩账户、充值或提款。单零轮盘庄家优势 2.70%，短期盈利不是长期优势。</p>
    <details><summary>数据来源与局限</summary>
      <p>数据来源：<a href="https://livecasinodata.com/research-api">LiveCasinoData.com Research API</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>）。游戏：Evolution Auto Roulette。</p>
      <p>①时间为来源记录写入时间（约每 3.4 分钟批量写入约 5 局），不是精确开奖时间，误差最多约 3.5 分钟；②来源约漏 2% 的局，缺失不补、不推测；③来源不提供 Round ID；④历史仍在回补，较早日期可能不完整；⑤${IS_LIVE?'本页为实时版，由顺耀的 Windows 电脑提供，每 30 秒自动刷新；数据源约每 3.5 分钟批量写入一次，所以最新一局通常比实际开奖晚约 1–5 分钟；电脑关机或断网时本页无法打开，可改看 <a href="'+STATIC_URL+'">静态版</a>（约每 10 分钟更新）。':'本页为静态版，约每 10 分钟更新一次，不是实时；实时版见页顶链接。'}所有时间为 GMT+8（马来西亚时间）。本站公开，知道链接的人都能查看。</p>
    </details>
  </footer>`);
}
