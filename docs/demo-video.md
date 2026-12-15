# 让串口错接在打板前暴露｜OptoChess r12

**#嘉立创EDA AI生态热身赛**

[在线播放或下载 MP4](https://raw.githubusercontent.com/linbing-wolf/optochess-v2/r12/releases/r12/demo.mp4) · [仓库文件](../releases/r12/demo.mp4)

机器人团队改板时，如何发现一对布线完整、方向却接反的串口？本片用真实六层载板、导出的三维模型和脚本运行输出，演示针号核查、故障注入和恢复。全程中文字幕，无声。画面按实际命令输出分步编排，未演示实物通电。

| 时间 | 操作 |
|---|---|
| 00–14 秒 | 认识载板及 PCB1 输入，读取接口约定 |
| 14–21 秒 | 检查 200 个逻辑引脚 |
| 21–30 秒 | 对调 J1 的 1、3 脚，定位两处错误 |
| 30–37 秒 | 恢复原针序并复核 |
| 37–46 秒 | 测试命令、复现环境和验证边界 |

从仓库根目录执行 `python cli/demo_r12.py`，再执行 `python -m unittest discover -s tests -v`。
