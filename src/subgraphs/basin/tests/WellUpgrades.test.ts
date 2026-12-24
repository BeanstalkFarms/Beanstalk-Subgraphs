import { Address, BigInt, Bytes, ethereum } from "@graphprotocol/graph-ts";
import {
  afterEach,
  assert,
  beforeEach,
  clearStore,
  createMockedFunction,
  describe,
  test
} from "matchstick-as/assembly/index";
import * as BeanstalkArb from "../../../core/constants/raw/BeanstalkArbConstants";
import { isStable2WellFn } from "../../../core/constants/BeanstalkArb";
import { ONE_BD, ONE_BI, ZERO_BI } from "../../../core/utils/Decimals";
import { handleBoreWell } from "../src/handlers/AquiferTemplateHandler";
import { loadWell } from "../src/entities/Well";
import { getActualWell } from "../src/utils/UpgradeableMapping";
import { getTokenPrices } from "../src/utils/Well";
import { createBoreWellEvent } from "./helpers/Aquifer";
import { createContractCallMocks } from "./helpers/Functions";
import { initL2Version } from "./entity-mocking/MockVersion";

// The Wells that were bored in blocks 536309028 and 536334479, with their components
const WBTC_BORED = Address.fromString("0x30056953761b4885b28086BD389C50575B2a379f");
const USDC_BORED_1 = Address.fromString("0xF38B9bbCB05e808B960f7182dd2D1dd1f7B7B68a");
const USDC_BORED_2 = Address.fromString("0xda27465b1E56E34f86777005aB29a3d1A946f6E2");
const USDT_BORED_1 = Address.fromString("0xDCa965D091CC0838E27DfC35c6af1b373C0f8CEf");
const USDT_BORED_2 = Address.fromString("0xefea90E08455Bb4BcE3AE13eD1720fA56282f8D4");
const NEW_PUMP = Address.fromString("0x8F83F259a9F28F1e6253475b961D6aAA76CbC146");
const IMPLEMENTATION = Address.fromString("0xBA510995783111be5301d93CCfD5dE4e3B28e50B");
// abi.encode(6, 6), the decimals of the tokens
const STABLE2_DATA = Bytes.fromHexString(
  "0x00000000000000000000000000000000000000000000000000000000000000060000000000000000000000000000000000000000000000000000000000000006"
);

function bore(proxy: Address, boredWell: Address, token: Address, wellFunction: Address, data: Bytes): void {
  const tokens = [BeanstalkArb.BEAN_ERC20, token];
  createContractCallMocks(ONE_BD, proxy, tokens);
  const wellFunctionTuple = new ethereum.Tuple();
  wellFunctionTuple.push(ethereum.Value.fromAddress(wellFunction));
  wellFunctionTuple.push(ethereum.Value.fromBytes(data));
  const pumpTuple = new ethereum.Tuple();
  pumpTuple.push(ethereum.Value.fromAddress(NEW_PUMP));
  pumpTuple.push(ethereum.Value.fromBytes(Bytes.empty()));
  handleBoreWell(
    createBoreWellEvent(
      BeanstalkArb.AQUIFER,
      boredWell,
      tokens,
      wellFunctionTuple,
      [pumpTuple],
      IMPLEMENTATION,
      Bytes.empty()
    )
  );
}

describe("Well upgrades of December 2026", () => {
  beforeEach(() => {
    initL2Version();
  });

  afterEach(() => {
    clearStore();
  });

  test("Each new bored Well belongs to its proxy", () => {
    assert.addressEquals(getActualWell(WBTC_BORED), BeanstalkArb.BEAN_WBTC);
    assert.addressEquals(getActualWell(USDC_BORED_1), BeanstalkArb.BEAN_USDC);
    assert.addressEquals(getActualWell(USDC_BORED_2), BeanstalkArb.BEAN_USDC);
    assert.addressEquals(getActualWell(USDT_BORED_1), BeanstalkArb.BEAN_USDT);
    assert.addressEquals(getActualWell(USDT_BORED_2), BeanstalkArb.BEAN_USDT);
  });

  test("The upgrades update BEAN:USDC and add no Well", () => {
    bore(BeanstalkArb.BEAN_USDC, USDC_BORED_1, BeanstalkArb.USDC, BeanstalkArb.WELL_STABLE2_121, STABLE2_DATA);
    bore(BeanstalkArb.BEAN_USDC, USDC_BORED_2, BeanstalkArb.USDC, BeanstalkArb.WELL_STABLE2_DEC_2026, STABLE2_DATA);

    const id = BeanstalkArb.BEAN_USDC.toHexString();
    assert.entityCount("Well", 1);
    assert.fieldEquals("Well", id, "boredWell", USDC_BORED_2.toHexString());
    assert.fieldEquals("Well", id, "wellFunction", BeanstalkArb.WELL_STABLE2_DEC_2026.toHexString());
    assert.fieldEquals("Well", id, "pumps", "[" + NEW_PUMP.toHexString() + "]");
    assert.entityCount("WellUpgradeHistory", 2);
    assert.fieldEquals("WellUpgradeHistory", id + "-0", "boredWell", USDC_BORED_1.toHexString());
    assert.fieldEquals("WellUpgradeHistory", id + "-1", "boredWell", USDC_BORED_2.toHexString());
  });

  test("The rates of the new Stable2 need no conversion", () => {
    assert.assertTrue(isStable2WellFn(BeanstalkArb.WELL_STABLE2_DEC_2026));
    assert.assertTrue(isStable2WellFn(BeanstalkArb.WELL_STABLE2_121));
    assert.assertTrue(!isStable2WellFn(BeanstalkArb.WELL_CP2_121));

    bore(BeanstalkArb.BEAN_USDC, USDC_BORED_2, BeanstalkArb.USDC, BeanstalkArb.WELL_STABLE2_DEC_2026, STABLE2_DATA);

    // Reserves of the Well and the answers of the contract on December 24, 2026
    const reserves = [BigInt.fromString("98357731277"), BigInt.fromString("1972881604")];
    const rates = [BigInt.fromString("19118949"), BigInt.fromString("52305")];
    for (let i = 0; i < 2; i++) {
      createMockedFunction(
        BeanstalkArb.WELL_STABLE2_DEC_2026,
        "calcRate",
        "calcRate(uint256[],uint256,uint256,bytes):(uint256)"
      )
        .withArgs([
          ethereum.Value.fromUnsignedBigIntArray(reserves),
          ethereum.Value.fromUnsignedBigInt(i == 0 ? ZERO_BI : ONE_BI),
          ethereum.Value.fromUnsignedBigInt(i == 0 ? ONE_BI : ZERO_BI),
          ethereum.Value.fromBytes(STABLE2_DATA)
        ])
        .returns([ethereum.Value.fromUnsignedBigInt(rates[i])]);
    }
    const well = loadWell(BeanstalkArb.BEAN_USDC);
    well.reserves = reserves;
    const prices = getTokenPrices(well);
    assert.bigIntEquals(prices[0], rates[0]);
    assert.bigIntEquals(prices[1], rates[1]);
  });
});
