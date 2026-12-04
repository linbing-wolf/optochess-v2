const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const pcb = project.data[0].pcb;
const tab = await eda.dmt_EditorControl.openDocument(pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) {
  throw new Error("PCB not activated");
}
const imported = await eda.pcb_Document.importChanges(
  project.data[0].schematic.uuid,
  true,
);
if (!imported) throw new Error("Import changes failed");
await new Promise((resolve) => eda.sys_Timer.setTimeoutTimer("import100final", 800, resolve));

const oldLines = await eda.pcb_PrimitiveLine.getAll();
if (oldLines.length) await eda.pcb_PrimitiveLine.delete(oldLines);
const oldVias = await eda.pcb_PrimitiveVia.getAll();
if (oldVias.length) await eda.pcb_PrimitiveVia.delete(oldVias);
const oldPours = await eda.pcb_PrimitivePour.getAll();
if (oldPours.length) await eda.pcb_PrimitivePour.delete(oldPours);
const oldRegions = await eda.pcb_PrimitiveRegion.getAll();
if (oldRegions.length) await eda.pcb_PrimitiveRegion.delete(oldRegions);

const oldOutlines = (await eda.pcb_PrimitivePolyline.getAll()).filter(
  (item) => item.getState_Layer() === 11,
);
if (oldOutlines.length) await eda.pcb_PrimitivePolyline.delete(oldOutlines);
const polygon = eda.pcb_MathPolygon.createPolygon([
  0, 0, "L", 3937, 0, 3937, -3937, 0, -3937, 0, 0,
]);
await eda.pcb_PrimitivePolyline.create("", 11, polygon, 10, false);

const placement = {
  JP1: [2000, -1100, 180],
  JP2: [2000, -2900, 180],

  J5: [200, -450, 90],
  J8: [200, -3487, 90],
  J6: [3737, -450, 90],
  J7: [3737, -3487, 90],

  // JY901B, two 1x6 rows in the top-left strip.
  J2: [1000, -250, 0],
  J3: [1000, -850, 0],

  // CAN control-side 1x5 and bus-side 1x3 in the top-right strip.
  J9: [2570, -200, 0],
  J10: [3150, -200, 0],
  R5: [3140, -700, 90],

  // Buck, LDO, load switch and passives in the clear band between JP1/JP2.
  U1: [1500, -1600, 0],
  L1: [1900, -1600, 0],
  U2: [2300, -1600, 0],
  U3: [2700, -1600, 0],
  C1: [1450, -1850, 0],
  C2: [1600, -1850, 0],
  C3: [1750, -1850, 0],
  C4: [1900, -1850, 0],
  C5: [2070, -2010, 0],
  C6: [2200, -1850, 0],
  C7: [2350, -1850, 0],
  C8: [2500, -1850, 0],
  C9: [2650, -1850, 0],
  R3: [2800, -1850, 90],
  R4: [2950, -1850, 90],
  F1: [1960, -2150, 0],
  F2: [2240, -2150, 0],

  // Bottom strip: Pi UART, power entry/output, expansion header and load switch.
  J1: [1250, -3800, 180],
  R1: [1540, -3300, 90],
  R2: [1730, -3300, 90],
  D1: [1640, -3450, 0],
  J11: [2000, -3800, 0],
  J4: [650, -3550, 270],
  J12: [3390, -3500, 270],
};

const components = await eda.pcb_PrimitiveComponent.getAll();
const byDesignator = new Map(
  components.map((item) => [item.getState_Designator(), item]),
);
const moved = [];
for (const [designator, [x, y, rotation, layer = 1]] of Object.entries(placement)) {
  const component = byDesignator.get(designator);
  if (!component) throw new Error(`Missing ${designator}`);
  await eda.pcb_PrimitiveComponent.modify(
    component.getState_PrimitiveId(),
    { x, y, rotation, layer },
  );
  moved.push(designator);
}

await eda.pcb_Document.save();
return {
  moved: moved.length,
  board: { widthMil: 3937, heightMil: 3937, widthMm: 100, heightMm: 100 },
  lineCountAfterCleanup: (await eda.pcb_PrimitiveLine.getAll()).length,
  viaCountAfterCleanup: (await eda.pcb_PrimitiveVia.getAll()).length,
  pourCountAfterCleanup: (await eda.pcb_PrimitivePour.getAll()).length,
};

