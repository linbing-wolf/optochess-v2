# r12 主板交付目录

从 `hardware/optochess-v2-r12` 打开 `optochess-v2.eprj3`。另附 [原始文件夹工程](optochess-v2_copy.zip)，解压后打开 `optochess-v2_copy.eprj3`。两份工程的保存历史不同，主板逻辑引脚与走线核对一致。导出使用仓库工程。先核对[装配限制](../../docs/known-limitations.md)与订单版本。

| 文件 | 用途 |
|---|---|
| [主板 Gerber](optochess-r12-gerber.zip) | PCB1，顶底层与四个内层 |
| [CAN Gerber](can-r12-gerber.zip) | 单独的 CAN 适配板，切勿与主板混传 |
| [BOM](optochess-r12-bom.xlsx) / [坐标](optochess-r12-pnp.xlsx) | 主板原始导出，16 组物料、25 个位号。J12、U3 有采购冲突待复核 |
| [OBJ 与 MTL](optochess-r12-model.zip) | 主板模型，部分器件模型可能缺失 |
| [主板检查](main-drc.json) / [CAN 检查](can-drc.json) | CLI 原始结果，按 UUID 区分 |
| [演示视频](demo.mp4) | 83 秒，AI Agent 真实运行记录回放 + EDA 导出板卡视图，非连续桌面录屏 |
| [Agent 运行归档](../../agent-runs/README.md) | 真实非交互模型修复 J1 故障的提示词、原始事件、修复板与独立校验 |
| [校验和](SHA256SUMS.txt) | 二进制交付文件与检查返回值的 SHA-256 |

## 重跑 EDA 检查

在仓库根目录使用 Windows、PowerShell 7.3+ 和嘉立创 EDA 专业版 4.1.123 配套 CLI。检查 `doctor` 返回连接成功、版本一致。若弹出升级通知，请先关闭通知，等工程标题出现。

```powershell
lceda-pro doctor
lceda-pro open --path (Resolve-Path hardware/optochess-v2-r12/optochess-v2.eprj3).Path
$sid = Read-Host '输入 open 返回的 sessionId'
lceda-pro invoke --session $sid --code-file cli/verify_r12.js --args '{"board":"main"}' --timeout 150000
lceda-pro invoke --session $sid --code-file cli/verify_r12.js --args '{"board":"can"}' --timeout 150000
```

两次均应返回 `passed`、`total=0`、`ratlines=0`。重新导出时，在新的空目录运行以下流程，避免覆盖发布文件。

```powershell
$output = (New-Item -ItemType Directory -Path "export-$(Get-Date -Format yyyyMMddHHmmss)").FullName.Replace('\','/')
foreach ($kind in 'gerber','bom','pnp','model') {
    $options = @{kind=$kind;prefix='optochess-r12';outDir=$output} | ConvertTo-Json -Compress
    lceda-pro invoke --session $sid --code-file cli/export_100_review.js --args $options --timeout 180000
    if ($LASTEXITCODE) { throw "Export failed for $kind" }
}
$options = @{board='can';outDir=$output} | ConvertTo-Json -Compress
lceda-pro invoke --session $sid --code-file cli/verify_r12.js --args $options --timeout 150000
```
