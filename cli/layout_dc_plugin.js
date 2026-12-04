const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not active");

const expected = {
  J4: { part: "C3095964", x: 750, y: -3510, rotation: 180, nets: ["VBAT", "GND", ""] },
  J13: { part: "C7437457", x: 2559.055, y: -1929.134, rotation: 0, nets: ["VBAT", "GND", "GND", "5V_REG"] },
  J9: { part: "C3323485", x: 3228.347, y: -3228.347, rotation: 90, nets: ["GND", "CAN2_TX", "CAN2_RX", "GND", "3V3"] },
  J10: { part: "C7322161", x: 905.512, y: -3228.347, rotation: 90, nets: ["GND", "CAN_L", "CAN_H"] },
};
const components = await eda.pcb_PrimitiveComponent.getAll();
const result = {};
for (const [reference, spec] of Object.entries(expected)) {
  const component = components.find(item => item.getState_Designator() === reference);
  if (!component || component.getState_SupplierId() !== spec.part) {
    throw new Error(`${reference} is not the expected plugin connector`);
  }
  const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(component.getState_PrimitiveId());
  for (const [index, net] of spec.nets.entries()) {
    const pad = pads.find(item => item.getState_PadNumber() === String(index + 1));
    if (!pad || pad.getState_Net() !== net) {
      throw new Error(`${reference}-${index + 1} is not ${net}`);
    }
  }
  await eda.pcb_PrimitiveComponent.modify(component.getState_PrimitiveId(), {
    x: spec.x, y: spec.y, rotation: spec.rotation, layer: 1,
  });
  result[reference] = { part: spec.part, nets: spec.nets };
}
if (!await eda.pcb_Document.save()) throw new Error("PCB save failed");
return result;
