const jobId = __CLI__.args.jobId;
if (!jobId) throw new Error("Missing jobId");
return await eda.pcb_Document.getAutoJobStatus(jobId);
