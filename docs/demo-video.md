# AI Agent 如何修复六层主控板的 UART 错接｜OptoChess r12

**#嘉立创EDA AI生态热身赛**

[在线播放新版 MP4](https://raw.githubusercontent.com/linbing-wolf/optochess-v2/r12/releases/r12/demo.mp4) · [仓库视频](../releases/r12/demo.mp4) · [Agent 运行归档](../agent-runs/README.md)

**视频说明（发布简介用）**　OptoChess 是 AI Agent 通过嘉立创 EDA 专业版 CLI 逐轮改版的六层光电象棋车主控板。本片用 2026-12-19 一次真实的非交互 Codex 故障修复运行，展示 Agent 在隔离副本中读取 PCB、独立发现 J1 串口两针错接、只修改两个网络并复验归零的全过程。模型为 `codex/gpt-6.3-astra`（OpenAI Codex，`codex-cli 0.177.4`）。

本片 83 秒，无声中文字幕；画面由**真实运行事件回放**、独立验证输出与 **EDA 导出板卡视图**编排，**不是连续桌面录屏**，也未演示实物通电。之所以采用记录回放，是制作时 Windows 桌面处于锁定状态；原始提示词、JSONL 事件、最终答复、修复板、验证输出与哈希均已保存在仓库的 `agent-runs/`，可独立核查。

| 时间 | 画面内容 | 依据 |
|---|---|---|
| 00–08 秒 | 六层主控板、目标用户、模型与运行器版本 | 主板 3D 渲染、`metadata.json` |
| 08–16 秒 | r12 改版成果：六层、8 处引脚纠错、J16、两板 DRC/飞线为 0 | 提交历史、引脚复核、EDA 返回值 |
| 16–25 秒 | 复现实验输入：隔离副本注入 J1-1/J1-3 对调，限定只改一个文件 | `fault-task.md`、`inject_fault.py` |
| 25–35 秒 | Agent 调检查器：200 针中 2 处差异，`J1-1` / `J1-3`，退出码 1 | `events.jsonl` `item_4` |
| 35–45 秒 | Agent 定位 J1 的 `PAD_NET`，修复两处网络，其他文件未动 | `events.jsonl` `item_5`、`item_6` |
| 45–55 秒 | Agent 复验 0 差异；独立脚本对照参考为 200 / 0，退出码 0 | `events.jsonl` `item_7`、`verify.txt` |
| 55–64 秒 | 一次真实运行的证据文件与 146.28 秒耗时 | `agent-runs/2026-12-19-codex-gpt-6.3-astra/` |
| 64–72 秒 | 公开工程、制造文件与 10 项离线测试 | 单元测试、CI、`releases/r12/` |
| 72–83 秒 | 如何离线复核、如何重跑 Agent、只验证一个模型配置及实物边界 | `agent-runs/README.md`、`docs/known-limitations.md` |

## 复现

```sh
python -m unittest discover -s tests -v
python agent-runs/verify_repair.py --candidate path/to/repaired/sandbox/pcb1.epcb2
```

离线复核无需调用模型。重跑真实模型需要已安装并登录相同模型渠道的 `codex` CLI：

```powershell
python agent-runs\run_agent.py --workdir work\agent-rerun --model codex/gpt-6.3-astra
```

画面中的命令、差异文本与输出均取自归档记录；视频内容与底层日志不完全逐行一致处仅做了中文标题与版式呈现。
