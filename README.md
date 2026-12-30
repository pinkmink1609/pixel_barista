# Pixel Barista: Night Shift ☕🌙

![Six customers lined up at the counter of a pixel-art cafe at night](assets/preview.png)

**It is 7 PM. Your first customer wants something cozy and a full night's sleep. Your last one has a ward to run until morning. You have eight ingredients, one cup, and no undo.**

A small pixel-art game about the one thing every barista secretly controls: when people fall asleep.

## ▶ Play

**https://pinkmink1609.github.io/pixel_barista/**

Best on a computer. No install, no sign-up. A night takes about five minutes.

## How a night goes

1. **A customer walks in and tells you their night.** "Exam at 8 AM. Keep me sharp until 1 AM, but I have to be asleep by 6."
2. **You pour.** Every pour redraws a 24-hour caffeine forecast. Keep them above the *sharp* line while they work, under the *sleep* line when they need bed, and never over the *jitters* line.
3. **You serve.** They leave happy, sleepy or wired, and tip accordingly.

Six customers a night, three nights, and each night is meaner than the last.

### Things you learn the hard way

- **Poured is poured.** You can dump the cup, but it comes out of your tip.
- **Milk slows everything down.** Sometimes that is the whole trick.
- **Not everyone is average.** Some people burn through caffeine in an hour. Some are still buzzing from lunch. They will tell you. Listen.
- **Regulars remember.** Ruin someone's night and they will bring it up.
- **On night 3 the Cold Brew runs out.** Good luck.

### The menu

| | Caffeine | Kicks in |
|---|---|---|
| Espresso | 64 mg | fast |
| Cold Brew | 100 mg | slow |
| Black Tea | 40 mg | fast |
| Matcha | 60 mg | slow |
| Decaf | 3 mg (yes, really) | fast |
| Cocoa | 10 mg | fast |
| Milk | 0 mg | slows everything else |
| Ice | 0 mg | makes it iced, which some people insist on |

### The regulars

Rosa wants her book and her bed. Mia has an exam. Tom drives all night. Dev is shipping and his hands shake. Sam streams until 4 and hates the taste of coffee. Nora has six more hours on the ward. Later you meet Leo, who has twins, and Ivy, who has a DJ set.

Make all six happy in one night and you are a **Night Shift Legend**. Make one happy and you are a **Decaf Disaster**. Tips buy hints when you are stuck, and furniture for the cafe when you are not.

## How it was made

The rules were written before any code, and every number in the game comes from one page: [the game design](docs/02-game-design.md).

A script then mixed **every possible cup** for every customer, 1,281 of them on a normal night, to check that each order can be won, that no single drink wins a whole night, and that the nights really do get harder: 462 winning cups on night 1, 238 on night 2, 152 on night 3.

After that the game was played, things turned out to be confusing, and they were fixed. Each of those changes is written down next to what caused it.

| Document | What is inside |
|---|---|
| [01 · Product brief](docs/01-product-brief.md) | Who the game is for, and the guesses it has to prove |
| [02 · Game design](docs/02-game-design.md) | The rulebook: every rule, every number, the balance tables |
| [03 · User flow](docs/03-user-flow.md) | Every screen, and what happens in the awkward cases |
| [04 · Backlog](docs/04-backlog.md) | What was built, as short user stories |
| [05 · Event log](docs/05-tracking-plan.md) | What the game notes down while you play (only in your own browser) |
| [06 · Playtest log](docs/06-playtest-log.md) | **The main record:** what people did, what changed because of it, and what was left alone |

It is plain HTML, CSS and JavaScript. No framework, no build step, no server.

## Run it yourself

```
python -m http.server 5173        then open http://localhost:5173
node --test                       the logic tests
python tools/balance.py           the balance tables
```

Open it through the local server, not by double-clicking `index.html`.

## Good to know

- **This is a just-for-fun simulation, not health advice.** The caffeine curve is a simple model. Please do not plan your real sleep around a pixel nurse.
- **The game collects nothing.** No accounts, no cookies, no tracking. Your wallet and your furniture live in your own browser.
- Fonts: Press Start 2P and Jersey 10, both under the SIL Open Font License.
