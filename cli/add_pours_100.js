const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const pcb = project.data[0].pcb;
const tab = await eda.dmt_EditorControl.openDocument(pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not activated");

const oldPours = await eda.pcb_PrimitivePour.getAll();
if (oldPours.length) await eda.pcb_PrimitivePour.delete(oldPours);
const polygon = eda.pcb_MathPolygon.createPolygon([
  0, 0, "L", 3937, 0, 3937, -3937, 0, -3937, 0, 0,
]);
const pours = [];
pours.push(await eda.pcb_PrimitivePour.create("GND", 15, polygon, "solid", false, "GND_IN1", 0, 10, false));
pours.push(await eda.pcb_PrimitivePour.create("VBAT", 16, polygon, "solid", false, "VBAT_IN2", 0, 10, false));
pours.push(await eda.pcb_PrimitivePour.create("GND", 1, polygon, "solid", false, "GND_TOP", 1, 10, false));
pours.push(await eda.pcb_PrimitivePour.create("GND", 2, polygon, "solid", false, "GND_BOTTOM", 1, 10, false));
const rebuilt = await eda.pcb_PrimitivePour.rebuildAllCopperRegions();
await eda.pcb_Document.save();
return {
  pours: pours.map((p) => ({
    net: p.getState_Net(),
    layer: p.getState_Layer(),
    name: p.getState_PourName(),
  })),
  rebuiltCount: rebuilt.length,
};
