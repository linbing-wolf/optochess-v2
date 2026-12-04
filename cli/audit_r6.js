const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not active");

const components = new Map((await eda.pcb_PrimitiveComponent.getAll())
  .map(component => [component.getState_Designator(), component]));
const expected = {
  J4: {
    supplierId: "C3001296",
    nets: { 1: "VBAT", 2: "GND", 3: "", 4: "", 5: "", 6: "" },
  },
  J13: {
    supplierId: "C7437457",
    nets: { 1: "VBAT", 2: "GND", 3: "GND", 4: "5V_REG" },
  },
  J9: {
    supplierId: "C3323485",
    nets: { 1: "GND", 2: "CAN2_TX", 3: "CAN2_RX", 4: "GND", 5: "3V3" },
  },
  J10: {
    supplierId: "C7322161",
    nets: { 1: "GND", 2: "CAN_L", 3: "CAN_H" },
  },
};
for (const reference of ["J5", "J6", "J7", "J8"]) {
  expected[reference] = {
    supplierId: "C157972",
    nets: { 1: "VBAT", 2: "GND", 7: "CAN_H", 8: "CAN_L" },
  };
}

const observed = {};
for (const [reference, spec] of Object.entries(expected)) {
  const component = components.get(reference);
  if (!component) throw new Error(`Missing ${reference}`);
  if (component.getState_SupplierId() !== spec.supplierId) {
    throw new Error(`${reference} supplier ${component.getState_SupplierId()}`);
  }
  const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(
    component.getState_PrimitiveId(),
  );
  const nets = {};
  for (const [number, net] of Object.entries(spec.nets)) {
    const pad = pads.find(item => item.getState_PadNumber() === number);
    if (!pad || pad.getState_Net() !== net) {
      throw new Error(`${reference}-${number}: expected ${net}, got ${pad?.getState_Net()}`);
    }
    nets[number] = pad.getState_Net();
  }
  observed[reference] = {
    supplierId: component.getState_SupplierId(),
    xMm: +(component.getState_X() * 0.0254).toFixed(3),
    yMm: +(-component.getState_Y() * 0.0254).toFixed(3),
    layer: component.getState_Layer(),
    nets,
  };
}

for (const reference of ["JP1", "JP2"]) {
  if (components.get(reference)?.getState_Layer() !== 2) {
    throw new Error(`${reference} is not on the bottom layer`);
  }
}

const mounting = (await eda.pcb_PrimitivePad.getAll())
  .filter(pad => /^MH[1-4]$/.test(pad.getState_PadNumber()));
if (mounting.length !== 4) throw new Error("Expected four M3 holes");
const holes = mounting.map(pad => {
  const hole = pad.getState_Hole();
  if (hole?.[0] !== "ROUND" || Math.abs(hole[1] * 0.0254 - 3.2) > 0.01
      || pad.getState_Metallization()) throw new Error(`Incorrect ${pad.getState_PadNumber()}`);
  return {
    number: pad.getState_PadNumber(),
    xMm: +(pad.getState_X() * 0.0254).toFixed(3),
    yMm: +(-pad.getState_Y() * 0.0254).toFixed(3),
    drillMm: +(hole[1] * 0.0254).toFixed(3),
  };
});

const outline = (await eda.pcb_PrimitivePolyline.getAll())
  .filter(item => item.getState_Layer() === 11);
return {
  datum: "Carrier top view, origin at upper-left, X right, Y down, millimetres",
  board: { widthMm: 100, heightMm: 100, outlineCount: outline.length },
  holes,
  connectors: observed,
};
