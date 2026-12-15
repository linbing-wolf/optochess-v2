# OptoChess Carrier v2 / 光电象棋车主控板

> 参赛话题：**#嘉立创EDA AI生态热身赛**

这是一个使用嘉立创 EDA 专业版 CLI / Source API 驱动桌面客户端完成的开源硬件项目。目标是为光电象棋车提供一块 STM32F407 主控载板，统一承接四路 X42S 闭环步进驱动器、CAN、树莓派 5 UART、JY901B IMU、独立调试串口和扩展接口。

## 项目状态（r12）

- 当前工程：`hardware/optochess-v2-r12/optochess-v2.eprj3`
- 板框：`100 mm × 100 mm`，四角 M3
- 层叠：6 层 `Top / In1 GND / In2 Signal / In3 VBAT·5V_REG / In4 GND / Bottom`
- 规模：25 器件、200 引脚、25 网络；PCB 含 375 段走线、25 个过孔、7 块覆铜
- 设计核对：2026-12-07 在嘉立创 EDA 中记录 DRC 0 项、飞线 0 条，原理图与 PCB 逐引脚核对无 mismatch，依据见 `hardware/optochess-v2-r12/引脚复核-20261207.md`
- 核心板：ALIENTEK M144Z-M4（STM32F407ZGT6）背装，JP1/JP2 为 2×25 排母
- 电源：电池输入 `J4`（DC 5.5×2.5）、5V 输入 `J13`（DC 5.5×2.1）、电池输出 `J12`（DC 5.5×2.5，供 Pi 5 降压板）；外置宽压转 5V 模块经 `J13` 供电，`U3` LM66100 防止反灌到 STM32 5V 输入
- 制造文件：r12 的 Gerber、BOM、坐标与 3D 模型尚未从 r12 重新导出，`releases/` 最新为 r8，不代表 r12
- 实物状态：未焊接、未上电，未做电机载流、CAN 通信、树莓派 UART 与 IMU 实测，详见 `docs/known-limitations.md`

## r12 主要改动

- 修正 8 处 JP1/JP2 网络针号错接（PA2、PA4、CAN2_TX/RX、USART2 TX/RX、USART3 TX/RX）
- 新增 `J16` 独立调试串口（JST XH 2.54 4P，USART1，PB6/PB7），不占用树莓派 USART3 与 IMU USART2
- 板层由 4 层改为 6 层，GND 与电源分层布置；清理 7 段死支路与 4 个孤立过孔
- BOM 见 `hardware/optochess-v2-r12/BOM-r11-4-极限.csv`（16 行，含 J16）

## 目标用户与场景

目标用户是光电象棋车参赛队和类似的多电机移动机器人开发者。现有方案把四台 X42S 驱动、视觉上位机、惯性传感器和电源分散连接，调试时容易出现线束错接、供电回流路径不清和接口不可插拔的问题。本载板把电源、CAN、UART 和扩展 GPIO 集中到一块 6 层板上。

摄像头通过 Raspberry Pi 5 CSI 直连，图像不经过 F407。Pi 5 与 F407 只通过 3.3 V UART 交换比赛状态与识别结果。

## 功能框图

```mermaid
flowchart LR
  BAT[电池 DC 输入 J4] --> VBAT[VBAT 分配]
  VBAT --> M1[X42S 接口 J5-J8]
  VBAT --> PI_PWR[Pi 5 降压板 J12]
  PI_PWR --> PI[Raspberry Pi 5]
  WIDE[外置宽压转 5V] --> J13[5V 输入 J13]
  J13 -->|LM66100 U3| F407[STM32F407 M144Z-M4]
  F407 -->|JP1-2 3V3| RAIL[载板 3V3]
  F407 -->|CAN2| CANM[CAN 适配板 J9/J10/J14/J15]
  CANM --> M1
  PI <-->|3P UART J1 / USART3| F407
  IMU[JY901B] <-->|USART2| F407
  DBG[3.3V TTL 调试器] <-->|USART1 J16| F407
  F407 --> EXP[2x6 扩展口 J11]
```

## 安装与环境

### 必需

- Windows 10/11
- 嘉立创 EDA 专业版桌面客户端 `4.1.123.e61f456f` 或兼容版本
- `lceda-pro` CLI，与桌面客户端版本一致
- Python 3.10+，用于运行测试

### 环境检查

```powershell
lceda-pro doctor
```

期望返回 `connected: true`、`versionMatch: true`。

## 运行与预期结果

### 离线测试（不依赖桌面客户端）

```powershell
python -m unittest discover -s tests -v
```

预期输出 `Ran 4 tests ... OK`。这些测试覆盖 3 个 UART 回归案例和重开稳定性，不代表整板验证。

### 工程打开（嘉立创 EDA 桌面客户端）

```powershell
lceda-pro open --path "$PWD/hardware/optochess-v2-r12/optochess-v2.eprj3" --headless true
```

返回 `sessionId` 后可用 `lceda-pro invoke --session <sessionId> --code-file <脚本>` 操作工程。

## 验证记录

| 项目 | 结果 | 依据 |
|---|---|---|
| 离线测试 | 4 项通过 | `tests/` |
| 引脚对照 | JP1/JP2 与 M144Z-M4 官方针号一致，8 处错接已修正 | `hardware/optochess-v2-r12/引脚复核-20261207.md` |
| DRC / 飞线 | 2026-12-07 记录 0 项 / 0 条 | 同上 |
| 制造文件 | 未从 r12 导出 | 待重新打开工程后导出 |
| 实物测试 | 未进行 | `docs/known-limitations.md` |

## 仓库结构

```text
.
├── cli/                         # 嘉立创 EDA CLI 自动化脚本
├── docs/                        # 架构、验收、限制与参赛材料
├── hardware/
│   ├── optochess-v2-r12/        # 当前版 r12 工程、BOM、引脚复核
│   └── optochess-v2-uart-cases/ # UART A/B/C 三个可复现案例
├── releases/                    # r3–r8 历史制造文件
└── tests/                       # 不依赖桌面客户端的回归测试
```