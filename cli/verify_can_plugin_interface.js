const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not active");

const sockets = {
  J9: { part: "C6825529", x: 82, firstY: 87.08, nets: ["GND", "CAN2_TX", "CAN2_RX", "GND", "3V3"] },
  J10: { part: "C7322161", x: 23, firstY: 84.54, nets: ["GND", "CAN_L", "CAN_H"] },
};
const components = await eda.pcb_PrimitiveComponent.getAll();
const pins = [];
for (const [reference, expected] of Object.entries(sockets)) {
  const socket = components.find(component => component.getState_Designator() === reference);
  if (socket?.getState_SupplierId() !== expected.part || socket.getState_Layer() !== 1) {
    throw new Error(`Wrong socket at ${reference}`);
  }
  const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(socket.getState_PrimitiveId());
  if (pads.length !== expected.nets.length) throw new Error(`Wrong pad count at ${reference}`);
  for (const [index, net] of expected.nets.entries()) {
    const number = String(index + 1);
    const pad = pads.find(item => item.getState_PadNumber() === number);
    if (!pad || pad.getState_Net() !== net) throw new Error(`Wrong network at ${reference}-${number}`);
    const x = pad.getState_X() * 0.0254;
    const y = -pad.getState_Y() * 0.0254;
    if (Math.abs(x - expected.x) > 0.02 || Math.abs(y - (expected.firstY - index * 2.54)) > 0.02) {
      throw new Error(`Adapter coordinates changed at ${reference}-${number}`);
    }
    pins.push({ reference, number, net, xMm: +x.toFixed(3), yMm: +y.toFixed(3) });
  }
}
return { datum: "Carrier top view, origin at upper-left, X right, Y down", pins };
