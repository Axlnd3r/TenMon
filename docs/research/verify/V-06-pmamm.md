# V-06 — pm-AMM SDK on devnet, end to end

Date checked: 2026-12-07 (UTC). Runtime: Node v24.23.0. Workspace: `/tmp/v06`.

## Answer and evidence

The pinned SDK surface and both tested Node import forms are confirmed. The required on-chain market and payout measurements are **UNVERIFIED**: the burner named by the card has 0 mUSDC, and the official faucet rejected the request with a 12-hour daily-cap response before any market transaction was sent. The faucet was not retried from another wallet.

### 1. Imports, versions, and units

`require("@pm-amm/sdk")`, `require("@pm-amm/sdk/math")`, and ESM named imports from both package paths all worked under Node 24 with both tested `@solana/web3.js` versions.

Observed package sets:

- `/tmp/v06`: `@pm-amm/sdk@0.2.0`, `@solana/web3.js@1.98.4`, `@anchor-lang/core@1.0.1`, `@solana/spl-token@0.4.14`.
- `/tmp/v06-web3-199`: same SDK and peers, `@solana/web3.js@1.99.0`.

Raw probes: `ESM named imports ok function function`; `CJS require ok function function` in both folders. `npm ls --depth=0` returned exit 0 for both. The npm install reported audit advisories (9 for the 1.98.4 tree; 10 for the 1.99.0 tree); no audit remediation was run.

Installed `node_modules/@pm-amm/sdk/dist/index.d.ts` (`@pm-amm/sdk@0.2.0`, lines 311–321) says:

```ts
interface CreateMarketInput {
    /** Market question / name (1–64 bytes UTF-8). */
    name: string;
    /** Market lifetime in seconds (used to compute `end_ts = now + durationSecs`). */
    durationSecs: number;
    /** YES seed price in bps [100, 9900]; omit / 0 = legacy 50/50. */
    initialPriceBps?: number;
    /** Optional first liquidity deposit (collateral, human units) bundled in the same tx. */
    depositUsdc?: number;
```

This matches the installed SDK `llms.txt` and `https://predict-pm-amm.dev/llms.txt` (read 2026-12-07): `client.send.createMarket(input: CreateMarketInput)` and fields `name`, `durationSecs`, `initialPriceBps?`, `depositUsdc?`. It conflicts with the stale `endTs` form in `https://github.com/sparkfun-labs/pm-amm/blob/main/doc/api-reference.md` (read 2026-12-07). The installed `.d.ts` is the package evidence used here.

The same `llms.txt` says `send.*` amounts are human units except `send.swap(amountInMicro, minOutputMicro)` and `send.redeemPair(amountMicro)`, which use raw 6-decimal units; swap directions are lowercase, e.g. `"usdcToYes"`. `https://predict-pm-amm.dev/hackathon.md` (read 2026-12-07) states minimum market duration 300 seconds and its canonical quickstart uses `durationSecs`, `initialPriceBps`, and human-unit `depositUsdc`.

### 2. Market creation

**UNVERIFIED:** No market was created. There is no transaction signature, market ID/PDA, YES/NO mint, authority, `endTs`, rent, or reference-app page URL to report. The only completed request was the failed faucet request described below.

The prepared spike calls `createMarket` with a 48-byte question, 300 seconds, 5000 bps, and 20 human mUSDC. These are script inputs, not observed chain results.

### 3. Market state fields and accessor

The installed `dist/index.d.ts` (`MarketAccount`, lines 115–143) exposes: `authority`, `marketId`, `collateralMint`, `yesMint`, `noMint`, `vault`, `startTs`, `endTs`, `lZero`, `reserveYes`, `reserveNo`, `lastAccrualTs`, `cumYesPerShare`, `cumNoPerShare`, `totalYesDistributed`, `totalNoDistributed`, `totalLpShares`, `resolved`, `winningSide`, `bump`, `name`, `initialPriceBps`, `group`, `unclaimedExcessYes`, `unclaimedExcessNo`.

The vendor helper `https://predict-pm-amm.dev/helpers/pm-amm-helpers.ts` (retrieved 2026-12-07) declares:

```ts
export function marketState(m: MarketAccount, now = nowSecs()): MarketState
```

and returns `{ x, y, lEff, price, secondsLeft, expired, resolved, winner }`. Its comments define `x`/`y` as time-rescaled YES/NO reserves in raw 6-dp units; `price` is YES probability in `[0,1]`; `winner` is `"yes"`, `"no"`, or `null`. The spike separately reads the market vault token balance. **UNVERIFIED:** No accessor output, reserve, liquidity, price, or vault balance was observed because no market exists from this run.

### 4. Payout bound

**UNVERIFIED:** No 5, 20, or 60 mUSDC swap was sent; no fresh quote, output, price movement, post-trade reserves, resolution, buyer payout, or LP payout was measured. This run cannot conclude whether extraction is bounded by the deposit or by how much. `spike.cjs` below has the intended quote/min-output and balance measurement flow, but was not executed past funding.

### 5. Errors and fixes

The first spike run ended before market creation with this raw error:

```text
Error: faucet 429: The faucet hit its daily cap — try again in 12 h
    at ensureFunds (/tmp/v06/spike.cjs:100:24)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async main (/tmp/v06/spike.cjs:134:3)
```

A read-only balance query of the card's public burner returned `{"pubkey":"5Tk7tgyW8TgmR3jZtCkwtGNeh7HFCpsw6NpfDbueXQUC","sol":0.4,"usdc":0}`. No retry from another wallet was made. No ATA, slippage (`6007`), compute-budget, or unit errors were observed because no market transaction was reached. The faucet-cap blocker remains unresolved.

### 6. Resolve timing

**UNVERIFIED:** No market was created or resolved, so seconds from `endTs` until `resolveMarket` acceptance cannot be measured.

## Commands and outcomes

- `node --version` — exit 0, `v24.23.0`.
- `npm install --save-exact @pm-amm/sdk@0.2.0 @solana/web3.js@1.98.4 @anchor-lang/core@1.0.1 @solana/spl-token@0.4.14` — exit 0 in `/tmp/v06`.
- Same package install with `@solana/web3.js@1.99.0` — exit 0 in `/tmp/v06-web3-199`.
- CJS and ESM import probes for the root and `/math` subpath — exit 0 on both peer sets.
- `node --check spike.cjs` — exit 0.
- `node spike.cjs` — exit 1 at the faucet cap, before `createMarket`; no market or swap transactions were sent.
- Read-only burner balance query — exit 0, 0.4 SOL and 0 mUSDC.

## Appendix: prepared `spike.cjs`

This script loads the specified creator key from `~/tenmon/.burners/v06-devnet.json`, generates a separate in-memory devnet-only buyer, and hardcodes only the devnet RPC and devnet mUSDC mint. It produced no market data because funding failed before creation.

```js
// V-06 devnet-only spike. Sources checked 2026-12-07:
// https://predict-pm-amm.dev/llms.txt
// https://predict-pm-amm.dev/hackathon.md
// https://predict-pm-amm.dev/helpers/pm-amm-helpers.ts
// Uses only the devnet RPC and devnet mUSDC mint. Never point this at mainnet.
const fs = require("node:fs");
const { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { getAssociatedTokenAddressSync } = require("@solana/spl-token");
const { PmAmmClient } = require("@pm-amm/sdk");
const { capitalPhi, i80f48ToNumber, phi } = require("@pm-amm/sdk/math");

const RPC = "https://api.devnet.solana.com";
const APP = "https://pm-amm-devnet.vercel.app";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const WALLET_FILE = process.env.WALLET || `${process.env.HOME}/tenmon/.burners/v06-devnet.json`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const txUrl = (sig) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
const raw = (n) => Number(n) / 1_000_000;
const json = (label, value) => console.log(`${label} ${JSON.stringify(value)}`);

// Verbatim JS adaptation of the vendor helper's marketState/quoteSwap/minOutput.
// https://predict-pm-amm.dev/helpers/pm-amm-helpers.ts (read 2026-12-07)
const FEE_BPS = 200;
const Z_CLAMP = 5.9;
function marketState(m, now = Math.floor(Date.now() / 1000)) {
  const endTs = m.endTs.toNumber();
  const lZero = i80f48ToNumber(m.lZero);
  const secondsLeft = Math.max(endTs - now, 0);
  const lEff = lZero * Math.sqrt(Math.max(endTs - now, 1));
  const lLast = lZero * Math.sqrt(Math.max(endTs - m.lastAccrualTs.toNumber(), 1));
  const scale = lLast > 0 ? lEff / lLast : 0;
  const x = i80f48ToNumber(m.reserveYes) * scale;
  const y = i80f48ToNumber(m.reserveNo) * scale;
  const winner = m.winningSide === 1 ? "yes" : m.winningSide === 2 ? "no" : null;
  const price = winner ? (winner === "yes" ? 1 : 0) : lEff > 0 ? capitalPhi((y - x) / lEff) : 0.5;
  return { x, y, lEff, price, secondsLeft, expired: secondsLeft === 0, resolved: m.resolved, winner };
}
const base = (u) => u * capitalPhi(u) + phi(u);
function solveU(f, target, increasing) {
  let lo = -40;
  let hi = 40;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const v = f(mid);
    if (increasing ? v < target : v > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
const xFromY = (y, L) => y - L * solveU(base, y / L, true);
const yFromX = (x, L) => {
  const u = solveU((v) => base(v) - v, x / L, false);
  return x + u * L;
};
function curveOut(s, dir, dIn) {
  const { x, y, lEff: L } = s;
  const clampZ = (z) => Math.max(-Z_CLAMP, Math.min(Z_CLAMP, z));
  switch (dir) {
    case "usdcToYes": return dIn + (x - xFromY(y + dIn, L));
    case "usdcToNo": return dIn + (y - yFromX(x + dIn, L));
    case "yesToUsdc": return y - L * base(clampZ((y - x - dIn) / L));
    case "noToUsdc": { const z = clampZ((y - x + dIn) / L); return x - L * (base(z) - z); }
    case "yesToNo": return y - yFromX(x + dIn, L);
    case "noToYes": return x - xFromY(y + dIn, L);
    default: throw new Error(`unsupported swap direction ${dir}`);
  }
}
function quoteSwap(m, direction, amountIn, now = Math.floor(Date.now() / 1000)) {
  const s = marketState(m, now);
  if (s.resolved || s.expired) throw new Error("market is resolved or expired: no swaps");
  const usdcIn = direction === "usdcToYes" || direction === "usdcToNo";
  const usdcOut = direction === "yesToUsdc" || direction === "noToUsdc";
  const feeIn = usdcIn ? Math.floor((amountIn * FEE_BPS) / 10_000) : 0;
  const gross = Math.max(Math.floor(curveOut(s, direction, amountIn - feeIn)), 0);
  const feeOut = usdcOut ? Math.floor((gross * FEE_BPS) / 10_000) : 0;
  const out = gross - feeOut;
  return { out, fee: feeIn + feeOut, avgPrice: amountIn > 0 ? out / amountIn : 0 };
}
function minOutput(q, slippageBps = 100) {
  return Math.floor((q.out * (10_000 - slippageBps)) / 10_000);
}

function loadCreator() {
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
}
async function tokenAmount(conn, mint, owner) {
  const ata = getAssociatedTokenAddressSync(mint, owner);
  try { return BigInt((await conn.getTokenAccountBalance(ata, "confirmed")).value.amount); }
  catch { return 0n; }
}
async function ensureFunds(conn, owner, minUsdc) {
  if (raw(await tokenAmount(conn, USDC_MINT, owner)) < minUsdc) {
    const res = await fetch(`${APP}/api/faucet`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet: owner.toBase58() }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`faucet ${res.status}: ${body.error}`);
    await conn.confirmTransaction(body.signature, "confirmed");
    json("faucet", { signature: body.signature, amount: body.amount, sol: body.sol, wallet: owner.toBase58() });
  }
  if (await conn.getBalance(owner, "confirmed") < 50_000_000) {
    const sig = await conn.requestAirdrop(owner, LAMPORTS_PER_SOL);
    await conn.confirmTransaction(sig, "confirmed");
    json("airdrop", { signature: sig, wallet: owner.toBase58() });
  }
}
async function usdc(conn, owner) { return raw(await tokenAmount(conn, USDC_MINT, owner)); }
async function sol(conn, owner) { return (await conn.getBalance(owner, "confirmed")) / LAMPORTS_PER_SOL; }
async function txDetails(conn, signature) {
  for (let i = 0; i < 10; i++) {
    const tx = await conn.getTransaction(signature, { commitment: "confirmed", maxSupportedTransactionVersion: 0 });
    if (tx) return tx;
    await sleep(1500);
  }
  return null;
}
async function vaultUsdc(conn, client, market) {
  return raw(await tokenAmount(conn, USDC_MINT, client.marketVault(market)));
}
async function stateOutput(client, market, conn) {
  const m = await client.fetchMarket(market);
  const s = marketState(m);
  const vault = await vaultUsdc(conn, client, market);
  return { helper: s, vaultUsdc: vault, rawReserveYes: m.reserveYes.toString(), rawReserveNo: m.reserveNo.toString() };
}
async function main() {
  const conn = new Connection(RPC, "confirmed");
  const creator = loadCreator();
  // Separate in-memory devnet-only trader so creator LP accounting stays distinct.
  const buyer = Keypair.generate();
  await ensureFunds(conn, creator.publicKey, 100);
  await ensureFunds(conn, buyer.publicKey, 100);
  const provider = new AnchorProvider(conn, new Wallet(creator), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);
  const buyerProvider = new AnchorProvider(conn, new Wallet(buyer), { commitment: "confirmed" });
  const buyerClient = PmAmmClient.fromProvider(buyerProvider, PROGRAM_ID, USDC_MINT);
  json("accounts", { creator: creator.publicKey.toBase58(), buyer: buyer.publicKey.toBase58(), creatorUsdcBefore: await usdc(conn, creator.publicKey), buyerUsdcBefore: await usdc(conn, buyer.publicKey), creatorSolBefore: await sol(conn, creator.publicKey) });

  const creatorUsdcBefore = await usdc(conn, creator.publicKey);
  const creatorSolBefore = await conn.getBalance(creator.publicKey, "confirmed");
  const question = "Will SOL daily close exceed its 2026-12-07 open?";
  const created = await client.send.createMarket({ name: question, durationSecs: 300, initialPriceBps: 5000, depositUsdc: 20 });
  const market = new PublicKey(created.marketPda);
  const createTx = await txDetails(conn, created.signature);
  const creatorIndex = createTx?.transaction.message.accountKeys.findIndex((key) => (key.pubkey || key).toBase58() === creator.publicKey.toBase58()) ?? -1;
  const fee = createTx?.meta?.fee ?? 0;
  const creatorPostLamports = createTx?.meta?.postBalances?.[creatorIndex];
  const creatorPreLamports = createTx?.meta?.preBalances?.[creatorIndex];
  const rentLamports = creatorIndex >= 0 ? creatorPreLamports - creatorPostLamports - fee : null;
  let m = await client.fetchMarket(market);
  const endTs = m.endTs.toNumber();
  const name = Buffer.from(m.name).toString("utf8").replace(/\0+$/, "");
  const lp = await client.fetchLpPosition(market, creator.publicKey);
  const creatorUsdcAfterCreate = await usdc(conn, creator.publicKey);
  json("created", {
    signature: created.signature, explorer: txUrl(created.signature), marketId: created.marketId,
    marketPda: created.marketPda, yesMint: m.yesMint.toBase58(), noMint: m.noMint.toBase58(),
    authority: m.authority.toBase58(), endTs, rentSol: rentLamports === null ? null : rentLamports / LAMPORTS_PER_SOL,
    creatorUsdcAfterDeposit: creatorUsdcAfterCreate, creatorSolAfter: await sol(conn, creator.publicKey),
    creatorSolDelta: (creatorSolBefore - (await conn.getBalance(creator.publicKey, "confirmed"))) / LAMPORTS_PER_SOL,
    lpCollateralDepositedRaw: lp?.collateralDeposited.toString(), page: `${APP}/market/${created.marketId}`,
    name, sdkMarketFields: Object.keys(m),
    state: await stateOutput(client, market, conn),
  });

  const buyerUsdcBefore = await usdc(conn, buyer.publicKey);
  const buys = [];
  for (const amountUsdc of [5, 20, 60]) {
    m = await client.fetchMarket(market); // fresh state and quote immediately before every buy
    const amountIn = amountUsdc * 1_000_000;
    const q = quoteSwap(m, "usdcToYes", amountIn);
    const minOut = minOutput(q);
    const yesBefore = await tokenAmount(conn, client.yesMint(market), buyer.publicKey);
    const usdcBefore = await usdc(conn, buyer.publicKey);
    try {
      const signature = await buyerClient.send.swap(market, "usdcToYes", amountIn, minOut);
      const yesAfter = await tokenAmount(conn, client.yesMint(market), buyer.publicKey);
      const usdcAfter = await usdc(conn, buyer.publicKey);
      m = await client.fetchMarket(market);
      const s = marketState(m);
      const row = {
        amountRequestedUsdc: amountUsdc, signature, explorer: txUrl(signature), quote: q,
        minOutputRaw: minOut, yesReceivedRaw: (yesAfter - yesBefore).toString(),
        yesReceived: raw(Number(yesAfter - yesBefore)),
        actualPaidUsdc: usdcBefore - usdcAfter,
        quotedPaidUsdcPerYesToken: raw(amountIn) / raw(Number(yesAfter - yesBefore)),
        currentState: { x: s.x, y: s.y, lEff: s.lEff, price: s.price, vaultUsdc: await vaultUsdc(conn, client, market) },
      };
      buys.push(row);
      json("buy", row);
    } catch (e) {
      const row = { amountRequestedUsdc: amountUsdc, quote: q, minOutputRaw: minOut, error: e.stack || e.message };
      buys.push(row);
      json("buy-error", row);
    }
  }
  const buyerUsdcPreResolution = await usdc(conn, buyer.publicKey);
  const creatorUsdcPreResolution = await usdc(conn, creator.publicKey);
  json("pre-resolution", { buyerUsdcBeforeBuys: buyerUsdcBefore, buyerUsdc: buyerUsdcPreResolution, creatorUsdc: creatorUsdcPreResolution, creatorFeeIncomeUsdc: creatorUsdcPreResolution - creatorUsdcAfterCreate });

  const untilEnd = endTs * 1000 - Date.now();
  if (untilEnd > 0) await sleep(untilEnd + 1000);
  const resolveSignature = await client.send.resolveMarket(market, "yes");
  const resolvedTx = await txDetails(conn, resolveSignature);
  const resolvedBlockTime = resolvedTx?.blockTime ?? null;
  json("resolve", { signature: resolveSignature, explorer: txUrl(resolveSignature), endTs, blockTime: resolvedBlockTime, secondsAfterEnd: resolvedBlockTime === null ? null : resolvedBlockTime - endTs });

  const buyerClaimBefore = await usdc(conn, buyer.publicKey);
  const buyerClaimSignature = await buyerClient.send.claimWinnings(market);
  const buyerClaimAfter = await usdc(conn, buyer.publicKey);
  json("buyer-claim", { signature: buyerClaimSignature, explorer: txUrl(buyerClaimSignature), usdcBefore: buyerClaimBefore, usdcAfter: buyerClaimAfter, payoutUsdc: buyerClaimAfter - buyerClaimBefore });

  const creatorClaimBefore = await usdc(conn, creator.publicKey);
  const lpResidualSignature = await client.send.claimLpResiduals(market);
  const lpResidualYes = await tokenAmount(conn, client.yesMint(market), creator.publicKey);
  const lpResidualNo = await tokenAmount(conn, client.noMint(market), creator.publicKey);
  const lpWinningsSignature = await client.send.claimWinnings(market);
  const creatorClaimAfter = await usdc(conn, creator.publicKey);
  json("lp-claims", {
    residualSignature: lpResidualSignature, residualExplorer: txUrl(lpResidualSignature),
    winningsSignature: lpWinningsSignature, winningsExplorer: txUrl(lpWinningsSignature),
    yesTokensAfterResidualClaimRaw: lpResidualYes.toString(), noTokensAfterResidualClaimRaw: lpResidualNo.toString(),
    usdcBefore: creatorClaimBefore, usdcAfter: creatorClaimAfter,
    lpPayoutUsdc: creatorClaimAfter - creatorClaimBefore,
    depositUsdc: 20, lpLossUsdc: 20 - (creatorClaimAfter - creatorClaimBefore),
  });
  const buyerYesEnd = await tokenAmount(conn, client.yesMint(market), buyer.publicKey);
  const buyerPayout = buyerClaimAfter - buyerClaimBefore;
  const totalPaid = buyerUsdcBefore - buyerUsdcPreResolution;
  json("final", {
    buyerUsdc: buyerClaimAfter, buyerYesRaw: buyerYesEnd.toString(), totalPaidUsdc: totalPaid,
    totalPaidOnSuccessfulBuysUsdc: buys.filter((b) => b.actualPaidUsdc !== undefined).reduce((sum, b) => sum + b.actualPaidUsdc, 0),
    totalPayoutUsdc: buyerPayout, buyerProfitUsdc: buyerPayout - totalPaid,
    creatorUsdc: creatorClaimAfter, creatorSol: await sol(conn, creator.publicKey),
    buyerSol: await sol(conn, buyer.publicKey),
  });
}
main().catch((e) => { console.error(e.stack || e.message); process.exitCode = 1; });
```
