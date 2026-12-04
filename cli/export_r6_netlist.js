const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const prefix = __CLI__.args.prefix || "optochess-v2-dc-plugin-r7";
const schematic = project.data[0].schematic;
const tab = await eda.dmt_EditorControl.openDocument(schematic.page[0].uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("Schematic not active");
await eda.sch_Document.waitForAllDocsConsistent({ timeoutMs: 60000 });
const file = await eda.sch_ManufactureData.getNetlistFile(prefix, "Protel2");
if (!file?.size) throw new Error("Empty netlist");
const roots = await eda.sys_FileSystem.getProjectsPaths();
const path = `${roots[0].replace(/\/$/, "")}/optochess-v2/${prefix}.net`;
if (!await eda.sys_FileSystem.saveFileToFileSystem(path, file)) {
  throw new Error(`Could not save ${path}`);
}
return { path, size: file.size };
