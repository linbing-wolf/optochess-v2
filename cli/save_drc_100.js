const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const pcb = project.data[0].pcb;
const tab = await eda.dmt_EditorControl.openDocument(pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not activated");
await eda.pcb_Document.save();
const drc = await eda.pcb_Drc.checkDetailed({ includeGroups: true });
return {
  lineCount: (await eda.pcb_PrimitiveLine.getAll()).length,
  viaCount: (await eda.pcb_PrimitiveVia.getAll()).length,
  pourCount: (await eda.pcb_PrimitivePour.getAll()).length,
  drc,
};
