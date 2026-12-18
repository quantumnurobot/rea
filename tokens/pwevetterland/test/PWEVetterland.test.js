const { expect } = require("chai");
const { ethers } = require("hardhat");

const TOTAL = ethers.parseUnits("6941000000", 18);

describe("PWEVetterland", function () {
  let a, b, c;
  beforeEach(async () => {
    [a, b, c] = await ethers.getSigners();
  });

  it("has the right name, symbol, decimals and supply", async () => {
    const t = await ethers.deployContract("PWEVetterland", [
      [a.address],
      [TOTAL],
    ]);
    expect(await t.name()).to.equal("PWEVetterland");
    expect(await t.symbol()).to.equal("PWEVETTERLAND");
    expect(await t.decimals()).to.equal(18n);
    expect(await t.totalSupply()).to.equal(TOTAL);
    expect(await t.TOTAL_SUPPLY()).to.equal(TOTAL);
    expect(await t.balanceOf(a.address)).to.equal(TOTAL);
  });

  it("splits the supply across several recipients", async () => {
    const x = TOTAL / 4n;
    const t = await ethers.deployContract("PWEVetterland", [
      [a.address, b.address],
      [x, TOTAL - x],
    ]);
    expect(await t.balanceOf(a.address)).to.equal(x);
    expect(await t.balanceOf(b.address)).to.equal(TOTAL - x);
  });

  it("rejects mismatched or empty arrays", async () => {
    const F = await ethers.getContractFactory("PWEVetterland");
    await expect(
      F.deploy([a.address, b.address], [TOTAL]),
    ).to.be.revertedWithCustomError(F, "LengthMismatch");
    await expect(F.deploy([], [])).to.be.revertedWithCustomError(
      F,
      "LengthMismatch",
    );
  });

  it("rejects the zero address", async () => {
    const F = await ethers.getContractFactory("PWEVetterland");
    await expect(
      F.deploy([ethers.ZeroAddress], [TOTAL]),
    ).to.be.revertedWithCustomError(F, "ZeroAddress");
  });

  it("rejects allocations that do not sum to the total", async () => {
    const F = await ethers.getContractFactory("PWEVetterland");
    await expect(F.deploy([a.address], [TOTAL - 1n]))
      .to.be.revertedWithCustomError(F, "AllocationTotalMismatch")
      .withArgs(TOTAL, TOTAL - 1n);
  });

  it("transfers and burns, and has no mint function", async () => {
    const t = await ethers.deployContract("PWEVetterland", [
      [a.address],
      [TOTAL],
    ]);
    await t.transfer(b.address, 100n);
    expect(await t.balanceOf(b.address)).to.equal(100n);
    await t.connect(b).burn(40n);
    expect(await t.totalSupply()).to.equal(TOTAL - 40n);
    expect(t.mint).to.equal(undefined);
    expect(t.owner).to.equal(undefined);
  });

  it("supports EIP-2612 permit", async () => {
    const t = await ethers.deployContract("PWEVetterland", [
      [a.address],
      [TOTAL],
    ]);
    const { chainId } = await ethers.provider.getNetwork();
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);
    const value = 500n;
    const sig = await a.signTypedData(
      {
        name: "PWEVetterland",
        version: "1",
        chainId,
        verifyingContract: await t.getAddress(),
      },
      {
        Permit: [
          { name: "owner", type: "address" },
          { name: "spender", type: "address" },
          { name: "value", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" },
        ],
      },
      { owner: a.address, spender: c.address, value, nonce: 0n, deadline },
    );
    const { v, r, s } = ethers.Signature.from(sig);
    await t.permit(a.address, c.address, value, deadline, v, r, s);
    expect(await t.allowance(a.address, c.address)).to.equal(value);
  });
});
