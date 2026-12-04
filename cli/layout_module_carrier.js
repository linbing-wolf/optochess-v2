const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not active");
const components = new Map((await eda.pcb_PrimitiveComponent.getAll())
  .map(component => [component.getState_Designator(), component]));
if (components.has("U1") || components.has("U2")
    || components.get("J9")?.getState_SupplierId() !== "C54876734") {
  throw new Error("Import module schematic and J9 footprint first");
}
const mil = mm => mm / 0.0254;
const placement = {
  J13: [9, 47, 270], J14: [91, 47, 90],
  J2: [36, 50, 0], J3: [36, 65.24, 0],
  J9: [90, 82, 270], J10: [10, 59, 270], R5: [21, 68, 90],
  U3: [75, 61, 0], C8: [72, 60, 0], C9: [72, 63, 0],
  F1: [62, 55, 0], F2: [62, 61, 0],
  R1: [33, 93, 90], R2: [37, 93, 90], D1: [39, 95, 0],
};
for (const [designator, [x, y, rotation]] of Object.entries(placement)) {
  const part = components.get(designator);
  if (!part || !await eda.pcb_PrimitiveComponent.modify(part, {
    x: mil(x), y: -mil(y), rotation, layer: 1,
  })) throw new Error(`Cannot place ${designator}`);
}

const envelope = [
  ["5V_MODULE_BODY", 17, 6, 83, 45],
  ["CAN_MODULE_BODY", 27, 74, 79, 88],
];
const regions = await eda.pcb_PrimitiveRegion.getAll();
const marks = (await eda.pcb_PrimitivePolyline.getAll())
  .filter(line => line.getState_Layer() === 3);
for (const [name, left, top, right, bottom] of envelope) {
  const a = mil(left);
  const b = -mil(top);
  const c = mil(right);
  const d = -mil(bottom);
  const outline = eda.pcb_MathPolygon.createPolygon([a, b, "L", c, b, c, d, a, d, a, b]);
  const matchesOutline = source => source.length === 11
    && Math.abs(source[0] - a) < 0.01 && Math.abs(source[1] - b) < 0.01
    && Math.abs(source[3] - c) < 0.01 && Math.abs(source[6] - d) < 0.01;
  const region = regions.find(item => item.getState_Layer() === 1
    && matchesOutline(item.getState_ComplexPolygon().getSource()));
  const mark = marks.find(item => matchesOutline(item.getState_Polygon().getSource()));
  if (!region && !await eda.pcb_PrimitiveRegion.create(
      1, outline, [EPCB_PrimitiveRegionRuleType.NO_COMPONENTS], name, 5, true,
  )) throw new Error(`Cannot reserve ${name}`);
  if (!mark && !await eda.pcb_PrimitivePolyline.create("", 3, outline, 6, true)) {
    throw new Error(`Cannot mark ${name}`);
  }
}

const existing = new Set((await eda.pcb_PrimitiveString.getAll()).map(text => text.getState_Text()));
for (const [text, x, y] of [
  ["5V BUCK MODULE", 50, 16], ["66 x 39 mm", 50, 21],
  ["CAN MODULE", 46, 82], ["CAN PLUG", 24, 90],
  ["J13 VBAT / GND", 23, 46.5], ["J14 5V / GND", 76, 46.5],
]) {
  if (existing.has(text)) continue;
  if (!await eda.pcb_PrimitiveString.create(
    3, mil(x), -mil(y), text, "default", 40, 6,
    EPCB_PrimitiveStringAlignMode.CENTER, 0, false, 0, false, true,
  )) throw new Error(`Cannot label ${text}`);
}

if (!await eda.pcb_Document.save()) throw new Error("PCB save failed");
return { placement, envelope };
