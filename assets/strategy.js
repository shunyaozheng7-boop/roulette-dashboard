layout('strategy.html');
(async()=>{
const app=$('#app');
let S,BI;
try{S=await getJSON('data/strategy.json');BI=await getJSON('data/bets/index.json');}catch(e){app.innerHTML='<div class="banner red">数据加载失败：'+esc(e.message)+'</div>';return;}
const V=S.versions,ageMs=Date.now()-gmt8ToMs(S.generated_at_gmt8);
const fam=v=>v.startsWith('RS2-')?'v2':'v1';
const FWD0=V.map(v=>S.forward[v]&&S.forward[v].from).filter(Boolean).sort()[0]||'?';
const pctv=x=>x===null||x===undefined?'–':Number(x).toFixed(2)+'%';
let h='';
h+=`<div class="banner red"><b>免责声明：</b>以下全部为<b>虚拟资金模拟</b>（初始 RM250 / 每个 Session），不涉及任何真实下注。规则默认做法仍待顺耀确认。每注期望为负（庄家优势 2.70%），Martingale 式结构不能改变期望；短期盈利不是长期优势，亏损如实展示、不隐藏。</div>`;
if(ageMs>2.5*3600e3)h+=`<div class="banner red">⚠ 本页数据生成于 ${esc(S.generated_at_gmt8)}，已 ${ageText(ageMs)} 未更新，可能过期。</div>`;
h+=`<div class="card"><h2>版本与规则 <span class="tag">快照 ${esc(S.generated_at_gmt8)} GMT+8</span></h2>
<p>版本组：<b>v1 = RS-*</b>（Martingale 注遇 0：按基础注处理）；<b>v2 = RS2-*</b>（Martingale 注遇 0：本注 −RM25 不判输赢，下一局对同一计划组再下 RM205，直到赢或遇到亏损号码）。选组窗口 N20 / N30 / N50 = 最近 20/30/50 局中亏损号码命中最少的组；FrontA-fixed = 固定 Front A。多版本本金、状态、成绩各自独立。</p>
<div class="scroll"><table><thead><tr><th class="l">版本</th><th>组</th><th>创建时间</th><th class="l">规则 SHA-256（前 12 位）</th></tr></thead><tbody>${V.map(v=>{const i=S.version_info[v]||{};return `<tr><td class="l">${esc(v)}</td><td>${i.family||fam(v)}</td><td>${esc(i.created_at_gmt8||'')}</td><td class="l">${esc((i.rules_sha256||'').slice(0,12))}</td></tr>`;}).join('')}</tbody></table></div>
<p class="mute" style="font-size:12.5px">通用规则：每局 RM20.5 基础注（Mid/Front/Back A 组，单号 0 RM0.5 + 两个四角各 RM2.5 + 两个 Dozen 各 RM7.5）；输一局后跳过 3 局，第 4 局下 RM205 的 Martingale 注并重新选组；基础注赢后回到 RM20.5；止盈 +RM250；Martingale 注输（命中亏损号码）止损；余额不足下一注则停（INSUFFICIENT）。每天 00:00（GMT+8）各版本重置为 RM250 并新开 Session。下注决定在开奖前锁定，缺失局不结算。</p></div>`;

h+=`<div class="card"><h2>实时模拟 Forward Test <span class="tag live">LIVE 实时</span></h2>
<p class="mute" style="font-size:13px">用实时到达的真实结果持续模拟。<b>与下方“回测”完全分开，不混合。</b>每天 00:00 重置，每日成绩追加记录。实时测试始于 ${esc(FWD0)} GMT+8，样本很小，波动大，不能说明任何优势。</p>
<h3>今日（${esc(S.today_date)}，未结束，GMT+8）</h3>
<div class="scroll"><table><thead><tr><th class="l">版本</th><th>Session 数</th><th>下注数</th><th>胜</th><th>负</th><th>胜率</th><th>流水</th><th>净盈亏 RM</th><th>ROI</th><th>最大回撤</th><th>最大连亏</th><th>TP/SL/不足</th><th>当前余额</th><th class="l">当前状态</th></tr></thead><tbody>
${V.map(v=>{const r=(S.today||{})[v];if(!r)return `<tr><td class="l">${esc(v)}</td><td colspan="13" class="mute">今日暂无数据</td></tr>`;const st=r.state||{};return `<tr><td class="l">${esc(v)}</td><td>${r.sessions}</td><td>${r.bets}</td><td>${r.wins}</td><td>${r.losses}</td><td>${fmtPct(r.win_rate,1)}</td><td>${fmtNum(r.turnover,1)}</td><td class="${cls(r.net_pl)}">${sgn(r.net_pl,1)}</td><td class="${cls(r.roi)}">${fmtPct(r.roi)}</td><td>${fmtNum(r.max_drawdown,1)}</td><td>${r.max_consec_losses}</td><td>${r.tp}/${r.sl}/${r.insufficient}</td><td>${fmtNum(st.balance??r.end_balance,1)}</td><td class="l">${esc(st.phase||'')} ${esc(st.stage||'')} · 组 ${esc(st.group||'')}${st.idle?'（本日已停，待明日）':''}</td></tr>`;}).join('')}
</tbody></table></div>
<h3>今日累计盈亏曲线（按下注顺序，跨 Session 累加）</h3><div id="ch-today"></div>
<h3>实时累计（自实时测试开始，含各日；不含回测）</h3>
<div class="scroll"><table><thead><tr><th class="l">版本</th><th>起算</th><th>下注数</th><th>Martingale 注</th><th>胜率</th><th>流水</th><th>净盈亏 RM</th><th>ROI</th><th>理论期望盈亏</th><th>z 值</th><th>已结束 Session</th></tr></thead><tbody>
${V.map(v=>{const r=(S.forward||{})[v];if(!r)return '';const s=r.sessions||{};return `<tr><td class="l">${esc(v)}</td><td>${esc((r.from||'').slice(5,16))}</td><td>${fmtInt(r.bets)}</td><td>${r.mart_bets}</td><td>${fmtPct(r.win_rate,1)}</td><td>${fmtNum(r.turnover,1)}</td><td class="${cls(r.net_pl)}">${sgn(r.net_pl,1)}</td><td class="${cls(r.roi)}">${fmtPct(r.roi)}</td><td>${sgn(r.expected_pl,1)}</td><td>${r.z??'–'}</td><td>${s.closed??0} ${s.by_reason&&Object.keys(s.by_reason).length?'('+Object.entries(s.by_reason).map(([k,x])=>k+' '+x).join(' ')+')':''}</td></tr>`;}).join('')}
</tbody></table></div>
<h3>每日成绩历史（只追加，不改历史）</h3>
<div class="row"><label>版本 <select id="dv" style="width:auto"><option value="">全部版本</option>${V.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label><button class="sec" id="dcsv">导出 CSV</button></div>
<div class="scroll"><table><thead><tr><th class="l">日期</th><th class="l">版本</th><th>Session</th><th>TP</th><th>SL</th><th>不足</th><th>日重置</th><th>下注</th><th>胜</th><th>负</th><th>胜率</th><th>流水</th><th>净盈亏 RM</th><th>ROI</th><th>最大回撤</th><th>最大连亏</th><th>日末余额</th><th class="l">备注</th></tr></thead><tbody id="dtb"></tbody></table></div>
<p class="mute" style="font-size:12.5px">“进行中”= 今天这一行，由只追加的下注记录实时计算，当天结束后固化。首日为半天（实时测试 18:24 才开始）。</p>
<h3>下注记录（实时模拟，每小时一个文件，按需载入）</h3>
<div class="row"><label>版本 <select id="bv" style="width:auto"><option value="">全部版本</option>${V.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label><label>结果 <select id="br" style="width:auto"><option value="">全部</option><option>Win</option><option>Loss</option><option>Push</option></select></label><button class="sec" id="bmore">载入更早一小时</button><button class="sec" id="bcsv">导出已载入的下注 CSV</button><span class="mute" id="bmsg"></span></div>
<div class="scroll"><table><thead><tr><th class="l">日期</th><th>时间</th><th class="l">版本</th><th>阶段</th><th>金额</th><th>开奖号</th><th>结果</th><th>盈亏</th><th>下注前</th><th>下注后</th><th>连赢</th><th>连输</th><th class="l">下注位置</th></tr></thead><tbody id="btb"></tbody></table></div></div>`;

h+=`<div class="card"><h2>回测 Backtest <span class="tag bt">BACKTEST 历史回放</span></h2>
<p class="mute" style="font-size:13px">用已入库的历史真实数据按时间顺序回放（同数据同规则同参数可复现，下表末列为结果 SHA-256）。<b>不是实时成绩。</b>回测区间受回补进度限制，不含缺失局，各版本回放的数据范围截至各自运行时点。</p>
<div class="scroll"><table><thead><tr><th class="l">版本</th><th>数据区间</th><th>局数</th><th>下注数</th><th>胜率</th><th>流水</th><th>净盈亏 RM</th><th>ROI</th><th>最大回撤</th><th>最大连亏</th><th>Session</th><th>TP%</th><th>SL%</th><th>不足%</th><th>平均每 Session</th><th class="l">结果 SHA</th></tr></thead><tbody>
${V.map(v=>{const r=(S.backtest||{})[v];if(!r)return '';const s=r.sessions||{};return `<tr><td class="l">${esc(v)}</td><td>${esc((r.from||'').slice(0,10))} → ${esc((r.to||'').slice(0,10))}</td><td>${fmtInt(r.rounds)}</td><td>${fmtInt(r.bets)}</td><td>${fmtPct(r.win_rate,1)}</td><td>${fmtInt(r.turnover)}</td><td class="${cls(r.net_pl)}">${sgn(r.net_pl,1)}</td><td class="${cls(r.roi)}">${fmtPct(r.roi)}</td><td>${fmtInt(r.max_dd)}</td><td>${r.max_consec_losses}</td><td>${fmtInt(s.closed)}</td><td>${pctv(s.tp_pct)}</td><td>${pctv(s.sl_pct)}</td><td>${pctv(s.insufficient_pct)}</td><td class="${cls(s.avg_pl)}">${sgn(s.avg_pl,1)}</td><td class="l">${esc((r.result_sha256||'').slice(0,10))}</td></tr>`;}).join('')}
</tbody></table></div>
<h3>回测累计盈亏曲线（每 Session 本金独立，累加各 Session 盈亏）</h3><div id="ch-bt"></div>
<p class="mute" style="font-size:12.5px">${V.every(v=>S.backtest[v]&&S.backtest[v].roi<0)?'本次快照中所有版本回测 ROI 均为负，与理论一致：':'（回测结果见上表；）理论上'}选组/切换无法改变每注 −2.70% 的期望，Martingale 只是改变盈亏分布（小概率止盈、大概率止损）。</p></div>`;

const th=S.theory,t2=S.theory_v2;
h+=`<div class="card"><h2>理论数值 Theory <span class="tag">数学推导，非实测</span></h2>
<p class="mute" style="font-size:13px">假设：公平单零轮盘、各局独立同分布；选组不改变这些数值。Session = RM250 起步，止盈 +RM250，Martingale 注输即止损，余额不足即停。</p>
<div class="scroll"><table><thead><tr><th class="l">项目</th><th>v1（遇 0 按基础注）</th><th>v2（遇 0 重复 RM205）</th></tr></thead><tbody>
<tr><td class="l">每个基础注期望 RM</td><td>${fmtNum(th.base_ev,3)}</td><td>${fmtNum(th.base_ev,3)}</td></tr>
<tr><td class="l">每个 Martingale 注期望 RM</td><td>${fmtNum(th.mart_ev,3)}</td><td>${fmtNum(th.mart_ev,3)}</td></tr>
<tr><td class="l">庄家优势</td><td>${fmtNum(th.edge_pct,2)}%</td><td>${fmtNum(th.edge_pct,2)}%</td></tr>
<tr><td class="l">Session 止盈概率</td><td>${pctv(th.p_tp*100)}</td><td>${pctv(t2.p_tp*100)}</td></tr>
<tr><td class="l">Session 止损概率</td><td>${pctv(th.p_sl*100)}</td><td>${pctv(t2.p_sl*100)}</td></tr>
<tr><td class="l">余额不足概率</td><td>${pctv(th.p_insuff*100)}</td><td>${pctv(t2.p_insuff*100)}</td></tr>
<tr><td class="l">期望下注数 / Session</td><td>${fmtNum(th.exp_bets,1)}</td><td>${fmtNum(t2.exp_bets,1)}</td></tr>
<tr><td class="l">期望流水 / Session RM</td><td>${fmtNum(th.exp_turnover,0)}</td><td>${fmtNum(t2.exp_turnover,0)}</td></tr>
<tr><td class="l"><b>期望盈亏 / Session RM</b></td><td class="neg"><b>${sgn(th.exp_pl,2)}</b></td><td class="neg"><b>${sgn(t2.exp_pl,2)}</b></td></tr>
</tbody></table></div></div>`;
app.innerHTML=h;

/* 今日曲线 */
(function(){const cv=S.curves_today||{};const vs=V.filter(v=>cv[v]);if(!vs.length){$('#ch-today').innerHTML='<p class="mute">今日暂无下注</p>';return;}
  const toSec=t=>{const[a,b,c]=t.split(':').map(Number);return a*3600+b*60+c;};
  const T0=Math.min(...vs.map(v=>toSec(cv[v].points[0][0]))),T1=Math.max(...vs.map(v=>toSec(cv[v].points[cv[v].points.length-1][0])));
  const N=120,labels=[...Array(N)].map((_,i)=>{const s=Math.round(T0+(T1-T0)*i/(N-1));return String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor(s%3600/60)).padStart(2,'0');});
  const series=vs.map((v,k)=>{const p=cv[v].points.map(x=>[toSec(x[0]),x[1]]);
    const vv=labels.map((_,i)=>{const s=T0+(T1-T0)*i/(N-1);let c=0;for(const q of p){if(q[0]<=s)c=q[1];else break;}return c;});
    return {name:v,color:PALETTE[k%8],values:vv};});
  lineChart($('#ch-today'),labels,series);})();
/* 回测曲线 */
(function(){const vs=V.filter(v=>S.backtest[v]&&S.backtest[v].curve);if(!vs.length)return;const ref=S.backtest[vs[0]].curve;
  const series=vs.map((v,k)=>({name:v,color:PALETTE[k%8],values:S.backtest[v].curve.map(x=>x[1])}));
  lineChart($('#ch-bt'),ref.map(x=>x[0].slice(2)),series);})();
/* 每日历史 */
function dailyRows(){const sel=$('#dv').value;const rows=[];for(const v of V){if(sel&&v!==sel)continue;for(const r of (S.daily||{})[v]||[])rows.push([r,v]);}
  rows.sort((a,b)=>a[0].day<b[0].day?1:a[0].day>b[0].day?-1:(V.indexOf(a[1])-V.indexOf(b[1])));return rows;}
function renderDaily(){$('#dtb').innerHTML=dailyRows().map(([r,v])=>`<tr><td class="l">${r.day}${r.live?' <span class="tag live">进行中</span>':''}</td><td class="l">${esc(v)}</td><td>${r.sessions}</td><td>${r.tp}</td><td>${r.sl}</td><td>${r.insufficient}</td><td>${r.day_reset}</td><td>${r.bets}</td><td>${r.wins}</td><td>${r.losses}</td><td>${fmtPct(r.win_rate,1)}</td><td>${fmtNum(r.turnover,1)}</td><td class="${cls(r.net_pl)}">${sgn(r.net_pl,1)}</td><td class="${cls(r.roi)}">${fmtPct(r.roi)}</td><td>${fmtNum(r.max_drawdown,1)}</td><td>${r.max_consec_losses}</td><td>${fmtNum(r.end_balance,1)}</td><td class="l">${r.partial_day?'半天/未完整':''}</td></tr>`).join('');}
$('#dv').onchange=renderDaily;renderDaily();
$('#dcsv').onclick=()=>{const rows=[['日期','版本','Session数','止盈','止损','余额不足','日重置','下注数','胜','负','胜率','流水','净盈亏RM','ROI','最大回撤','最大连亏','日末余额','进行中']];
  dailyRows().forEach(([r,v])=>rows.push([r.day,v,r.sessions,r.tp,r.sl,r.insufficient,r.day_reset,r.bets,r.wins,r.losses,r.win_rate,r.turnover,r.net_pl,r.roi,r.max_drawdown,r.max_consec_losses,r.end_balance,r.live?'是':'否']));downloadCSV('forward_daily.csv',rows);};
/* 下注记录：从最新小时往前载入 */
const chunks=BI.chunks.slice().reverse();let ci=0,BETS=[];
async function more(){if(ci>=chunks.length){$('#bmsg').textContent='已无更早记录';return;}const c=chunks[ci++];
  $('#bmsg').textContent='载入 '+c.day+' '+c.hour+':00 …';
  try{const o=await getJSON(`data/bets/${c.day}/${c.hour}.json`);const col=o.cols;const rows=o.rows.map(r=>({day:o.day,time:r[0],version:r[1],stage:r[2],amount:r[3],pos:o.pos[r[4]],cond:o.cond[r[5]],number:r[6],result:r[7],pl:r[8],bb:r[9],ba:r[10],cw:r[11],cl:r[12],st:r[13],no:r[14]}));
    rows.reverse();BETS=BETS.concat(rows);$('#bmsg').textContent='已载入 '+BETS.length+' 笔（最近 '+ci+' 个小时文件）';}catch(e){$('#bmsg').textContent='载入失败：'+e.message;}
  renderBets();}
function filtBets(){const v=$('#bv').value,r=$('#br').value;return BETS.filter(b=>(!v||b.version===v)&&(!r||b.result===r));}
function renderBets(){const f=filtBets();$('#btb').innerHTML=f.slice(0,400).map(b=>`<tr><td class="l">${b.day}</td><td>${esc(b.time)}</td><td class="l">${esc(b.version)}</td><td>${esc(b.stage)}</td><td>${fmtNum(b.amount,1)}</td><td>${chip(b.number)}</td><td class="${b.result==='Win'?'pos':(b.result==='Loss'?'neg':'')}">${esc(b.result||'')}</td><td class="${cls(b.pl)}">${sgn(b.pl,1)}</td><td>${fmtNum(b.bb,1)}</td><td>${fmtNum(b.ba,1)}</td><td>${b.cw}</td><td>${b.cl}</td><td class="l">${esc(b.pos)}</td></tr>`).join('');
  if(f.length>400)$('#btb').insertAdjacentHTML('beforeend',`<tr><td class="l mute" colspan="13">仅显示前 400 笔，共 ${f.length} 笔；导出 CSV 可获取全部已载入记录。</td></tr>`);}
$('#bv').onchange=renderBets;$('#br').onchange=renderBets;$('#bmore').onclick=more;
$('#bcsv').onclick=()=>{const rows=[['日期','时间(GMT+8)','版本','阶段','金额RM','开奖号','结果','盈亏RM','下注前余额','下注后余额','连赢','连输','结算状态','下注位置','入场条件','场次内序号']];
  filtBets().forEach(b=>rows.push([b.day,b.time,b.version,b.stage,b.amount,b.number,b.result,b.pl,b.bb,b.ba,b.cw,b.cl,b.st,b.pos,b.cond,b.no]));downloadCSV('forward_bets.csv',rows);};
await more();
})();
