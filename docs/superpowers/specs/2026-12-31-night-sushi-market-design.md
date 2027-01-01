# Chợ Sushi Đêm (Night Sushi Market): design

Status: approved by the owner on 2026-12-31, with 3 held dishes, 10 tokens and a clear turn-change effect. Items marked **(call)** were decided by the author, not the owner.

## 1. Intent

An engine-building game for the browser, set in a night sushi market. Collect ingredients, make dishes that make later dishes cheaper, attract visitors, and race to a points target.

It is an original game in a familiar genre. Name, setting, dishes, prices, points, visitors, board, wording and art are all made for this project. Do not transcribe or adapt card lists, artwork, layout or text from any published game.

**Story (owner, 2026-12-31):** each player owns a sushi shop. Shops compete for ingredients to earn the license to cook each dish. In the game's text, "buy" is *nấu món* (cook), "hold" is *giữ giấy phép* (reserve a license), a price is the ingredients needed, and a discount is *bếp quen tay* (a practised kitchen needs 1 less). Never describe players as buying dishes. This document keeps buy, hold, price and discount as rule terms, matching the code.

### Goals
- PvP for 2 or 3 people sharing one screen.
- PvE for one person against 1 or 2 computer opponents.
- Comfortable on laptop, phone and iPad, with no scrolling during a turn.
- Rich pixel-art effects that never slow down or confuse play.
- Helper text on every part of the interface that needs explaining.

### Non-goals
- Online play, accounts or a server.
- More than 3 players.
- Image files, frameworks or a build step.

### Failure even if it works
- Text or tap targets too small on a phone.
- Players unsure whose turn it is, or why something is not allowed.
- One strategy, dish or seat that wins most games.

## 2. Approaches considered

| Approach | Trade-off | Result |
|---|---|---|
| Page elements for the board, transparent canvas for effects | Two layers to keep aligned; gives sharp text, easy resizing, real focus and tooltips | **Used (call)** |
| Everything on canvas | Full visual control; text, tooltips, resizing and accessibility all rebuilt by hand | Rejected |
| CSS only | Simplest; weak particles and flying tokens | Rejected |

Themes offered were a night market, a coral reef and weather makers. The owner chose a night sushi market, with ingredients, dishes and market visitors.

The owner asked for dish points to match an existing game exactly. This design uses its own table instead, with the same kind of progression: cheap dishes build discounts, expensive dishes score.

## 3. Rules

All numbers are starting values, to be tuned by the simulations in section 9.

### Pieces
- **Five ingredients:** rice, salmon, shrimp, egg, nori. Supply of each: 4 with 2 players, 5 with 3 players (owner's rule), so 25 or 30 tokens including wasabi.
- **Wasabi:** 5 wild tokens. Each pays for any one ingredient. Gained only by holding a dish.
- **Dishes:** 90 cards, all designed for this game. Each has a counter, a price, 0 or more points, and a permanent discount of 1 on one ingredient.
- **Visitors:** 8 characters worth 3 points each. Show 3 with 2 players, 4 with 3 players.

### The market
The 3×3 market has one column per counter, each with its own shuffled deck:

| Column | Role | Deck | Points per dish |
|---|---|---|---|
| Sơ Cấp (light green) | Cheap, builds discounts | 40 | 0-1 |
| Trung Cấp (light yellow) | Middle | 30 | 1-3 |
| Cao Cấp (light blue) | Expensive, scores | 20 | 4-5 |

- New dishes enter at the top. When a dish leaves, those above it slide down and one is dealt at the top.
- Every price has a **main ingredient**. The top row pays full price, the middle row pays 1 less of it, and the bottom row pays 2 less. Every main-ingredient cost is at least 2.
- An empty deck deals nothing. Remaining dishes still slide down.

This is the core tension: buying a dish makes the ones above it cheaper for the next player.

### A turn: do one action
1. **Collect:** take up to 3 different ingredients, one of each, or 2 of the same and nothing else. A pair is allowed only if the supply has at least 4 of that ingredient before taking (both changed by the owner after playing).
2. **Hold:** move a market dish to your hold area and take 1 wasabi if any remain. Limit: 3 held dishes.
3. **Buy:** pay for a market dish or one of your held dishes.

Passing is a safety rule, allowed only when no other action is legal. If every player passes in a row, no move can ever become legal again, so the game ends and the usual scoring applies **(call)**. With 25 or 30 tokens this happened in about 0.15% of simulated games (6 of 4,000).

### Paying
Price, minus the row reduction, minus your discounts, never below 0 for any ingredient. A held dish locks the row reduction it had when held; your current discounts still apply when you buy it. Ingredients are spent first and wasabi fills the gaps. The player may swap in wasabi before confirming. Payment returns to the supply.

### Token limit
At most 10 tokens at the end of a turn, wasabi included. A player who would go over receives the tokens first, then must return the excess in a dialog that cannot be dismissed. Any tokens may be returned, including wasabi and the types just taken (both changed by the owner after playing). Returning exactly what was taken is therefore possible and amounts to a skipped turn. Computer opponents never return a type they just collected.

### Visitors
Each wants a set of owned dishes, for example "one dish from every counter, twice" or "three salmon and two nori dishes". Held dishes do not count. Visits are checked after each action:
- Qualify for one: the visitor comes automatically.
- Qualify for several: choose one. Another may come on a later turn.

At most one visitor comes per turn, and visitors are not replaced.

### End
When someone reaches 20 points, finish the round so everyone has had the same number of turns. Highest score wins. Ties go to the player with fewer dishes, then to more visitors, then are shared.

### Information
Everything players own is visible, including held dishes. An opponent's held dishes show as a count in their summary, with details one tap away. Deck contents and order are hidden, and dishes cannot be held from a deck.

## 4. Screens

1. **Title:** PvP or PvE; player count; a level for each computer opponent; names; continue a saved game; how to play.
2. **Game.**
3. **Results:** final scores, how each player scored, play again.

### Phone portrait, and iPad portrait at a larger size

```
┌─────────────────────┐
│ P2 ★7 ▯1  P3 ★4 ▯0  │  each shop: count of every ingredient,
│ ●2●0●1●3  ●1●1●0●2  │  tap to open details
│ ☺  ☺  ☺  ☺     ? ≡  │  visitors: tap for what they want
│ [40]   [30]   [20]  │  counters and dishes left
│ [  ]   [  ]   [  ]  │  full price
│ [  ]   [  ]   [  ]  │  -1
│ [  ]   [  ]   [  ]  │  -2
│ supply ● ● ● ● ●  ✦ │
│ YOU ★9 discounts    │
│ tokens 6/10 held ▯▯▯│
│ [ Undo ] [ Confirm ]│
└─────────────────────┘
```

The current player's panel also has a menu button with the number of dishes cooked. It opens that shop's dishes, held licenses, ingredients and visitors, and works during other players' turns.

Each shop's box always shows, for every ingredient, the number in hand and the permanent saving earned from licenses (in green).

Each visitor's box always shows their requirement: a small ingredient icon, or a square in the counter's colour, with the number of cooked dishes needed. Numbers the current player already meets are green.

**PvP fairness (owner):** every player has an identical status box, with the same size, content and position all game. The current player's box is only highlighted. The bottom panel is a shared tray for whoever's turn it is, without score or ingredient totals. Tapping any box opens that shop. The larger personal panel is for PvE only.

### Laptop and iPad landscape
Opponents on the left, market in the centre, supply and visitors on the right, current player's panel along the bottom. Everything stays upright.

### Layout rules
- Must fit without scrolling at 360×640, 390×844, 768×1024, 1024×768 and 1366×768.
- At 360×640 the market gets about 235 px of height, so each dish row is about 75 px. No further always-visible rows may be added.
- Worst case to check: 3 players, three held dishes each, 10 tokens, returning tokens.
- The wasabi-swap step stays in the player panel and does not cover the market. Returning tokens uses a modal dialog (changed by the owner).
- The help-mode bar and the computer's one-line summary replace the visitors row while shown.
- Tap targets are at least 44×44 px. Use `dvh` units and safe-area insets.
- On small cards show only points, discount and price. Name and full art appear in the detail view, opened by selecting the dish.

### Turn flow
- Tap to select, preview the result, then Confirm. Undo clears the selection; confirmed turns are final.
- Each player has a colour and a symbol. Each handover shows a short banner with the next player's name, colour and symbol, lights up their panel, and plays a soft chime if sound is on. It can be tapped away. With reduced motion the banner appears without movement.
- Input is locked while animations or the computer's turn play. The computer's action is shown step by step and summarised in one line.

## 5. Helper text

- **Mouse:** hover for about 300 ms. **Keyboard:** focus. Escape closes.
- **Touch:** press and hold for about 400 ms. The following click is suppressed, along with text selection and the system menu.
- **Help mode:** the `?` button makes every tap explain instead of act. A visible bar shows that it is on.
- Unavailable controls use `aria-disabled`, not `disabled`, so they can still explain themselves.
- Tooltips stay inside the screen and never cover the item they describe.

| Part | Helper text explains |
|---|---|
| Ingredient | Name, number left, number you own, your discount |
| Dish | Name, points, discount, price for you now, exactly what is missing |
| Row label | Why this row is cheaper |
| Counter | Its role and dishes left |
| Wasabi | What it does and how to get one |
| Held dish | Locked row reduction and hold limit |
| Visitor | What they want and your progress |
| Opponent | Score, discounts, tokens, held dishes |
| Token count | The limit of 10 |
| Confirm, Undo | What will happen, or why it is unavailable |

No rule is available only in a tooltip: the how-to-play page covers them all.

## 6. Look and effects

- **Setting:** a night market beside a beach: waves washing in, striped canopies, swaying paper lanterns, steam, customers strolling past and stall owners calling out. It is an animated canvas (`scene.js`) and holds still when reduced motion is on. It must look clearly different from `unfound-galaxy`.
- **Art:** drawn in code on small pixel grids and scaled by whole numbers. Every ingredient has its own silhouette as well as colour. Dishes are composed from original parts: plate, rice, topping, garnish, steam. Visitors are original characters, such as a ferry captain, a night-shift nurse and a street musician.
- **Text:** Vietnamese. A pixel font for titles and numbers, a readable font for body text. Both must cover Vietnamese marks and have fallbacks.
- **Effects:** ingredients arc and land with a small bounce; affordable dishes glow; dishes slide down with a price-tag flip; buying gives a puff of steam and lights a lantern; visitors walk in and react; a larger finish for the winner.
- Common animations stay under 600 ms. Tapping skips them.
- Reduced motion follows the system setting and has its own switch. Sound is generated in code, is off by default, and has a switch **(call)**.

## 7. Computer opponents

- Both levels use the same legal moves as a person and never read deck order.
- **Easy:** picks reasonable moves with some randomness, and does not plan around opponents.
- **Hard:** scores moves by points, discount value, distance to target dishes and visitors, and what a purchase makes cheaper for the next player.
- Choosing a move takes under 500 ms on a mid-range phone, plus a short visible pause.

## 8. Structure

```
night-sushi-market/
  README.md
  HUONG-DAN-CHOI.md
  public/
    index.html   title, meta description, page structure
    style.css    layout and themes
    data.js      dishes, visitors, tunable numbers
    engine.js    rules only, no page access
    ai.js        computer opponents
    art.js       pixel art
    fx.js        canvas effects and sound
    tips.js      tooltips and help mode
    game.js      interface and turn flow
  tests/
    rules.js
    balance.js
```

- `public/` keeps tests off the published site. Paths are relative, and the game must run on GitHub Pages as published by `home/build.mjs`. Scripts load as plain files in the browser and through `module.exports` in Node, like `shaken-raft-v2`.
- The engine exposes new game, legal moves and apply move. Same seed and same moves always give the same game. Interface, computer opponents and tests all use it.
- Animations replay engine results and never hold game state.
- The game is saved after each confirmed turn, under `localStorage` keys starting with `night-sushi-market:`. A damaged or outdated save is discarded with a message.

## 9. Checks

**Rules tests:** collecting, the token limit and returns, holding with no wasabi left, locked row reductions, payment with wasabi, sliding, empty decks, one and several visitors, passing (from a constructed state), equal turns and tiebreaks.

**Simulations**, at least 2,000 seeded games for each of 2 and 3 players:
- Tokens are always conserved and never negative.
- Every game ends. Typical length is 18-30 turns per player.
- With equal computer players, each seat wins within 5 percentage points of its fair share.
- Hard beats easy in at least 75% of 2-player games.
- No dish appears in winning hands far more often than others from its counter.

If a check fails, the builder may change prices, points, deck sizes, visitor sets, ingredient supply and computer scoring. Changing the 20-point target, the 10-token limit, the 3-dish hold limit or the action rules needs the owner's agreement.

**On screen:** full PvP and PvE games at every listed size, using touch, mouse and keyboard, with reduced motion on and off.

## 10. Left to the builder

Exact prices, dish names, visitor names and sets, art details, animation timing and computer scoring weights, within the limits above.
