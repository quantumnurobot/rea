// viem clients for Base. WebSocket when RPC_WSS is set (fastest), HTTP polling otherwise.
import {
  createPublicClient,
  createWalletClient,
  fallback,
  http,
  webSocket,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";

export function makeClients(cfg) {
  const transports = [];
  if (cfg.rpcWs) transports.push(webSocket(cfg.rpcWs, { reconnect: true }));
  transports.push(http(cfg.rpcHttp, { batch: true }));
  const transport =
    transports.length > 1 ? fallback(transports) : transports[0];
  const publicClient = createPublicClient({
    chain: base,
    transport,
    pollingInterval: 400,
  });
  let walletClient = null;
  let account = null;
  if (cfg.privateKey) {
    const pk = cfg.privateKey.startsWith("0x")
      ? cfg.privateKey
      : `0x${cfg.privateKey}`;
    account = privateKeyToAccount(pk);
    walletClient = createWalletClient({
      account,
      chain: base,
      transport: http(cfg.rpcHttp),
    });
  }
  return { publicClient, walletClient, account };
}
