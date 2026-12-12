// Where Auto finds its candidates. A source is { label, list(ctx) } and returns
// pools (or a promise of them), best first. ctx = { pools, chain, isSim }:
// the coins in the screener list, the chain key and whether the simulator runs.
// Every candidate still runs the full Hummingbird Hover check before any
// practice buy, whatever source picked it.
export const SCAN_SOURCES = {};

export function registerScanSource(key, label, list) {
  SCAN_SOURCES[key] = { label, list };
}
