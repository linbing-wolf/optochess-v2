const project = await eda.dmt_Project.getCurrentProjectInfo();
if (project?.friendlyName !== "optochess-v2") throw new Error("Wrong project");
const tab = await eda.dmt_EditorControl.openDocument(project.data[0].pcb.uuid);
if (!tab || !await eda.dmt_EditorControl.activateDocument(tab)) throw new Error("PCB not activated");
const projectRoots = await eda.sys_FileSystem.getProjectsPaths();
const defaultRoot = `${projectRoots[0].replace(/\/$/, "")}/optochess-v2/`;
const root = __CLI__.args.outDir || defaultRoot;
const prefix = __CLI__.args.prefix || "optochess-v2-100-r3";
const exports = {
  gerber: [`${prefix}-gerber.zip`, () => eda.pcb_ManufactureData.getGerberFile(prefix, false, "mm")],
  bom: [`${prefix}-bom.xlsx`, () => eda.pcb_ManufactureData.getBomFile(`${prefix}-bom`, "xlsx")],
  pnp: [`${prefix}-pnp.xlsx`, () => eda.pcb_ManufactureData.getPickAndPlaceFile(`${prefix}-pnp`, "xlsx", "mm")],
  model: [`${prefix}-model.zip`, () => eda.pcb_ManufactureData.get3DFile(prefix, "obj", ["Via", "Component Model", "Silkscreen"], "Outfit", true)],
};
const selected = exports[__CLI__.args.kind];
if (!selected) throw new Error(`Unknown export kind: ${__CLI__.args.kind}`);
const [filename, generate] = selected;
const file = await generate();
if (!file?.size) throw new Error(`Empty export: ${filename}`);
const path = `${root.replace(/\/$/, "")}/${filename}`;
if (!await eda.sys_FileSystem.saveFileToFileSystem(path, file)) throw new Error(`Could not save ${path}`);
return {path, name: file.name, size: file.size};
