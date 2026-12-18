const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const file =
    process.env.ALLOCATION_FILE ||
    path.join(__dirname, "..", "allocation.json");
  const { allocations } = JSON.parse(fs.readFileSync(file, "utf8"));
  const recipients = allocations.map((a) => a.address);
  const amounts = allocations.map((a) =>
    hre.ethers.parseEther(String(a.tokens)),
  );

  const token = await hre.ethers.deployContract("PWEMemeAuto", [
    recipients,
    amounts,
  ]);
  await token.waitForDeployment();
  const address = await token.getAddress();
  console.log(`PWEMemeAuto deployed to ${address} on ${hre.network.name}`);
  console.log(
    `Verify: npx hardhat verify --network ${hre.network.name} --constructor-args scripts/args.js ${address}`,
  );
  fs.writeFileSync(
    path.join(__dirname, "args.js"),
    `module.exports = ${JSON.stringify([recipients, amounts.map(String)], null, 2)};\n`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
