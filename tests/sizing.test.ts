import { describe, expect, it } from "vitest";
import { act, emptyGame, legal, makePlayer, startHand } from "../src/lib/poker";
import { applyCommand, createRoom } from "../src/lib/room";
import {
  cleanQuickRaises,
  currencyDefaults,
  quickRaisesFor,
  raisePresets,
  type Preset,
} from "../src/lib/sizing";
import type { Game } from "../src/lib/types";

const idr = { ...currencyDefaults("IDR"), actionMode: "individual" as const };
const pot = (g: Game) => g.players.reduce((n, p) => n + p.committed, 0);
const shown = (presets: Preset[]) => presets.map((p) => `${p.label}:${p.amount}`);

function table(stacks = [100_000, 100_000, 100_000]) {
  const g = emptyGame(idr);
  g.players = stacks.map((stack, i) => makePlayer(String(i), `P${i}`, i + 1, stack));
  startHand(g);
  return g;
}
function presetsFor(g: Game) {
  return raisePresets(g, legal(g, g.turn!)!, pot(g));
}

describe("raise presets", () => {
  it("offers big-blind sizes preflop before anyone raises", () => {
    expect(shown(presetsFor(table()))).toEqual([
      "Min:4000",
      "2.5 BB:5000",
      "3 BB:6000",
      "Pot:7000",
      "4 BB:8000",
      "All-in:100000",
    ]);
  });

  it("offers re-raise multiples of the bet when facing a raise", () => {
    const g = table();
    act(g, { type: "play", playerId: g.turn!, action: "raise", amount: 6000 });
    // Min re-raise is to 10,000 (the raise was 4,000 on top of the 2,000 big blind). The small
    // blind's pot raise: call 5,000 into 9,000, then raise 14,000 more, to 20,000.
    expect(shown(presetsFor(g))).toEqual([
      "Min:10000",
      "2.5x:15000",
      "3x:18000",
      "Pot:20000",
      "4x:24000",
      "All-in:100000",
    ]);
  });

  it("never repeats the minimum after a postflop bet", () => {
    // A 10,000 bet into 20,000: the old 2x matched Min and 3x matched half pot.
    const g = { ...table(), stage: "flop", currentBet: 10_000 } as Game;
    const presets = raisePresets(g, { min: 20_000, max: 100_000, call: 10_000 }, 30_000);
    expect(shown(presets)).toEqual([
      "Min:20000",
      "2.5x:25000",
      "3x:30000",
      "4x:40000",
      "Pot:50000",
      "All-in:100000",
    ]);
    expect(new Set(presets.map((p) => p.amount)).size).toBe(presets.length);
  });

  it("sizes an opening bet from the pot, rounded to whole small blinds", () => {
    const g = { ...table(), stage: "flop", currentBet: 0 } as Game;
    const presets = raisePresets(g, { min: 2000, max: 100_000, call: 0 }, 20_000);
    expect(shown(presets)).toEqual([
      "Min:2000",
      "⅓ Pot:7000",
      "½ Pot:10000",
      "¾ Pot:15000",
      "Pot:20000",
      "All-in:100000",
    ]);
  });

  it("drops sizes a short stack cannot make", () => {
    const g = table([100_000, 100_000, 12_000]);
    act(g, { type: "play", playerId: g.turn!, action: "raise", amount: 6000 });
    act(g, { type: "play", playerId: g.turn!, action: "fold" });
    expect(shown(presetsFor(g))).toEqual(["Min:10000", "All-in:12000"]);
  });

  it("shows only all-in when the stack is below the minimum raise", () => {
    const g = table([100_000, 100_000, 8000]);
    act(g, { type: "play", playerId: g.turn!, action: "raise", amount: 6000 });
    act(g, { type: "play", playerId: g.turn!, action: "fold" });
    expect(shown(presetsFor(g))).toEqual(["All-in:8000"]);
  });
});

describe("table defaults and quick raises", () => {
  it("uses rupiah stakes for IDR", () => {
    expect(currencyDefaults("IDR")).toMatchObject({
      buyIn: 100_000,
      smallBlind: 1000,
      bigBlind: 2000,
      minBuyIn: 50_000,
      maxBuyIn: 200_000,
      quickRaises: [5000, 10_000],
    });
  });

  it("falls back to the currency default for older rooms", () => {
    const { quickRaises: _, ...legacy } = idr;
    expect(quickRaisesFor(legacy)).toEqual([5000, 10_000]);
    expect(quickRaisesFor({ ...legacy, quickRaises: [] })).toEqual([]);
  });

  it("cleans amounts: drops blanks, sorts, de-duplicates, caps at four", () => {
    expect(cleanQuickRaises([10_000, 0, 5000, 5000, 20_000, 1000, 50_000])).toEqual([
      1000, 5000, 10_000, 20_000,
    ]);
  });

  it("lets the host change quick raises mid-hand without losing undo", () => {
    let r = createRoom("room", "ABCDEF", "host-device", "Game", "Alex", idr);
    r = applyCommand(
      r,
      "guest",
      { type: "request", kind: "join", amount: 100_000, name: "Sam" },
      "join",
      r.version,
    );
    r = applyCommand(r, "host-device", { type: "approve", requestId: "join" }, "ok", r.version);
    r = applyCommand(r, "host-device", { type: "start" }, "start", r.version);
    r = applyCommand(
      r,
      "host-device",
      { type: "quickRaises", amounts: [20_000, 0, 6000] },
      "quick",
      r.version,
    );
    expect(r.game.config.quickRaises).toEqual([6000, 20_000]);
    expect(r.undo.length).toBeGreaterThan(0);
    r = applyCommand(r, "host-device", { type: "undo" }, "undo", r.version);
    expect(r.game.config.quickRaises).toEqual([6000, 20_000]);
  });

  it("does not let a regular player change quick raises", () => {
    const r = createRoom("room", "ABCDEF", "host-device", "Game", "Alex", idr);
    expect(() =>
      applyCommand(r, "stranger", { type: "quickRaises", amounts: [1] }, "q", r.version),
    ).toThrow();
  });
});
