const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2" || !__CLI__.args?.draft) {
  throw new Error("Open an isolated optochess-v2 draft and pass draft=true");
}
const schematic = project.data[0].schematic;
const page = schematic.page.find(item => item.name === "P3");
const tab = await eda.dmt_EditorControl.openDocument(page.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("P3 unavailable");
const components = await eda.sch_PrimitiveComponent.getAll();
const replacements = [
  ["J9", "SSW-105-01-L-S", "C3323485"],
  ["J10", "SSW-103-01-G-S", "C7322161"],
];
const updated = [];
for (const [designator, name, code] of replacements) {
  const current = components.find(component => component.getState_Designator() === designator);
  if (!current) throw new Error(`Missing ${designator}`);
  if (current.getState_SupplierId() === code) continue;
  const candidate = (await eda.lib_Device.search(name, undefined, undefined, undefined, 7, 1))
    .find(item => item.name === name && item.supplierId === code);
  if (!candidate) throw new Error(`Missing library part ${code}`);
  const result = await eda.sch_SourcePrimitiveComponent.replace({
    projectId: project.uuid, schematicName: schematic.name, pageName: page.name,
    primitiveId: current.getState_PrimitiveId(), libraryUuid: candidate.libraryUuid, name,
  });
  if (!result.ok) throw new Error(`${designator}: ${JSON.stringify(result.error)}`);
  updated.push(designator);
}
return updated;
