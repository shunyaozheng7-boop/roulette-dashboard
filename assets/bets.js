layout('bets.html');
(async()=>{
const app=$('#app');
try{
  let [S, BI] = await Promise.all([getJSON('data/strategy.json'), getJSON('data/bets/index.json')]);
  const V=S.versions;
  const days=[...new Set((BI.chunks||[]).map(c=>c.day))].sort();
  const today=S.today_date||days[days.length-1]||'';
  app.innerHTML=`<p class="one-line">实时模拟的下注记录，按版本查看。时间为 GMT+8（来源写入时间，不是精确开奖时间）。「本场余额」是该注所在场次的余额，每场从 RM250 重新开始，所以止损后再开新场时会回到 250。${IS_LIVE?'实时版每 30 秒自动刷新。':''}</p>
  <section class="panel">
    <div class="tabs-wrap"><div class="tabs" id="vtabs">${V.map((v,i)=>`<button class="tab ${i===0?'on':''}" data-v="${esc(v)}">${esc(vMeta(v).short)}</button>`).join('')}</div></div>
    <div class="row">
      <label class="f">日期 <select id="f-day"><option value="">全部日期</option>${days.map(d=>`<option value="${esc(d)}" ${d===today?'selected':''}>${esc(d)}</option>`).join('')}</select></label>
      <label class="f">结果 <select id="f-res"><option value="">全部</option><option value="Win">赢</option><option value="Loss">输</option><option value="Push">和</option></select></label>
      <label class="f">注型 <select id="f-st"><option value="">全部</option><option value="BASE">基础注</option><option value="MARTINGALE">马丁</option></select></label>
      <button class="sec" id="b-csv">导出 CSV</button>
      <span class="mute" id="msg"></span>
    </div>
    <div class="scroll bet-table-wrap"><table><thead><tr>
      <th class="l">时间 (GMT+8)</th><th>开奖</th><th>结果</th><th>盈亏</th><th>本场余额</th>
      <th class="l">组</th><th>注型</th><th>金额</th><th>序号</th>
    </tr></thead><tbody id="tb"></tbody></table></div>
    <div class="bet-cards" id="cards"></div>
    <div class="pager"><button class="sec" id="prev">上一页</button><span id="pg"></span><button class="sec" id="next">下一页</button></div>
  </section>`;

  let ver=V[0], cache={}, loaded=[], page=0; const PS=80;
  const shortNo=n=>String(n||'').replace(/^B0+/,'')||n;
  async function ensure(day){
    const want=(BI.chunks||[]).filter(c=>!day||c.day===day);
    const missing=want.filter(c=>!cache[c.day+'/'+c.hour]);
    if(!missing.length) return;
    $('#msg').textContent='载入 '+missing.length+' 个文件…';
    const got=await Promise.all(missing.map(async c=>{
      const o=await getJSON(`data/bets/${c.day}/${c.hour}.json`);
      return [c.day+'/'+c.hour, o];
    }));
    got.forEach(([k,o])=>{cache[k]=o;});
  }
  function collect(){
    const day=$('#f-day').value, res=$('#f-res').value, st=$('#f-st').value;
    const rows=[];
    for(const c of (BI.chunks||[])){
      if(day&&c.day!==day) continue;
      const o=cache[c.day+'/'+c.hour]; if(!o) continue;
      for(const r of o.rows){
        if(r[1]!==ver) continue;
        if(res&&r[7]!==res) continue;
        if(st&&r[2]!==st) continue;
        rows.push({day:o.day,time:r[0],no:r[14],stage:r[2],amount:r[3],pos:o.pos[r[4]],cond:o.cond[r[5]],number:r[6],result:r[7],pl:r[8],ba:r[10],bb:r[9]});
      }
    }
    rows.sort((a,b)=> (a.day+a.time+String(a.no))<(b.day+b.time+String(b.no))?1:-1);
    return rows;
  }
  function timeCell(b, oneDay){return oneDay?esc(b.time):esc(b.day+' '+b.time);}
  function resWord(r){return r==='Win'?'赢':r==='Loss'?'输':(r||'–');}
  function render(){
    loaded=collect();
    const tot=loaded.length, pages=Math.max(1,Math.ceil(tot/PS));
    if(page>=pages) page=pages-1;
    if(page<0) page=0;
    const slice=loaded.slice(page*PS,page*PS+PS);
    const oneDay=!!$('#f-day').value;
    $('#tb').innerHTML=slice.map(b=>`<tr>
      <td class="l">${timeCell(b,oneDay)}</td>
      <td>${chip(b.number)}</td>
      <td class="${b.result==='Win'?'res-win':(b.result==='Loss'?'res-loss':'')}">${resWord(b.result)}</td>
      <td class="${cls(b.pl)}">${sgn(b.pl,1)}</td>
      <td>${fmtNum(b.ba,1)}</td>
      <td class="l">${esc(groupOfPos(b.pos))}</td>
      <td>${esc(stageLabel(b.stage))}</td>
      <td>${fmtNum(b.amount,1)}</td>
      <td>${esc(shortNo(b.no))}</td>
    </tr>`).join('')||`<tr><td class="l mute" colspan="9">没有符合筛选的记录。</td></tr>`;
    $('#cards').innerHTML=slice.map(b=>`<div class="bet-card">
      <div>${chip(b.number)}</div>
      <div class="mid">
        <div class="t">${timeCell(b,oneDay)} <span class="mute">#${esc(shortNo(b.no))}</span></div>
        <div class="sub">${esc(groupOfPos(b.pos))} · ${esc(stageLabel(b.stage))} ${fmtNum(b.amount,1)}</div>
      </div>
      <div class="right">
        <div class="pln ${cls(b.pl)}">${resWord(b.result)} ${sgn(b.pl,1)}</div>
        <div class="bal">本场 ${fmtNum(b.ba,1)}</div>
      </div>
    </div>`).join('')||`<p class="mute">没有符合筛选的记录。</p>`;
    $('#pg').textContent=`${fmtInt(tot)} 笔 · 第 ${page+1} / ${pages} 页`;
    $('#prev').disabled=page<=0; $('#next').disabled=page>=pages-1;
    $('#msg').textContent='';
  }
  async function reload(){
    try{ await ensure($('#f-day').value); page=0; render(); }
    catch(e){ $('#msg').textContent='载入失败：'+e.message; }
  }
  $('#vtabs').addEventListener('click',e=>{
    const b=e.target.closest('.tab'); if(!b) return;
    ver=b.dataset.v;
    $('#vtabs').querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===b));
    page=0; render();
  });
  $('#f-day').onchange=reload;
  $('#f-res').onchange=()=>{page=0;render();};
  $('#f-st').onchange=()=>{page=0;render();};
  $('#prev').onclick=()=>{page--;render();};
  $('#next').onclick=()=>{page++;render();};
  $('#b-csv').onclick=()=>{
    const rows=[['日期','时间(GMT+8)','序号','版本','组','注型','金额RM','开奖号','结果','盈亏RM','下注前余额','下注后余额','下注位置']];
    loaded.forEach(b=>rows.push([b.day,b.time,b.no,ver,groupOfPos(b.pos),stageLabel(b.stage),b.amount,b.number,b.result,b.pl,b.bb,b.ba,b.pos]));
    downloadCSV('forward_bets_'+ver+'.csv',rows);
  };
  await reload();
  if(IS_LIVE){
    const refresh=async()=>{
      if(document.hidden) return;
      try{
        const nb=await getJSON('data/bets/index.json');
        const old={}; (BI.chunks||[]).forEach(c=>{old[c.day+'/'+c.hour]=c.n;});
        (nb.chunks||[]).forEach(c=>{const k=c.day+'/'+c.hour; if(old[k]!==c.n) delete cache[k];});
        BI=nb;
        const sel=$('#f-day'), have=new Set([...sel.options].map(o=>o.value));
        [...new Set((nb.chunks||[]).map(c=>c.day))].sort().forEach(d=>{if(!have.has(d)){const o=document.createElement('option');o.value=d;o.textContent=d;sel.appendChild(o);}});
        await ensure(sel.value); render();
      }catch(e){ $('#msg').textContent='自动刷新失败：'+e.message+'（稍后重试）'; }
    };
    setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden) refresh(); });
  }
}catch(e){
  app.innerHTML='<div class="banner red">数据加载失败：'+esc(e.message)+'</div>';
}
})();
