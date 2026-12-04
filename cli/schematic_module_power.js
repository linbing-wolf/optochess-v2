const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const pages = new Map(project.data[0].schematic.page.map(page => [page.name, page.uuid]));

async function openPage(name) {
  const tab = await eda.dmt_EditorControl.openDocument(pages.get(name));
  if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) {
    throw new Error(`Cannot activate ${name}`);
  }
}

async function connect(line, net) {
  const wire = await eda.sch_PrimitiveWire.create(line, net);
  if (!wire) throw new Error(`Cannot draw ${net}`);
}

await openPage("P4");
const terminal = (await eda.sch_PrimitiveComponent.getAll())
  .find(part => part.getState_Designator() === "J12")?.getState_Component();
if (!terminal) throw new Error("Missing J12 library reference");

await openPage("P2");
const removed = new Set(["U1", "L1", "C1", "C2", "C3", "C4", "C5", "R3", "R4", "U2", "C6", "C7"]);
const parts = await eda.sch_PrimitiveComponent.getAll();
const obsoleteParts = parts.filter(part => removed.has(part.getState_Designator()));
if (obsoleteParts.length && obsoleteParts.length !== removed.size) {
  throw new Error("Expected original or converted power schematic");
}
const retainedPoints = new Set();
for (const part of parts.filter(item => ["J4", "U3", "C8", "C9"].includes(item.getState_Designator()))) {
  for (const pin of await part.getAllPins()) {
    retainedPoints.add(`${pin.getState_X()},${pin.getState_Y()}`);
  }
}
const obsoleteWires = (await eda.sch_PrimitiveWire.getAll()).filter(wire => {
  const line = wire.getState_Line();
  if (!Array.isArray(line) || line.length !== 4 || !line.every(Number.isFinite)) {
    throw new Error("Unexpected power-page wire geometry");
  }
  return !retainedPoints.has(`${line[0]},${line[1]}`)
    && !retainedPoints.has(`${line[2]},${line[3]}`);
});
if (obsoleteParts.length) {
  if (obsoleteWires.length !== 30) throw new Error(`Unexpected obsolete wire count ${obsoleteWires.length}`);
  if (!await eda.sch_PrimitiveWire.delete(obsoleteWires)) throw new Error("Power wire removal failed");
  if (!await eda.sch_PrimitiveComponent.delete(obsoleteParts)) throw new Error("Power component removal failed");
  if (!await eda.sch_Document.save()) throw new Error("P2 cleanup save failed");
}

const sourcePage = {
  projectId: project.uuid,
  schematicName: project.data[0].schematic.name,
  pageName: "P2",
};
for (const [reference, x, positiveNet] of [["J13", 475, "VBAT"], ["J14", 800, "5V_REG"]]) {
  if (parts.some(part => part.getState_Designator() === reference)) continue;
  const added = await eda.sch_SourcePrimitiveComponent.add({
    ...sourcePage, libraryUuid: terminal.libraryUuid, name: terminal.name,
    x, y: 600, designator: reference,
  });
  if (!added.ok) throw new Error(`Cannot place ${reference}: ${JSON.stringify(added.error)}`);
  const geometry = await eda.sch_SourcePin.getGeometry({
    ...sourcePage, primitiveId: added.value.primitiveId,
  });
  if (!geometry.ok || geometry.value.length !== 2) {
    throw new Error(`Unexpected geometry on ${reference}: ${JSON.stringify(geometry)}`);
  }
  for (const pin of geometry.value) {
    if (!["1", "2"].includes(pin.pinNumber) || pin.side !== "left") {
      throw new Error(`Unexpected pin on ${reference}: ${JSON.stringify(pin)}`);
    }
    const wire = await eda.sch_SourcePrimitiveWire.add({
      ...sourcePage,
      line: [pin.x, pin.y, pin.x - 85, pin.y],
      net: pin.pinNumber === "1" ? positiveNet : "GND",
    });
    if (!wire.ok) throw new Error(`Cannot wire ${reference}: ${JSON.stringify(wire.error)}`);
  }
}

await openPage("P3");
const jp1 = (await eda.sch_PrimitiveComponent.getAll())
  .find(part => part.getState_Designator() === "JP1");
const supply = (await jp1.getAllPins()).find(pin => pin.getState_PinNumber() === "2");
const supplyX = supply.getState_X();
const supplyY = supply.getState_Y();
const currentWires = await eda.sch_PrimitiveWire.getAll();
if (!currentWires.some(wire => wire.getState_Net() === "3V3" &&
    wire.getState_Line().some((coordinate, index, line) =>
      index % 2 === 0 && coordinate === supplyX && line[index + 1] === supplyY))) {
  await connect([supplyX, supplyY, supplyX + 80, supplyY], "3V3");
}

const canWires = (await eda.sch_PrimitiveWire.getAll()).filter(wire =>
  wire.getState_Line()[0] === 700 && ["CAN2_TX", "CAN2_RX"].includes(wire.getState_Net()),
);
if (canWires.length !== 2) throw new Error("Expected two J9 logic wires");
const corrected = [[[700, 710, 620, 710], "CAN2_TX"], [[700, 700, 620, 700], "CAN2_RX"]];
if (canWires.some(wire => wire.getState_Net() !== corrected.find(
  ([line]) => line[1] === wire.getState_Line()[1],
)?.[1])) {
  if (!await eda.sch_PrimitiveWire.delete(canWires)) throw new Error("CAN wire removal failed");
  for (const [line, net] of corrected) await connect(line, net);
}
if (!await eda.sch_Document.save()) throw new Error("P3 save failed");

return { removed: [...removed], installed: ["J13", "J14"], supply: "JP1-2", corrected };
