import type { Config, Currency, Game } from "./types";

/** Amounts a host can pin as one-tap raises. Each is a "raise to" total. */
export const MAX_QUICK_RAISES = 4;

const tableDefaults: Record<Currency, Omit<Config, "actionMode" | "pauseBetweenStreets">> = {
  HKD: {
    currency: "HKD",
    buyIn: 100,
    minBuyIn: 10,
    maxBuyIn: 200,
    smallBlind: 1,
    bigBlind: 2,
    ante: 0,
    quickRaises: [],
  },
  IDR: {
    currency: "IDR",
    buyIn: 100_000,
    minBuyIn: 50_000,
    maxBuyIn: 200_000,
    smallBlind: 1_000,
    bigBlind: 2_000,
    ante: 0,
    quickRaises: [5_000, 10_000],
  },
};

/** Buy-ins, blinds and quick raises that suit a currency's usual home-game stakes. */
export function currencyDefaults(currency: Currency) {
  return structuredClone(tableDefaults[currency]);
}

/** Rooms made before quick raises existed fall back to the currency's defaults. */
export function quickRaisesFor(config: Config) {
  return config.quickRaises ?? tableDefaults[config.currency].quickRaises!;
}

/** Sorted, de-duplicated, positive whole amounts; at most MAX_QUICK_RAISES. */
export function cleanQuickRaises(amounts: number[]) {
  return [...new Set(amounts.filter((n) => Number.isSafeInteger(n) && n > 0))]
    .sort((a, b) => a - b)
    .slice(0, MAX_QUICK_RAISES);
}

export type Preset = { label: string; amount: number };
type Limits = { min: number; max: number; call: number };

/**
 * Sizing shortcuts for the raise sheet, chosen for the spot the player is in:
 * - preflop with only the blinds in: 2.5 / 3 / 4 big blinds, and a pot-sized raise
 * - no bet yet on this street: a third, half, three quarters and all of the pot
 * - facing a bet or raise: 2.5x / 3x / 4x the bet, and a pot-sized raise
 * Every preset is a "raise to" total. Sizes below the legal minimum or at or above the stack
 * are dropped (Min and All-in cover those), as are duplicates, so each button does something
 * different.
 */
export function raisePresets(g: Game, l: Limits, pot: number): Preset[] {
  const lo = Math.min(l.min, l.max),
    hi = l.max;
  if (lo >= hi) return [{ label: "All-in", amount: hi }];
  const { bigBlind, smallBlind } = g.config;
  const unit = Math.max(1, smallBlind);
  const round = (n: number) => Math.round(n / unit) * unit;
  // A pot-sized raise: call first, then raise by the size of the pot after the call.
  const potRaise = g.currentBet + pot + l.call;
  const unopened = g.stage === "preflop" && g.currentBet <= bigBlind;
  const candidates: Preset[] = unopened
    ? [
        { label: "2.5 BB", amount: 2.5 * bigBlind },
        { label: "3 BB", amount: 3 * bigBlind },
        { label: "4 BB", amount: 4 * bigBlind },
        { label: "Pot", amount: potRaise },
      ]
    : g.currentBet === 0
      ? [
          { label: "⅓ Pot", amount: pot / 3 },
          { label: "½ Pot", amount: pot / 2 },
          { label: "¾ Pot", amount: (pot * 3) / 4 },
          { label: "Pot", amount: pot },
        ]
      : [
          { label: "2.5x", amount: 2.5 * g.currentBet },
          { label: "3x", amount: 3 * g.currentBet },
          { label: "4x", amount: 4 * g.currentBet },
          { label: "Pot", amount: potRaise },
        ];
  const seen = new Set([lo, hi]);
  const middle: Preset[] = [];
  for (const c of candidates) {
    // Round to the small blind so IDR sizes land on whole chips, but never below the minimum.
    const amount = Math.max(lo, round(c.amount));
    if (amount >= hi || seen.has(amount)) continue;
    seen.add(amount);
    middle.push({ label: c.label, amount });
  }
  middle.sort((a, b) => a.amount - b.amount);
  return [{ label: "Min", amount: lo }, ...middle, { label: "All-in", amount: hi }];
}
