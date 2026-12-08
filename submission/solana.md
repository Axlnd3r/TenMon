# Solana Perps & Prediction Markets: submission text

Copy each block into the form. Board numbers are from the live app on 8 Dec 2026, 03:38 UTC (mainnet slot 478,842,892).

**Before you press submit**

1. Open https://tenmon-pink.vercel.app/markets and copy **Trades / Traders / Volume** into the Traction block below. Write 0 if it says 0. Never round up.
2. Add the video link when it is ready. The form can be edited until submissions close: **Tue 8 Dec, 4:00 pm ET = 21:00 UTC = 9 Dec 04:00 WIB** (live page, re-read 8 Dec 03:36 UTC).
3. Tick the main track and the PREDICT bounty ("Best use of the pm-AMM").

## Project name

TenMon

## One-liner

Every market trusts a price. TenMon tells you what it costs to fake it: a live listing gate that prices oracle manipulation for any PumpSwap pool, returns the largest market that is safe to open, and opens pm-AMM prediction markets sized by it.

## Tracks

- Main track
- PREDICT: Best use of the pm-AMM
- (Sponsor perks used, no prize track: Helius RPC, OrbitFlare RPC)

## Links

- GitHub: https://github.com/Axlnd3r/TenMon
- Live demo: https://tenmon-pink.vercel.app (markets: https://tenmon-pink.vercel.app/markets)
- Pitch video (≤ 3 min): <video URL>

## Short description (if the form limits length)

TenMon prices what it costs to fake a new Solana coin's price before anyone lists a market on it. It reads the PumpSwap pool on mainnet, prices four Solana attack paths against the market's oracle, and returns PASS / WARN / FAIL plus the largest safe market. TenMon Markets put the gate to work on PREDICT's pm-AMM (devnet): each market's liquidity is capped at a third of what faking its resolution costs, TenMon refuses when no safe size exists, re-checks every open market each minute, and stops new buys when a coin is drained. Every number carries its source and slot; every market, resolution and flag is a memo on Solana.

## Description

**Problem.** Perps and prediction markets on long-tail Solana tokens settle on a price read from a thin DEX pool. If pushing that pool costs less than what a trader can win, the market is drained (Solend USDH, 2022: about 600 USDC of net pump cost, $1.26M of bad debt). Permissionless launchers gate listings with a static liquidity floor at best. A floor is not a safety check: safety depends on how the oracle samples the pool and how big the market is.

**What TenMon does.** Paste a token or a PumpSwap pool. TenMon reads the pool, both vaults, both mints and PumpSwap's fee config from mainnet in one `getMultipleAccounts` (one slot), and prices four attack paths in closed form: an atomic bundle, a leader window, timed pushes at each oracle sample, and holding the price against arbitrage. It matches them to the oracle (spot-at-read, percolator's keeper median, a resolver median), compares the cheapest cost with what a position wins, and returns PASS / WARN / FAIL plus the largest safe market. A slider and a cost-vs-prize chart show where a market size becomes unsafe, and a live price chart per coin (CoinGecko candles plus the on-chain spot price) draws what each push costs.

**What we found (8 Dec, 03:38 UTC).** Across the 90 newest PumpSwap pools, a $1,000 market under percolator's keeper median is PASS on 35, WARN on 32 and FAIL on 23. The oracle design changes the cost of the same +10% push by 33–118× (median 117×), more than the pool does. The cheapest pool with over $3k of depth (CALLHOUSE, $3.5k) can be pushed +10% for about $124 against a keeper median, and for about $1.85 if the oracle read spot inside one transaction. And new coins get drained fast: of the first three coins TenMon's keeper opened markets on this morning, two were drained within 90 minutes (their pool reserves fell to under a cent).

**TenMon Markets (pm-AMM, devnet).** The gate is not only advice. "Open a gated market" creates a PREDICT pm-AMM market ("Will Squirrel be above $0.0002072 at 05:02 UTC?") whose liquidity is capped at what faking its resolution costs ÷ 3, or refuses when no safe size exists. A burner wallet in the browser gets free test dollars and buys or sells YES or NO in one tap. After the end, TenMon resolves the market from the median of 30 price samples 15 s apart (a manipulator must hold 16 of them, about 4 minutes) and writes the samples' hash to Solana; winners claim. Every minute TenMon re-prices each open market on the pool as it is now; when faking would pay, it writes a flag memo and stops new buys (sells and claims stay open). On 8 Dec the cost to fake two drained coins fell from $1,677 to under a cent, and TenMon flagged them. Since then it uses its headline cost only on busy pools (at least 60 trades in 15 minutes), prices quiet pools as if nobody corrects a push, and opens markets only on hour-old pools, one pool per ticker. Markets, resolutions, refusals and flags are devnet memos, so there is no database to trust. 16 markets so far: 10 resolved, 6 open, 3 flagged.

**Infrastructure, not a dashboard.** `GET /api/gate` returns every number with its source, slot and exactness. A verdict can be published to Solana devnet as an SPL Memo carrying the sha256 of the exact inputs, so anyone can re-hash the inputs and check what was claimed, when, and on which data.

## PREDICT bounty: Best use of the pm-AMM

**Why pm-AMM.** A new coin has no market makers to fill an order book. LMSR needs a subsidy per market, constant-product pools are built for assets that keep trading (outcome tokens end at 0 or 1), and a parimutuel pool gives no price until the end. pm-AMM quotes both sides from one deposit as soon as the market opens, and that deposit bounds what the market can pay out. That bound is exactly what TenMon needs: it sets the deposit to a third of what faking the resolution costs, so faking it loses money at the size priced at open.

**Depth of integration.** `@pm-amm/sdk` on program `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`: create with a custom SPL collateral, buy and sell both sides (TenMon's own sell estimator on the pm-AMM curve matched devnet to 0.00002 tUSD), resolve, claim. Found and handled on devnet: I80F48 reserves, the protocol DAO's fee account for a new collateral mint (error 3012), more than 345k compute units per swap, the 300 s minimum duration. A keeper resolves ended markets and keeps three healthy markets open; traction is counted from confirmed swaps on chain, with the team's test wallets excluded.

**Traction (as of submission).** Outside trades: <N> · traders: <N> · volume: <N> tUSD, from https://tenmon-pink.vercel.app/markets ("What is counted" explains the rules; at 03:38 UTC it was 0). Team test trades are shown separately and never counted.

## Why Solana

The attack model is Solana-specific: atomic bundles, 4-slot leader windows, 400 ms slots, and off-chain keepers that sample pools every few seconds. PumpSwap's on-chain fee config and signed virtual reserves are read exactly, at one slot. Verdicts, markets and flags live on Solana where markets and programs can read them.

## What was built during the hackathon

All of it, from 3 Dec 2026: the constant-product cost model with hand-computed test vectors, the PumpSwap reader (exact reserves and fee tiers), oracle profiles and scenarios, the verdict and canonical assumptions hash, the CoinGecko client, the Next.js app (live board, interactive pool explorer, live charts, API), the devnet publisher, and TenMon Markets on pm-AMM (gated creation, burner-wallet trading, median resolver with on-chain evidence, claim, keeper, live re-check with flag memos). 75 automated tests.

## Who it is for

Market creators on permissionless perps and prediction-market launchers deciding whether to list a token and how big; lending curators choosing caps; traders checking whether a market they use is safe.

## Honest limits

v1 prices PumpSwap (constant-product) pools only. Arbitrage speed is assumed (one slot), the bundle tip is a lower bound ($0), the keeper's circuit breaker is not modelled, and the busy-pool threshold (60 trades in 15 minutes) is assumed, not measured. It does not catch admin-key takeovers, account-validation bugs or order-book spoofing. TenMon Markets run on devnet with test dollars (tUSD, because PREDICT's mUSDC faucet hit its global daily cap), and pm-AMM has no oracle: TenMon resolves each market from CoinGecko candles, so resolutions are auditable (evidence memo) but not trustless. Near the strike any yes/no market is cheap to tip: the 3× bar holds for the move priced at open, and the defence near the strike is the 30-sample median. TenMon can stop its own buy button on a flagged market, not direct trades on pm-AMM, and a flagged market still resolves by its rule (the drained AINEX market resolved YES from its last candles); a void path would need protocol support.

## Sponsors

PREDICT's pm-AMM (program and `@pm-amm/sdk`) runs TenMon Markets. Helius (mainnet and devnet RPC) and OrbitFlare (fallback RPC) made the live reads possible; thank you for the hackathon plans. Market data: Data provided by CoinGecko (https://www.coingecko.com/en/api). Not endorsed by any sponsor or protocol.
