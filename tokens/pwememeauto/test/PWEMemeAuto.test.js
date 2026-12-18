const { expect } = require("chai");
const { ethers } = require("hardhat");

const SUPPLY = ethers.parseEther("1000000000");

describe("PWEMemeAuto", function () {
  async function deploy(split = [SUPPLY / 2n, SUPPLY / 2n]) {
    const [a, b, c] = await ethers.getSigners();
    const token = await ethers.deployContract("PWEMEMEAUTO", [
      [a.address, b.address],
      split,
    ]);
    return { token, a, b, c };
  }

  it("has the right name, symbol, decimals and fixed supply", async function () {
    const { token } = await deploy();
    expect(await token.name()).to.equal("PWEMemeAuto");
    expect(await token.symbol()).to.equal("PWEMEMEAUTO");
    expect(await token.decimals()).to.equal(18);
    expect(await token.totalSupply()).to.equal(SUPPLY);
    expect(await token.TOTAL_SUPPLY()).to.equal(SUPPLY);
  });

  it("mints the allocation to each recipient", async function () {
    const { token, a, b } = await deploy([SUPPLY - 1n, 1n]);
    expect(await token.balanceOf(a.address)).to.equal(SUPPLY - 1n);
    expect(await token.balanceOf(b.address)).to.equal(1n);
  });

  it("rejects allocations that do not add up to the total supply", async function () {
    const [a] = await ethers.getSigners();
    const f = await ethers.getContractFactory("PWEMEMEAUTO");
    await expect(
      f.deploy([a.address], [SUPPLY - 1n]),
    ).to.be.revertedWithCustomError(f, "AllocationTotalMismatch");
  });

  it("rejects mismatched arrays and the zero address", async function () {
    const [a] = await ethers.getSigners();
    const f = await ethers.getContractFactory("PWEMEMEAUTO");
    await expect(f.deploy([a.address], [])).to.be.revertedWithCustomError(
      f,
      "LengthMismatch",
    );
    await expect(
      f.deploy([ethers.ZeroAddress], [SUPPLY]),
    ).to.be.revertedWithCustomError(f, "ZeroAddress");
  });

  it("transfers and burns, and burning lowers total supply", async function () {
    const { token, a, c } = await deploy();
    await token.transfer(c.address, 100n);
    expect(await token.balanceOf(c.address)).to.equal(100n);
    await token.connect(c).burn(40n);
    expect(await token.totalSupply()).to.equal(SUPPLY - 40n);
    await expect(token.connect(c).burn(61n)).to.be.reverted;
    expect(a.address).to.be.properAddress;
  });

  it("has no owner and no mint function", async function () {
    const { token } = await deploy();
    expect(token.interface.getFunction("owner", [])).to.equal(null);
    expect(token.interface.getFunction("mint", [])).to.equal(null);
  });

  it("supports EIP-2612 permit", async function () {
    const { token, a, c } = await deploy();
    const deadline = ethers.MaxUint256;
    const net = await ethers.provider.getNetwork();
    const sig = ethers.Signature.from(
      await a.signTypedData(
        {
          name: "PWEMemeAuto",
          version: "1",
          chainId: net.chainId,
          verifyingContract: await token.getAddress(),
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
        {
          owner: a.address,
          spender: c.address,
          value: 500n,
          nonce: 0n,
          deadline,
        },
      ),
    );
    await token.permit(
      a.address,
      c.address,
      500n,
      deadline,
      sig.v,
      sig.r,
      sig.s,
    );
    expect(await token.allowance(a.address, c.address)).to.equal(500n);
  });
});

describe("PWEMemeAuto separation from trading", function () {
  it("exposes no profit, dividend, reward or claim functions", async function () {
    const f = await ethers.getContractFactory("PWEMEMEAUTO");
    const names = f.interface.fragments
      .filter((x) => x.type === "function")
      .map((x) => x.name.toLowerCase());
    for (const banned of [
      "claim",
      "reward",
      "dividend",
      "distribute",
      "withdraw",
      "deposit",
      "stake",
      "profit",
    ]) {
      expect(names.some((n) => n.includes(banned))).to.equal(false, banned);
    }
  });
});
