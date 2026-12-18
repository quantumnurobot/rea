// Practice launch on a private, throwaway copy of a blockchain (the local
// Hardhat network). Uses simulated wallets and fake ETH: nothing real moves.
//
//   npx hardhat run scripts/practice.js
//
// Optional: set PRACTICE_POOL_ETH (default 5) to try a different pool size.
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const { ethers, network } = hre;

const DEAD = "0x000000000000000000000000000000000000dEaD";
const DAY = 24 * 60 * 60;
const fmt = (v, d = 18) =>
  Number(ethers.formatUnits(v, d)).toLocaleString("en-US", {
    maximumFractionDigits: 6,
  });

function walletName(label) {
  const l = label.toLowerCase();
  if (l.includes("liquidity")) return "Pool wallet";
  if (l.includes("community")) return "Community wallet";
  if (l.includes("team")) return "Team wallet";
  if (l.includes("marketing")) return "Marketing wallet";
  if (l.includes("reserve")) return "Reserve wallet";
  return label;
}

async function main() {
  if (network.name !== "hardhat")
    throw new Error(
      "practice.js only runs on the local practice network. Run it without --network.",
    );

  const root = path.join(__dirname, "..");
  const contractName = fs
    .readdirSync(path.join(root, "contracts"))
    .find((f) => f.endsWith(".sol"))
    .replace(".sol", "");
  const { allocations } = JSON.parse(
    fs.readFileSync(path.join(root, "allocation.example.json"), "utf8"),
  );
  const poolEth = ethers.parseEther(process.env.PRACTICE_POOL_ETH || "5");

  const signers = await ethers.getSigners();
  const deployer = signers[0];
  const wallets = allocations.map((a, i) => ({
    ...a,
    name: walletName(a.label),
    signer: signers[i + 1],
  }));
  const buyerA = signers[wallets.length + 1];
  const buyerB = signers[wallets.length + 2];
  const byName = (n) => wallets.find((w) => w.name === n);

  console.log(
    `\n=== Practice launch: ${contractName} (simulated wallets, fake ETH) ===\n`,
  );
  console.log("Step 1. Simulated wallets");
  const rows = [
    ["Deploy wallet", deployer.address],
    ...wallets.map((w) => [w.name, w.signer.address]),
    ["Buyer A", buyerA.address],
    ["Buyer B", buyerB.address],
  ];
  for (const [n, a] of rows) console.log(`  ${n.padEnd(18)} ${a}`);
  fs.writeFileSync(
    path.join(root, "practice-wallets.json"),
    JSON.stringify(
      {
        _comment:
          "PRACTICE ONLY. Hardhat's public test accounts; their keys are published, so never send real funds to them.",
        wallets: Object.fromEntries(rows),
      },
      null,
      2,
    ) + "\n",
  );

  console.log("\nStep 2. Deploy with the split from allocation.example.json");
  const recipients = wallets.map((w) => w.signer.address);
  const amounts = wallets.map((w) =>
    ethers.parseUnits(String(w.amount ?? w.tokens), 18),
  );
  const token = await ethers.deployContract(
    contractName,
    [recipients, amounts],
    deployer,
  );
  await token.waitForDeployment();
  const supply = await token.totalSupply();
  console.log(
    `  ${await token.name()} (${await token.symbol()}) at ${await token.getAddress()}`,
  );
  console.log(`  Total supply: ${fmt(supply)}`);
  for (const w of wallets)
    console.log(
      `  ${w.name.padEnd(18)} ${fmt(await token.balanceOf(w.signer.address)).padStart(18)}  (${w.label})`,
    );
  console.log(
    `  Deploy wallet holds ${fmt(await token.balanceOf(deployer.address))} tokens (it only pays gas).`,
  );

  console.log(
    `\nStep 3. Pool wallet adds liquidity: its tokens + ${fmt(poolEth)} ETH`,
  );
  const pw = byName("Pool wallet").signer;
  const pool = await ethers.deployContract(
    "PracticePool",
    [await token.getAddress()],
    deployer,
  );
  const poolTokens = await token.balanceOf(pw.address);
  await token.connect(pw).approve(await pool.getAddress(), poolTokens);
  await pool.connect(pw).addLiquidity(poolTokens, { value: poolEth });
  const price =
    Number(ethers.formatEther(poolEth)) /
    Number(ethers.formatUnits(poolTokens, 18));
  console.log(`  Starting price: ${price.toExponential(4)} ETH per token`);
  console.log(
    `  Fully diluted value at start: ${(price * Number(ethers.formatUnits(supply, 18))).toFixed(2)} ETH`,
  );

  console.log(
    "\nStep 4. Burn the LP tokens so the liquidity can never be pulled",
  );
  const lp = await pool.balanceOf(pw.address);
  await pool.connect(pw).transfer(DEAD, lp);
  console.log(`  ${fmt(lp)} LP tokens sent to ${DEAD}`);
  let blocked = false;
  try {
    await pool.connect(pw).removeLiquidity(lp);
  } catch {
    blocked = true;
  }
  console.log(
    `  Pool wallet tries to remove liquidity: ${blocked ? "refused (good)" : "ALLOWED (bad)"}`,
  );

  console.log(
    "\nStep 5. Team tokens go into vesting: 90-day cliff, unlock over 12 months",
  );
  const tw = byName("Team wallet").signer;
  const now = (await ethers.provider.getBlock("latest")).timestamp;
  const vest = await ethers.deployContract(
    "PracticeVesting",
    [tw.address, now, 365 * DAY, 90 * DAY],
    deployer,
  );
  const teamAmt = await token.balanceOf(tw.address);
  await token.connect(tw).transfer(await vest.getAddress(), teamAmt);
  const releasable = () => vest["releasable(address)"](token.getAddress());
  console.log(
    `  Locked: ${fmt(teamAmt)}. Can claim today: ${fmt(await releasable())}`,
  );
  for (const d of [89, 1, 90, 185]) {
    await network.provider.send("evm_increaseTime", [d * DAY]);
    await network.provider.send("evm_mine");
    const t = (await ethers.provider.getBlock("latest")).timestamp;
    console.log(
      `  Day ${Math.round((t - now) / DAY)}: can claim ${fmt(await releasable())}`,
    );
  }

  console.log("\nStep 6. Practice trades");
  const buy = async (s, n, eth) => {
    const before = await token.balanceOf(s.address);
    await pool.connect(s).buy({ value: ethers.parseEther(eth) });
    console.log(
      `  ${n} buys with ${eth} ETH -> ${fmt((await token.balanceOf(s.address)) - before)} tokens`,
    );
  };
  await buy(buyerA, "Buyer A", "0.5");
  await buy(buyerB, "Buyer B", "1");
  const half = (await token.balanceOf(buyerA.address)) / 2n;
  await token.connect(buyerA).approve(await pool.getAddress(), half);
  const ethBack = await pool.quoteSell(half);
  await pool.connect(buyerA).sell(half);
  console.log(`  Buyer A sells half -> ${fmt(ethBack)} ETH`);
  console.log(
    `  Pool now holds ${fmt(await pool.reserveEth())} ETH and ${fmt(await pool.reserveToken())} tokens`,
  );

  console.log(
    "\nPractice run finished. Nothing here touched a real network.\n",
  );
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
