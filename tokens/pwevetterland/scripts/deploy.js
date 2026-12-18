const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const file = path.join(__dirname, "..", "allocation.json");
  if (!fs.existsSync(file))
    throw new Error(
      "allocation.json not found. Copy allocation.example.json and edit it.",
    );
  const { allocations } = JSON.parse(fs.readFileSync(file, "utf8"));

  const recipients = allocations.map((a) => hre.ethers.getAddress(a.address));
  const amounts = allocations.map((a) =>
    hre.ethers.parseUnits(String(a.amount), 18),
  );
  const total = amounts.reduce((s, x) => s + x, 0n);
  const expected = hre.ethers.parseUnits("6941000000", 18);
  if (total !== expected)
    throw new Error(
      `Allocations sum to ${hre.ethers.formatUnits(total, 18)}, expected 6941000000`,
    );

  const [deployer] = await hre.ethers.getSigners();
  console.log(
    `Deploying PWEVetterland to ${hre.network.name} from ${deployer.address}`,
  );
  const token = await hre.ethers.deployContract("PWEVetterland", [
    recipients,
    amounts,
  ]);
  await token.waitForDeployment();
  const address = await token.getAddress();
  console.log(`PWEVetterland deployed at ${address}`);

  fs.writeFileSync(
    path.join(__dirname, "args.js"),
    `module.exports = ${JSON.stringify([recipients, amounts.map(String)], null, 2)};\n`,
  );
  console.log(
    `Verify with: npx hardhat verify --network ${hre.network.name} --constructor-args scripts/args.js ${address}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
