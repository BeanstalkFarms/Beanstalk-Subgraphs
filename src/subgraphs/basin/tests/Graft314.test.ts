import { BigInt } from "@graphprotocol/graph-ts";
import { afterEach, assert, clearStore, test } from "matchstick-as/assembly/index";
import { mockBlock } from "../../../core/tests/event-mocking/Block";
import { Version } from "../generated/schema";
import { handleBasin314Graft } from "../src/handlers/Basin314Graft";
import { initL1Version, initL2Version } from "./entity-mocking/MockVersion";

afterEach(() => clearStore());

function initializePriorVersion(): void {
  initL2Version();
  let prior = Version.load("subgraph")!;
  prior.versionNumber = "3.1.3";
  prior.save();
}

test("updates the inherited Arbitrum version after the graft", () => {
  initializePriorVersion();
  const oldAddress = Version.load("subgraph")!.protocolAddress;
  handleBasin314Graft(mockBlock(BigInt.fromI32(536309001)));
  assert.entityCount("Version", 1);
  assert.fieldEquals("Version", "subgraph", "versionNumber", "3.1.4");
  assert.fieldEquals("Version", "subgraph", "chain", "arbitrum");
  assert.fieldEquals("Version", "subgraph", "subgraphName", "basin");
  assert.bytesEquals(Version.load("subgraph")!.protocolAddress, oldAddress);
});

test(
  "rejects an empty store",
  () => {
    handleBasin314Graft(mockBlock(BigInt.fromI32(536309001)));
  },
  true
);

test(
  "rejects a different source version",
  () => {
    initL2Version();
    handleBasin314Graft(mockBlock(BigInt.fromI32(536309001)));
  },
  true
);

test(
  "rejects a different network",
  () => {
    initL1Version();
    let prior = Version.load("subgraph")!;
    prior.versionNumber = "3.1.3";
    prior.save();
    handleBasin314Graft(mockBlock(BigInt.fromI32(536309001)));
  },
  true
);

test(
  "rejects a start after the first upgrade",
  () => {
    initializePriorVersion();
    handleBasin314Graft(mockBlock(BigInt.fromI32(536309029)));
  },
  true
);
