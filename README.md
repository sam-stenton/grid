# Pip

Classroom and party games played on the projector and on students' phones. (Formerly "The Grid"; the web address still uses `/grid/`.)

Classroom games for GCSE, A level and Further Maths, played on the projector and on students' phones.

Students join at `https://YOUR-USERNAME.github.io/grid/join`.

## What's in here

| File | What it does |
|---|---|
| `index.html` | Pip on the projector: the home screen's three doors (**Party**, **Classroom** and, from November to early January, **Christmas**), the subject screen, all the games, the scoreboard and the **Offline | 📱 Online** switch. Each game is listed once in `GAMES` with the doors it appears behind; planned games are in `SOON` (a `SOON` entry can give `art`, an image path, to show box art on its Coming soon card, as Monkey Blast does with `img/monkey-blast/banner.webp`). |
| Leaderboard | The **Leaderboard** button in the top bar (or press **L**) shows the scores full screen, from any screen including the lobby: one slanted bar per team (or per player online without teams), and rows overtake each other as scores change. **+ Add a round** (also **+ Round** on the scoreboard) takes a round name (Music round, Best team name…) and each team's points at once. The **Rounds** tab breaks the totals down by round, with Undo for the last one; game podiums are logged as rounds too, and anything from the scoreboard's + and − shows as Other. Reset scores clears the rounds. |
| `join.html` | The page students open on their phones. The short link is `/join`. |
| `test.html` | A connection check. Open it on a student phone on the college Wi-Fi to confirm live play works there. |
| `js/firebase-config.js` | Your Firebase settings. Paste them in once. These values aren't secret. |
| `js/live.js` | The live connection layer. All games talk to Firebase through this file. |
| `database.rules.json` | The security rules. Paste them into Firebase → Realtime Database → Rules. |
| `css/pip.css` | The Pip look: a light stone page with white cards and one violet action per screen, plus a quiet dark option in Settings. Game lists are rows that scroll sideways and loop. |
| `css/pip-phone.css` | The same look on the phone page. |
| `js/chars.js` | The characters students pick when they join: three styles (Shapes, Animals, Symbols) of eight. Saved as `players/<id>/avatar` = `"style:n"`. |
| `js/settings.js` | The **Settings** gear in the top bar: appearance (dark, light, or match this computer), volume, lobby music, game music, sound effects, glow and reduce motion. Saved on each computer. |
| `js/quiz.js` and `css/quiz.css` | The **Quiz** on the projector: setup, each question with its reveal, the racing leaderboard, the podium and the summary. Listed in `GAMES` as `quiz`, behind all three doors. |
| `js/hotseat.js`, `css/hotseat.css` and `js/hotseat-words.js` | **Hot Seat** on the projector (Party and Christmas): setup, team turns with a timer, passes, a rule-break warning, turn and round results, and "play another round" with no repeated words. The word banks: Christmas (446) and General (538), each word easy, medium or hard. Pictures are optional: a word shows one if a file named after it is listed in `HotSeatPictures` (`img/hotseat/<word>.png`) or added on that computer with **Add pictures** (kept in the browser, never uploaded). |
| `js/quiz-phone.js` and `css/quiz-phone.css` | The Quiz on phones (loaded by `join.html`): four shape buttons, "Locked in", then right or wrong with points, rank and streak. |
| `questions/` | The question banks the Quiz reads: `index.json` (the catalogue) and one file per topic, with diagrams in `fig/`. Built from `questions/src/` by `questions/tools/build.py`; check a topic at `questions/preview.html`. See `questions/README.md`. |
| `js/mathfmt.js` and `css/maths.css` | The maths typesetting (stacked fractions, roots, italic variables) and diagram styles, shared by the projector and the question preview. |
| `js/saywhat.js`, `js/saywhat-mouth.js`, `js/saywhat-phrases.js` and `css/saywhat.css` | **Say What?** (Party and Christmas): the board shows made-up words that turn into a famous person or phrase when read aloud fast. The whole game happens inside one big mouth, which grows out of the box on the shelf: hints come out on the tongue, right answers turn teeth gold, and it snaps shut on time. A turn is one minute, with three hints; a phrase can be passed once its hint is showing (or the hints have run out). The team that's guessing reads from the board; the next team round holds the answers on their phones and taps Got it, Pass or Send hint. With only one phone or a second TV joined, that's the shared answer screen. With none, the board has a Show answer button. Seven packs (Adult is off until picked); played phrases stay out until a pack runs dry. |
| `js/saywhat-phone.js` and `css/saywhat-phone.css` | The Say What? answer screen (loaded by `join.html`), sized for a phone or a TV browser. |
| `js/auction.js`, `js/auction-lots.js` and `css/auction.css` | **Auction House** (Classroom): an evening sale of games of chance in its own green-and-brass look. Setup picks the sale (open auction, sealed bids, falling price or mixed), 3, 5 or 8 lots and the maths level; the teacher types the bids from the room or the whiteboards. Each lot is played out (dice, coins, cards, Plinko or a probability wheel) and its bill of sale shows the payout table and E(X). The lot bank has 68 lot types in 16 topics that roll fresh numbers every game, with E(X) worked out exactly. KaTeX (`vendor/katex/`, MIT) typesets the maths and is bundled, so it works offline. |
| `js/sound.js` and `audio/` | Background music (a lobby loop and a quieter game loop) and two short sounds: a player joining and a prize being won. Volume and on/off switches for each are in Settings. The music is original and free to use. |

## How live play works

1. The teacher clicks **📱 Online** on the projector and gets a 4-letter code and a QR code.
2. Students open `…/join`, type the code and their first name, pick a light (a colour) and a shape, and tap Join. No accounts are needed: each phone signs in anonymously.
3. The projector lists everyone who has joined. The teacher can remove anyone with ✕.
4. When the session ends, the room is wiped from the database.

**Testing with browser tabs:** open the join page as `…/join?tab` and every tab is a separate player, so a few tabs can stand in for a class of phones. (Normally every tab in one browser is the same player.)

The rules stop a phone from writing anything except its own name and score. Once a game locks, phones can't change their cards either, so changing the page can't be used to cheat.

## Data

Firebase stores only what a game needs: a first name, a score and, for some games, a card. Rooms are deleted when a session ends, and any left over are reused after 12 hours. The database runs in Belgium (europe-west1).
