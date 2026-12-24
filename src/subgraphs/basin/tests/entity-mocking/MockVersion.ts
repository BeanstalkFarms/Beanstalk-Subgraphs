import { BASIN_BLOCK } from "../../../../core/constants/raw/BeanstalkEthConstants";
import { BASIN_BLOCK as BASIN_BLOCK_ARB } from "../../../../core/constants/raw/BeanstalkArbConstants";
import { mockBlock } from "../../../../core/tests/event-mocking/Block";
import { handleInitVersion } from "../../src/utils/constants/Version";

export function initL1Version(): void {
  handleInitVersion(mockBlock(BASIN_BLOCK));
}

export function initL2Version(): void {
  handleInitVersion(mockBlock(BASIN_BLOCK_ARB));
}
