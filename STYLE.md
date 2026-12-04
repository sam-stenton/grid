# Pip house style

Pip should look and feel like a finished product people would pay for: calm, clean and obvious. **Every new or changed screen follows these rules.** If a screen breaks one, simplify the screen rather than the rule.

**Mock it up first.**
- The design system **Pip** (https://claude.ai/artifact/2TvhsKhswsuwFzGdtu7YGX) is the reference for colours, type, spacing and components.
- Every new game or screen is mocked up in Claude Design with that system, and the teacher approves the mockup before any code is written.
- Hot Seat's mockups: https://claude.ai/artifact/WW8DojMKKLAY7ujvGdpvHN.

## 1. One job per screen
- Each screen has **one main action**, the only indigo (primary) button. Everything else is quiet: a secondary button or a text link.
- If a screen needs a paragraph to explain it, the screen is wrong. Redesign it instead of adding text.

## 2. Ask as little as possible
- **Decide for the teacher.** Settle anything with a sensible default, and don't offer it as an option.
  - Hot Seat: the word bank follows the door (Christmas or Party), every run mixes all difficulties, and pictures always show.
- **Show at most 4–5 settings on a setup screen**, each as one row: a short label above a segmented control.
- **No toggles for rare cases.** No "show pictures", no "family mode", no difficulty pickers unless the game is about difficulty.
- **Never mention storage, uploads, files or "this computer"** on a game screen. Put admin things in Settings, if they're needed at all.

## 3. No instructions on screen
- **No hint paragraphs, key lists or "how this works" text** on game screens.
- Rules go behind one quiet **How to play** link that opens a dialog.
- Keyboard shortcuts work but aren't advertised. At most, a small key cap sits inside the button it belongs to.

## 4. Layout
- **Setup screens:** title and edition top-left, "How to play" top-right, then **one centred card**, max 760 px, with the settings.
  - The card ends with a footer: a one-line summary on the left ("**4 teams** · Team 1 goes first") and a normal-size primary button on the right, labelled with a plain verb ("Start game").
  - Never use a full-width button, and never put data in a button's label.
- **Game screens:** fit 1366×768 and 1920×1080 with no scrolling. The thing people must read (the word, the question, the timer) is the biggest thing on screen.
- **One card, or two at most, side by side.** No cards inside cards.
- **Generous space:** 16–24 px between items and about 32 px of padding inside cards.

## 5. Look
- **Colours and fonts:**
  - Stone page #F6F5F1 with white cards and soft shadows; no borders.
  - Pip indigo #4547C2 (dark theme #5E61D4) only for the main action and the selected state. Keep big areas of it rare: full-width bars and filled headers make it look cheap. (Changed from the brighter violet #5B5BF0 on 4 Dec 2026.)
  - Plus Jakarta Sans throughout. Headings are 800 weight and sentence case; labels are 14 px muted grey.
- **Team colour** (the --t0…--t5 lights) marks whose turn it is: a coloured panel, timer bar or button. It's never decoration.
- **Feedback colours:** amber for warnings, red (--bad) for penalties and the last 10 seconds, green (--good) for correct. Use them only for those meanings.
- **Corners:** cards 20–24 px, buttons 12–14 px, segmented controls 10 px.
- **No emoji in the interface.** No gradients or glows, except the team colour where it's live.

## 6. Words
- **Short, plain, sentence case.** "Start · Elves first", not "Click here to begin the game".
- **Name what will happen.** "Play round 2", "Finish Hot Seat".

## 7. Before shipping a screen
1. Screenshot it at 1366×768 and 1920×1080.
2. Count the controls and cut any that a default could replace.
3. Delete any explanatory sentence the screen can do without.
