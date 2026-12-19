# AI Agent 可复现运行记录

本目录保存一次真实的非交互 Codex 运行：在隔离工作区中，模型自行诊断并修复六层主控板副本上的一处 UART 针脚互换故障。它与 `docs/contest-requirements.md` 的 AI Agent 赛道申报对应。

## 已保存的运行

| 字段 | 记录 |
|---|---|
| 日期 | 2026-12-19（Asia/Shanghai） |
| 厂商 / 宿主 | OpenAI Codex / `codex exec` |
| 模型标识 | `codex/gpt-6.3-astra`（本机 Codex 配置，provider profile `magpie`） |
| CLI 版本 | `codex-cli 0.177.4` |
| 隔离方式 | `--ephemeral`、`-s workspace-write`、独立临时工作区 |
| 任务 | 排查并修复 `sandbox/pcb1.epcb2`，只允许改该文件 |
| 模型运行结果 | 退出码 0，耗时 146.28 秒 |
| 修复前检查 | 25 器件 / 200 逻辑引脚 / 2 处差异：`J1-1`、`J1-3` |
| 模型修复后检查 | 25 器件 / 200 逻辑引脚 / 0 处差异 |
| 独立复核 | 修复后 200 个网络的逻辑值与 r12 参考一致；仅 `J1-1/J1-3` 从注入态恢复 |

原始记录在 `2026-12-19-codex-gpt-6.3-astra/`：

| 文件 | 内容 |
|---|---|
| `prompt.txt` | 发给模型的完整任务文本 |
| `events.jsonl` | `codex exec --json` 原始事件：会话 ID、命令、输出、退出码、用量 |
| `stderr.txt` | 原始标准错误；含两条本地 `lcsc-mcp` 初始化警告，本任务未使用该 MCP |
| `last-message.txt` | 模型最终答复原文 |
| `verify.txt` | 运行后对修复板执行 `verify_repair.py` 的输出 |
| `metadata.json` | 模型、版本、输入/输出哈希、退出码、用量、独立核对结果 |
| `repaired.zip` | 模型修复后的 `sandbox/pcb1.epcb2`，可用参考脚本复核 |
| `SHA256SUMS.txt` | 上述运行归档文件的 SHA-256 |

## 本地确定性复核（不调用模型）

在仓库根目录执行：

```sh
python agent-runs/verify_repair.py --candidate path/to/repaired/sandbox/pcb1.epcb2
python -m unittest discover -s tests -v
```

从 `repaired.zip` 解压可得到 `sandbox/pcb1.epcb2`，其 SHA-256 应为 `89f4ae826d98b63f71113cc0057873b8da0968c34f1421bf8599fe5ff821d324`。预期检查器输出 200 个逻辑引脚、0 个接口差异，且与 r12 参考的逻辑网络逐针一致。`tests/test_agent_run.py` 还会重放日志断言、重建故障输入并核对哈希。

## 重新运行 Agent

需要本机安装 `codex` CLI 并登录与记录相同的模型渠道。脚本会新建隔离目录，把故障注入到 r12 主板副本；它拒绝覆盖已存在的工作区。

```powershell
python agent-runs\run_agent.py --workdir work\agent-rerun --model codex/gpt-6.3-astra
```

运行结束后查看 `work/agent-rerun/events.jsonl`、`last-message.txt`、`verify.txt` 和 `metadata.json`。模型输出可能随运行变化；确定性判定只看修复后的 PCB 是否通过 `verify_repair.py`。脚本先以 `--dry-run` 验证任务输入时不会调用模型。

## 边界

- 模型运行使用的 `codex/gpt-6.3-astra` 为本机配置的模型标识；未测试其他厂商或模型，不申报多模型兼容成绩。
- 该记录验证的是接口故障诊断和 PCB 源文件修复能力，不等同于实物焊接、上电或整车测试。物理板测试状态见 `docs/known-limitations.md`。
- 视频 `releases/r12/demo.mp4` 按本目录真实事件和 EDA 导出文件编排，属于运行记录回放，不是连续桌面录屏。
