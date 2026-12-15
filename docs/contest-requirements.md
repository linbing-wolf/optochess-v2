# 赛事交付要求核对

来源：<https://oshwhub.com/activities/ai-hardware-tool-ecosystem>

核对日期：2026-12-15（r12 版本）。

## 已识别的硬性交付项

| 要求 | 仓库对应材料 | 状态 |
|---|---|---|
| GitHub 公开仓库 | `linbing-wolf/optochess-v2`，分支 `r12` | 已推送 r12 |
| 中文 README 和目标验收表 | `README.md`（r12 状态与验证表） | 已更新 |
| 安装步骤、运行命令和预期结果 | `README.md` | 已更新 |
| 至少 3 个可运行的测试案例 | `hardware/optochess-v2-uart-cases/`、`tests/`（4 项通过） | 已提供 |
| 真实连续开发记录 | Git 提交历史 | 已有连续提交 |
| 项目演示视频 | `docs/demo-video.md` 录制脚本 | 未录制，需真实录制 |
| 统一参赛话题 | README 正文 | 已填入 |

## 未完成项

- r12 Gerber、BOM、坐标与 3D 模型尚未从 r12 工程重新导出
- 演示视频尚未录制
- 实物焊接、上电、电机载流、CAN/UART/IMU 通信均未验证

## 统一参赛话题

```text
#嘉立创EDA AI生态热身赛
```

该话题必须同时出现在 GitHub 仓库 `README.md` 和项目演示视频的发布话题或简介中。

## 真实性约束

- 不把厂商图测值写成实物实测值。
- 不把 ERC/DRC 通过等同于连接器方向或对端线序正确。
- 不虚构未完成的演示视频、下单、焊接、通信或载流测试。

