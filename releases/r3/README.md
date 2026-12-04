# 100-r3 发布件

导出日期：2026-12-04（北京时间）。

| 文件 | 用途 |
|---|---|
| `optochess-v2-100-r3-gerber.zip` | Gerber、PTH 钻孔和飞针测试文件 |
| `optochess-v2-100-r3-bom.xlsx` | 嘉立创 BOM |
| `optochess-v2-100-r3-pnp.xlsx` | 贴片坐标文件 |
| `optochess-v2-100-r3-model.zip` | 由当前工程导出的 OBJ/MTL 3D 模型 |
| `optochess-v2-100-r3-front.png` | 3D 正面 |
| `optochess-v2-100-r3-back.png` | 3D 反面 |
| `optochess-v2-100-r3-outline.png` | 板框和顶层俯视 |
| `drc-100-r3-reopened.json` | 从磁盘重开工程后的详细 DRC |

## 已核对

- Gerber ZIP CRC 正常，包含 `GTL`、`GBL`、`G1`、`G2`、`GKO`、PTH 和过孔钻孔文件。
- `.GKO` 轮廓为 `0..9999980 µm`，标称 100 × 100 mm。
- 重开后详细 DRC 为 0 项，8 类检查均为 0。
- BOM 和坐标文件是真实 `.xlsx` 包，不是改扩展名的文本。

## 注意

制造文件只供评审和打样准备，不代表已下单、已打样、已焊接或已通过实物功能测试。

