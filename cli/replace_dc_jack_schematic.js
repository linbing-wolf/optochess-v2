const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const schematic = project.data[0].schematic;
const page = schematic.page.find(item => item.name === "P2");
const tab = await eda.dmt_EditorControl.openDocument(page.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("P2 unavailable");

const oldPart = (await eda.sch_PrimitiveComponent.getAll())
  .find(item => item.getState_Designator() === "J4");
if (oldPart?.getState_SupplierId() !== "C3095964") {
  throw new Error(`Expected PJ-102BH at J4, got ${oldPart?.getState_SupplierId()}`);
}
const oldUniqueId = oldPart.getState_UniqueId();
const oldPins = await oldPart.getAllPins();
const oldCoordinates = oldPins.map(pin => [pin.getState_X(), pin.getState_Y()]);
const oldWires = (await eda.sch_PrimitiveWire.getAll()).filter(wire => {
  const line = wire.getState_Line();
  return oldCoordinates.some(([x, y]) => line.some((value, index) =>
    index % 2 === 0 && Math.abs(value - x) < 0.01
      && Math.abs(line[index + 1] - y) < 0.01));
});
if (oldWires.length > 2) throw new Error(`Unexpected input wires: ${oldWires.length}`);
if (oldWires.length && !await eda.sch_PrimitiveWire.delete(oldWires)) {
  throw new Error("Could not remove input stubs");
}

const candidates = await eda.lib_Device.searchByProperties(
  { supplierId: "C3001296" }, undefined, undefined, undefined, 5, 1,
);
if (candidates.length !== 1) throw new Error("DC-044B-D025 library entry unavailable");
const systemLibrary = await eda.lib_LibrariesList.getSystemLibraryUuid();
const removed = await eda.sch_SourcePrimitiveComponent.remove({
  projectId: project.uuid,
  schematicName: schematic.name,
  pageName: page.name,
  primitiveId: oldPart.getState_PrimitiveId(),
  withWires: false,
});
if (!removed.ok) throw new Error(JSON.stringify(removed));
const added = await eda.sch_SourcePrimitiveComponent.add({
  projectId: project.uuid,
  schematicName: schematic.name,
  pageName: page.name,
  libraryUuid: systemLibrary,
  name: candidates[0].name,
  x: oldPart.getState_X(),
  y: oldPart.getState_Y(),
  designator: "J4",
});
if (!added.ok) throw new Error(JSON.stringify(added));
const persisted = await eda.sch_SourceDocument.waitForPersistReady({
  projectId: project.uuid, timeoutMs: 60000,
});
if (!persisted.ok) throw new Error(JSON.stringify(persisted));
const addedPart = await eda.sch_PrimitiveComponent.get(added.value.primitiveId);
if (!addedPart || !await addedPart.setState_UniqueId(oldUniqueId)) {
  throw new Error("Could not preserve J4 Unique ID");
}
const geometry = await eda.sch_SourcePin.getGeometry({
  projectId: project.uuid,
  schematicName: schematic.name,
  pageName: page.name,
  primitiveId: added.value.primitiveId,
});
if (!geometry.ok) throw new Error(JSON.stringify(geometry));
for (const [number, net, x] of [["1", "VBAT", 274], ["2", "GND", 274]]) {
  const pin = geometry.value.find(item => item.pinNumber === number);
  if (!pin) throw new Error(`Missing J4-${number}`);
  const wire = await eda.sch_SourcePrimitiveWire.add({
    projectId: project.uuid,
    schematicName: schematic.name,
    pageName: page.name,
    line: [pin.x, pin.y, x, pin.y],
    net,
  });
  if (!wire.ok) throw new Error(JSON.stringify(wire));
}
if (!await eda.sch_Document.save()) throw new Error("Schematic save failed");
return {
  primitiveId: added.value.primitiveId,
  oldUniqueId,
  name: candidates[0].name,
  supplierId: candidates[0].supplierId,
  geometry: geometry.value,
};
