# OptoChess Carrier v2 / 光电象棋车主控板

> 参赛话题：**#嘉立创EDA AI生态热身赛**

这是一个使用嘉立创 EDA 专业版 CLI / Source API 驱动桌面客户端完成的开源硬件项目。目标是为光电象棋车提供一块可插拔的 STM32F407 主控载板，统一承接四路 X42S 闭环步进驱动器、CAN、树莓派 5 UART、JY901B 和扩展接口。

![100 mm × 100 mm 板框俯视](releases/r7/optochess-v2-dc-plugin-r7-outline.png)

## 项目状态

- 当前工程：`hardware/optochess-v2/optochess-v2.eprj3`
- 当前版本：`dc-plugin-r7`。M144Z-M4 背装，板边 `DC-044B-D025` 10 A / 20 V 圆孔输入，5 V 降压与 CAN 以 4P / 5P / 3P 直插接口连接适配板，四角 M3。
- 板框：标称 `100 mm × 100 mm`；Gerber 轮廓中心线回读 `99.99980 × 99.99980 mm`
- 层叠：`L1 Signal / In1 GND / In2 VBAT / L4 Signal`
- 四路电机接口：左侧 `J5/J8`，右侧 `J6/J7`，每侧两个 XH2.54-8P
- 当前布线：258 段走线、16 个过孔、4 块覆铜
- 详细 DRC：从磁盘重新打开工程后为 **0 项**，见 [`drc-r7-reopened.json`](releases/r7/drc-r7-reopened.json)
- 制造文件：Gerber、BOM、坐标文件和 3D 模型均已从当前工程实际导出
- 实物状态：四路电机总峰值电流、配对插件座、适配板支撑高度、排针配合及线束 **尚未验证**；厂家手册显示四台 X42S 全量程合计可达 20 A，当前 10 A `J4` 只能用于受限电流版本，详见 [`docs/power-current-budget.md`](docs/power-current-budget.md)

## 目标用户与场景

目标用户是光电象棋车参赛队和类似的多电机移动机器人开发者。现有方案把四台 X42S 驱动、视觉上位机、惯性传感器和电源分散连接，调试时容易出现线束错接、供电回流路径不清和接口不可插拔的问题。本载板把电源、CAN、UART 和扩展 GPIO 集中到一块可维护的四层板上。

摄像头通过 Raspberry Pi 5 CSI 直连，图像不经过 F407。Pi 5 与 F407 只通过 3.3 V UART 交换比赛状态与识别结果。

## 功能框图

```mermaid
flowchart LR
  BAT[4S DC 圆孔] --> SW[外部总开关]
  SW --> VBAT[VBAT 分配]
  VBAT --> M1[X42S #1]
  VBAT --> M2[X42S #2]
  VBAT --> M3[X42S #3]
  VBAT --> M4[X42S #4]
  VBAT --> BUCK[5 V 降压插件]
  BUCK -->|LM66100| F407
  VBAT --> PI_PWR[Pi 5 专用降压板]
  PI_PWR --> PI
  F407 -->|JP1-2 VCC3.3| RAIL[载板 3V3]
  F407[M144Z-M4 / STM32F407] <--> CAN[CAN2 收发器]
  CAN <--> M1
  CAN <--> M2
  CAN <--> M3
  CAN <--> M4
  PI[Raspberry Pi 5] <-->|3P UART| F407
  IMU[JY901B] <-->|USART2| F407
  F407 --> EXP[2x6 扩展口]
```

## 预览

| 3D 正面 | 3D 反面 |
|---|---|
| ![正面](releases/r7/optochess-v2-dc-plugin-r7-front.png) | ![反面](releases/r7/optochess-v2-dc-plugin-r7-back.png) |

## 仓库结构

```text
.
├── cli/                         # 嘉立创 EDA CLI 自动化脚本
├── docs/                        # 架构、测试、验收和限制
├── hardware/
│   ├── optochess-v2/            # 可重新打开的 .eprj3 工程
│   └── optochess-v2-uart-cases/ # UART A/B/C 三个可复现案例
├── releases/                    # 各版 Gerber、BOM、坐标、3D 和预览
└── tests/                       # 不依赖桌面客户端的网表回归测试
```

## 安装与依赖

### 必需

- Windows 10/11
- 嘉立创 EDA 专业版桌面客户端 `4.1.123.e61f456f` 或兼容的新版本
- `lceda-pro` CLI，且与桌面客户端版本一致
- Python 3.10+，用于运行测试和 OBJ 3D 渲染

### Python 依赖

```powershell
python -m pip install opencv-python-headless moderngl numpy
```

`moderngl` 渲染器需要可用的 OpenGL 3.3 上下文。没有 OpenGL 时仍可打开工程和检查制造文件，但不能复跑 3D 渲染脚本。

### 环境检查

```powershell
lceda-pro --help
lceda-pro doctor
lceda-pro mode query
```

期望 `doctor` 返回 `connected: true`、`versionMatch: true`。本项目开发记录使用的运行模式为 `HALF_OFFLINE`。

## 打开工程

在仓库根目录执行：

```powershell
lceda-pro open --path "$PWD/hardware/optochess-v2/optochess-v2.eprj3" --headless true
```

命令返回 `sessionId` 后，可用 `lceda-pro invoke --session <sessionId> --code-file <脚本>` 操作工程。工程包含 P1 UART、P2 电源、P3 电机/CAN、P4 扩展/树莓派供电四页原理图和一块四层 PCB。

## 自动化流程

脚本和参数说明见 [`cli/README.md`](cli/README.md)。重开后验收当前版：

模块接线逐脚表见 [`docs/module-connector-pinout.md`](docs/module-connector-pinout.md)，插件接口俯视图见 [`docs/dc-plugin-interface.png`](docs/dc-plugin-interface.png)。

```powershell
$sid = "<sessionId>"
lceda-pro invoke --session $sid --code-file cli/audit_r6.js
lceda-pro invoke --session $sid --code-file cli/save_drc_100.js --timeout 120000
```

导出当前工程：

```powershell
foreach ($kind in "gerber", "bom", "pnp", "model") {
  lceda-pro invoke --session $sid `
    --code-file cli/export_100_review.js `
    --args ('{"kind":"' + $kind + '","prefix":"optochess-v2-dc-plugin-r7"}') `
    --timeout 120000
}
```

## 三个可复现测试案例

三个案例均来自真实的嘉立创 EDA CLI 操作，不使用模拟网表。

| 案例 | 起始工程 | 输入 | 预期结果 |
|---|---|---|---|
| A 正常设计 | `hardware/optochess-v2-uart-cases/case-A/optochess-v2.eprj3` | Pi `1 RX / 2 GND / 3 TX` 与 F407 `1 TX / 2 GND / 3 RX` | `J1-1` 接 `F407_TX`，`J1-3` 接 `F407_RX`，两端 100 Ω 和 ESD 连接完整 |
| B 故意接反 | `hardware/optochess-v2-uart-cases/case-B/optochess-v2.eprj3` | 交换主板 3P 的 Pin 1、Pin 3 | 仅 `J1-1` 与 `J1-3` 的网络对调；ERC/DRC 可能仍通过，因此不能代替接口语义检查 |
| C 修复复查 | `hardware/optochess-v2-uart-cases/optochess-v2.eprj3` | 在 B 的基础上恢复正确线序 | A 与 C 的全部网络和端点一致，B 相对 A 只允许两处差异 |

完整逐脚核对和复跑 JavaScript 见 [`docs/uart-cases.md`](docs/uart-cases.md)。

运行仓库内的离线回归测试：

```powershell
python -m unittest discover -s tests -v
```

预期：

```text
Ran 4 tests
OK
```

回归测试检查 A 重开前后一致、A/C 一致、B 只有 `J1-1`/`J1-3` 变化，以及 A 的五个 UART 网络端点完全符合约定。

## 目标验收表

| 验收项 | 当前证据 | 结论 |
|---|---|---|
| `.eprj3` 可重新打开 | 关闭 CLI 工程窗口后从磁盘重开成功 | 通过 |
| 100 × 100 mm 板框 | `.GKO` 坐标 `0..9999980 µm` | 通过 |
| 四路 8P 分列左右 | `J5/J8` 左、`J6/J7` 右 | 通过 |
| 四层叠层顺序 | `L1 / In1 GND / In2 VBAT / L4` | 通过 |
| 详细 DRC 为 0 | 重开后 8 类检查均为 0 | 通过 |
| Gerber/BOM/坐标非空 | `releases/r7` 中实际导出文件 | 通过 |
| 3D 正反面 | `releases/r7` 两张 PNG | 通过 |
| UART A/B/C 可复现 | 案例工程、原始网表和离线回归测试 | 通过 |
| 核心板插拔空间 | 厂商图测估算 | **待实物验证** |
| 四路线束与载流 | 尚未实测 | **待验证** |
| CAN 模块针序与终端 | 尚未实测 | **待验证** |
| Pi 5 物理线序与串口控制台 | 尚未实测 | **待验证** |
| 演示视频 | 尚未录制 | **待完成** |

## 已知限制和待确认项

详细清单见 [`docs/known-limitations.md`](docs/known-limitations.md)，其中包括：

- M144Z-M4 两组排针中心距目前采用 `45.72 mm` 的厂商图测值，需用实物卡尺复核。
- `J5–J8` 的 Pin 3–6 必须在 X42S_V2.0B 官方接线图与实物线束万用表中确认。
- `J4` 的 `DC-044B-D025` 为 `10 A / 20 V` 单件额定；4S 满电 `16.8 V` 已核对，但充电器瞬态和四路电机总峰值电流未实测。
- X42S 官方工作电流上限为 `5 A/台`，四台全量程 20 A，推荐供电合计 12 A；当前 10 A 入口要求每台 `Ma_Limit ≤2 A` 并实测，或改更大电流入口。
- `J10` 已移到右侧竖腿，CAN 适配板暂定 L 形刚板；J11/J12 缺口、J10 支承舌片和 47 mm 模块横段仍需实物 3D 复核。
- CAN 模块 RX/TX 方向、120 Ω 实际装配、四根电机线束末端波形尚未验证。
- Raspberry Pi 5 3P 线序和使用前关闭串口控制台尚未实机验证。
- 树莓派降压板输入连接器、总开关 DC 开断能力、XH2.54 整体载流余量尚未核实。
- 当前版本尚未加入安装孔、装配图和整机外壳干涉检查。

## 演示视频

视频脚本和待录制内容见 [`docs/demo-video.md`](docs/demo-video.md)。在视频实际录制和发布前，本仓库不声称已完成视频交付。视频发布简介必须保留 **#嘉立创EDA AI生态热身赛**。

## 开源许可

本项目使用 [MIT License](LICENSE)。第三方器件资料和厂商图纸的版权归原权利人，仓库中的链接仅用于设计核对。

