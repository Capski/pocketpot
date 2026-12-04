# Architecture

## Overview

PocketPot is a Next.js app whose API routes are the only authority over room state. The browser never changes state directly. It sends a validated command, and the server applies it with the pure engine in `src/lib/`, saves the result atomically, and returns a snapshot filtered for that viewer.

```
phone ──command──▶ /api/rooms/[id]/commands ──▶ room.ts / poker.ts (pure)
                                              └─▶ store (local file or Supabase)
                                                    └─▶ version signal ──Realtime──▶ other phones refetch
```

## Persistence

There are two storage adapters behind one interface (`src/lib/server/store.ts`):

- **Local** (default when no Supabase URL is set): private JSON files in `.pocketpot/`. It supports many browser clients against **one** Node.js process and survives restarts. It is a development adapter and refuses to run on Vercel.
- **Supabase**: server-only Postgres functions compare the room version, write the new state and audit event, update memberships, and emit a version signal in one transaction. Clients cannot read or write the private room or event tables. Realtime publishes only version numbers, and clients then fetch their filtered snapshot. Polling is the fallback.

Every command carries a UUID scoped to the caller’s identity. Retrying a command returns the current state without applying it twice. A different command against a stale version gets HTTP 409. There is no silent rebasing.

## Identity and access

- **Local mode:** an opaque, random, HttpOnly, SameSite=Strict device cookie. Only its SHA-256 digest is stored, and the cookie value never appears in a response.
- **Supabase mode:** access tokens are verified on the server with `auth.getUser()`, including anonymous guest sessions. Google OAuth and email OTP are supported but optional.

A room code only leads to the approval lobby. Only an approved device receives the table. Recovering a seat on a new device requires the exact existing name and host approval, and it removes the old device’s access. A paired display (for example, a TV) sees stacks, bets, and pots, but not finances, settlement, controls, or the audit history. The host can revoke displays at any time.

Buy-in totals are host-only. Private fields are removed before the response is built, not hidden in the UI.

## Betting rules

Betting and reopening follow rules 43 and 47 of the [Poker TDA 2024 rules](https://www.pokertda.com/view-poker-tda-rules/). Tournament-only policies are not used. As a friendly cash game, PocketPot has no missed-blind penalties, and the host explicitly assigns odd chips when a pot is split.

All amounts are whole units (HKD or IDR). Raise inputs are the **total for the current street**, including what the player has already bet on that street.

## Undo

Gameplay can be undone step by step, including audited out-of-turn corrections. Financial, seating, and role changes create an undo boundary, so gameplay undo can never erase an approved buy-in or cash-out.

## Retention

- An unfinished room becomes inaccessible 24 hours after the last heartbeat from an approved device.
- A finalized room, including guests’ access to results, lasts 90 days.
- In long-running rooms, detailed events, undo snapshots, and old join requests are pruned after 90 days. One-way command fingerprints are kept so duplicate protection still works.
- Registered users keep their **own** summary after the detailed room is deleted. They can delete that summary or their whole account from the account page.

Cleanup runs daily through `/api/cleanup` (a Vercel cron at 03:17 UTC), which requires `Authorization: Bearer <CRON_SECRET>`. In local mode, cleanup runs when a browser starts a session.

## Offline behavior

The PWA service worker caches only static assets and an offline page. When the connection drops, the table pauses on the last confirmed state, and commands are retried safely after reconnecting. No financial state is cached on the device.
