const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const pcb = project.data[0].pcb;
const tab = await eda.dmt_EditorControl.openDocument(pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) {
  throw new Error("PCB not activated");
}

const components = await eda.pcb_PrimitiveComponent.getAll();
const ids = new Map(components.map(component => [
  component.getState_Designator(), component.getState_PrimitiveId(),
]));
const placement = {
  JP1: [2000, -2900, 180, 2],
  JP2: [2000, -1100, 180, 2],
  J5: [200, -750, 90],
  J6: [3737, -750, 90],
  J7: [3737, -3187, 90],
  J8: [200, -3187, 90],
  J9: [2470, -3280, 0],
  J10: [3050, -3280, 0],
  R5: [3050, -3000, 90],
  J4: [750, -3650, 270],
  J12: [3200, -3760, 0],
};
for (const designator of Object.keys(placement)) {
  if (!ids.has(designator)) throw new Error(`Missing ${designator}`);
}

const lines = await eda.pcb_PrimitiveLine.getAll();
const vias = await eda.pcb_PrimitiveVia.getAll();
const pours = await eda.pcb_PrimitivePour.getAll();
if (lines.length) await eda.pcb_PrimitiveLine.delete(lines);
if (vias.length) await eda.pcb_PrimitiveVia.delete(vias);
if (pours.length) await eda.pcb_PrimitivePour.delete(pours);

for (const [designator, [x, y, rotation, layer = 1]] of Object.entries(placement)) {
  const moved = await eda.pcb_PrimitiveComponent.modify(
    ids.get(designator), { x, y, rotation, layer },
  );
  if (!moved) throw new Error(`Could not place ${designator}`);
}

const mil = mm => mm / 0.0254;
const existingPads = await eda.pcb_PrimitivePad.getAll();
const mountingHoles = [[5, 5], [95, 5], [5, 95], [95, 95]];
for (const [index, [mmX, mmY]] of mountingHoles.entries()) {
  const padNumber = `MH${index + 1}`;
  if (existingPads.some(pad => pad.getState_PadNumber() === padNumber)) continue;
  const diameter = mil(3.2);
  const hole = await eda.pcb_PrimitivePad.create(
    12, padNumber, mil(mmX), -mil(mmY), 0,
    ["ELLIPSE", diameter, diameter], "", ["ROUND", diameter], 0, 0, 0, false,
  );
  if (!hole) throw new Error(`Could not create ${padNumber}`);
}

await eda.pcb_Document.save();
return { moved: Object.keys(placement), mountingHoles };
