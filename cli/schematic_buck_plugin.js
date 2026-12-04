const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2" || !__CLI__.args?.draft) {
  throw new Error("Open an isolated optochess-v2 draft and pass draft=true");
}
const schematic = project.data[0].schematic;
const page = schematic.page.find(item => item.name === "P2");
const tab = await eda.dmt_EditorControl.openDocument(page.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("P2 unavailable");
const parts = await eda.sch_PrimitiveComponent.getAll();
const terminals = parts.filter(part => ["J13", "J14"].includes(part.getState_Designator()));
if (terminals.length !== 2 || terminals.some(part => part.getState_SupplierId() !== "C395684")) {
  throw new Error("Expected two original buck terminals");
}
const name = "IPBT-104-H1-T-S-K";
const candidate = (await eda.lib_Device.search(name, undefined, undefined, undefined, 5, 1))
  .find(item => item.name === name && item.supplierId === "C7437457");
if (!candidate) throw new Error("Missing buck plugin library connector");
const endpoints = new Set();
for (const part of terminals) {
  for (const pin of await part.getAllPins()) endpoints.add(`${pin.getState_X()},${pin.getState_Y()}`);
}
const wires = (await eda.sch_PrimitiveWire.getAll()).filter(wire => {
  const line = wire.getState_Line();
  return line.some((x, index) => index % 2 === 0 && endpoints.has(`${x},${line[index + 1]}`));
});
if (wires.length !== 4) throw new Error(`Expected four power stubs, found ${wires.length}`);
if (!await eda.sch_PrimitiveWire.delete(wires)
    || !await eda.sch_PrimitiveComponent.delete(terminals)
    || !await eda.sch_Document.save()) throw new Error("Could not remove draft terminals");

const identity = { projectId: project.uuid, schematicName: schematic.name, pageName: page.name };
const added = await eda.sch_SourcePrimitiveComponent.add({
  ...identity, name, libraryUuid: candidate.libraryUuid, x: 520, y: 600, designator: "J13",
});
if (!added.ok) throw new Error(JSON.stringify(added));
const geometry = await eda.sch_SourcePin.getGeometry({ ...identity, primitiveId: added.value.primitiveId });
if (!geometry.ok || geometry.value.length !== 4) throw new Error(JSON.stringify(geometry));
const nets = { 1: "VBAT", 2: "GND", 3: "GND", 4: "5V_REG" };
const vectors = { left: [-85, 0], right: [85, 0], top: [0, 85], bottom: [0, -85] };
for (const pin of geometry.value) {
  const net = nets[pin.pinNumber];
  if (!net || !vectors[pin.side]) throw new Error(`Unexpected pin ${pin.pinNumber}`);
  const [dx, dy] = vectors[pin.side];
  const wire = await eda.sch_SourcePrimitiveWire.add({
    ...identity, line: [pin.x, pin.y, pin.x + dx, pin.y + dy], net,
  });
  if (!wire.ok) throw new Error(JSON.stringify(wire));
}
return { reference: "J13", part: candidate.supplierId, nets };
