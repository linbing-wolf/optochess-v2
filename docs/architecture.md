# 硬件架构

## 主控和视觉

- 主控核心板：ALIENTEK M144Z-M4，STM32F407ZGT6，外形 82.8 × 51.2 mm。
- 核心板通过两组 2×25P、2.54 mm 排针直插载板。
- Raspberry Pi 5 负责视觉，CSI 摄像头直连 Pi，图像不进入 F407。
- Pi 5 与 F407 使用 3.3 V UART，JST-SH 1.0 mm 3P 直通线。

## 四路电机和 CAN

- 四台 42 闭环步进电机，各带 X42S_V2.0B CAN 版驱动。
- 载板提供四个 XH2.54-8P：`J5/J8` 在左，`J6/J7` 在右。
- 插座针序按任务约定为 `V+ / GND / COM / ENA / PUL / DIR / CAN_H / CAN_L`。
- 公共 CAN2 使用 F407 `PB13` CAN2_TX（`JP1-23`）和 `PB12` CAN2_RX（`JP1-24`）。
- 用户原始参数写 `JP1-21/22`，官方原理图为 `JP1-23/24`；最终必须用实物核心板复核。

## 电源

- 输入为 4S LiPo，所有器件按满电 16.8 V 校核。
- 电池经外部 DC 总开关接 XT60，再分配到四路 `V+` 和树莓派降压板 `VBAT_OUT`。
- `LMR51430` 产生 5 V；`TLV75533` 产生 3.3 V；`LM66100` 用于 5 V 防倒灌。
- 不将载板 3.3 V 与核心板 `JP1-2 VCC3.3` 硬并；`JP2-3 VBAT` 不接 4S 电池。
- In1 为 GND 覆铜，In2 为 VBAT 覆铜。

## 传感器和扩展

- JY901B 使用左侧 UART 排：`D0 / VCC / RX / TX / GND / D1`。
- F407 `PD5 = JP2-20` 接 JY901B `RX`；`PD6 = JP2-46` 接 JY901B `TX`。
- 2×6 扩展口提供 5 V、3.3 V、两路 GND 和 8 个未占用 GPIO。
- 不使用 `PA11/PA12`，保留核心板 USB OTG。

## 机械和层叠

- 当前板框为 100 × 100 mm。
- 四层顺序为 `L1 Signal / In1 GND / In2 VBAT / L4 Signal`。
- 核心板位于中央，USB/按键朝载板右侧，TF/显示/相机接口朝左侧。
- `JP1/JP2` 中心距当前采用厂商图测 `45.72 mm`，需实物复核。

