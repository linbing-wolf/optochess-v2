const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2" || !__CLI__.args?.draft) {
  throw new Error("Open an isolated optochess-v2 draft and pass draft=true");
}
const schematic = project.data[0].schematic;
const page = schematic.page.find(item => item.name === "P2");
const tab = await eda.dmt_EditorControl.openDocument(page.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("P2 unavailable");
const part = (await eda.sch_PrimitiveComponent.getAll())
  .find(item => item.getState_Designator() === "J4");
if (part?.getState_SupplierId() !== "C98732") throw new Error("Expected the r4 XT60 input");
const candidate = (await eda.lib_Device.search("PJ-102BH", undefined, undefined, undefined, 10, 1))
  .find(item => item.supplierId === "C3095964");
if (!candidate) throw new Error("PJ-102BH library entry unavailable");
const pins = await part.getAllPins();
const wires = (await eda.sch_PrimitiveWire.getAll()).filter(wire => {
  const line = wire.getState_Line();
  return pins.some(pin => line.some((x, index) => index % 2 === 0
    && x === pin.getState_X() && line[index + 1] === pin.getState_Y()));
});
if (wires.length !== 2) throw new Error("Expected two J4 input stubs");
if (!await eda.sch_PrimitiveWire.delete(wires)
    || !await eda.sch_PrimitiveComponent.delete(part)
    || !await eda.sch_Document.save()) throw new Error("Could not remove draft XT60");
const identity = { projectId: project.uuid, schematicName: schematic.name, pageName: page.name };
const added = await eda.sch_SourcePrimitiveComponent.add({
  ...identity, name: candidate.name, libraryUuid: candidate.libraryUuid,
  x: 169, y: 597, designator: "J4",
});
if (!added.ok) throw new Error(JSON.stringify(added));
const geometry = await eda.sch_SourcePin.getGeometry({
  ...identity, primitiveId: added.value.primitiveId,
});
if (!geometry.ok || geometry.value.length !== 3) throw new Error(JSON.stringify(geometry));
const vectors = { left: [-75, 0], right: [75, 0], top: [0, 75], bottom: [0, -75] };
for (const [number, net] of [["1", "VBAT"], ["2", "GND"]]) {
  const pin = geometry.value.find(item => item.pinNumber === number);
  if (!pin || !vectors[pin.side]) throw new Error(`Unexpected geometry for J4-${number}`);
  const [dx, dy] = vectors[pin.side];
  const wire = await eda.sch_SourcePrimitiveWire.add({
    ...identity, line: [pin.x, pin.y, pin.x + dx, pin.y + dy], net,
  });
  if (!wire.ok) throw new Error(JSON.stringify(wire));
}
return { candidate: candidate.supplierId, geometry: geometry.value };
