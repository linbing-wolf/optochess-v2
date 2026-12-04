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
  J5: [200, -930, 90],
  J6: [3737, -930, 90],
  J7: [3737, -3007, 90],
  J8: [200, -3007, 90],
  J9: [2470, -3280, 0],
  J10: [3050, -3280, 0],
  R5: [3050, -3000, 90],
  J4: [750, -3650, 270],
  J12: [3200, -3760, 0],
  U1: [1220, -2450, 0],
  C1: [1220, -2580, 180],
  C2: [1220, -2690, 180],
  C3: [1110, -2450, 270],
  L1: [1490, -2540, 0],
  C4: [1800, -2540, 180],
  C5: [1800, -2670, 180],
  R3: [1370, -2325, 0],
  R4: [1370, -2200, 90],
  U2: [2120, -2530, 180],
  C6: [1970, -2530, 0],
  C7: [2270, -2530, 180],
  U3: [2060, -3280, 0],
  C8: [1920, -3320, 0],
  C9: [1920, -3220, 0],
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
const existingRegions = await eda.pcb_PrimitiveRegion.getAll();
const mountingHoles = [[5, 5], [95, 5], [5, 95], [95, 95]];
for (const [index, [mmX, mmY]] of mountingHoles.entries()) {
  const padNumber = `MH${index + 1}`;
  const diameter = mil(3.2);
  const x = mil(mmX);
  const y = -mil(mmY);
  if (!existingPads.some(pad => pad.getState_PadNumber() === padNumber)) {
    const hole = await eda.pcb_PrimitivePad.create(
      12, padNumber, x, y, 0,
      ["ELLIPSE", diameter, diameter], "", ["ROUND", diameter], 0, 0, 0, false,
    );
    if (!hole) throw new Error(`Could not create ${padNumber}`);
  }
  for (const layer of [1, 2]) {
    const name = `${padNumber}_${layer === 1 ? "TOP" : "BOTTOM"}`;
    if (existingRegions.some(region => region.getState_RegionName() === name)) continue;
    const circle = eda.pcb_MathPolygon.createPolygon(["CIRCLE", x, y, mil(4)]);
    const region = await eda.pcb_PrimitiveRegion.create(
      layer, circle, [
        EPCB_PrimitiveRegionRuleType.NO_COMPONENTS,
        EPCB_PrimitiveRegionRuleType.NO_WIRES,
        EPCB_PrimitiveRegionRuleType.NO_FILLS,
        EPCB_PrimitiveRegionRuleType.NO_POURS,
      ], name, 5, true,
    );
    if (!region) throw new Error(`Could not create ${name}`);
  }
}

await eda.pcb_Document.save();
return { moved: Object.keys(placement), mountingHoles };
