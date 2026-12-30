# 05 · Event log

Version 3 · 30 Dec 2026 · Version 1 of the game collects nothing. This page lists what the game logs in the browser, and what we would count if it ever went to a wide audience.

## Why no analytics in version 1

The game goes to a small circle of friends and playtesters, a few dozen people at most. Percentages from that few players would look exact and mean little. Watching five people play, and asking them four questions, tells us more. So the questions in the [product brief](01-product-brief.md) are answered by playtests, written up in the [playtest log](06-playtest-log.md).

The events stay in the game because they cost nothing and are useful in two ways: they show what a playtester did, step by step, and they are ready if the game ever needs real numbers.

## What the game logs

Every event is written to the browser console and kept in `window.__events` until the page is closed. Nothing is sent anywhere.

| Event | When | Properties |
|---|---|---|
| `shift_start` | A night starts: Start shift, Play in the cafe, or Play again | `night`, `shift` (1, 2, … since the page loaded) |
| `howto_done` | How to play is closed | `skipped` |
| `customer_shown` | A customer walks in | `customer`, `number`, `memory` (`happy`, `unhappy` or none) |
| `pour` | An ingredient goes in the cup | `customer`, `ingredient`, `inCup` |
| `dump` | The cup is dumped | `customer`, `cup` (what was thrown away), `dumps` |
| `body_type_change` | The switch is moved | `customer`, `body` |
| `help` | A hint is bought | `customer`, `kind` (`hint`), `price`, `said` (the ingredient, `dump` or `serve`) |
| `ask` | Ask is pressed | `customer`, `body` (the body type they said) |
| `serve` | The cup is served | `customer`, `cup`, `pickedBody`, `dumps`, `tip`, `face`, `lines` (each order line and whether it was met; a note line also says which note) |
| `shift_end` | End of night is reached | `night`, `happy`, `tips`, `rank`, `help` (times used), `wallet` |
| `buy` | Furniture is bought | `item`, `price`, `wallet` (after buying) |
| `share_copy` | Copy result is clicked | `copied` |
| `replay` | Play again is clicked | none |
| `reset` | Progress is reset | none |

Where each event fires is in [03-user-flow.md](03-user-flow.md), section 7.

## Use in a playtest

After a session, the log gives the exact order of pours, dumps and serves, so notes do not have to catch everything. In the browser console:

```
copy(JSON.stringify(window.__events))
```

Paste the result into a file named after the session. It holds ingredient and customer ids only, nothing about the person.

## What we would count with a real audience

Not built. Kept here so the thinking is not lost.

| Question | Number | How it would be counted |
|---|---|---|
| Do people who start a shift finish it? | Finish rate | `shift_end` count ÷ `shift_start` count |
| Does a score bring people back? | Replay rate | Players with a `replay` ÷ players with a `shift_end` |
| Do people share a result? | Share rate | Players with a `share_copy` ÷ players with a `shift_end` |
| Where do people give up? | Drop-off by customer | For shifts with no `shift_end`: the highest `number` seen in `customer_shown` |
| Which customers are too hard? | Happy rate by customer | Happy serves ÷ all serves, per customer |
| Do players find the body type switch? | Switch use | Serves for Sam and Nora where `pickedBody` is not `average` ÷ all serves for Sam and Nora |
| Do players go on after the first night? | Night 2 start rate | Players with a `shift_start` for night 2 ÷ players with a `shift_end` for night 1 |
| Where is help bought? | Help by customer | `help` count per night and customer |

It would need a tool that counts events without cookies, and `src/analytics.js` is the only file that would change.

## What we do not collect

No names, no accounts, no cookies, no free text. The browser's own storage keeps the player's progress: the wallet, furniture, the best result of each night, whether each customer was happy last time, and that How to play was seen. It never leaves the browser, and Reset progress clears it.
