// Generate a separate manifest without changing the default Arbitrum or Ethereum builds.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const directory = new URL("../src/subgraphs/basin/manifests/", import.meta.url);
const original = new URL("arbitrum.yaml", directory);
const output = new URL("arbitrum-3.1.4-graft.yaml", directory);
const release = new URL("../src/utils/constants/Version.ts", directory);
const graft = { base: "QmQVpMTePMx1BLxv1KXdAdTAfx31RXJVasgD5YJiQdVx3A", block: 536309000 };

const manifest = YAML.parse(readFileSync(original, "utf8"));
assert.match(readFileSync(release, "utf8"), /versionEntity\.versionNumber = "3\.1\.4";/);
assert.ok(!manifest.graft && !manifest.features);
assert.ok(manifest.dataSources.every((source) => source.network === "arbitrum-one"));
const initializers = manifest.dataSources.filter((source) => source.name === "InitVersion");
assert.equal(initializers.length, 1);
const init = initializers[0];
assert.equal(init.source.startBlock, 261000000);
assert.equal(init.source.endBlock, init.source.startBlock);
assert.deepEqual(init.mapping.blockHandlers, [{ handler: "handleInitVersion", filter: { kind: "once" } }]);

manifest.features = ["grafting"];
manifest.graft = graft;
init.name = "Basin314Graft";
init.source.startBlock = init.source.endBlock = graft.block + 1;
init.mapping.file = "../src/handlers/Basin314Graft.ts";
init.mapping.blockHandlers[0].handler = "handleBasin314Graft";

const content = YAML.stringify(manifest);
assert.deepEqual(YAML.parse(content), manifest);
writeFileSync(output, content, { flag: "wx" });
console.log("Prepared optional Basin 3.1.4 graft", fileURLToPath(output));
