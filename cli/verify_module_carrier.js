const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not active");

const components = new Map((await eda.pcb_PrimitiveComponent.getAll())
  .map(component => [component.getState_Designator(), component]));
const expectations = {
  J1: { 1: "F407_TX", 2: "GND", 3: "F407_RX" },
  J2: { 2: "3V3", 3: "PD5_USART2_TX", 4: "PD6_USART2_RX", 5: "GND" },
  J9: { 1: "GND", 2: "CAN2_TX", 3: "CAN2_RX", 4: "GND", 5: "3V3" },
  J10: { 1: "GND", 2: "CAN_L", 3: "CAN_H" },
  J11: { 1: "5V_EXP", 5: "3V3_EXP" },
  J12: { 1: "VBAT", 2: "GND" },
  J13: { 1: "VBAT", 2: "GND" },
  J14: { 1: "5V_REG", 2: "GND" },
  JP1: { 2: "3V3", 23: "CAN2_TX", 24: "CAN2_RX" },
  JP2: {
    1: "VCC5_CORE", 2: "GND", 20: "PD5_USART2_TX", 26: "PB10_USART3_TX",
    27: "PB11_USART3_RX", 46: "PD6_USART2_RX",
  },
};
for (const reference of ["J5", "J6", "J7", "J8"]) {
  expectations[reference] = { 1: "VBAT", 2: "GND", 7: "CAN_H", 8: "CAN_L" };
}
const actual = {};
for (const [reference, pins] of Object.entries(expectations)) {
  const component = components.get(reference);
  if (!component) throw new Error(`Missing ${reference}`);
  const nets = new Map(component.getState_Pads().map(pad => [pad.padNumber, pad.net]));
  actual[reference] = {};
  for (const [number, net] of Object.entries(pins)) {
    const observed = nets.get(number);
    if (observed !== net) throw new Error(`${reference}-${number}: expected ${net}, got ${observed}`);
    actual[reference][number] = observed;
  }
}
for (const reference of ["JP1", "JP2"]) {
  if (components.get(reference).getState_Layer() !== 2) throw new Error(`${reference} is not on bottom`);
}
if (components.get("J9").getState_SupplierId() !== "C54876734") throw new Error("Incorrect J9 part");

const mounting = (await eda.pcb_PrimitivePad.getAll())
  .filter(pad => /^MH[1-4]$/.test(pad.getState_PadNumber()));
if (mounting.length !== 4) throw new Error("Expected four M3 holes");
const holes = mounting.map(pad => {
  const number = pad.getState_PadNumber();
  const hole = pad.getState_Hole();
  if (hole?.[0] !== "ROUND" || Math.abs(hole[1] * 0.0254 - 3.2) > 0.01
      || pad.getState_Metallization()) throw new Error(`Incorrect drill for ${number}`);
  return { number, xMm: pad.getState_X() * 0.0254, yMm: -pad.getState_Y() * 0.0254 };
});
return { actual, holes };
