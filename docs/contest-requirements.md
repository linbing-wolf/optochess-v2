# 嘉立创 EDA AI 驱动硬件开发工具生态热身赛（AI Agent 赛道申报）

## 立项与投稿文案

**项目名称**　OptoChess · AI Agent 驱动的六层象棋车主控板

**拟报赛道**　AI Agent 赛道。作品主体是 AI Agent 用嘉立创 EDA CLI 完成的六层主控载板；接口回归脚本是复核辅证，不按工具生态赛道申报。实际类别以个人立项记录为准。

**项目简介**　光电象棋车需要把四路 X42S 闭环步进驱动、CAN、树莓派 5 UART、JY901B IMU 与电池分配集中到一块可维护的载板。项目由 AI Agent 通过嘉立创 EDA 专业版 CLI / Source API 逐轮改版：从四层升到六层，修正 8 处核心板引脚错接，新增独立调试串口 J16，清理 7 段死支路与 4 个孤立过孔，并导出两板 Gerber、主板 BOM、坐标与 3D 模型。为防止改板后接口错接，附带的 Python 检查脚本直接读取 PCB，对 200 个逻辑引脚核对针号与网络，并演示错接检测和恢复。

**模型与接入**　模型厂商 OpenAI，Codex 宿主，模型标识 `codex/gpt-6.3-astra`，运行器 `codex-cli 0.177.4`（本机配置 provider profile `magpie`）。开发期通过 `lceda-pro` CLI / Source API 操作嘉立创 EDA 专业版 4.1.123；可复现记录采用 `codex exec -m codex/gpt-6.3-astra` 非交互调用。仅验证该厂商与配置，不申报多模型兼容成绩。

**复现材料**　[中文说明与运行命令](../README.md)、[目标验收表](acceptance.md)、[r12 工程](../hardware/optochess-v2-r12/)、[制造文件与导出命令](../releases/r12/README.md)、[Agent 运行归档](../agent-runs/README.md)。2026-12-19 在隔离工作区中对主板副本执行真实故障修复：模型根据任务文件自行调用检查器，输出 `25 components / 200 logical pins / 2 differences`（`J1-1`、`J1-3`），修复源文件后复验为 0 差异，退出码 0，耗时 146.28 秒。归档含提示词、原始 JSONL 事件、最终答复、修复后 PCB、独立验证与哈希；离线复核不调用模型，重跑真实模型需本机已登录相同模型渠道的 `codex` CLI。

**仓库**　[公开源码](https://github.com/linbing-wolf/optochess-v2/tree/r12) · [真实开发记录](https://github.com/linbing-wolf/optochess-v2/commits/r12/)

**演示**　[视频及简介](demo-video.md)　#嘉立创EDA AI生态热身赛

## 提交核对

每人限本人嘉立创账号报名一次、一个项目、一个赛道。多个样例合并为同一作品。嘉立创集团员工不可参赛或挂名。报名时核对身份和立项目标，提交后保存回执并保持仓库与视频可访问。

按[官方活动页](https://oshwhub.com/activities/ai-hardware-tool-ecosystem)的作品提交要求整理。活动页存档列出的报名及提交窗口为 2026 年 12 月 3 日至 2027 年 2 月 12 日。GitHub 仓库创建于 2026 年 12 月 4 日。最早公开提交已是 r3，后续保留真实迭代历史，不能据此证明更早的每一步都有提交。

| 要求 | 材料或待核事项 |
|---|---|
| 中文 README、目标验收、安装运行说明 | [README](../README.md) 与[验收表](acceptance.md) |
| 三个可执行案例 | `cli/demo_r12.py` 的 A/B/C，另有历史网表与 10 项自动化测试 |
| 模型名称版本与可复现运行记录 | 模型 `codex/gpt-6.3-astra` / `codex-cli 0.177.4` 已注明；[运行归档](../agent-runs/README.md) 保存真实非交互调用的提示词、原始事件、最终答复、修复板、独立校验与哈希。仅验证 OpenAI / Codex 这一个配置，未做多厂商实测 |
| 视频与统一话题 | [83 秒新版演示](demo-video.md) 使用该次真实运行事件回放与 EDA 导出板卡视图，含话题 `#嘉立创EDA AI生态热身赛`；本片明确标注为日志回放，不是连续桌面录屏。发布时保持视频与仓库公开可访问 |
| 资格与提交 | 参赛者确认原创权、立项时间、实际赛道与目标、报名前 CLI 练习及报名状态。正式提交以活动平台回执为准 |
