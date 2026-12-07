/* 下注记录页：实时 / 回测分开，按日查看，可导出 CSV */
(async()=>{
  layout('bets.html');
  const app=$('#app'); const st={mode:location.hash==='#backtest'?'backtest':'forward',day:null,filter:'all'}; let idx={forward:null,backtest:null}, cur=null;
  async function loadIdx(m){ if(idx[m]) return idx[m]; try{idx[m]=await getJSON(`data/${m}/index.json`);}catch(e){idx[m]={days:[]};} return idx[m]; }
  async function render(){
    const I=await loadIdx(st.mode); const days=(I.days||[]).slice().reverse();
    if(!st.day||!days.includes(st.day)) st.day=days[0]||null;
    cur=st.day?await getJSON(`data/${st.mode}/${st.day}.json`):{fields:[],rows:[]};
    const F=cur.fields; const ix=k=>F.indexOf(k);
    let rows=cur.rows.filter(r=>st.filter==='all'||r[ix('outcome')]===st.filter);
    const tot=rows.reduce((a,r)=>a+r[ix('pnl')],0);
    app.innerHTML=`<p class="one-line">每一注的完整记录（虚拟资金）。<b>实时测试</b>与<b>历史回测</b>分开存放，互不混合；记录只追加，不修改、不删除。</p>
     <div class="row"><div class="tabs"><span class="tab ${st.mode==='forward'?'on':''}" data-m="forward">实时测试</span><span class="tab ${st.mode==='backtest'?'on':''}" data-m="backtest">历史回测</span></div></div>
     <div class="row">
      <label class="f">日期（GMT+8）<select id="day">${days.map(d=>`<option ${d===st.day?'selected':''}>${d}</option>`).join('')||'<option>暂无</option>'}</select></label>
      <label class="f">结果<select id="flt">${[['all','全部'],['Win','赢'],['Loss','输'],['Push','和'],['Void','作废']].map(x=>`<option value="${x[0]}" ${x[0]===st.filter?'selected':''}>${x[1]}</option>`).join('')}</select></label>
      <button class="sec" id="csv" style="align-self:flex-end">导出 CSV</button>
      <span class="small mute" style="align-self:flex-end">${rows.length} 注 · 合计 <b class="${cls(tot)}">${sgn(tot,1)}</b></span></div>
     ${cur.sessions&&cur.sessions.length?`<p class="small mute">当日结束的场：${cur.sessions.map(s=>`第${s.session_no}场 ${REASON[s.end_reason]||s.end_reason} ${sgn(s.pnl,1)}`).join(' · ')}</p>`:''}
     <section class="panel" style="padding:8px"><div class="scroll bet-table-wrap"><table><thead><tr>
      <th class="l">Betting ID</th><th class="l">时间</th><th>场</th><th>周期</th><th class="l">触发</th><th>押</th><th>注额</th><th>第几注</th><th>开出</th><th>结果</th><th>盈亏</th><th>本场</th><th>累计</th><th class="l">备注</th></tr></thead><tbody>
      ${rows.slice().reverse().map(r=>`<tr><td class="l">${esc(r[ix('betting_id')])}</td><td class="l">${esc(String(r[ix('time_gmt8')]).slice(11,19))}</td><td>${r[ix('session_no')]}</td><td>${r[ix('cycle_no')]}</td><td class="l">${esc(r[ix('entry_condition')])}</td><td>${bc(r[ix('side')])}</td><td>${r[ix('stake')]}</td><td>${r[ix('step')]}</td><td>${bc(r[ix('hand_result')])}</td>
        <td class="${r[ix('outcome')]==='Win'?'res-win':(r[ix('outcome')]==='Loss'?'res-loss':'')}">${OUT[r[ix('outcome')]]||esc(r[ix('outcome')])}</td><td class="${cls(r[ix('pnl')])}">${sgn(r[ix('pnl')],1)}</td><td class="${cls(r[ix('session_pnl_after')])}">${sgn(r[ix('session_pnl_after')],1)}</td><td class="${cls(r[ix('cum_pnl_after')])}">${sgn(r[ix('cum_pnl_after')],1)}</td><td class="l small">${esc(r[ix('remark')]||'')}</td></tr>`).join('')||`<tr><td class="l mute" colspan="14">${st.mode==='forward'?'实时测试还没有下注（等待 5 连触发）。':'暂无回测记录。'}</td></tr>`}
     </tbody></table></div></section>`;
    app.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{st.mode=t.dataset.m;st.day=null;render();});
    $('#day').onchange=e=>{st.day=e.target.value;render();};
    $('#flt').onchange=e=>{st.filter=e.target.value;render();};
    $('#csv').onclick=()=>downloadCSV(`baccarat_${st.mode}_${st.day}.csv`,[F,...rows]);
  }
  try{await render();}catch(e){app.innerHTML='<p class="neg">加载失败：'+esc(e.message)+'</p>';}
})();
