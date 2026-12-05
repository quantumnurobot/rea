// PWE Memecoin Auto Trading — defaults. Paper trading only.

export const BRAND = {
  product: "PWE Memecoin Auto Trading",
  house: "Pak Won E",
  tagline: "Pulse · Meme Scout · JEV · Trade ERP — paper desk",
};

export const DEFAULTS = {
  seed: 42,
  solUsd: 150, // sim only; live mode reads prices in USD directly
  paper: {
    startSol: 10,
    feePct: 1.0, // percent of trade value
    priorityFeeSol: 0.001,
  },
  presets: [
    { name: "P1", amountSol: 0.1, slippagePct: 15 },
    { name: "P2", amountSol: 0.25, slippagePct: 20 },
    { name: "P3", amountSol: 0.5, slippagePct: 25 },
  ],
  auto: {
    enabled: true,
    tradeSol: 0.25,
    slippagePct: 20,
    maxOpen: 5,
    maxGrade: "MED", // highest Meme Scout grade auto-trading may buy
    dailyLossSol: 2,
    optimizeEvery: 20, // closes between Optimizer runs
    minSampleArm: 5,
    minSampleBlock: 10,
  },
  erp: {
    checkpoints: [15, 30, 60, 120, 180, 300], // seconds since entry
    earlyCut: { fromSec: 30, toSec: 60, pnlPct: -8 },
    erpStop: { afterSec: 60, pnlPct: -12 },
    peakExit: { pnlPct: 40, maxHoldSec: 330 },
    trail: { armPct: 20, givebackFrac: 0.5 },
    hardStopPct: -25,
  },
  pulse: {
    finalStretchFrom: 70, // bonding-curve %
    newMaxAgeSec: 600,
    migratedMaxAgeSec: 1800,
    rowsPerColumn: 12,
  },
};

export const GRADES = ["LOW", "MED", "HIGH", "EXTREME"];
export const gradeRank = (g) => GRADES.indexOf(g);
