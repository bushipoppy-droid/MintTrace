# MintTrace
**Trace the number, not the ticker.** A read-only evidence agent for Solana mints, built for the Long Tail AI Agents track. Given a mint and a question type, it chooses independent tools, normalizes their results, tests things that can be compared, and produces a report with a source trail instead of guessing.

## Run locally
Requires Node.js 22+; no package installation is needed.
```sh
npm test
npm start
```
Open http://127.0.0.1:8787. Choose **Live providers** and run the full report. The built-in fixture mode is retained for automated tests and is not part of the submission demonstration.

For real CoinGecko results, copy `.env.example` to `.env`, choose `CG_PLAN=pro` for the contest-provided Analyst key or `CG_PLAN=demo` for a compatible Demo key, set `CG_API_KEY` on your own machine, and restart. Never email/chat a key or embed it in the browser. Do not claim an additional event key if you already have one; check its terms for this separate entry. Use **Live providers**. With no API key, the app still tries the independent Solana RPC call and can return a partial report. Use the event’s documented API access and do not treat demo figures as live. Use a contest-approved deployment if publishing a live instance; the default binds to localhost only, and its small global query limit is aimed at demos, not production.
 
## How CoinGecko API is used
Token metadata, reported decimals, supply, price and the last indexed trade come from [Token Data by Address](https://docs.coingecko.com/reference/token-data-contract-address). DEX pool quotes and reserves come from [Top Pools by Token Address](https://docs.coingecko.com/reference/top-pools-contract-address). Quotes are selected by exact mint and correct base/quote side; pools below a disclosed $1,000 reserve floor or without a positive quote are excluded. When indexed price is unavailable but at least two comparable pool quotes exist, the median of those quotes is labeled as the reference; it is never passed off as CoinGecko’s indexed price. No spread is invented for missing data. Price comparisons are USD-only and not executable quotes. **Onchain data by [GeckoTerminal](https://www.geckoterminal.com/) via [CoinGecko API](https://www.coingecko.com/en/api).**

## How Solana is used
MintTrace independently calls [Solana’s getTokenSupply](https://solana.com/developers/docs/rpc/http/gettokensupply) at `finalized` commitment. Its integer supply is converted exactly, without floating-point unit rounding, and compared with indexed supply only if decimals agree. The Solana context slot and each provider's retrieval time are shown. An index and a node can lag each other; a discrepancy is not proof of error or fraud. The public RPC may throttle. No wallet, private key, transaction signing, swaps, or trade recommendations.

## Evidence design
- Accept only an actual 32-byte base58 mint rather than inferring identity from a ticker.
- Run independent providers concurrently with a timeout and preserve partial results.
- Record retrieval time separately from the last trade timestamp and finalized slot.
- Export typed JSON for downstream reviewers; never include raw auth credentials or private prompts.
- The demo uses a deterministic tool workflow and report builder, no runtime LLM. AI was used in the design, implementation, tests, and documentation of this entry.
- No code, assets, or submission from another Long Tail project are reused. The free preview package is a local deliverable, not a submission confirmation.

Project category: AI Agents. Contest listing: https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data

## Actual integration evidence
- [Captured run report](docs/index.html) · [source trail image](docs/live-source-trail.png) · [result image](docs/live-result.png) · [sanitized result excerpt](docs/live-result.json)
- The run at 2026-12-08 10:04:32.931 UTC successfully queried both providers and returned 12 pool records plus finalized Solana supply at slot 478951362. The evidence page is a timestamped record, not a public live service. To run your own query use the local application with your own key; no real API credentials are included.
