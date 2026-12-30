# 03 · User flow: what the player sees and does

Version 2.1 · 30 Dec 2026 · Version 2 was approved 30 Dec 2026. Version 2.1 follows doc 02, version 2.1: the body type clue is a marked line, and Ask is free · Version 1 (one night, five screens) was approved earlier the same day at gate C0. Version 2 adds the cafe, the night card, the wallet, help and furniture.

This page follows a player from opening the link to finishing the third night. The rules and numbers live in [02-game-design.md](02-game-design.md).

## 1. The screens

There are seven screens. One night is meant to take about five minutes.

| Screen | What the player sees | What they can do | Where it leads |
|---|---|---|---|
| Title | Logo, the cafe at night, the line "A just-for-fun simulation, not health advice." | First visit: Start shift. With saved progress: Continue. Always: How to play. With saved progress: Reset progress | How to play on a first visit, otherwise the Cafe |
| How to play | Three short cards: read the order, pour and watch the forecast, serve | Got it. Skip. | Night 1 on a first visit, otherwise back where it was opened from |
| Cafe | The cafe with the furniture owned so far, the wallet, one card per night, the furniture shop | Play an open night. Buy furniture. | Night card, or straight to Play for night 1 |
| Night card | One card saying what is new tonight (nights 2 and 3 only) | Start | Play |
| Play | The customer and what they say, the order, the 24-hour forecast, the shelf of 8 ingredients, the cup, the wallet, the Hint and Ask buttons | Pour. Dump. Serve. Pay for a Hint. When the body type switch is shown: switch body type, or Ask for free. | Result |
| Result | The customer's face, the real curve, a tick or cross for each line of the order, the tip, the customer's body type | Next | Play for the next customer, or End of night after customer 6 |
| End of night | Happy customers out of 6, tips, rank, one square per customer, hints bought, the wallet, and the next night if it just opened | Copy result. Back to cafe. Play again. | Cafe, or the same night again |

```mermaid
flowchart LR
  T["Title"] -->|"Start shift, first visit"| H["How to play"]
  T -->|"Continue"| C["Cafe"]
  H -->|"Got it"| P["Play"]
  C -->|"Play night 1"| P
  C -->|"Play night 2 or 3"| N["Night card"]
  N -->|"Start"| P
  P -->|"Serve"| R["Result"]
  R -->|"Next customer"| P
  R -->|"After customer 6"| E["End of night"]
  E -->|"Back to cafe"| C
  E -->|"Play again"| P
```

## 2. First visit

The goal for a first visit: the player understands what to do within 30 seconds, without anyone explaining. So a new player goes straight into night 1. The wallet is on the top bar from the first customer, so the price of a hint means something. The cafe and the other nights show up after the first night, when there is something to spend and somewhere to go.

```mermaid
flowchart TD
  A["Open the link"] --> B{"Is the window at least 1040 px wide?"}
  B -->|"No"| C["Notice: best played on a computer"]
  C -->|"Continue anyway"| D["Title"]
  B -->|"Yes"| D
  D -->|"Start shift"| G["How to play: three cards"]
  G --> H["Night 1, customer 1"]
  H --> I["Rosa has one need and free dumps. The player learns to pour, read the chart and serve"]
  I --> J["Customer 2: Mia has two needs. The real game starts. The wallet now holds Rosa's tip, so Hint is on"]
  J --> K["End of night 1: the wallet, and night 2 is open"]
  K --> L["Cafe, for the first time"]
```

The three cards say:

1. **Read the order.** Every customer needs to be sharp at some hours and asleep at others.
2. **Pour and watch.** Each ingredient changes the caffeine forecast. Poured is poured: you can dump the cup, but it costs tips.
3. **Serve.** Meet every line of the order and they leave happy.

New things show up only when they are needed, each with a one-line tip next to it the first time:

| When | What appears | The tip |
|---|---|---|
| Night 1, customer 2 | Hint, now that there is money | "Stuck? A hint costs $20 from your wallet." |
| Night 1, customer 4 | The first order note | "ICED: the drink needs ice." |
| Night 1, customer 5 | The body type switch, the marked clue line and Ask | "Not everyone is average. The marked line tells you. Or ASK: it is free." |
| End of night 1 | The cafe and night 2 | "Tips are yours to spend. Night 2 is open." |

## 3. One customer

```mermaid
flowchart TD
  A["Customer walks in. Speech and order appear. On nights 2 and 3 a regular adds one line about last time"] --> B{"Is the body type switch shown?"}
  B -->|"Yes"| C["Set the forecast from the marked clue, the greeting or what you remember. Or Ask: it is free and sets it for you"]
  B -->|"No"| F["Pour an ingredient"]
  C --> F
  F --> G["Forecast redraws. Each line of the order shows a tick or a cross"]
  G --> I{"Happy with the forecast?"}
  I -->|"Not yet, and the cup has room"| F
  I -->|"Not sure what to pour"| X["Pay for a Hint: it names the next ingredient, or says to dump"]
  X --> F
  I -->|"No, the cup is wrong"| J["Dump the cup. 5 dollars off the tip"]
  J --> F
  I -->|"Yes, or good enough"| K["Serve"]
  K --> L["Result: real curve, each line of the order, tip, body type. The tip goes into the wallet"]
  L --> M["Next customer, or end of night"]
```

What the player should be able to tell at a glance on the Play screen:

- **What the customer wants:** the order, as one line per need.
- **Whether the cup works, and what is wrong if it does not:** a tick or cross on each line, with the number behind it ("lowest 66 mg", "33 mg at 6 AM"). A missed line shows the number at its worst moment and which way to go: "21 mg at 1 AM · needs more", "50 mg at 6 AM · needs less". The number and the time change with every pour. The level itself is on the chart, not in the text. The part of the curve that breaks the order is drawn in red.
- **Whether it is too much:** a warning row appears under the order when the peak goes over the jitter line ("JITTERS: peaks at 226 mg · needs less").
- **How much room is left:** the cup panel counts the pours ("IN THE CUP · 2 OF 5"). The drawing of the cup shows what is in it, not how many pours are left, because ice floats and is not a layer.
- **What a mistake costs:** the Dump button shows its price.
- **What a hint costs, and whether they can afford it:** the Hint button shows its price, and the wallet is on the top bar. The button is dimmed when the wallet is short.
- **How this customer burns caffeine:** on a first meeting with someone who is not average, the clue is its own line in the speech bubble, marked in amber like a highlighter. The Ask button has no price on it.
- **What is out tonight:** an ingredient that is out says OUT on its button.

## 4. End of night, the cafe and sharing

```mermaid
flowchart TD
  A["Result of customer 6"] -->|"Next"| B["End of night: happy customers, tips, rank, six squares, hints bought, wallet"]
  B --> C{"What next?"}
  C -->|"Copy result"| D["Text and link are copied. The button says Copied"]
  D --> E["Player pastes it into a chat or a post"]
  E --> F["A friend opens the link and lands on Title"]
  C -->|"Back to cafe"| G["Cafe"]
  C -->|"Play again"| H["The same night again"]
  G --> I{"In the cafe"}
  I -->|"Buy furniture"| J["The wallet goes down, the piece appears in the cafe"]
  J --> I
  I -->|"Play an open night"| K["Night card, then customer 1"]
  I -->|"Leave"| L["Progress is kept in the browser for next time"]
```

The copied text has no spoilers: it shows squares and a score, not recipes.

There are three reasons to play on, in the order a player meets them: the next night is open, a better result on a night already played, and money for the furniture still missing.

After night 3 the cafe shows all three nights side by side and the total of happy customers out of 18. There is no fourth night and no ending screen.

## 5. Screen sketches

Play screen. The frame is 1040 px wide.

```
+--------------------------------------------------------------------------------------+
| PIXEL BARISTA       NIGHT 2 · CUSTOMER 2/6       8:00 PM     TONIGHT $40  WALLET $70 |
+--------------------------------------+-----------------------------------------------+
|  [window]   [lamp]  .--------------. | 24H FORECAST          FAST | AVERAGE | SLOW    |
|                     | Demo at 9 AM, | | 120 - - - - - - - jitters - - - - - - - - - - |
|    (customer)       | so tonight I  | |        .--.                                    |
|                     | sleep...      | |  60 ../....'--.__  sharp zone                  |
|                     '--------------' |  35 ./            '''--.___  sleep zone        |
|                  [cup 2/5]  [plant]  |     8PM    12AM    4AM    8AM    12PM    4PM    |
| ============ counter =============== | THE ORDER                                      |
|                                      |  [v] SHARP 9 PM to midnight   lowest 67 mg     |
|                                      |  [v] ASLEEP by 6 AM           32 mg at 6 AM    |
|                                      |  [x] ICED                                      |
|                                      | [HINT $20] [ASK]  Try adding Ice.              |
+--------------------------------------+-----------------------------------------------+
| [Espresso] [Cold Brew] [Black Tea] [Matcha] [Decaf] [Milk] [Cocoa] [Ice] | IN THE CUP  |
|   64 mg     100 slow     40 mg     60 slow   3 mg slows all 10 mg   iced | Cold Brew   |
|                                                                          | Cocoa       |
|                                                                          | [DUMP -$5]  |
|                                                                          | [ SERVE ]   |
+--------------------------------------------------------------------------------------+
```

- The lamp and the plant are drawn only once they are bought. The clock and the bean jar have no place on this screen: they show on Title and in the cafe.
- The speech bubble holds up to three parts, each on its own line: a regular's greeting about last time, then the order, then the clue. The clue is the marked line. It is left out when the greeting has already said the body type.
- The body type switch sits at the top right of the forecast. When it is hidden (night 1, customers 1 to 4) that corner says AVERAGE PERSON, and Ask is not shown.
- The line next to the Hint and Ask buttons holds what they said for this customer. A hint shows until the cup changes. When there is no hint, the answer to Ask shows, if Ask was used. Otherwise the line is empty.
- An order with two notes and both other lines has four lines. The panel must hold four lines, the jitter warning and the help row without pushing the shelf down.

Result. It covers the right half of the Play screen, so the customer stays in view.

```
+-----------------------------------------------+
| DEV IS HAPPY                         TIP $40  |
| (the real curve, same chart)                  |
|  [v] SHARP 9 PM to midnight   lowest 67 mg    |
|  [v] ASLEEP by 6 AM           32 mg at 6 AM   |
|  [v] ICED                                     |
| Body type: average                            |
|                                   [ NEXT ]    |
+-----------------------------------------------+
```

If the forecast was set to the wrong body type, the result draws both curves and says why in one line: "Sam burns caffeine fast. It wore off by 3 AM."

End of night.

```
+-----------------------------------------------+
| NIGHT 2 OVER                                  |
| 5/6 HAPPY        $210 TIPS                    |
| SOLID BARISTA                                 |
| [#][#][#][~][#][#]                            |
| Tom $40 · Dev $40 · Rosa $40 · Mia $10 · ...  |
| Hints: 2                Wallet: $230          |
| Night 3 is open.                              |
| [ COPY RESULT ]  [ BACK TO CAFE ]  [ AGAIN ]  |
| A just-for-fun simulation, not health advice. |
+-----------------------------------------------+
```

Cafe.

```
+--------------------------------------------------------------------------------------+
| PIXEL BARISTA                 THE CAFE                                  WALLET $230  |
+--------------------------------------+-----------------------------------------------+
|  [window]  [clock]   [lamp]          | NIGHT 1 · FIRST SHIFT                          |
|                                      |  best 5/6 · $160   [#][#][#][~][#][#]  [PLAY]  |
|        [machine]  [jar]  [plant]     | NIGHT 2 · THE REGULARS                         |
| ============ counter =============== |  best 5/6 · $210   [#][#][#][~][#][#]  [PLAY]  |
|                                      | NIGHT 3 · THE TAP RUNS DRY                     |
|                                      |  not played yet                        [PLAY]  |
|                                      | Happy customers: 10 of 18                      |
+--------------------------------------+-----------------------------------------------+
| FURNITURE   [Lamp · OWNED]  [Plant · $90 BUY]  [Bean jar · $120 BUY]    [Clock · $150] |
+--------------------------------------------------------------------------------------+
```

- A night that is not open yet shows "Finish night 1 first" in place of the Play button.
- Furniture not yet owned is drawn as a dim outline in the cafe, so the player can see where it will go.
- A piece the wallet cannot pay for has a dimmed button.

Night card. The same card as How to play, with one card and a Start button:

```
+-----------------------------------------------+
| NIGHT 3 · THE TAP RUNS DRY                    |
| The Cold Brew ran out. Two new faces tonight, |
| and nobody wants shaky hands.                 |
|                                  [ START ]    |
+-----------------------------------------------+
```

## 6. Edge cases

| Situation | What happens |
|---|---|
| Cup is empty, or holds only ice | Serve is off, and the order shows no ticks or crosses. An ice-only cup says "Ice alone is not a drink" |
| Cup is full (5 of 5) | The shelf is off, and a short note says the cup is full |
| Cup is empty | Dump is off |
| Tip would go below $0 after dumps | It stops at $0 |
| Dump after picking a body type | The switch stays where the player put it. It goes back to Average only for the next customer |
| Serve with crosses still showing | Allowed. No "are you sure" pop-up |
| Served with every line met but over the jitter line | The result shows the jitter row too, so the $0 tip makes sense |
| Dumps cost part of the tip | The result shows one line: "1 dump: -$5" |
| How to play opened from Title | Got it goes back to Title, or into night 1 on a first visit |
| The link has a tag after `?` | The copied link drops it |
| Copy does not work in this browser | The text appears in a box to select and copy by hand |
| Window larger or smaller than the game frame (about 1040 × 710 px) | The whole frame is scaled to fill the window and centred, between 75% and 200% of its size. Below 75% the page scrolls |
| Milk in the cup | The cup panel says "Milk: everything kicks in slower" |
| Window narrower than 1040 px | Notice: "Best played on a computer", with a Continue anyway button |
| An ingredient is out tonight | Its button is off for the whole night and says OUT. Hint never names it |
| Wallet holds less than a hint costs | The Hint button is dimmed. Clicking it does nothing. Ask is free, so the wallet never turns it off |
| Night 1, customer 1, while night 1 has never been finished | The Hint button is not shown at all. From customer 2 on, and on every later play, it is always shown, dimmed when the wallet is short |
| Hint with an empty cup | Works. It names the first ingredient of the smallest winning cup |
| Hint when the cup already wins | "This cup already works. Serve it." It still costs $20 |
| Hint when the cup cannot be saved | "This cup cannot be saved. Dump it." It still costs $20 |
| Hint after the forecast was set to the wrong body type | The hint follows the real body type, so it may disagree with the ticks on screen. It is not explained |
| Ask while a hint is showing | The answer to Ask takes the line and the hint is gone. There is room for one line |
| Ask | Free. The customer's answer shows next to the buttons ("Sam: I'm a fast burner.") and the switch moves there. Ask is then off for this customer. The player can still move the switch |
| A regular who was happy last time has said their body type | Ask still works, like for anyone else. The clue line is left out, because the greeting already says it |
| Pour or dump after a hint | The hint clears, because it was about the cup as it was. The money is not given back. If Ask was used for this customer, its answer shows again |
| Page is closed or refreshed in the middle of a night | The player comes back to Title. The night never happened: the wallet, hints bought and what customers remember are as they were when it started. First-time tips seen during that night show again. How to play does not: that it was seen is saved when it closes |
| Night played again | Tips are earned again. The best result of the night is replaced only by a better one: more happy customers, or the same number and more tips |
| A night is finished for the first time | The next night opens, and End of night says so |
| Buying furniture | The price leaves the wallet and the piece appears at once. There is no selling and no undo |
| Leo or Ivy on a replay of night 3 | They have been served before, so they add their line about last time like any regular |
| The longest speech with a line about last time | Must fit the bubble without covering the customer or the cup |
| A customer picture is missing | The name shows in its place and the game plays on |
| Returning player | Title shows Continue. How to play is not shown again, and stays reachable from Title |
| A player who only has the old "seen How to play" flag from the first build | Treated as a new player who has seen How to play: Start shift goes to night 1 |
| Reset progress | Asks "Start over? Your wallet, furniture and nights will be cleared." Yes clears everything, including the How to play flag |
| The browser will not keep data | The game plays as normal. Progress lasts until the page is closed |

## 7. What gets logged

Each step above writes one event to the browser console. Nothing is sent anywhere. The log shows what a playtester did, step by step. Names only here. The full list is in the event log (document 05).

| Step | Event |
|---|---|
| A night starts: Start shift, Play in the cafe, or Play again | `shift_start`, with the night and the number of the shift since the page loaded |
| How to play closed | `howto_done` |
| Customer appears | `customer_shown`, with what they remember of last time |
| Pour, dump, body type switch | `pour`, `dump`, `body_type_change` |
| Hint bought | `help`, with what it said |
| Ask | `ask`, with the customer and the body type they said |
| Serve | `serve`, with the cup, the tip and which lines were met |
| End of night reached | `shift_end`, with the night, the hints bought and the wallet |
| Furniture bought | `buy` |
| Copy result | `share_copy` |
| Play again | `replay`, then `shift_start` |
| Progress reset | `reset` |
