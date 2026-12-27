# Basin 3.1.4 on Arbitrum

The default `src/subgraphs/basin/manifests/arbitrum.yaml` is the full rebuild. For an isolated, temporary [graft](https://thegraph.com/docs/en/subgraphs/best-practices/grafting/) the same Graph Node must retain the 3.1.3 base `QmQVpMTePMx1BLxv1KXdAdTAfx31RXJVasgD5YJiQdVx3A` at block 536,309,000. If the base is unavailable, use the full rebuild.

The launch initializer only covers block 261,000,000. Uncommenting the graft in the default manifest alone would leave the inherited version unverified. The optional manifest replaces that initializer with a one-time check at 536,309,001, before the first new Well at 536,309,028. The handler requires the expected Arbitrum protocol and version and updates only the version number.

## Build without publishing

In a clean checkout, install the locked dependencies and generate a separate manifest. The generator refuses to overwrite an existing file.

```sh
npm ci
npm run codegen basin
node scripts/prepare-basin-314-graft.mjs
node_modules/.bin/graph build --output-dir src/subgraphs/basin/build/graft-314 src/subgraphs/basin/manifests/arbitrum-3.1.4-graft.yaml
```

## Verify before routing

Use a separately reviewed private candidate on the indexing provider. Confirm its deployment CID independently and check that it advances close to Arbitrum head. Compare the following query on the candidate and the public route.

```graphql
{
  _meta { deployment hasIndexingErrors block { number } }
  version(id: "subgraph") { chain subgraphName versionNumber }
  before: wells(first: 20, block: {number: 536309027}) { id reserves lpTokenSupply }
  first: wells(first: 20, block: {number: 536309028}) { id reserves lpTokenSupply }
  prior: wells(first: 20, block: {number: 536334478}) { id reserves lpTokenSupply }
  second: wells(first: 20, block: {number: 536334479}) { id reserves lpTokenSupply }
  wells(first: 20) {
    id boredWell pumps { id } wellFunction { id }
    upgradeHistory(where: {effectiveBlock_in: ["536309028","536334479"]}) {
      effectiveBlock boredWell
    }
  }
}
```

- Require no indexing or query errors and version `basin`, `arbitrum`, `3.1.4`. Compare reserves and LP supply of each of the six proxies at the same blocks across deployments. Investigate any missing snapshots or differences.
- Require exactly the six [canonical Well IDs](../src/core/constants/raw/BeanstalkArbConstants.ts), with the five new [bored Well addresses](../src/subgraphs/basin/tests/WellUpgrades.test.ts) appearing in the upgrade histories of WBTC, USDC and USDT. Check that no implementation appears as a separate Well.
- Verify exactly one Pump, `0x8F83F259a9F28F1e6253475b961D6aAA76CbC146`, on each of those three Wells. Verify Stable2 `0x9a87E68a7F761bFef20da3e4d8E16C6811E59976` on USDC and USDT.
- Confirm the public proxy reports the intended CID and the same historical checks after an approved switch and restart. Keep a rollback route until verification is complete.
