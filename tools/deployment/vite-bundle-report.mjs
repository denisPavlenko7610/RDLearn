function packageName(moduleId) {
  const segments = moduleId.replaceAll("\\", "/").split("/");
  const packageIndex = segments.lastIndexOf("node_modules");
  if (packageIndex < 0) return "application";

  const name = segments[packageIndex + 1];
  if (!name) return "application";
  return name.startsWith("@")
    ? `${name}/${segments[packageIndex + 2] ?? ""}`
    : name;
}

function staticClosure(files, chunksByFile, excluded = new Set()) {
  const visited = new Set();
  const pending = [...files];

  while (pending.length > 0) {
    const file = pending.pop();
    if (visited.has(file) || excluded.has(file)) continue;
    const chunk = chunksByFile.get(file);
    if (!chunk) continue;

    visited.add(file);
    pending.push(...chunk.imports);
  }

  return [...visited]
    .map((file) => chunksByFile.get(file))
    .sort((left, right) => left.fileName.localeCompare(right.fileName));
}

function summarize(chunks) {
  const packages = new Map();
  const files = chunks.map((chunk) => {
    for (const [moduleId, module] of Object.entries(chunk.modules)) {
      if (typeof module.renderedLength !== "number" || module.renderedLength <= 0) continue;
      const name = packageName(moduleId);
      packages.set(name, (packages.get(name) ?? 0) + module.renderedLength);
    }

    return { file: chunk.fileName, bytes: Buffer.byteLength(chunk.code) };
  });

  return {
    bytes: files.reduce((total, file) => total + file.bytes, 0),
    chunks: files,
    packages: [...packages.entries()]
      .map(([name, bytes]) => ({ name, bytes }))
      .sort((left, right) => left.name.localeCompare(right.name)),
  };
}

export function createViteBundleReport(bundle) {
  const chunks = Object.values(bundle).filter((output) => output.type === "chunk");
  const chunksByFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const entries = chunks.filter((chunk) => chunk.isEntry && !chunk.isDynamicEntry);
  const initialChunks = staticClosure(
    entries.map((chunk) => chunk.fileName),
    chunksByFile,
  );
  const initialFiles = new Set(initialChunks.map((chunk) => chunk.fileName));
  const dynamicImports = chunks.flatMap((chunk) =>
    chunk.dynamicImports.map((file) => ({ from: chunk.fileName, file })),
  );

  return {
    initial: summarize(initialChunks),
    dynamicImports: dynamicImports
      .map(({ from, file }) => ({
        from,
        file,
        ...summarize(staticClosure([file], chunksByFile, initialFiles)),
      }))
      .sort(
        (left, right) => left.from.localeCompare(right.from) || left.file.localeCompare(right.file),
      ),
  };
}

/** @returns {import("vite").Plugin} */
export function viteBundleReportPlugin() {
  return {
    name: "rdlearn-vite-bundle-report",
    generateBundle(_options, bundle) {
      const report = createViteBundleReport(bundle);
      console.log(
        `RDLearn Vite JavaScript bundle report (metadata only; no source code)\n${JSON.stringify(report, null, 2)}`,
      );
    },
  };
}