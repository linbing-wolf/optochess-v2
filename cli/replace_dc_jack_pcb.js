const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not active");

const oldPart = (await eda.pcb_PrimitiveComponent.getAll())
  .find(item => item.getState_Designator() === "J4");
if (oldPart?.getState_SupplierId() !== "C3095964") {
  throw new Error(`Expected PJ-102BH at J4, got ${oldPart?.getState_SupplierId()}`);
}
const x = oldPart.getState_X();
const y = oldPart.getState_Y();
const rotation = oldPart.getState_Rotation();
const oldUniqueId = oldPart.getState_UniqueId();
if (!await eda.pcb_PrimitiveComponent.delete(oldPart.getState_PrimitiveId())) {
  throw new Error("Could not remove old J4");
}

const candidates = await eda.lib_Device.searchByProperties(
  { supplierId: "C3001296" }, undefined, undefined, undefined, 5, 1,
);
if (candidates.length !== 1) throw new Error("DC-044B-D025 library entry unavailable");
const systemLibrary = await eda.lib_LibrariesList.getSystemLibraryUuid();
const added = await eda.pcb_PrimitiveComponent.create(
  { libraryUuid: systemLibrary, uuid: candidates[0].uuid },
  1, x, y, rotation, false,
);
if (!added?.getState_PrimitiveId()) throw new Error("Could not place new J4");
await eda.pcb_PrimitiveComponent.modify(added.getState_PrimitiveId(), {
  designator: "J4",
  ...(__CLI__.args.uniqueId ? { uniqueId: __CLI__.args.uniqueId } : {}),
});
const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(
  added.getState_PrimitiveId(),
);
for (const [number, net] of [["1", "VBAT"], ["2", "GND"]]) {
  const pad = pads.find(item => item.getState_PadNumber() === number);
  if (!pad) throw new Error(`Missing J4-${number}`);
  await eda.pcb_PrimitivePad.modify(pad.getState_PrimitiveId(), {
    net,
    pad: ["OVAL", 70.8661417323, 118.1],
  });
}
if (!await eda.pcb_Document.save()) throw new Error("PCB save failed");
return {
  primitiveId: added.getState_PrimitiveId(),
  designator: added.getState_Designator(),
  oldUniqueId,
  uniqueId: added.getState_UniqueId(),
  x, y, rotation,
  pads: pads.map(pad => ({
    number: pad.getState_PadNumber(),
    net: pad.getState_Net(),
    x: pad.getState_X(),
    y: pad.getState_Y(),
  })),
};
