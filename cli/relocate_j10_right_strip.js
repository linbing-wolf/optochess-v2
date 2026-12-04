const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not active");

const j10 = (await eda.pcb_PrimitiveComponent.getAll())
  .find(component => component.getState_Designator() === "J10");
if (j10?.getState_SupplierId() !== "C7322161") throw new Error("Wrong J10");
if (Math.abs(j10.getState_X() - 905.512) > 0.02
    || Math.abs(j10.getState_Y() + 3228.347) > 0.02) {
  throw new Error("Expected the r6 J10 position");
}
await eda.pcb_PrimitiveComponent.modify(j10.getState_PrimitiveId(), {
  x: 2755.9055,
  y: -3582.6772,
});

const canLId = "d08b8bccea2706d8";
const canL = (await eda.pcb_PrimitiveLine.getAll())
  .find(line => line.getState_PrimitiveId() === canLId);
if (!canL || canL.getState_Net() !== "CAN_L") throw new Error("CAN_L bus not found");
if (!await eda.pcb_PrimitiveLine.delete(canLId)) throw new Error("Could not remove CAN_L bus");

await eda.pcb_PrimitiveVia.create("CAN_H", 905.512, -3128.3521, 12, 24);
await eda.pcb_PrimitiveVia.create("CAN_L", 905.512, -3228.3518, 12, 24);
await eda.pcb_PrimitiveVia.create("CAN_L", 2992.126, -3375.9214, 12, 24);
await eda.pcb_PrimitiveVia.create("CAN_L", 2992.126, -3745.0, 12, 24);
const routes = [
  ["CAN_H", 1, 2755.9055, -3482.6772, 2755.9055, -3286.7017],
  ["CAN_L", 1, 1053.0873, -3375.9214, 2578.7402, -3375.9214],
  ["CAN_L", 1, 2578.7402, -3375.9214, 2578.7402, -3745.0],
  ["CAN_L", 1, 2578.7402, -3745.0, 2992.126, -3745.0],
  ["CAN_L", 2, 2992.126, -3745.0, 2992.126, -3375.9214],
  ["CAN_L", 1, 2992.126, -3375.9214, 3712.5706, -3375.9214],
  ["CAN_L", 1, 2755.9055, -3582.6772, 2578.7402, -3582.6772],
];
for (const [net, layer, x1, y1, x2, y2] of routes) {
  await eda.pcb_PrimitiveLine.create(net, layer, x1, y1, x2, y2, 10, false);
}
await eda.pcb_PrimitivePour.rebuildAllCopperRegions();
if (!await eda.pcb_Document.save()) throw new Error("PCB save failed");
return { j10: { xMm: 70, yMm: 91 }, routes: routes.length, vias: 4 };
