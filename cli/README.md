# CLI 自动化脚本

这些脚本通过 `lceda-pro invoke` 在已打开的 `optochess-v2` 工程中执行。API 会随客户端版本变化，使用前先运行 `lceda-pro --help` 和 `lceda-pro doc api` 核对。

## 启动会话

```powershell
$project = "$PWD/hardware/optochess-v2/optochess-v2.eprj3"
$response = lceda-pro open --path $project --headless true | Out-String | ConvertFrom-Json
$sid = $response.value.sessionId
```

## 脚本顺序

| 脚本 | 作用 | 备注 |
|---|---|---|
| `layout_100_final.js` | 导入原理图变更、重建 100 × 100 mm 板框、放置器件、清除旧走线和覆铜 | 会重排整板，执行前先提交或备份 |
| `layout_module_carrier.js` | 放置 `module-r4` 的模块端子、CAN 母座和模块占位区 | 需先执行 `schematic_module_power.js` 并导入 PCB |
| `verify_module_carrier.js` | 核对 EDA PCB 焊盘网络、主控母座层和 M3 钻孔 | 只读；失败时抛出具体位号/针号 |
| `replace_dc_jack_schematic.js` | 把 P2 的 `J4` 从 `PJ-102BH` 换成 `DC-044B-D025` 并重画输入引线 | 会生成新的 `Unique ID`，需同步 PCB |
| `replace_dc_jack_pcb.js` | 在 PCB 放置 10 A `J4`，设置 `Designator`、`Unique ID` 和 `1/2` 网络 | 参数 `{"uniqueId":"gge..."}` |
| `repair_dc_jack_routing.js` | 删除穿越新 `J4` 本体的旧 VBAT/GND 走线 | 依赖已放好的 `J4` |
| `relocate_j10_right_strip.js` | 将 `J10` 移到右侧窄条并重建 CAN_L 下绕，保留旧星点过孔 | r7 机械重排 |
| `audit_r6.js` | 核对关键连接器、M3 孔和 100 mm 板框 | 只读，适用 r7 |
| `export_r6_netlist.js` | 导出 Protel2 原始网表到工程目录 | 参数 `{"prefix":"optochess-v2-dc-plugin-r7"}` |
| `route_completion_100.js` | 使用布通率优先引擎，仅允许 L1/L2 走线 | 可能运行数分钟 |
| `add_pours_100.js` | 创建 In1 GND、In2 VBAT、顶层/底层 GND 覆铜并重建 | 必须在布线后执行 |
| `save_drc_100.js` | 保存并执行详细 DRC | 返回 8 类检查结果 |
| `export_100_review.js` | 导出 Gerber、BOM、坐标或 OBJ 模型 | 用 `kind=gerber/bom/pnp/model` |
| `poll_job.js` | 查询作业状态 | 参数为 `{"jobId":"..."}` |
| `job_log.js` | 读取作业日志 | 参数为 `{"jobId":"..."}` |
| `cancel_job.js` | 取消失控的自动布线作业 | 参数为 `{"jobId":"..."}` |
| `summarize_drc.py` | 汇总 DRC JSON | 不依赖客户端 |
| `render_optochess_obj.py` | 将导出的 OBJ ZIP 渲染为正面、反面和俯视图 | 需要 OpenGL 3.3 |

## 完整命令

```powershell
lceda-pro invoke --session $sid --code-file cli/layout_100_final.js --timeout 120000
lceda-pro invoke --session $sid --code-file cli/route_completion_100.js --timeout 900000
lceda-pro invoke --session $sid --code-file cli/add_pours_100.js --timeout 120000
lceda-pro invoke --session $sid --code-file cli/save_drc_100.js --timeout 120000
```

## 导出

`export_100_review.js` 默认保存到客户端当前工程目录：

```powershell
foreach ($kind in "gerber", "bom", "pnp", "model") {
  $args = @{
    kind = $kind
    prefix = "optochess-v2-100-r3"
  } | ConvertTo-Json -Compress
  lceda-pro invoke --session $sid `
    --code-file cli/export_100_review.js `
    --args $args `
    --timeout 120000
}
```

可选 `outDir` 必须位于 `lceda-pro` 允许的工程根目录内。

## 3D 渲染

```powershell
python cli/render_optochess_obj.py `
  releases/r3/optochess-v2-100-r3-model.zip
```

输出为同目录下的 `-front.png`、`-back.png` 和 `-outline.png`。

