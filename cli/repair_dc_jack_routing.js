const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not active");

const part = (await eda.pcb_PrimitiveComponent.getAll())
  .find(item => item.getState_Designator() === "J4");
if (part?.getState_SupplierId() !== "C3001296") throw new Error("Wrong J4");

const obsoleteTracks = [
  "d7165e1e02e6025c",
  "1193517a5311f31c",
  "268b87b2f352c0cc",
];
const lines = await eda.pcb_PrimitiveLine.getAll();
const removed = [];
for (const id of obsoleteTracks) {
  const line = lines.find(item => item.getState_PrimitiveId() === id);
  if (!line) throw new Error(`Missing obsolete track ${id}`);
  if (!await eda.pcb_PrimitiveLine.delete(id)) throw new Error(`Could not delete ${id}`);
  removed.push({ id, net: line.getState_Net(), layer: line.getState_Layer() });
}
await eda.pcb_PrimitivePour.rebuildAllCopperRegions();
if (!await eda.pcb_Document.save()) throw new Error("PCB save failed");
return { removed };
