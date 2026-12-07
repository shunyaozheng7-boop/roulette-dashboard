/* 实时成绩页 */
function kpis(sm, extra){
  const s=sm||{};
  const k=(l,v,sub,c)=>`<div class="kpi"><div class="l">${l}</div><div class="v ${c||''}">${v}</div>${sub?`<div class="s">${sub}</div>`:''}</div>`;
  return `<div class="kpis">
   ${k('净盈亏 RM',sgn(s.net_pnl,2),`总投注 RM ${fmtNum(s.turnover,0)} · ROI ${s.roi==null?'–':(s.roi*100).toFixed(2)+'%'}`,cls(s.net_pnl))}
   ${k('场数（已结束）',fmtInt(s.sessions_closed),`止盈 ${fmtInt(s.tp)} · 止损 ${fmtInt(s.sl)} · 日切 ${fmtInt(s.day_end)}`)}
   ${k('下注次数',fmtInt(s.bets),`赢 ${fmtInt(s.wins)} · 输 ${fmtInt(s.losses)} · 和 ${fmtInt(s.pushes)}${s.void_bets?` · 作废 ${s.void_bets}`:''}`)}
   ${k('胜率（不含和）',fmtPct(s.win_rate,1),`最大回撤 RM ${fmtNum(s.max_drawdown,1)}`)}
  </div>${extra||''}`;
}
function cycleLine(c){
  if(!c) return '';
  return `<p class="small mute" style="margin:10px 2px 0">倍投周期结果：第 1 注就赢 ${fmtInt(c.won_step1)} 次 · 第 2 注赢 ${fmtInt(c.won_step2)} 次 · 第 3 注赢 ${fmtInt(c.won_step3)} 次 · 连输 3 次止损 ${fmtInt(c.stop_loss)} 次${c.void?` · 作废 ${c.void}`:''}</p>`;
}
function dayTable(days){
  if(!days||!days.length) return '<p class="mute small">暂无</p>';
  return `<div class="scroll"><table><thead><tr><th class="l">日期</th><th>下注</th><th>赢/输/和</th><th>止盈</th><th>止损</th><th>日切</th><th>投注额</th><th>盈亏 RM</th></tr></thead><tbody>
   ${days.slice().reverse().map(d=>`<tr><td class="l">${esc(d.day)}</td><td>${d.bets}</td><td>${d.wins}/${d.losses}/${d.pushes}</td><td>${d.TP||0}</td><td>${d.SL||0}</td><td>${d.DAY_END||0}</td><td>${fmtNum(d.turnover,0)}</td><td class="${cls(d.pnl)}">${sgn(d.pnl,1)}</td></tr>`).join('')}
  </tbody></table></div>`;
}
(async()=>{
  layout('index.html');
  let S; try{S=await getJSON('data/summary.json');}catch(e){$('#app').innerHTML='<p class="neg">数据加载失败：'+esc(e.message)+'</p>';return;}
  const C=S.collector||{}, F=S.forward, BT=S.backtest, R=S.strategy||{};
  const age=Date.now()-gmt8ToMs(C.last_cycle_gmt8), hage=Date.now()-gmt8ToMs(C.last_hand_gmt8||C.last_hand_in_db_gmt8);
  const dot=C.state==='running'&&age<15*60000?'ok':(age<60*60000?'warn':'bad');
  let h=`<p class="one-line">只用<b>虚拟资金</b>模拟顺耀的「断龙」下注法：出现 <b>5 连庄 → 下闲</b>，<b>5 连闲 → 下庄</b>；RM10 → 30 → 70，连输 3 次止损（−RM110），每场 +RM100 止盈。</p>
  <div class="banner">⚠️ 数据只有 LiveCasinoData 的<b>一路</b>极速百家乐（桌号未知），不代表整个百家乐 / 极速百家乐系列；时间是批量写入时间，不是发牌时间。部分规则细节标为<b>待确认</b>（见页底）。本页为静态页，约每 10 分钟更新。</div>
  <div class="status"><span><span class="dot ${dot}"></span>采集 ${esc(C.state||'–')}</span><span class="sep">|</span>
   <span>最新一手 ${esc((C.last_hand_gmt8||'').slice(0,19))}（${ageText(hage)}）</span><span class="sep">|</span>
   <span>库内 ${fmtInt(C.hands)} 手（庄 ${fmtInt(C.counts?.B)} / 闲 ${fmtInt(C.counts?.P)} / 和 ${fmtInt(C.counts?.T)}）</span><span class="sep">|</span>
   <span>${esc((C.first_hand_gmt8||'').slice(0,16))} 起 ${C.backfill_done?'· 历史已回补完':'· <b>历史仍在回补</b>'} · 缺口 ${fmtInt(C.gaps)} 处</span>
   <span class="sep">|</span><span class="mute">页面生成 ${esc(S.generated_gmt8)}</span></div>`;
  // forward
  if(F){
    const n=F.now||{}, ss=n.session||{}, sm=F.summary||{};
    const today=(sm.days||[]).find(d=>d.day===(S.generated_gmt8||'').slice(0,10));
    const nb=n.next_bet;
    h+=`<section class="panel"><h2>实时测试<span class="mode-tag fw">FORWARD</span> <span class="small mute" style="font-weight:400">从 ${esc((F.started_after_gmt8||'').slice(0,19))} 之后开始 · 已处理 ${fmtInt(F.processed_hands)} 手</span></h2>
     <div class="two"><div>
       <div class="small mute">累计盈亏 RM（实时测试全部）</div><div class="big ${cls(sm.net_pnl)}">${sgn(sm.net_pnl,2)}</div>
       <div class="small">今日盈亏 <b class="${cls(today?.pnl)}">${sgn(today?.pnl??0,1)}</b> · 本场（第 ${ss.session_no??'–'} 场）盈亏 <b class="${cls(ss.pnl)}">${sgn(ss.pnl,1)}</b>，距止盈还差 ${ss.pnl!=null?fmtNum(Math.max(0,100-ss.pnl),1):'–'}</div>
       <div class="small" style="margin-top:6px">当前连龙：${n.streak_side?`${bc(n.streak_side)} 连 <b>${n.streak_len}</b>`:'（无，缺口后重新计数）'} · 
         ${nb?`<b>下一手已锁定：下${SIDE[nb.side]} RM${nb.stake}</b>（第 ${nb.step} 注，${esc(nb.trigger)} 触发）`:'等待新的 5 连触发（不下注）'}</div>
     </div><div class="curve" id="fcurve"></div></div>
     <div style="margin-top:12px">${kpis(sm)}</div>${cycleLine(sm.cycles)}
     <h2 style="margin-top:16px">已结束的场次（最近）</h2>
     ${(F.sessions||[]).length?`<div class="scroll"><table><thead><tr><th class="l">场</th><th class="l">开始</th><th class="l">结束</th><th>结果</th><th>下注</th><th>盈亏 RM</th></tr></thead><tbody>
       ${F.sessions.slice().reverse().slice(0,50).map(s=>`<tr><td class="l">${s.session_no}</td><td class="l">${esc((s.started_gmt8||'').slice(5,19))}</td><td class="l">${esc((s.ended_gmt8||'').slice(5,19))}</td><td>${REASON[s.end_reason]||esc(s.end_reason)}</td><td>${s.bets}</td><td class="${cls(s.pnl)}">${sgn(s.pnl,1)}</td></tr>`).join('')}
     </tbody></table></div>`:'<p class="mute small">还没有结束的场次。</p>'}
     <h2 style="margin-top:16px">按日（实时）</h2>${dayTable(sm.days)}
    </section>`;
  } else h+='<section class="panel"><h2>实时测试</h2><p class="mute">尚未开始。</p></section>';
  h+=`<section class="panel"><h2>最近 ${(S.recent_hands||[]).length} 手（左旧右新）</h2><div class="road">${(S.recent_hands||[]).map(x=>bc(x[1])).join('')}</div>
     <p class="small mute">红 = 庄，蓝 = 闲，绿 = 和。和局不打断也不延长连龙。</p></section>`;
  // backtest
  if(BT){
    const sm=BT.summary||{};
    h+=`<section class="panel"><h2>历史回测<span class="mode-tag bt">BACKTEST</span> <span class="small mute" style="font-weight:400">与实时测试分开；数据 ${esc((BT.data_from||'').slice(0,16))} — ${esc((BT.data_to||'').slice(0,16))}，${fmtInt(BT.hands)} 手 · 运行 ${esc(BT.run_id)}</span></h2>
     <div class="curve" id="bcurve"></div>
     <div style="margin-top:10px">${kpis(sm)}</div>${cycleLine(sm.cycles)}
     <p class="small mute">回测里因来源缺口重置连龙 ${fmtInt(sm.gaps_reset)} 次；${esc(BT.note||'')}。回测成绩不代表未来。</p>
     <h2 style="margin-top:16px">按日（回测）</h2>${dayTable(BT.days)}</section>`;
  } else h+='<section class="panel"><h2>历史回测</h2><p class="mute">历史数据回补完成后运行。</p></section>';
  // rules
  h+=`<section class="panel"><h2>规则 ${esc(R.version_id||'')} <span class="small mute" style="font-weight:400">rules sha256 ${esc((R.rules_sha256||'').slice(0,12))}… · 锁定于 ${esc(R.registered_gmt8||'')}</span></h2>
   <ol class="rules small"><li>只数庄、闲；<b>和局不打断、不延长</b>连龙<span class="pending">（待确认）</span>。</li>
   <li>空闲时连龙刚好达到 5：5 连庄 → 下一手下闲；5 连闲 → 下一手下庄。长龙继续到 6、7… 不再重复触发<span class="pending">（待确认）</span>。</li>
   <li>RM10 → 输了 RM30 → 再输 RM70；输后继续押同一边<span class="pending">（待确认）</span>；赢了回到 RM10，等新的 5 连。</li>
   <li>闲赢 1 赔 1；庄赢 1 赔 0.95。下注那手开和：退回本金，下一手同额再下。</li>
   <li>连输 3 注（−RM110）= 止损，本场结束；本场累计 ≥ +RM100 = 止盈，本场结束；之后立即开新的一场。</li>
   <li>每天 00:00（GMT+8）日切；进行中的周期先打完<span class="pending">（待确认）</span>。没有设定本金，只记盈亏；单场最多亏 RM110<span class="pending">（待确认）</span>。</li>
   <li>来源缺口（相邻两手 > 330 秒或结果缺失）：连龙清零，进行中的周期作废不计盈亏<span class="pending">（待确认）</span>。</li></ol></section>`;
  $('#app').innerHTML=h;
  if(F) curve($('#fcurve'),F.curve);
  if(BT) curve($('#bcurve'),BT.curve);
})();
