# 02 · Game design: how Night Shift works

Version 2.1 · 30 Dec 2026 · Version 2.0 was approved 30 Dec 2026. Version 2.1 makes body types easier to learn, after the maker's own play: the clue is a marked line of its own, and asking the customer is free · Version 1.2 (one night of six customers) was approved earlier the same day at gate C0. Version 2.0 adds nights 2 and 3, regulars who remember, the wallet, paid hints and furniture. Nothing about night 1 changes.

This page is the rulebook. Every number here is the number the game uses, and Claude Code builds the game from it.

## 1. The game in one minute

You run a small cafe on the night shift. Six customers come in, one per hour, from 7 PM to midnight. Each one tells you about their night: when they need to be awake and when they need to be asleep. You build a drink, the game shows how much caffeine will be in their body over the next 24 hours, and you serve it. Happy customers tip. After six customers the night is over and you get a score you can share.

There are three nights. The same people come back with new needs, and each night is harder than the one before. Tips go into a wallet, which pays for hints during a night and for furniture between nights.

The whole game is one idea: **caffeine does not switch off when you want it to.** Enough to keep someone sharp at 1 AM may still be there at 6 AM.

## 2. One customer, step by step

1. The customer walks in and says what they need. The same needs show up as a short checklist called the order.
2. You tap ingredients to pour them into the cup. The cup holds 5.
3. After every pour the forecast chart redraws, and each line of the order gets a tick or a cross.
4. Poured is poured. There is no undo. You can dump the cup and start again, but every dump takes $5 off this customer's tip.
5. You hit Serve. The game shows what really happened and the tip. Then the next customer walks in.

There is no timer. You serve each customer once. No second try.

If you are stuck, you can pay for a hint out of the wallet. If you are not sure how fast a customer burns caffeine, you can ask them, for free (section 7).

## 3. Ingredients

| Ingredient | Caffeine | Kicks in | Also |
|---|---|---|---|
| Espresso | 64 mg | fast | tastes of coffee |
| Cold Brew | 100 mg | slow | tastes of coffee, cold |
| Black Tea | 40 mg | fast | |
| Matcha | 60 mg | slow | |
| Decaf | 3 mg | fast | tastes of coffee |
| Milk | 0 | | makes everything in the cup kick in one step slower |
| Cocoa | 10 mg | fast | |
| Ice | 0 | | makes the drink iced, cold |

Cup rules:

- 1 to 5 ingredients. The same one can go in more than once.
- A cup with nothing but ice is not a drink, so Serve stays off.
- There are three speeds: fast, slow and slower. Milk moves everything in the cup one step down: fast becomes slow, and slow becomes slower. So milk always changes the cup, whatever is in it.
- More than one milk does not slow the cup further.
- A night can be out of an ingredient. Its button on the shelf is off for the whole night and says OUT.
- **Fast** peaks about 50 minutes after serving. **Slow** peaks a bit over 2 hours after. **Slower** peaks a bit over 3 hours after. The slower the drink, the lower the peak and the longer it hangs around.

## 4. The caffeine curve

Each ingredient adds its own hill to the chart: it rises as the drink kicks in, then falls as the body clears it. The game adds the hills together. The body clears half of what is left every few hours. That time is called the half-life, and it is 5 hours for an average person.

Three lines on the chart decide everything:

| Line | Level | What it means |
|---|---|---|
| Jitters | above 200 mg | Too much. Shaky hands, unhappy customer, no tip. |
| Sharp | 60 mg or more | Awake and focused. |
| Sleep | 35 mg or less | Able to fall asleep. |

Between 35 and 60 mg the customer is neither sharp nor able to sleep.

**The math, for anyone who wants to check by hand.** For one ingredient, `t` hours after serving:

```
amount(t) = mg × ka / (ka − ke) × ( e^(−ke × t) − e^(−ka × t) )

ka = 4 for fast, 1 for slow, 0.5 for slower
     with milk in the cup, fast ingredients use the slow value and slow ones use the slower value
ke = 0.693 / half-life          half-life = 5 h average, 3 h fast burner, 8 h slow burner
```

The game uses 0.693 exactly as written here, not a longer value of ln 2, so a hand check with this formula gives the game's numbers.

The game works this out every 15 minutes for 24 hours, adds up all the ingredients, and rounds to a whole mg (halves round up). The checks use the rounded numbers, so what the player sees is what gets judged.

**What is real and what is made up.**

- Real: an average half-life of about 5 hours, with people ranging from 1.5 to 9.5 hours, and a peak somewhere between 15 minutes and 2 hours after drinking (NCBI, checked 27 Dec).
- Real: too much caffeine can make the heart race. The FDA lists a faster heart rate and palpitations among the signs, and gives 400 mg a day as a general figure for adults. The game's 200 mg jitter line is a simpler, made-up version of that.
- Ballpark: the mg for each ingredient. They are typical values, rounded to make the game readable.
- Made up for the game: the three lines, the idea of slow drinks, milk slowing the whole cup, the three speeds, and the three body types.

A note on matcha, checked 28 Dec:

- Lab-tested matcha powders gave 53 to 72 mg of caffeine per serving, so 60 mg is a fair scoop. A cafe drink made with more powder can hold twice that, which is why matcha can hit hard.
- No study was found showing that matcha's caffeine is absorbed more slowly. Studies of L-theanine with caffeine look at how the mix feels, not at how fast the caffeine arrives. Slow matcha is a game rule.
- Very heavy tea drinking over a long time has been linked to low iron in case reports. That is outside a 24-hour game, so it is not modelled and the game says nothing about it.

Sources: [FDA on caffeine](https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much), [ConsumerLab matcha tests](https://www.consumerlab.com/news/Is+Matcha+a+Better+Form+of+Green+Tea/10_14_2015/), [L-theanine with caffeine study](https://pubmed.ncbi.nlm.nih.gov/18006208/), [green tea and iron case report](https://pubmed.ncbi.nlm.nih.gov/27830072/).

The game says so on screen: "A just-for-fun simulation, not health advice."

## 5. What customers ask for

- **SHARP from A to B.** At 60 mg or more for the whole stretch, checked every 15 minutes. The stretch never starts sooner than one hour after serving, because a drink needs time to kick in. From night 3 some stretches start two hours after serving, which gives slow drinks time to rise.
- **ASLEEP by T.** At 35 mg or less at T and from then on.
- **Order notes.** ICED: at least one Ice. HOT: no Ice and no Cold Brew. NO COFFEE: no Espresso, Cold Brew or Decaf. From night 2 an order can carry two notes. ICED and HOT never come together.
- **Jitter line.** 200 mg for most people. A customer who shakes easily has a lower line.
- **Body type.** Average (half-life 5 h), fast burner (3 h) or slow burner (8 h). A person's body type never changes. There are three ways to learn it, and none of them costs money:
  - **The clue.** The first time you meet someone who is not average, one line of what they say is about caffeine. It stands on its own line in the speech bubble, marked like a highlighter, and it uses the word on the switch: "I burn caffeine fast. Coffee never lasts on me." When they come back on a later night the clue is not repeated.
  - **The greeting.** A regular you made happy last time says their body type when they walk in (section 6).
  - **ASK.** One button, free, whenever the switch is shown. The customer says their body type and the switch moves to it (section 7).

The forecast shows an average person unless the player switches it to fast burner or slow burner, or asks. Picking the wrong body type is the one way a forecast full of ticks can still lose. On night 1 the switch stays hidden until customer 5, so new players have less to look at. On nights 2 and 3 it is there from the first customer.

## 6. Three nights

Each night is one shift: six customers, one per hour, from 7 PM to midnight. Night 2 opens when night 1 has been played to the end, whatever the score. Night 3 opens the same way after night 2. Any open night can be played again.

| Night | Name | Who comes | What is new |
|---|---|---|---|
| 1 | First shift | Rosa, Mia, Tom, Dev, Sam, Nora | The rules, one new idea per customer |
| 2 | The regulars | The same six, in a new order, with new needs | Everyone has a bedtime. Some orders carry two notes. The body type switch is on from the first customer, and nobody repeats their body type |
| 3 | The tap runs dry | Tom, Dev, Sam and Nora, plus two strangers: Leo and Ivy | No Cold Brew all night. Lower jitter lines. Sharp stretches that start late. Two body types to work out from scratch |

Before nights 2 and 3 one card says what is new:

- Night 2: "The regulars are back, and they expect you to know them. The body type switch is on from the first customer."
- Night 3: "The Cold Brew ran out. Two new faces tonight, and nobody wants shaky hands."

Times in brackets are hours after serving. That is how the data file stores them.

### Night 1 · First shift

| # | Arrives | Customer | What they say | The order | Body | New idea |
|---|---|---|---|---|---|---|
| 1 | 7 PM | Rosa, retiree | "Something cozy for my book, dear. I'm in bed by 10." | ASLEEP by 10 PM (3) | Average | The sleep line. Less can be right. Dumps are free here. |
| 2 | 8 PM | Mia, student | "Exam at 8 AM. Keep me sharp until 1 AM, but I have to be asleep by 6." | SHARP 9 PM to 1 AM (1 to 5), ASLEEP by 6 AM (10) | Average | Two needs pulling against each other. |
| 3 | 9 PM | Tom, night driver | "Long haul tonight. Eyes open until 5 AM, then I sleep at the depot by 9:30." | SHARP 10 PM to 5 AM (1 to 8), ASLEEP by 9:30 AM (12.5) | Average | A big dose, and the jitter line. |
| 4 | 10 PM | Dev, night coder | "Shipping tonight, I need to focus until 4. Go easy though, too much and my hands shake. Iced, please." | SHARP 11 PM to 4 AM (1 to 6), ICED, jitter line at 120 mg | Average | Slow drinks and milk flatten the peak. First order note. |
| 5 | 11 PM | Sam, streamer | "Stream runs till 4. And no coffee taste, please." Clue: "I burn caffeine fast. Coffee never lasts on me." | SHARP midnight to 4 AM (1 to 5), NO COFFEE | Fast burner | Body type. The Average forecast lies. |
| 6 | 12 AM | Nora, nurse | "Six more hours on the ward. Something hot. I need to be asleep by 2 PM." Clue: "I'm slow with caffeine. My lunchtime coffee is still with me at midnight." | SHARP 1 AM to 6 AM (1 to 6), ASLEEP by 2 PM (14), HOT | Slow burner | Everything at once. |

### Night 2 · The regulars

| # | Arrives | Customer | What they say | The order | Body |
|---|---|---|---|---|---|
| 1 | 7 PM | Tom | "Short run tonight, back by midnight. Make it hot, the cab heater's dead. I want to be asleep by 7." | SHARP 8 PM to midnight (1 to 5), ASLEEP by 7 AM (12), HOT | Average |
| 2 | 8 PM | Dev | "Demo at 9 AM, so tonight I sleep. Focus till midnight, asleep by 6. Iced, and easy on my hands." | SHARP 9 PM to midnight (1 to 4), ASLEEP by 6 AM (10), ICED, jitter line at 120 mg | Average |
| 3 | 9 PM | Rosa | "Doctor says no more coffee, dear. Something hot, then. Late for me tonight: bed by midnight." | ASLEEP by midnight (3), HOT, NO COFFEE | Average |
| 4 | 10 PM | Mia | "Finals week. Sharp until 4, asleep by 8. Careful, I've had so much coffee my hands are shaking." | SHARP 11 PM to 4 AM (1 to 6), ASLEEP by 8 AM (10), jitter line at 120 mg | Average |
| 5 | 11 PM | Sam | "Stream till 4 again, then I need to be asleep by 9. Iced this time. Still no coffee taste." | SHARP midnight to 4 AM (1 to 5), ASLEEP by 9 AM (10), ICED, NO COFFEE | Fast burner |
| 6 | 12 AM | Nora | "I've quit coffee. Something hot for six hours on the ward, and I need to be asleep by 3 PM." | SHARP 1 AM to 6 AM (1 to 6), ASLEEP by 3 PM (15), HOT, NO COFFEE | Slow burner |

Several regulars ask for something close to night 1, and the drink that worked then now fails. Mia's Espresso ×2 fades an hour too early. Dev's Cold Brew + Matcha + Ice keeps him up. Dumps cost $5 for everyone on this night, Rosa included.

### Night 3 · The tap runs dry

Cold Brew is out for the whole night.

| # | Arrives | Customer | What they say | The order | Body |
|---|---|---|---|---|---|
| 1 | 7 PM | Tom | "No Cold Brew? Rough. I'm driving until 2, then asleep by 7. Do what you can." | SHARP 8 PM to 2 AM (1 to 7), ASLEEP by 7 AM (12) | Average |
| 2 | 8 PM | Leo, new dad | "Twins. Feeds from 10 to 2. Something hot. No shaky hands, I'm holding babies." Clue: "I burn caffeine fast. Coffee's gone from me in an hour." | SHARP 10 PM to 2 AM (2 to 6), HOT, jitter line at 150 mg | Fast burner |
| 3 | 9 PM | Dev | "Crunch week, my hands are worse. Focus till 3, asleep by 8. Iced as always." | SHARP 10 PM to 3 AM (1 to 6), ASLEEP by 8 AM (11), ICED, jitter line at 100 mg | Average |
| 4 | 10 PM | Sam | "Going live at midnight, done at 4. No coffee taste. And not too strong, my aim goes shaky." | SHARP midnight to 4 AM (2 to 6), NO COFFEE, jitter line at 150 mg | Fast burner |
| 5 | 11 PM | Nora | "Heating's stuck on, the ward is boiling. Iced, no coffee. I'm on until 7, asleep by 3 PM." | SHARP midnight to 7 AM (1 to 8), ASLEEP by 3 PM (16), ICED, NO COFFEE | Slow burner |
| 6 | 12 AM | Ivy, DJ | "Set from 2 to 5, asleep by noon. Iced. No shaky hands on the decks." Clue: "I'm slow with caffeine. Lunchtime tea keeps me buzzing till bedtime." | SHARP 2 AM to 5 AM (2 to 5), ASLEEP by noon (12), ICED, jitter line at 120 mg | Slow burner |

Rosa and Mia do not come on night 3.

A clue is shown after the order, on its own marked line. It is left out when the greeting has already said the body type, which happens when Leo or Ivy come back happy on a replay of night 3.

### Regulars remember

The game remembers, for each person, whether the last drink you served them made them happy. It does not matter which night that was.

When a customer walks in on night 2 or 3, one short line is added in front of what they say, like a greeting:

- **Happy last time:** they greet you and say their body type outright.
- **Not happy last time:** they bring it up, and tell you nothing.
- **Never served before:** nothing is added. That is Leo and Ivy the first time night 3 is played.

The order, the tip and the judging are the same either way. Only what you are told changes. So a good night makes the next one easier to read, and a bad one leaves you to remember on your own, or to ask (ASK, section 7). On night 1 nothing is added, because that is where you meet them.

| Person | Role | Body | Says when happy last time | Says when not |
|---|---|---|---|---|
| Rosa | retiree | Average | "You did well by me, dear. I'm perfectly average." | "I was up half the night last time, dear." |
| Mia | student | Average | "Spot on last time. I'm average with caffeine." | "Last time did not go well. Just saying." |
| Tom | night driver | Average | "Good stuff last time. I'm an average burner." | "Last time cost me a night. Get it right." |
| Dev | night coder | Average | "Last one was perfect. I'm an average burner." | "My hands still remember last time." |
| Sam | streamer | Fast burner | "You nailed it before. Remember, I burn fast." | "Last stream was rough. Do better?" |
| Nora | nurse | Slow burner | "Slept well last time. I'm a slow burner." | "Last time was a long, bad day." |
| Leo | new dad | Fast burner | "Worked a treat. I told you, I burn fast." | "Last time the twins outlasted me." |
| Ivy | DJ | Slow burner | "Great set last time. I'm a slow burner." | "Last set was a mess. Try again." |

## 7. Tips, the wallet, help, ranks and sharing

### Tips

For each customer:

- $10 for every line of the order that is met. Each order note is its own line.
- $10 more if the customer is happy. A customer is happy when every line of the order is met and they never go over the jitter line.
- $5 off for every dump, never below $0. On night 1 Rosa's dumps are free.
- Over the jitter line at any point: $0 for that customer, whatever else went right.

| Night | Perfect night | Per customer |
|---|---|---|
| 1 | $180 | Rosa $20, Mia $30, Tom $30, Dev $30, Sam $30, Nora $40 |
| 2 | $250 | Tom $40, Dev $40, Rosa $40, Mia $30, Sam $50, Nora $50 |
| 3 | $220 | Tom $30, Leo $30, Dev $40, Sam $30, Nora $50, Ivy $40 |

### The wallet

- Every tip goes into the wallet the moment it is earned. Playing a night again earns again.
- The wallet starts at $0 and is kept between visits, in the browser.
- A night left half-way never happened. If the page is closed or refreshed before the end of the night, the wallet, the help bought and what customers remember all go back to how they were when the night started.

The wallet is spent on two things: hints during a night, and furniture between nights.

### Help

Two buttons on the Play screen. HINT is paid from the wallet at once, and is off when the wallet holds less than its price. ASK is free.

| Help | Price | What it does |
|---|---|---|
| HINT | $20 | Names the next ingredient to pour |
| ASK | Free | The customer says their body type, and the forecast switches to it |

**How HINT picks.** It looks at the cup as it is and at the customer's real body type, and at every cup that would make the customer happy and still holds everything already poured. Of those it takes the one that needs the fewest extra pours. Ties go to the cup that comes first when ingredients are listed in shelf order. Then it says one of three things:

- "Try adding Matcha." The first missing ingredient of that cup, in shelf order.
- "This cup cannot be saved. Dump it." No winning cup holds what is already poured.
- "This cup already works. Serve it."

All three cost $20. HINT never names an ingredient that is out for the night. Because it uses the real body type, a hint can disagree with a forecast that is set to the wrong body type. That is a clue in itself.

**ASK** is there whenever the body type switch is shown, for every customer. It costs nothing. The customer answers in one line ("Nora: I'm a slow burner.") and the switch moves to their body type. After that the button is off for this customer and the answer stays on screen. Knowing a customer's body type is not the puzzle, the drink is: so the game never makes the player pay or guess for it.

Neither changes the tip or the rank. The end of the night shows how many hints were bought, and so does the share text. ASK is not counted.

On a first play the wallet is empty at Rosa, so there is no hint for customer 1. She has free dumps instead.

### Furniture

The cafe starts with bare walls and the coffee machine. Four things can be bought in the cafe between nights. They change how the cafe looks, and nothing else.

| Furniture | Price |
|---|---|
| Lamp | $60 |
| Plant | $90 |
| Bean jar | $120 |
| Clock | $150 |

All four cost $420. Three perfect nights pay $650. So a player who needs no hints can fill the cafe in one pass, and a player who buys hints has a reason to play a night again.

### Ranks

One rank per night.

| Happy customers | Rank |
|---|---|
| 6 | Night Shift Legend |
| 4 or 5 | Solid Barista |
| 2 or 3 | Trainee |
| 0 or 1 | Decaf Disaster |

The game keeps the best result of each night. The cafe shows them side by side, with the total of happy customers out of 18.

The customer's face after serving is happy if the customer is happy. Otherwise it is the first of these that applies: wired (jitters, even with every line met), sleepy (not sharp), wired (cannot sleep), neutral (only an order note missed).

### Sharing

The share text is a few lines with one square per customer: green for happy, yellow for some lines met, red for none or jitters. It names the night. If hints were bought, a light bulb and the count follow the squares.

```
Pixel Barista: Night Shift
Night 2 · 5/6 happy · $210 tips
🟩🟩🟩🟨🟩🟩 💡2
(link)
```

## 8. Worked examples

These double as test cases. All amounts are in mg.

| Cup | Body | Peak | Amount at given hours after serving | Result |
|---|---|---|---|---|
| Espresso | Average | 57 | 1 h: 57 · 3 h: 44 · 5 h: 33 · 10 h: 17 | Rosa: 44 at 10 PM, not asleep |
| Black Tea | Average | 35 | 3 h: 27 | Rosa: asleep, wins |
| Espresso ×2 | Average | 113 | 1 h: 113 · 5 h: 66 · 10 h: 33 | Mia: sharp and asleep, wins |
| Espresso ×3 | Average | 170 | 5 h: 99 · 8 h: 66 · 10 h: 50 · 12.5 h: 35 | Mia: not asleep. Tom: wins |
| Espresso ×2 + Milk | Average | 93 | 1 h: 75 · 6 h: 64 · 10 h: 37 | Mia: 37 at 6 AM, not asleep |
| Cold Brew | Average | 73 | 1 h: 58 · 6 h: 50 | |
| Cold Brew + Milk | Average | 61 | 1 h: 37 · 6 h: 53 · 10 h: 34 | Milk makes it lower and later |
| Espresso ×4 | Average | 226 | | Jitters for anyone |
| Cold Brew ×2 | Average | 146 | 1 h: 117 · 8 h: 77 · 12.5 h: 41 | Tom: sharp, but not asleep |
| Cold Brew + Matcha + Ice | Average | 116 | 1 h: 93 · 6 h: 80 | Dev: wins |
| Cold Brew + Matcha + Milk + Ice | Average | 98 | 1 h: 58 · 6 h: 85 | Dev: 58 at 11 PM, not sharp yet |
| Cold Brew ×2 + Milk + Ice | Average | 122 | 1 h: 73 | Dev: over his 120 line |
| Matcha ×2 | Average | 87 | 1 h: 70 · 5 h: 69 | Looks fine for Sam on the Average forecast |
| Matcha ×2 | Fast burner | 77 | 1 h: 66 · 4 h: 59 · 5 h: 48 | Sam: wears off before 4 AM |
| Matcha ×3 | Fast burner | 116 | 1 h: 100 · 5 h: 72 | Sam: wins |
| Espresso ×3 | Slow burner | 176 | 6 h: 117 · 14 h: 58 | Nora: still 58 at 2 PM |
| Espresso + Black Tea | Slow burner | 96 | 1 h: 96 · 6 h: 63 · 14 h: 32 | Nora: wins |

Night 2:

| Cup | Body | Peak | Amount at given hours after serving | Result |
|---|---|---|---|---|
| Espresso ×2 | Average | 113 | 1 h: 113 · 5 h: 66 · 12 h: 25 | Tom: wins |
| Espresso ×3 | Average | 170 | 5 h: 99 · 12 h: 38 | Tom: 38 at 7 AM, not asleep |
| Cold Brew + Cocoa + Ice | Average | 80 | 1 h: 67 · 4 h: 71 · 10 h: 32 | Dev: wins |
| Cold Brew + Matcha + Ice | Average | 116 | 1 h: 93 · 4 h: 103 · 10 h: 46 | Dev: his night 1 drink, 46 at 6 AM |
| Black Tea | Average | 35 | 3 h: 27 | Rosa: wins |
| Matcha | Average | 44 | 3 h: 42 | Rosa: 42 at midnight, not asleep |
| Matcha ×2 | Average | 87 | 1 h: 70 · 6 h: 60 · 10 h: 35 | Mia: wins, with nothing to spare |
| Espresso ×2 | Average | 113 | 1 h: 113 · 6 h: 58 · 10 h: 33 | Mia: her night 1 drink, 58 at 4 AM |
| Matcha ×3 + Ice | Fast burner | 116 | 1 h: 100 · 5 h: 72 · 10 h: 23 | Sam: wins |
| Matcha ×2 + Ice | Fast burner | 77 | 1 h: 66 · 5 h: 48 · 10 h: 15 | Sam: fine on Average, 48 at 4 AM for him |
| Black Tea + Matcha | Slow burner | 81 | 1 h: 73 · 6 h: 63 · 15 h: 29 | Nora: wins |
| Matcha ×2 | Slow burner | 95 | 1 h: 72 · 6 h: 78 · 15 h: 36 | Nora: fine on Average (17 at 3 PM), 36 for her |

Night 3, with no Cold Brew:

| Cup | Body | Peak | Amount at given hours after serving | Result |
|---|---|---|---|---|
| Espresso ×2 + Black Tea | Average | 148 | 1 h: 148 · 7 h: 66 · 12 h: 33 | Tom: wins |
| Espresso ×3 | Average | 170 | 7 h: 75 · 12 h: 38 | Tom: his night 1 drink, 38 at 7 AM |
| Espresso ×3 + Milk | Fast burner | 124 | 2 h: 124 · 6 h: 62 | Leo: wins. Milk keeps the peak under his line and stretches the tail |
| Espresso ×3 | Fast burner | 161 | 2 h: 128 · 6 h: 51 | Leo: over his 150 line, and gone by 2 AM |
| Espresso ×2 + Matcha | Fast burner | 139 | 2 h: 124 · 6 h: 53 | Leo: fine on Average (88 at 2 AM), 53 for him |
| Matcha ×2 + Ice | Average | 87 | 1 h: 70 · 6 h: 60 · 11 h: 30 | Dev: wins |
| Espresso ×2 + Ice | Average | 113 | 1 h: 113 · 6 h: 58 | Dev: over his 100 line |
| Matcha ×3 + Cocoa | Fast burner | 123 | 2 h: 122 · 6 h: 61 | Sam: wins |
| Matcha ×3 | Fast burner | 116 | 2 h: 116 · 6 h: 58 | Sam: his night 1 drink, 58 at 4 AM |
| Matcha ×4 | Fast burner | 154 | 2 h: 154 · 6 h: 77 | Sam: over his 150 line |
| Matcha ×2 + Ice | Slow burner | 95 | 1 h: 72 · 8 h: 66 · 16 h: 33 | Nora: wins |
| Matcha ×3 + Ice | Slow burner | 143 | 8 h: 98 · 16 h: 49 | Nora: fine on Average (23 at 3 PM), 49 for her |
| Black Tea ×2 + Cocoa + Ice | Slow burner | 83 | 2 h: 77 · 5 h: 60 · 12 h: 33 | Ivy: wins |
| Black Tea ×2 + Ice | Slow burner | 73 | 2 h: 69 · 5 h: 53 · 12 h: 29 | Ivy: 53 at 5 AM, not sharp |
| Matcha ×2 + Ice | Slow burner | 95 | 2 h: 93 · 5 h: 84 · 12 h: 46 | Ivy: fine on Average (26 at noon), 46 for her |

What HINT says:

| Night, customer | In the cup | HINT says | Because the nearest winning cup is |
|---|---|---|---|
| 1, Mia | nothing | Try adding Espresso | Espresso ×2 |
| 1, Mia | Espresso ×2 | This cup already works | |
| 1, Mia | Espresso ×3 | This cup cannot be saved | |
| 1, Dev | Cold Brew | Try adding Black Tea | Cold Brew + Black Tea + Ice |
| 1, Dev | Milk | Try adding Espresso | Espresso ×2 + Milk + Ice |
| 1, Sam | Matcha ×2 | Try adding Black Tea | Black Tea + Matcha ×2 |
| 1, Nora | nothing | Try adding Espresso | Espresso + Black Tea |
| 1, Nora | Espresso ×2 | This cup cannot be saved | |
| 3, Leo | Espresso ×3 | Try adding Milk | Espresso ×3 + Milk |
| 3, Ivy | Black Tea + Ice | Try adding Black Tea | Black Tea ×2 + Cocoa + Ice |

## 9. Balance check

Every possible cup was tried against every customer of every night: all mixes of 1 to 5 ingredients, minus ice-only. That is 1,281 cups on nights 1 and 2, and 786 on night 3, where Cold Brew is out.

Night 1:

| Customer | Winning cups | Share | A simple cup that wins | A tempting cup that loses |
|---|---|---|---|---|
| 1 Rosa | 164 | 12.8% | Black Tea | Espresso: 44 mg at bedtime |
| 2 Mia | 85 | 6.6% | Espresso ×2 | Espresso ×3: 50 mg at 6 AM |
| 3 Tom | 79 | 6.2% | Espresso ×3 | Cold Brew ×2: 41 mg at 9:30 AM |
| 4 Dev | 69 | 5.4% | Cold Brew + Matcha + Ice | Espresso ×3 + Ice: peaks at 170, over his line |
| 5 Sam | 44 | 3.4% | Matcha ×3 | Matcha ×2: fine on Average, gone by 4 AM for him |
| 6 Nora | 21 | 1.6% | Espresso + Black Tea | Espresso ×3: fine on Average, 58 mg at 2 PM for her |

Night 2:

| Customer | Winning cups | Share | A simple cup that wins | A tempting cup that loses |
|---|---|---|---|---|
| 1 Tom | 113 | 8.8% | Espresso ×2 | Espresso ×3: 38 mg at 7 AM |
| 2 Dev | 60 | 4.7% | Cold Brew + Cocoa + Ice | Cold Brew + Matcha + Ice: 46 mg at 6 AM |
| 3 Rosa | 29 | 2.3% | Black Tea | Matcha: 42 mg at midnight |
| 4 Mia | 16 | 1.2% | Matcha ×2 | Espresso ×2: 58 mg at 4 AM |
| 5 Sam | 12 | 0.9% | Matcha ×3 + Ice | Matcha ×2 + Ice: fine on Average, 48 mg at 4 AM for him |
| 6 Nora | 8 | 0.6% | Black Tea + Matcha | Matcha ×2: fine on Average, 36 mg at 3 PM for her |

Night 3:

| Customer | Winning cups | Share | A simple cup that wins | A tempting cup that loses |
|---|---|---|---|---|
| 1 Tom | 62 | 7.9% | Espresso ×2 + Black Tea | Espresso ×3: 38 mg at 7 AM |
| 2 Leo | 38 | 4.8% | Espresso ×3 + Milk | Espresso ×2 + Matcha: fine on Average, 53 mg at 2 AM for him |
| 3 Dev | 19 | 2.4% | Matcha ×2 + Ice | Espresso ×2 + Ice: peaks at 113, over his line |
| 4 Sam | 17 | 2.2% | Matcha ×3 + Cocoa | Matcha ×3: 58 mg at 4 AM |
| 5 Nora | 10 | 1.3% | Matcha ×2 + Ice | Matcha ×3 + Ice: fine on Average, 49 mg at 3 PM for her |
| 6 Ivy | 6 | 0.8% | Black Tea ×2 + Cocoa + Ice | Matcha ×2 + Ice: fine on Average, 46 mg at noon for her |

What the three tables show together:

| | Night 1 | Night 2 | Night 3 |
|---|---|---|---|
| Winning cups, all six customers added up | 462 | 238 | 152 |
| Smallest winning cup, per customer | 1, 2, 2, 3, 3, 2 | 2, 3, 1, 2, 4, 2 | 3, 4, 3, 4, 3, 4 |
| Cups that look perfect on the Average forecast and lose | 204 | 52 | 260 |
| Cups that win all six | 0 | 0 | 0 |

- Inside each night, winning cups drop steadily from customer 1 to customer 6.
- From night to night, the total of winning cups drops. On night 3 no order can be won with fewer than three pours.
- No cup wins all six customers of a night.
- A first pour that breaks no order note never ruins an order: whatever goes in first, the order can still be won without dumping. The one exception is Rosa. On night 1 Espresso, Cold Brew or Matcha as a first pour cannot be saved, and her dumps are free. On night 2 it is Matcha, and the dump costs $5. Her lesson both times is that less can be right.
- Night 2 has the fewest forecast traps, because its two unusual body types are the ones the player already met. Night 3 has the most, because Leo and Ivy are new.

`tools/balance.py` must reproduce these tables. If a number in a data file changes, the tables get rerun.

## 10. Decisions made here

| Question | Decision | Why |
|---|---|---|
| Does the player see the chart before serving? | Yes, always, and it updates on every pour. | The chart is the fun part. Hiding it turns the game into guessing. |
| Then where is the challenge? | No undo, dumping costs tips, and two customers have a hidden body type. | With free undo the game is just fiddling until everything is green. |
| What does milk do to a drink that is already slow? | It makes it slower still. Milk moves every ingredient one step down. | In the first play, milk in a Cold Brew or Matcha cup did nothing, and a pour that does nothing is confusing. |
| Only caffeine, or taste too? | Caffeine is the only thing simulated. Three yes-or-no order notes were added. | Without them Ice, Milk, Decaf and Cocoa have no job. |
| Fixed customers or a new shift every day? | Fixed customers, three nights. | Everyone gets the same puzzle, so results can be compared and the balance can be checked cup by cup. |
| One night or several? | Three nights, each harder than the last. | With one night, playing again meant the same six answers. Nights give a second and third play something new. |
| New people every night, or the same ones? | Mostly the same people. Two strangers arrive on night 3. | Knowing a regular is the reward for paying attention: body types never change. The strangers make night 3 start from scratch again. |
| What do customers remember? | Whether the last drink made them happy. A happy regular says their body type outright. | Memory changes what you are told, never how you are judged, so each night still has one balance table. |
| What opens the next night? | Playing the night to the end, whatever the score. | Nobody gets stuck. A bad night costs money instead: fewer tips, so fewer hints and less furniture. |
| What are tips for? | Hints during a night, furniture between nights. | A score that buys something is a better reason to play well than a score alone. |
| How does the player learn a body type? | A marked clue line at the first meeting, a greeting from a happy regular, and a free ASK button. | In the maker's own play the clue was lost inside a long speech, and the only sure way to know was to pay $10. Body type is there to make the drink harder to mix, not to be a guessing game. |
| Does furniture change the rules? | No. It only changes how the cafe looks. | Tips and ranks stay comparable between players, and there is no upgrade that has to be balanced. |
| Why is HINT dearer than a dump? | A dump empties the cup. A hint tells you what to pour. | Solving a customer with hints alone costs more than their tip, so hints save a rank, not a wallet. |
| One try per customer, or retry? | One try, with part of the tip for part of the order. | Keeps a shift short. A better score is the reason to replay. |

**Things to watch in the playtest:** is "poured is poured" fun or annoying, do people spot the body type switch at customer 5, is a six-customer shift the right length, does anyone misread a number (6 and 8 look alike in the body font), do people go on to night 2 on their own, do they remember Sam and Nora, do they read the marked clue or press ASK, when do they reach for HINT, and do they buy furniture or save for help.

**Not in version 1:** sugar, alcohol, a timer, random or daily shifts, unlocking ingredients, customers who already had coffee today, furniture that changes the rules, more than three nights.
