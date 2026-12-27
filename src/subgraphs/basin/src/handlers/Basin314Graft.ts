import { BigInt, ethereum } from "@graphprotocol/graph-ts";
import { BEANSTALK } from "../../../../core/constants/raw/BeanstalkArbConstants";
import { Version } from "../../generated/schema";

// Only in the optional Arbitrum graft. The launch initializer is outside its indexing range.
export function handleBasin314Graft(block: ethereum.Block): void {
  assert(block.number == BigInt.fromI32(536309001), "Unexpected Basin graft block");
  const version = Version.load("subgraph");
  if (version === null) throw new Error("Missing inherited Basin version");
  assert(version.subgraphName == "basin" && version.chain == "arbitrum", "Wrong Basin graft source");
  assert(version.protocolAddress == BEANSTALK, "Wrong protocol");
  assert(version.versionNumber == "3.1.3", "Expected Basin 3.1.3");
  version.versionNumber = "3.1.4";
  version.save();
}
