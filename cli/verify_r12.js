const {board, outDir} = __CLI__.args;
const uuid = {main: "f3472bee9950fb41", can: "f4f77cdb5efd99c3"}[board];
if (!uuid) throw new Error("Specify main or can");
const tab = await eda.dmt_EditorControl.openDocument(uuid);
if (!tab) throw new Error("Document not found");
await eda.dmt_EditorControl.waitForDocumentReady(tab);
if (!await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("Activation failed");
const current = await eda.dmt_Pcb.getCurrentPcbInfo();
if (current.uuid !== uuid) throw new Error(`Unexpected board ${current.uuid}`);
if (!await eda.pcb_Drc.check()) throw new Error("DRC did not start");
let result;
for (let attempt = 0; attempt < 60; attempt++) {
  await new Promise(resolve => setTimeout(resolve, 1500));
  result = await eda.pcb_Drc.getDrcResult();
  if (result?.state && result.state !== "running") break;
}
await eda.pcb_Document.startCalculatingRatline();
await new Promise(resolve => setTimeout(resolve, 5000));
const ratlines = (await eda.pcb_Document.getRatlines()).total;
const report = {board, uuid, state: result?.state, total: result?.totalCount, ratlines};
if (result?.state !== "passed" || result.totalCount !== 0 || ratlines !== 0) {
  throw new Error(JSON.stringify(report));
}
if (outDir && board === "can") {
  const file = await eda.pcb_ManufactureData.getGerberFile("can-r12", false, "mm");
  if (!file?.size || !await eda.sys_FileSystem.saveFileToFileSystem(`${outDir}/can-r12-gerber.zip`, file)) {
    throw new Error("CAN export failed");
  }
}
return report;
