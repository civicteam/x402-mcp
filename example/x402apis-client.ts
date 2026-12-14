/**
 * Base Mainnet x402 MCP client example targeting https://x402apis.dev/mcp
 * (for agents with an x402-capable client or wallet).
 *
 * Tools (Base Mainnet eip155:8453, USDC):
 *   - verify_domain_trust  ($0.01)  { domain: "stripe.com" }
 *   - get_sec_filings      ($0.02)  { ticker: "AAPL" }
 *   - get_company_dossier  ($0.025) { domain: "stripe.com" }
 *
 * Usage:
 *   PRIVATE_KEY=0x... pnpm dlx tsx example/x402apis-client.ts verify_domain_trust
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { createWalletClient, http, publicActions } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { makePaymentAwareClientTransport } from "../src/index.js";

const MCP_URL = "https://x402apis.dev/mcp";
const TOOL_ARGS: Record<string, Record<string, string>> = {
  verify_domain_trust: { domain: "stripe.com" },
  get_sec_filings: { ticker: "AAPL" },
  get_company_dossier: { domain: "stripe.com" },
};

async function main() {
  const privateKey = process.env.PRIVATE_KEY as `0x${string}` | undefined;
  const toolName = process.argv[2] ?? "verify_domain_trust";
  if (!TOOL_ARGS[toolName]) throw new Error(`Unsupported tool: ${toolName}`);

  if (!privateKey) {
    const meta = await fetch("https://x402apis.dev/.well-known/mcp.json");
    console.log("Discovery status:", meta.status);
    console.log(await meta.text());
    return;
  }

  const account = privateKeyToAccount(privateKey);
  const wallet = createWalletClient({ account, chain: base, transport: http() }).extend(publicActions);
  const transport = makePaymentAwareClientTransport(MCP_URL, wallet);
  const client = new Client({ name: "civic-x402apis-example", version: "1.0.0" }, { capabilities: {} });

  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    console.log("Discovered tools:", tools.map((t) => t.name).join(", "));
    const result = await client.callTool({ name: toolName, arguments: TOOL_ARGS[toolName] });
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await client.close();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
