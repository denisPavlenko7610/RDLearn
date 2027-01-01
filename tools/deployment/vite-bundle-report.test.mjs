import assert from "node:assert/strict";
import { test } from "node:test";
import { createViteBundleReport } from "./vite-bundle-report.mjs";

test("Vite bundle report separates initial chunks from dynamic imports without source text", () => {
  const bundle = {
    main: {
      type: "chunk",
      fileName: "assets/main.js",
      code: "main bundle source must not appear in the report",
      isEntry: true,
      isDynamicEntry: false,
      imports: ["assets/vendor.js"],
      dynamicImports: ["assets/chart.js"],
      modules: {
        "C:/rdlearn/apps/web/src/main.tsx": { renderedLength: 12 },
        "C:/rdlearn/node_modules/react/index.js": { renderedLength: 8 },
      },
    },
    vendor: {
      type: "chunk",
      fileName: "assets/vendor.js",
      code: "vendor output",
      isEntry: false,
      isDynamicEntry: false,
      imports: [],
      dynamicImports: [],
      modules: { "C:/rdlearn/node_modules/react-dom/index.js": { renderedLength: 10 } },
    },
    chart: {
      type: "chunk",
      fileName: "assets/chart.js",
      code: "chart output",
      isEntry: true,
      isDynamicEntry: true,
      imports: ["assets/chart-vendor.js"],
      dynamicImports: [],
      modules: { "C:/rdlearn/apps/web/src/chart.ts": { renderedLength: 7 } },
    },
    chartVendor: {
      type: "chunk",
      fileName: "assets/chart-vendor.js",
      code: "chart vendor output",
      isEntry: false,
      isDynamicEntry: false,
      imports: [],
      dynamicImports: [],
      modules: { "C:/rdlearn/node_modules/chart-kit/index.js": { renderedLength: 9 } },
    },
    stylesheet: { type: "asset", fileName: "assets/main.css", source: "not JavaScript" },
  };

  const report = createViteBundleReport(bundle);

  assert.deepEqual(report.initial.chunks.map(({ file }) => file), ["assets/main.js", "assets/vendor.js"]);
  assert.equal(
    report.initial.bytes,
    Buffer.byteLength(bundle.main.code) + Buffer.byteLength(bundle.vendor.code),
  );
  assert.deepEqual(report.initial.packages, [
    { name: "application", bytes: 12 },
    { name: "react", bytes: 8 },
    { name: "react-dom", bytes: 10 },
  ]);
  assert.deepEqual(report.dynamicImports, [
    {
      from: "assets/main.js",
      file: "assets/chart.js",
      bytes: Buffer.byteLength(bundle.chart.code) + Buffer.byteLength(bundle.chartVendor.code),
      chunks: [
        { file: "assets/chart-vendor.js", bytes: Buffer.byteLength(bundle.chartVendor.code) },
        { file: "assets/chart.js", bytes: Buffer.byteLength(bundle.chart.code) },
      ],
      packages: [
        { name: "application", bytes: 7 },
        { name: "chart-kit", bytes: 9 },
      ],
    },
  ]);

  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes("main bundle source"), false);
  assert.equal(serialized.includes("C:/rdlearn"), false);
});

test("Vite bundle report handles bundles without dynamic imports", () => {
  const report = createViteBundleReport({
    entry: {
      type: "chunk",
      fileName: "assets/main.js",
      code: "entry",
      isEntry: true,
      isDynamicEntry: false,
      imports: [],
      dynamicImports: [],
      modules: {},
    },
  });

  assert.equal(report.initial.bytes, Buffer.byteLength("entry"));
  assert.deepEqual(report.dynamicImports, []);
});