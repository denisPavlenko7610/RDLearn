import assert from "node:assert/strict";
import { test } from "node:test";
import {
  components,
  packageTexts,
  productionPackages,
  thirdPartyLicenses,
} from "./third-party-licenses.ts";

test("every production dependency has a license text", () => {
  const packages = productionPackages();
  assert.ok(packages.some(({ name }) => name === "react"));
  for (const item of packages) {
    assert.ok(packageTexts(item).join("").length > 200, item.name);
  }
});

test("the published file names the packages and the runner components", () => {
  const text = thirdPartyLicenses();
  for (const { name, version } of productionPackages()) {
    assert.ok(text.includes(`\n${name} ${version} (`), name);
  }
  for (const [title] of components) {
    assert.ok(text.includes(`\n${title}\n`), title);
  }
});
