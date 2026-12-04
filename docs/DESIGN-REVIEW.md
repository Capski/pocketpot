# PocketPot design review: Apple HIG Foundations

The review covers home, create and join, the table and action dock, Players and Manage, and
Activity. Each screen was checked on a 390 × 844 phone and a 1440-wide desktop. Findings are
ranked by how much they affect a person at the table. "pt" means Apple points (about 1 CSS px on
the web).

## P1: Legibility and touch (Accessibility, Typography, Layout)

| # | Finding | HIG basis | Proposed fix |
|---|---|---|---|
| 1 | **Much of the text is below Apple's minimum.** There are 66 rules at 9–10 px and about 100 at 9–11 px. Examples are seat badges (SB, BB, TO ACT, SEAT 3), the "Bet $10" line on seats, eyebrows, Activity timestamps, "In sync" and fine print. Body text is 14 px. | The minimum is 11 pt and the default body size is 17 pt. | Use one type scale: caption 12, footnote 13, body 16 (17 on phones), headline 17, then titles. Nothing goes below 12 px. |
| 2 | **Text does not grow with the phone's text size.** Every size is in fixed px, so the iOS Larger Text setting has no effect. | Use text styles that scale with Dynamic Type, and support at least 200%. | Switch sizes to `rem` and anchor the root to the system body size, which Safari exposes as `-apple-system-body`. Check that seats and the dock stack cleanly at 200%. |
| 3 | **Several targets are smaller than 44 × 44.** The close and remove icons are 34 px. "Sit out", approve/reject, and the seat-order arrows are 30–34 px. The "Record spoken action" checkbox is about 20 px. | The default target is 44 × 44 pt and the minimum is 28 pt, with room around each control. | Give every hit area at least 44 px, and make the checkbox a full-width toggle row. |
| 4 | **Phones zoom in when you tap a field in Create or Join.** Those inputs are 13 px, and iOS Safari zooms on any input under 16 px. Manage already uses 16 px. | Controls should be predictable, and the layout should stay put. | Use a 16 px minimum for every input on phones. |
| 5 | **The installed app likely sits under the status bar.** The manifest asks for a translucent status bar, but the page does not opt into safe areas (`viewport-fit=cover`). Only the bottom dock pads for the home indicator. | Keep content inside the safe areas and clear of the Dynamic Island. | Add `viewport-fit=cover` and pad the header and sides with `env(safe-area-inset-*)`. Then check on an iPhone home-screen install. |
| 6 | **Words run together on phones.** The phone layout hides line breaks, which produces "startwith", "friends,and", "side pots.We'll" and "transfers.More" on the home page. | Writing should be clear and correct. | Put a space before each line break. |

## P2: Clarity and hierarchy (Layout, Writing, Color)

| # | Finding | HIG basis | Proposed fix |
|---|---|---|---|
| 7 | **Players is one 3,200 px scroll of 8 sections.** Joins, lineup, table flow, rebuy, blinds, quick raises, seat order and ledger corrections are all expanded at once. | Progressive disclosure, with the most important content first. | Group the page into **Players**, **Game settings** (flow, blinds, quick raises) and **Money** (rebuy, corrections). Collapse rare tools such as "Correct the ledger". |
| 8 | **Disabled buttons give no reason.** "Save table flow" and "Update blinds" fade to 38% during a hand with no explanation. | Tell people why something is unavailable. | Add a short line next to the button: "Available between hands". |
| 9 | **Section titles mix slogans with labels.** "Set the pace.", "A seat for everyone." and "Correct the ledger." sit next to "Table flow" and "Quick raises". | Be clear and consistent, and put the important information first. | Use plain titles (Blinds, Seat order, Ledger correction) and keep the friendly line as the subtitle. |
| 10 | **The same option has two different names.** Create says "Each player enters their announced action"; Manage says "Players enter their announced actions". Activity reads "You has the button" when the player is called You. | Keep one glossary and use it everywhere. | Share one string for each option and fix the grammar case. |
| 11 | **The lime accent is used for too many things.** It marks primary buttons, the current seat, status dots, selected presets, the sync badge and "your turn", which weakens the one signal that matters most. | Use the accent for primary actions and key status, not everywhere. | Keep lime for primary actions and "your turn"; use neutral tones for the sync status, dots and selected chips. |
| 12 | **Card edges are hard to see.** Card and section borders are about 1.4:1 against the background, and there is no high-contrast option. | Support Increase Contrast, and aim for 7:1 on small text in dark interfaces. | Add a `prefers-contrast: more` variant with brighter muted text and stronger borders. |

## P3: Optional

| # | Finding | HIG basis | Proposed fix |
|---|---|---|---|
| 13 | **The app is dark only.** | Apple calls dark-only a rare case. | Keep dark as the deliberate choice for dim card rooms and note why. A light theme for daytime or outdoor games is possible later. |
| 14 | **Eyebrows are tiny all-caps text** (HAND 1 · PREFLOP, THE SHARED RECORD). | Caps with wide tracking are hard to read at small sizes. | Use sentence-case captions at 12 px or larger. |

## Already in line with the HIG

- **Text contrast passes.** Body text is 16.6:1, muted text is 5.3–6.2:1, and dark text on the lime button is 10.9:1.
- **Reduced motion is respected**, and motion is never the only signal: the turn is shown with "TO ACT" text as well as the glow.
- **Icons are consistent:** one stroke style and standard symbols (close, add, undo).
- **Writing addresses the person as "you"**, buttons start with verbs, and privacy copy is plain.
