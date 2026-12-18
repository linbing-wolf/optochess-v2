# OptoChess｜嘉立创 EDA 接口回归工具与六层象棋车载板

**#嘉立创EDA AI生态热身赛** · 工具生态赛道 · CLI / CI

当主板把 TX 和 RX 接反，铜线仍可能全部连通。OptoChess 让机器人团队在改板后直接核对每个针号的网络。它从嘉立创 EDA 文件夹工程读取 PCB，用团队确认的接口表检查变更，报告具体针号、期望网络和实际网络。

**[观看 46 秒演示](docs/demo-video.md) · [下载最终工程](releases/r12/optochess-v2_copy.zip) · [制造文件](releases/r12/) · [接口定义](docs/architecture.md) · [装配前必读](docs/known-limitations.md)**

| 主板正面 | 核心板安装面 |
|---|---|
| ![正面](releases/r12/optochess-r12-front.png) | ![反面](releases/r12/optochess-r12-back.png) |

## 三步复现

安装 Git 和 Python 3.10 或更高版本，确保 `python --version` 显示 Python 3。离线工具只用标准库，无需账号、模型密钥或 EDA 客户端。

```sh
git clone --branch r12 https://github.com/linbing-wolf/optochess-v2.git
cd optochess-v2
python cli/demo_r12.py
```

| 案例 | 在同一次运行中执行的操作 | 预期结果 |
|---|---|---|
| A 正常 | 读取 PCB1 的 25 个器件、200 个逻辑引脚 | J1-1 为 F407_TX，J1-3 为 F407_RX，`diff=0` |
| B 错接 | 只在内存交换 J1-1 和 J1-3 | `diff=2`，两行分别给出期望与实际网络 |
| C 恢复 | 再次交换相同两脚，重新比对全表 | 两脚恢复，`diff=0` |

```sh
python cli/check_board.py
python -m unittest discover -s tests -v
```

首条预期 `25 components / 200 logical pins / 0 differences`。第二条预期 `Ran 7 tests` 和 `OK`，含三项 r12 测试、四项历史 UART 网表测试。历史案例的 JP2-26/27 已在 r12 改至 **JP2-28/29**。复现旧案例仅用于观察变更。

## 回放真实改板记录

在上面完整克隆的仓库内运行 `python cli/replay_history.py`。直接下载 ZIP 不含 Git 历史，浅克隆请先执行 `git fetch --unshallow`。

| 输入 | 逻辑引脚 | 与 r12 基准的差异 |
|---|---:|---:|
| [改板前](https://github.com/linbing-wolf/optochess-v2/commit/498721f013903673893491580c77097ca10c4271) | 196 | 22 |
| [引脚修正并增加 J16](https://github.com/linbing-wolf/optochess-v2/commit/6374daff5c04d7c46435428c1a3da0021189a49c) | 200 | 0 |
| 当前主板 | 200 | 0 |

脚本用 `git show` 提取两版原始 PCB，在临时目录逐针比较，不切换分支。以 `CAN2_TX` 为例，信号从 JP1-21 移到 JP1-23，旧针释放、新针接入各产生一处差异。八条网络共涉及 16 个针位，另外六处来自新增的 J16 四针和 JP2 上的两条串口信号。后六处是计划内变更。脚本检查差异总数和具体变更范围，结果异常时以非零状态退出。

## 用到其他工程

选择同格式的单板 `.epcb2`，把经人工确认的接口写成 UTF-8 JSON。例如 `{"J16":"- USART1_TX USART1_RX GND"}` 表示从 1 脚起依次检查，`-` 要求该针存在且为空网，`*` 跳过该位置。只核查该接口可用以下命令。

```sh
python cli/check_board.py path/to/board.epcb2 --contract pins.json --partial
```

默认全表检查，缺针、多针或网络不符返回非零退出码。工具支持从 1 起顺排的数字针号，按对象的 ticket 处理更新和删除，同针多焊盘必须同网。当前仅验证过嘉立创专业版 4.1.123 的本项目格式。基准表需独立审核，工具无法识别基准本身的错误。开发时使用 Codex 协助编写脚本与核查输出，运行时不调用模型。

## 目标验收表

| 目标 | 本版结果 | 证据 |
|---|---|---|
| 在提交时发现接口错接 | 复现 A/B/C，缺失空网针也能检出 | [测试](tests/test_board.py) · [CI](.github/workflows/validate.yml) |
| 提供可编辑的实际项目 | 100 × 100 mm 六层主板、单页原理图、CAN 适配板 | [工程](hardware/optochess-v2-r12/) · [针号纠错](hardware/optochess-v2-r12/引脚复核-20261207.md) |
| 两板分别检查 | 两板均 DRC 0、飞线 0 | [主板](releases/r12/main-drc.json) · [适配板](releases/r12/can-drc.json) |
| 提供制造数据 | 两板 Gerber，主板 BOM、坐标和三维模型 | [导出与校验](releases/r12/README.md) |
| 验证装车功能 | 线束、供电、通信及载流尚无实测结论 | [验收记录](docs/acceptance.md) |

工程入口为 `hardware/optochess-v2-r12/optochess-v2.eprj3`，请保留同目录下所有子文件夹。`releases/r3` 至 `r7` 和旧版插件说明仅供追溯。参见[参赛说明](docs/contest-requirements.md)与 [MIT 许可证](LICENSE)。
