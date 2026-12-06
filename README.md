# Evolution Auto Roulette 数据研究（公开静态站点）

纯静态 GitHub Pages 站点，两页：

- `index.html` 实时成绩：每个策略版本今日虚拟资金模拟表现与每日成绩表
- `bets.html` 下注记录：按版本筛选、导出 CSV

**仅为数据研究与虚拟资金模拟，不涉及任何真实下注。** 轮盘为负期望，短期盈利不是长期优势。

数据来源：[LiveCasinoData.com Research API](https://livecasinodata.com/research-api)，许可 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
时间为来源记录写入时间（批量写入，误差最多约 3.5 分钟，GMT+8）；来源约漏 2% 的局；无 Round ID。

`data/` 由研究主机上的生成器约每 10 分钟重新生成并推送（只改有变化的文件）。

实时版（约每 30 秒刷新）：打开 `live.html`，它会跳转到顺耀 Windows 电脑上的服务器（Cloudflare 临时隧道，地址记录在 `live-url` 分支的 `live.json`，电脑重启后地址会变）。

本仓库不含任何密钥、密码或数据库文件。
