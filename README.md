# PocketPot

[![CI](https://github.com/Capski/pocketpot/actions/workflows/ci.yml/badge.svg)](https://github.com/Capski/pocketpot/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**A mobile-first chip ledger for in-person No-Limit Texas Hold’em.** Play with real cards and let PocketPot handle legal betting, stacks, side pots, corrections, and exact end-of-night settlement. It never evaluates cards or moves money.

**[Live demo → pocketpot.vercel.app](https://pocketpot.vercel.app)** (no sign-up needed; choose **Try a practice table**)

<p align="center">
  <a href="docs/media/pocketpot-intro.mp4">
    <img src="docs/media/pocketpot-intro.webp" alt="PocketPot intro film: poker chips pile up, then four phones share one table, side pots split, and the night settles in three payments" width="800" />
  </a>
  <br />
  <a href="docs/media/pocketpot-intro.mp4">Watch the 40-second intro with sound</a>
</p>

<p align="center">
  <img src="docs/screenshots/table.png" alt="Table view with stacks, pot, and the current player's turn" width="260" />
  <img src="docs/screenshots/actions.png" alt="Betting controls for the player whose turn it is" width="260" />
  <img src="docs/screenshots/settlement.png" alt="Settlement screen with the minimum list of payments" width="260" />
</p>

## Why

Home games with real chips run into the same problems every time: nobody remembers who bet what, side pots get miscounted, and settling up at 2 a.m. turns into a spreadsheet argument. PocketPot replaces the chips, not the cards. Everyone joins from their phone, the server enforces the betting rules, and the night ends with the smallest possible list of who pays whom.

## Highlights

- **Rules-accurate betting engine.** Heads-up action order, minimum and full raises, short all-ins that do or don’t reopen betting, uncalled-bet returns, and any number of side pots. Follows [Poker TDA](https://www.pokertda.com/view-poker-tda-rules/) rules 43 and 47.
- **Exact settlement.** Integer-only accounting that always sums to zero, and an optimizer that finds the **minimum number of transfers** using zero-sum partitions.
- **Server-authoritative multiplayer.** Every action is a validated command. Writes are atomic compare-and-swap transactions with idempotent retries, so a double-tap or flaky connection never applies a move twice. Updates are pushed over Supabase Realtime, with polling as a fallback.
- **Undo and audit trail.** Step-by-step undo for table mistakes. Financial actions (buy-ins, cash-outs) form an undo boundary, so gameplay undo can’t erase them. Every change is logged in an audit history all players can page through.
- **Privacy by design.** Buy-in totals are visible only to the host. Private fields are removed on the server before a response is built, not hidden in the UI.
- **Installable PWA.** Works on phones as a standalone app, pauses safely when offline, and never caches financial state.

## Tech stack

**Next.js 16** (App Router) · **React 19** · **TypeScript** · **Supabase** (Postgres, Row-Level Security, Realtime, anonymous auth) · **Zod** · **Vitest** · **Playwright** · **PGlite** · deployed on **Vercel**

## How a game night works

1. The host creates a room and shares the QR code or room code.
2. Friends request a seat with a name and buy-in; the host approves them.
3. Each player enters their move on their own phone, or the host records spoken moves for everyone.
4. Between streets the table pauses while the flop, turn, and river are dealt.
5. At showdown the host assigns each pot to its winner or winners.
6. Rebuys, cash-outs, blind changes, and seat moves happen between hands.
7. At the end, everyone reviews their totals, confirms or disputes them, and gets the list of payments to make.

## Run locally

Requires Node.js 22+.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No credentials are required: without Supabase variables, PocketPot uses a local file-based store in `.pocketpot/`. Choose **Try a practice table** for a four-seat table you control from one screen, or open a second browser profile to join as a separate player.

To test on phones, open the computer’s LAN address on each device. The dev server listens on `0.0.0.0`.

## Testing

```sh
npm run typecheck
npm test            # engine, settlement, and database tests
npm run test:e2e    # Playwright browser and API tests
npm run build
```

- **Engine tests** cover betting edge cases, permissions, privacy, undo, settlement, and **150 randomized complete hands** that check chip conservation after every action.
- **Database tests** run the real SQL migrations inside embedded Postgres (PGlite) to verify transactions, conflicts, Row-Level Security, rate limits, and cleanup.
- **End-to-end tests** drive separate host and guest browsers through approval, full hands, settlement and disputes, duplicate and concurrent writes, CSRF rejection, offline reconnects, and phone and desktop layouts.

CI runs type checking, unit and database tests, and a production build on every push and pull request.

## Project structure

| Path                    | Responsibility                                                     |
| ----------------------- | ------------------------------------------------------------------ |
| `src/lib/poker.ts`      | Pure betting engine: positions, legal actions, pots                |
| `src/lib/room.ts`       | Room authority: finances, undo, audited commands, private views    |
| `src/lib/settlement.ts` | Minimum-transfer settlement                                        |
| `src/lib/server/`       | Identity verification, local and Supabase persistence, rate limits |
| `src/app/api/`          | Command, room snapshot, audit, account, and cleanup endpoints      |
| `src/components/`       | Landing page, table, host controls, approvals, audit, settlement   |
| `supabase/migrations/`  | Schema, RLS policies, atomic commit and cleanup functions          |
| `tests/`                | Engine, database, and browser tests                                |

For design details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). To run your own instance, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Limitations

- A session supports up to 10 participants in total (2–10 active at once), including players who have cashed out. The settlement optimizer’s cost is bounded by this limit.
- English only.
- Google and email sign-in are implemented but not enabled on the live demo; guests play anonymously.

## License

[MIT](LICENSE)
