layout('index.html');
let dsel='', firstDraw=true, drawing=false;
async function draw(){
if(drawing) return; drawing=true;
const app=$('#app');
try{
  const [S, Sum] = await Promise.all([getJSON('data/strategy.json'), getJSON('data/summary.json')]);
  const V=S.versions, c=Sum.collector, today=S.today_date;
  const ageMs=Date.now()-gmt8ToMs(S.generated_at_gmt8||Sum.generated_at_gmt8);
  const health=c.health||'warn';
  const healthLabel=c.health_label||health;
  let html='';
  html+=`<p class="one-line">仅为<b>虚拟资金模拟</b>，不涉及真实下注。每注期望为负（庄家优势 2.70%），短期盈亏不能说明优势。</p>`;
  if(ageMs>(IS_LIVE?5*60e3:2.5*3600e3)) html+=`<div class="banner red">⚠ 数据生成于 ${esc(S.generated_at_gmt8)}，已 ${ageText(ageMs)} 未更新，可能已过期。</div>`;
  else if(health!=='ok') html+=`<div class="banner red">⚠ 生成快照时采集器状态：${esc(healthLabel)}。最新一局 ${esc(c.last_round_time_gmt8||'–')}。</div>`;
  html+=`<div class="status">
    <span><span class="dot ${health==='ok'?'ok':(health==='warn'?'warn':'bad')}"></span>${esc(healthLabel)}</span>
    <span class="sep">·</span>
    <span>更新 <b class="num">${esc(S.generated_at_gmt8)}</b> GMT+8（${ageText(ageMs)}）</span>
    <span class="sep">·</span>
    <span>最新一局 ${esc(c.last_round_time_gmt8||'–')}</span>
    <span class="sep">·</span>
    <span>最近采集周期 ${esc(c.last_cycle_gmt8||'–')}</span>
    <span class="sep">·</span>
    <span>今日 ${esc(today)}</span>${IS_LIVE?'<span class="sep">·</span><span class="mute">实时版 · 每 30 秒自动刷新</span>':''}
  </div>`;

  html+=`<div class="sec-head"><h2>今日实时模拟</h2><span class="hint">每场从 RM250 重新开始 · 一天内止盈/止损后立刻开新场 · 每天 00:00 再重置 · 8 个版本各自独立</span></div>`;
  html+=`<p class="one-line muted-explain">「今日累计盈亏」是当天所有场次盈亏的合计，不是本场余额减 250。每场各自从 RM250 起算，所以本场余额可能高于 250，而今日累计仍是亏损。</p>`;
  html+=`<div class="vgrid">`;
  const reasonWord={TP:'止盈',SL:'止损',INSUFFICIENT:'余额不足',DAY_RESET:'日切'};
  for(const v of V){
    const r=(S.today||{})[v], info=vMeta(v), st=(r&&r.state)||{};
    const bal=st.balance??(r&&r.end_balance);
    const pl=r?r.net_pl:null;
    const nSess=r?r.sessions:null;
    const used=r&&r.capital_used!=null?r.capital_used:(nSess!=null?nSess*250:null);
    const equity=r&&r.equity!=null?r.equity:(used!=null&&pl!=null?used+pl:null);
    const phase=st.idle?'idle':(st.phase||'');
    const det=r&&r.sessions_detail?r.sessions_detail:[];
    const sessList=det.length?det.map(x=>{
      const rw=x.live?'进行中':(reasonWord[x.reason]||x.reason||'–');
      return `<li class="${x.live?'live':''}"><span class="sn">第 ${x.no} 场</span><span class="sr">${esc(rw)}</span><span class="${cls(x.pl)}">${sgn(x.pl,1)}</span><span class="sb">余额 ${fmtNum(x.end_balance,1)}</span><span class="mute">${x.bets!=null?x.bets+' 注':''}</span></li>`;
    }).join(''):'';
    html+=`<article class="vcard" data-v="${esc(v)}">
      <div class="hd">
        <div class="name"><span class="fam ${info.fam}">${info.fam}</span>${esc(info.name)}</div>
        <span class="state-chip ${esc(phase)}">${esc(stateText(st))}</span>
      </div>
      <div>
        <div class="pl-lab">今日累计盈亏 RM${nSess!=null?`（${nSess} 场合计）`:''}</div>
        <div class="pl ${cls(pl)}">${sgn(pl,1)}</div>
      </div>
      <div class="meta session-bal">
        <span>本场余额 <b class="num">${fmtNum(bal,1)}</b> <span class="mute">从 RM250 起</span></span>
        <span>本场盈亏 ${st.session_pl!=null?`<b class="${cls(st.session_pl)}">${sgn(st.session_pl,1)}</b>`:'–'}</span>
        <span>第 ${st.session??'–'} 场${st.idle?'（已结束）':'（进行中）'}</span>
      </div>
      <div class="meta capital">${used!=null?`今日已用本金 ${nSess} × RM250 = <b>${fmtNum(used,0)}</b>`:''}${equity!=null?`　今日净值 <b class="${cls(equity-used)}">${fmtNum(equity,1)}</b>`:''}</div>
      <div class="spark-lab mute">今日累计盈亏曲线</div>
      <div class="spark" id="sp-${esc(v)}"></div>
      <div class="stats">
        <div class="k"><span class="l">场次</span><span class="v">${r?r.sessions:'–'}</span></div>
        <div class="k"><span class="l">止盈</span><span class="v pos">${r?r.tp:'–'}</span></div>
        <div class="k"><span class="l">止损</span><span class="v neg">${r?r.sl:'–'}</span></div>
        <div class="k"><span class="l">胜率</span><span class="v">${r?fmtPct(r.win_rate,1):'–'}</span></div>
      </div>
      <div class="meta mute" style="font-size:12px">${r?`${r.bets} 注 · ${r.wins} 胜 ${r.losses} 负 · 回撤 ${fmtNum(r.max_drawdown,1)}`:''}${r&&r.insufficient?` · 余额不足 ${r.insufficient}`:''}</div>
      ${sessList?`<ul class="sess">${sessList}</ul>`:''}
    </article>`;
  }
  html+=`</div>`;

  html+=`<section class="panel"><div class="sec-head" style="margin:0 0 10px"><h2 style="margin:0">每日成绩</h2><span class="hint">只追加，不改历史。今天这一行为进行中。盈亏是当天所有场合计；最后一场余额不是把今日盈亏加在 250 上。</span></div>
    <div class="tabs-wrap"><div class="tabs" id="dtabs"><button class="tab on" data-v="">全部版本</button>${V.map(v=>`<button class="tab" data-v="${esc(v)}">${esc(vMeta(v).short)}</button>`).join('')}</div></div>
    <div class="scroll daily-table-wrap"><table><thead><tr>
      <th class="l">日期</th><th class="l">版本</th><th>场次</th><th>止盈</th><th>止损</th><th class="hide-sm">不足</th>
      <th>下注</th><th class="hide-sm">胜率</th><th class="hide-sm">流水</th><th>今日盈亏</th><th class="hide-sm">已用本金</th><th class="hide-sm">今日净值</th><th class="hide-sm">ROI</th><th class="hide-sm">最大回撤</th><th>最后一场余额</th>
    </tr></thead><tbody id="dtb"></tbody></table></div>
    <div class="daily-cards" id="dcards"></div>
    <div class="row" style="margin-top:10px"><button class="sec" id="dcsv">导出每日成绩 CSV</button></div>
  </section>`;

  /* 回测与理论收进参考，明确不是实时 */
  const th=S.theory||{}, t2=S.theory_v2||{};
  html+=`<details class="ref"><summary>参考：回测与理论（不是实时成绩）</summary>
    <p class="mute" style="font-size:13px;margin:8px 0">回测是用历史数据按时间顺序重放，与上方实时模拟分开记录。理论假设公平单零轮盘、各局独立，选组不能改变期望。</p>
    <div class="scroll"><table><thead><tr><th class="l">版本</th><th>回测区间</th><th>下注</th><th>盈亏 RM</th><th>ROI</th><th>止盈%</th><th>止损%</th></tr></thead><tbody>
    ${V.map(v=>{const r=(S.backtest||{})[v];if(!r)return '';const s=r.sessions||{};return `<tr><td class="l">${esc(vMeta(v).short)}</td><td>${esc((r.from||'').slice(0,10))} → ${esc((r.to||'').slice(0,10))}</td><td>${fmtInt(r.bets)}</td><td class="${cls(r.net_pl)}">${sgn(r.net_pl,1)}</td><td class="${cls(r.roi)}">${fmtPct(r.roi)}</td><td>${s.tp_pct==null?'–':Number(s.tp_pct).toFixed(1)+'%'}</td><td>${s.sl_pct==null?'–':Number(s.sl_pct).toFixed(1)+'%'}</td></tr>`;}).join('')}
    </tbody></table></div>
    <p style="margin:12px 0 0;font-size:13px">每个 Session 理论期望盈亏：v1 <b class="neg">${sgn(th.exp_pl,2)}</b>　v2 <b class="neg">${sgn(t2.exp_pl,2)}</b>　（止盈概率约 ${th.p_tp!=null?(th.p_tp*100).toFixed(1)+'%':'–'} / ${(t2.p_tp*100||0).toFixed? (t2.p_tp*100).toFixed(1)+'%':'–'}，止损约 ${th.p_sl!=null?(th.p_sl*100).toFixed(1)+'%':'–'} / ${t2.p_sl!=null?(t2.p_sl*100).toFixed(1)+'%':'–'}）。</p>
  </details>`;

  const refOpen=!!(document.querySelector('details.ref')||{}).open;
  app.innerHTML=html;
  if(refOpen&&$('details.ref')) $('details.ref').open=true;
  for(const v of V){
    const cv=(S.curves_today||{})[v];
    const end=(((S.today||{})[v]||{}).net_pl);
    spark($('#sp-'+CSS.escape(v)), cv&&cv.points, end);
  }

  function dailyRows(){
    const rows=[];
    for(const v of V){if(dsel&&v!==dsel)continue;for(const r of (S.daily||{})[v]||[]) rows.push([r,v]);}
    rows.sort((a,b)=>a[0].day<b[0].day?1:a[0].day>b[0].day?-1:(V.indexOf(a[1])-V.indexOf(b[1])));
    return rows;
  }
  function renderDaily(){
    const rows=dailyRows();
    $('#dtb').innerHTML=rows.map(([r,v])=>{
      const info=vMeta(v);
      const used=r.capital_used!=null?r.capital_used:(r.sessions!=null?r.sessions*250:null);
      const eq=r.equity!=null?r.equity:(used!=null&&r.net_pl!=null?used+r.net_pl:null);
      return `<tr class="${r.live?'live':''}"><td class="l">${esc(r.day)}${r.live?' <span class="tag">进行中</span>':''}${r.partial_day&&!r.live?' <span class="mute">半天</span>':''}</td>
        <td class="l">${esc(info.short)}</td><td>${r.sessions}</td><td>${r.tp}</td><td>${r.sl}</td><td class="hide-sm">${r.insufficient}</td>
        <td>${r.bets}</td><td class="hide-sm">${fmtPct(r.win_rate,1)}</td><td class="hide-sm">${fmtNum(r.turnover,1)}</td>
        <td class="${cls(r.net_pl)}">${sgn(r.net_pl,1)}</td><td class="hide-sm">${fmtNum(used,0)}</td><td class="hide-sm ${cls(eq!=null&&used!=null?eq-used:0)}">${fmtNum(eq,1)}</td>
        <td class="hide-sm ${cls(r.roi)}">${fmtPct(r.roi)}</td>
        <td class="hide-sm">${fmtNum(r.max_drawdown,1)}</td><td>${fmtNum(r.end_balance,1)}</td></tr>`;
    }).join('')||`<tr><td class="l mute" colspan="15">还没有每日记录。过了今晚 00:00，今天这一行才会固化，并开始出现历史行。</td></tr>`;
    $('#dcards').innerHTML=rows.map(([r,v])=>{
      const info=vMeta(v);
      return `<div class="dcard">
        <div>
          <div class="t">${esc(r.day)}${r.live?' <span class="tag">进行中</span>':''} · ${esc(info.short)}</div>
          <div class="sub">${r.sessions} 场 · 止盈 ${r.tp} · 止损 ${r.sl} · ${r.bets} 注 · 已用本金 ${fmtNum(r.capital_used!=null?r.capital_used:r.sessions*250,0)}</div>
        </div>
        <div class="right">
          <div class="pln ${cls(r.net_pl)}">${sgn(r.net_pl,1)}</div>
          <div class="bal">最后一场 ${fmtNum(r.end_balance,1)}</div>
        </div>
      </div>`;
    }).join('')||`<p class="mute">还没有每日记录。过了今晚 00:00，今天这一行才会固化，并开始出现历史行。</p>`;
  }
  renderDaily();
  $('#dtabs').querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',(x.dataset.v||'')===dsel));
  $('#dtabs').addEventListener('click',e=>{
    const b=e.target.closest('.tab');if(!b)return;
    dsel=b.dataset.v||'';
    $('#dtabs').querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===b));
    renderDaily();
  });
  $('#dcsv').onclick=()=>{
    const rows=[['日期','版本','场次','止盈','止损','余额不足','下注数','胜','负','胜率','流水','今日盈亏RM','已用本金','今日净值','ROI','最大回撤','最后一场余额','进行中']];
    dailyRows().forEach(([r,v])=>{const used=r.capital_used!=null?r.capital_used:(r.sessions!=null?r.sessions*250:null);const eq=r.equity!=null?r.equity:(used!=null&&r.net_pl!=null?used+r.net_pl:null);rows.push([r.day,v,r.sessions,r.tp,r.sl,r.insufficient,r.bets,r.wins,r.losses,r.win_rate,r.turnover,r.net_pl,used,eq,r.roi,r.max_drawdown,r.end_balance,r.live?'是':'否']);});
    downloadCSV('forward_daily.csv',rows);
  };
  firstDraw=false;
}catch(e){
  if(firstDraw) app.innerHTML='<div class="banner red">数据加载失败：'+esc(e.message)+'</div>';
  else { const st=$('.status'); if(st&&!$('#refresh-err')) st.insertAdjacentHTML('beforeend','<span id="refresh-err" class="neg">· 自动刷新失败（'+esc(e.message)+'），稍后重试</span>'); }
}finally{ drawing=false; }
}
draw();
if(IS_LIVE){
  setInterval(()=>{ if(!document.hidden) draw(); }, REFRESH_MS);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) draw(); });
}
