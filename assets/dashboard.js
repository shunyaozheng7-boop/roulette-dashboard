layout('index.html');
(async()=>{
const app=$('#app');
try{
const S=await getJSON('data/summary.json');
const c=S.collector,t=S.totals,an=S.anomalies;
const ageMs=Date.now()-gmt8ToMs(S.generated_at_gmt8);
let html='';
html+=`<div class="banner">本站为<b>公开静态页面</b>（每小时由研究主机推送一次，非实时）。仅为数据研究与虚拟资金测试，不涉及真实下注。</div>`;
if(ageMs>2.5*3600e3) html+=`<div class="banner red">⚠ 本页数据生成于 ${esc(S.generated_at_gmt8)}，距今已 ${ageText(ageMs)}，超过正常的每小时更新间隔，数据可能已过期（研究主机的发布任务可能停止了）。</div>`;
if(c.health!=='ok') html+=`<div class="banner red">⚠ 生成该快照时采集器状态：${esc(c.health_label)}（心跳距生成时 ${c.heartbeat_age_s??'?'} 秒，最新一局距生成时 ${c.data_age_s!=null?Math.round(c.data_age_s/60):'?'} 分钟）。</div>`;
html+=`<div class="card"><h2>采集状态</h2><div class="grid">
<div class="kpi"><div class="l">采集器（生成快照时）</div><div class="v">${pill(c.health==='ok'?'ok':(c.health==='warn'?'warn':'bad'),c.health_label)}</div><div class="s">数据源 ${esc(c.adapter)} · ${esc(c.state)}</div></div>
<div class="kpi"><div class="l">快照生成时间 (GMT+8)</div><div class="v" style="font-size:16px">${esc(S.generated_at_gmt8)}</div><div class="s">距今 ${ageText(ageMs)}</div></div>
<div class="kpi"><div class="l">最新一局时间 (GMT+8)</div><div class="v" style="font-size:16px">${esc(c.last_round_time_gmt8||t.last)}</div><div class="s">采集器心跳 ${esc(c.heartbeat_gmt8)}</div></div>
<div class="kpi"><div class="l">历史回补</div><div class="v" style="font-size:16px">${esc(S.backfill.label)}</div><div class="s">${S.gapscan_done?'已完成全量缺口扫描':'缺口扫描尚未完成'}</div></div>
</div></div>`;
html+=`<div class="card"><h2>数据总量</h2><div class="grid">
<div class="kpi"><div class="l">总局数</div><div class="v">${fmtInt(t.rounds)}</div><div class="s">${esc(t.first)} → ${esc(t.last)}</div></div>
<div class="kpi"><div class="l">今日局数</div><div class="v">${fmtInt(t.today_rounds)}</div><div class="s">${esc(t.today)}（理论约 ${S.expected_per_day}/天）</div></div>
<div class="kpi"><div class="l">覆盖日历日</div><div class="v">${t.day_count}</div><div class="s">完整日均 ${t.avg_full_day}，中位 ${t.median_full_day}</div></div>
<div class="kpi"><div class="l">完整性 OK</div><div class="v">${t.integrity_pct}%</div><div class="s">${Object.entries(t.by_status).map(([k,v])=>k+' '+fmtInt(v)).join(' · ')}</div></div>
<div class="kpi"><div class="l">检测到的缺口</div><div class="v">${an.gap_events}</div><div class="s">估计缺失局 ${an.est_missing_in_gaps}（来源另有约 2% 静默漏局，无法逐局确认）</div></div>
</div><p class="mute" style="font-size:12.5px">“完整日均/中位”受回补进度影响：回补中的早期日期局数不全，并非真实采集量。已入库局数不等于该日所有局；无法确认的局不补。</p></div>`;
html+=`<div class="card"><h2>最新 30 局（新→旧，GMT+8 来源时间）</h2><div>${S.latest.slice(0,30).map(r=>`<span title="${esc(r[0])} ${STATUS[r[2]]||r[2]}">${chip(r[1])}</span>`).join('')}</div><div class="mute" style="font-size:12px">最新 ${esc(S.latest[0][0])} ← 悬停可见时间</div></div>`;
html+=`<div class="card"><h2>号码 0–36 出现次数</h2><div id="ch-freq"></div><p class="mute" style="font-size:12.5px">样本 ${fmtInt(S.freq_total)} 局；理想均值每号 ${(S.freq_total/37).toFixed(0)} 次（虚线）。偏差在随机波动范围内不代表规律。</p></div>`;
const dn={colour:'颜色',odd_even:'单双',high_low:'大小',dozen:'Dozen',col:'Column'};
html+=`<div class="card"><h2>分布（实际 vs 理论）</h2>`+Object.keys(dn).map(k=>`<h3>${dn[k]}</h3><div class="scroll"><table><thead><tr><th class="l">项</th><th>次数</th><th>占比</th><th>理论占比</th><th>偏差 (百分点)</th></tr></thead><tbody>${S.distributions[k].map(r=>`<tr><td class="l">${esc(r.key)}</td><td>${fmtInt(r.count)}</td><td>${r.pct}%</td><td>${r.theory_pct}%</td><td class="${cls(r.diff_pp)}">${sgn(r.diff_pp)}</td></tr>`).join('')}</tbody></table></div>`).join('')+`</div>`;
html+=`<div class="card"><h2>每日入库局数</h2><div id="ch-days"></div><p class="mute" style="font-size:12.5px">虚线为理论约 ${S.expected_per_day} 局/天。早期日期仍在回补，今日为未完成的一天。</p></div>`;
html+=`<div class="card"><h2>异常记录</h2><p>类型计数：${Object.entries(an.counts).map(([k,v])=>esc(k)+' '+v).join(' · ')||'无'}</p>
<div class="scroll"><table><thead><tr><th class="l">检测时间</th><th class="l">类型</th><th class="l">局键</th></tr></thead><tbody>${an.recent.map(a=>`<tr><td class="l">${esc(a.detected_at_gmt8)}</td><td class="l">${esc(a.type)}</td><td class="l">${esc(a.round_id)}</td></tr>`).join('')}</tbody></table></div>
<p class="mute" style="font-size:12.5px">TIE_SAME_MS：不同局恰好共享同一毫秒时间戳，保留两局（连续相同号码属正常，不据此判重复）。CONFLICT：同一时间戳出现两个不同号码，已保留并标记，不推测哪个正确。</p></div>`;
html+=`<div class="card"><h2>数据与许可</h2><p>${esc(S.attribution)}</p><p class="mute">${esc(S.time_note)}</p></div>`;
app.innerHTML=html;
barChart($('#ch-freq'),S.freq.map(f=>f.n),S.freq.map(f=>f.count),S.freq.map(f=>f.n===0?'#1e8449':(RED.has(f.n)?'#c0392b':'#22262b')),{ref:S.freq_total/37,refLabel:'理想均值'});
barChart($('#ch-days'),S.days.map(d=>d.day.slice(5)),S.days.map(d=>d.n),S.days.map(()=>'#2c6fbb'),{ref:S.expected_per_day,refLabel:'理论≈'+S.expected_per_day});
}catch(e){app.innerHTML='<div class="banner red">数据加载失败：'+esc(e.message)+'</div>';}
})();
