# module-r4 阶段交付

2026-12-04（北京时间），由嘉立创 EDA 专业版 `4.1.123.e61f456f` 从仓库内工程重新打开并导出。

- `drc-r4-reopened.json` 记录 248 段走线、10 个过孔、4 块覆铜，详细 DRC 0 项。
- `pin-and-hole-audit.json` 记录 EDA 实际 PCB 焊盘网络、底层主控母座及四个 M3 孔的核对。
- `module-carrier.net` 是重新打开后由 `sch_ManufactureData.getNetlistFile("module-carrier", "Protel2")` 导出的原始网表。
- `optochess-v2-module-r4-gerber.zip` 含 4 个铜层、板框、金属化和非金属化钻孔。`Drill_NPTH_Through.DRL` 列出孔径 3.20000 mm、坐标 `(5,−5) / (95,−5) / (5,−95) / (95,−95)`。
- `optochess-v2-module-r4-bom.xlsx` 和 `optochess-v2-module-r4-pnp.xlsx` 为 EDA 原始 BOM、坐标表。
- `jlcpcb-stock-2026-12-04.json` 为 2026-12-04 由嘉立创器件接口查询的库存快照。15 个料号中 14 个返回有效记录并显示可用库存；`C717054` 接口返回 HTTP 500，不能写成已验证库存。
- `part-substitution-audit.json` 记录同型号 `C2869734` 的可用库存和封装差异。两封装焊盘中心距一致，但焊盘尺寸与外形包围盒不同，未在本版中替换。
- 模块与载板的逐脚接线、物理针序陷阱及上电检查见 [`docs/module-connector-pinout.md`](../../docs/module-connector-pinout.md)。
- `optochess-v2-module-r4-model.zip` 为载板 OBJ，配套正面、反面、俯视 PNG。图中的矩形是子模块占位，子模块、支柱及线束的装配模型待核定。

降压模块固定孔距、接线端子极性、CAN 母座配合高度、核心板伸脚净空、模块插拔行程、X42S 线束与载流、以及 3.3 V 稳压余量仍需实物核对。此版用于设计评审。
