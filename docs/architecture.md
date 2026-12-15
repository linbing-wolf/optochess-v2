# r12 电源与接口

板框约 100 × 100 mm。由上到下为 Top、GND、Signal、VBAT 与 5V_REG 分区、GND、Bottom。M144Z-M4 背装，视觉图像留在树莓派侧，主板通过串口交换数据。

```mermaid
flowchart LR
  BAT[电池经外部开关] --> J4[J4 VBAT]
  J4 --> M[J5 至 J8 电机电源]
  J4 --> J12[J12 原电池电压]
  J12 --> BUCK[外部降压板] --> PI[树莓派]
  EXT[外置 5V 稳压源] --> J13[J13] --> U3[LM66100] --> MCU[M144Z-M4]
  MCU --> V[JP1-2 输出 3V3]
  MCU <-->|CAN2| CAN[适配板] <--> M
  MCU <-->|USART3| PI
  MCU <-->|USART2| IMU[JY901B]
  MCU <-->|USART1| DBG[J16 调试器]
```

| 位置 | 主板实际连接 | 接线检查 |
|---|---|---|
| J4 / J12 | 1 VBAT，2 GND，5.5×2.5 | J4 输入，J12 输出。两口同网，禁止并接独立电源 |
| J13 | 1 为 5V_REG，2 为 GND，5.5×2.1 | 仅接稳压 5 V。U3 输出至 JP2-1，JP2-2 接地 |
| J1 | 1 TX，2 地，3 RX | PB10/11 接 JP2-28/29，经 R1/R2 串联 100 Ω，D1 作 ESD 保护。Pi 端按 RX、地、TX 核对，关闭该口串口控制台 |
| J16 | 1 空，2 TX，3 RX，4 地 | PB6/PB7 对应 JP2-32/19，3.3 V TTL，调试器 RX 接 2，TX 接 3 |
| J2 / J3 | J2 的 2 至 5 脚为 3V3、PD5、PD6、地。J3 六脚空网 | JP2-22 发至 IMU RX，JP2-48 收 IMU TX |
| J9 | 地、CAN2_TX、CAN2_RX、地、3V3 | PB13/PB12 对应 JP1-23/24，J10 地、J14 L、J15 H |
| J5–J8 | 1 VBAT，2 地，3–6 空网，7 H，8 L | 对照实物 X42S 版本确认 3–6 的要求及线束方向 |
| J11 | 1 至 6 为 5V_REG、PA3、地、PA4、3V3、PA5。7 至 12 为地、PB0、PA1、PB1、PA2、PB2 | 按针号核对弯简牛方向，扩展电源没有独立 F1/F2 |

C8/C9 分别用于 U3 输入和输出去耦。R5 为跨 CAN_H/L 的 120 Ω 终端，装配前清点模块与总线两端的终端配置。完整网络见[基准表](../tests/r12.json)。
