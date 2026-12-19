# r12 目标验收

| 检查 | 方法与结果 |
|---|---|
| 针号依据 | [12 月 7 日记录](../hardware/optochess-v2-r12/引脚复核-20261207.md)列出 JP1/JP2 的八处错位及原理图与 PCB 的 200 脚比对 |
| 日常回归 | `python cli/check_board.py` 比较当前 PCB 与审核后的基准。此项没有重新提取原理图 |
| 负例 | `python cli/demo_r12.py` 输出 0、2、0。错接步骤仅操作内存字典 |
| EDA | 在专业版实际打开两个 PCB，分别运行 `cli/verify_r12.js`。详见[原始返回值](../releases/r12/) |
| Agent 真实运行 | 2026-12-19 在隔离副本注入 J1-1/J1-3 对调，调用 `codex/gpt-6.3-astra`（`codex-cli 0.177.4`）自行修复：修复前 2 差异、修复后 0 差异、退出码 0。见[运行记录](../agent-runs/README.md) |
| 离线自动化 | `python -m unittest discover -s tests -v`：10 项通过，其中三项核对真实运行事件、故障输入哈希及修复板 200 针与参考一致 |
| 实物 | 尚待[装配及上电验收](known-limitations.md)。本仓库不宣称已完成整车运行 |
