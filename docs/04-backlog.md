# 04 · Backlog

Version 2 · 30 Dec 2026 · Updated at every gate · Version 2 adds B27 to B36 for the three nights, and B37 after the maker's play of them

Each row is one thing a person wants from the game, how we will know it is done, and how much it matters. Rules are in [02-game-design.md](02-game-design.md) and screens are in [03-user-flow.md](03-user-flow.md), so the "done when" column points there instead of repeating them.

Priority: **Must** means version 1 does not launch without it. **Should** goes in if there is time. **Could** waits for what the playtests show.

## Must

| ID | As a… | I want to… | Done when | Where |
|---|---|---|---|---|
| B01 | new player | understand what to do within 30 seconds | Three how-to cards show on a first visit and are skipped after that. Rosa has one need and free dumps. 4 of 5 playtesters get it unaided | Brief 1, gate C1 |
| B02 | player | see what the customer needs as a short checklist | The order shows one line per need, built from the customer data. Speech and order say the same thing | Brief 1 |
| B03 | player | see the forecast change the moment I pour | The chart and every order line update on each pour, with the number behind each tick or cross | Brief 1 |
| B04 | player | know what a mistake costs before I make it | No undo. The Dump button shows its price. The tip never drops below $0 | Brief 1 |
| B05 | player | find out what really happened after I serve | The result shows the real curve, each order line, the tip and the body type. A wrong body type pick shows both curves and one line of why | Brief 1 |
| B06 | player | work out a customer's body type from what they say | From customer 5 a three-way switch changes the forecast. It is hidden before that and starts on Average each time | Brief 1 |
| B07 | player | handle orders that are about more than caffeine | ICED, HOT and NO COFFEE are checked from ingredient tags and shown as order lines | Brief 1 |
| B08 | player | see how my shift went | End of shift shows happy customers, tips, rank and one square per customer | Brief 1 |
| B09 | player | show my result to friends without spoiling it | Copy result puts the score, the squares and the link on the clipboard. If copying fails, the text shows in a box | Brief 1 |
| B10 | player | try again for a better score | Play again starts the same night at customer 1 | Brief 1 |
| B11 | visitor on a small screen | be told why the game looks wrong | Under 1040 px wide a notice says "Best played on a computer", with a way to continue anyway | Brief 1 |
| B12 | any visitor | know this is a game, not medical advice | "A just-for-fun simulation, not health advice" shows on Title and on End of shift | Brief 1 |
| B13 | product owner | see what a playtester did, step by step | Every step in doc 03, section 7 logs one event in the browser. Nothing leaves the browser | Brief 1 |
| B14 | product owner | change a number without breaking the balance | Numbers live in data files. `tools/balance.py` reprints the balance table, and fails if winning cups stop dropping from customer 1 to 6 or one cup wins all six | Brief 1, gate C2 |
| B15 | product owner | trust the math | Tests cover every worked example in doc 02, section 8 | Brief 1 |
| B27 | player | have something new to do after the first night | Three nights of six customers. A night opens when the one before is finished | Brief 4 |
| B28 | player | feel each night get harder | Nights 2 and 3 use the orders in doc 02, section 6. `tools/balance.py` prints one table per night and fails if a night is not harder than the one before | Brief 4, gate C2 |
| B29 | player | be recognised by my regulars | A customer who was happy last time says their body type. One who was not says so and gives nothing away | Brief 4 |
| B30 | player | have my tips count for something | Tips go into a wallet that is kept between visits. A night left half-way changes nothing | Brief 4 |
| B31 | stuck player | pay for a nudge instead of giving up | Hint names the next ingredient, or says to dump or serve, for $20 | Brief 4 |
| B32 | player who is not sure how a customer burns caffeine | ask them | Ask is free: the customer says their body type and the switch moves. Changed in brief 4b, after the maker's own play: it cost $10 before | Brief 4, 4b |
| B33 | player | make the cafe mine | Four pieces of furniture can be bought in the cafe. They show on the Title, Cafe and Play screens | Brief 4 |
| B34 | player | see where I stand across the nights | The cafe shows the best result of each night and the happy total out of 18 | Brief 4 |
| B35 | player | meet a night where the usual answer is gone | On night 3 Cold Brew is out: its button says OUT and Hint never names it | Brief 4 |
| B36 | playtest host | start a session from a clean slate | Reset progress on Title clears everything after one confirmation | Brief 4 |
| B37 | new player | spot which words are about body type | At a first meeting with a fast or slow burner, the clue is its own line in the speech bubble, marked in amber, and uses the word on the switch | Brief 4b |

## Should

| ID | As a… | I want to… | Done when | Where |
|---|---|---|---|---|
| B16 | player | play something that looks like a cafe, not a spreadsheet | Sprites from the style board replace the boxes: ingredients, cup with layers and ice cubes, eight customers with four faces, five props | Brief 2, and brief 4 for Leo and Ivy |
| B17 | player | see the drink build up as I pour | Each pour adds a layer or an ice cube to the cup | Brief 2 |
| B18 | person who gets the link | see a picture and a title before clicking | The link preview shows the logo and one line about the game | Brief 3 |
| B19 | player | have a reason to come back tomorrow | A daily shift that is the same for everyone. Decided after gate C1 | Not scheduled |
| B20 | player | share a picture, not only text | A result image can be saved or copied | Not scheduled |
| B21 | player | hear the cafe | Pour, serve and result sounds, with a mute button | Not scheduled |

## Could

| ID | Idea | Waits for |
|---|---|---|
| B22 | Endless mode with random customers | Playtesters asking for more after night 3 |
| B23 | Unlocking new ingredients, furniture that changes the rules | Playtesters asking for more after night 3 |
| B24 | Phone and tablet layout | Playtesters or friends who open the link on a phone |
| B25 | Vietnamese UI | A pixel font with Vietnamese marks. Jersey 10 has none |
| B26 | An analytics tool | An audience large enough for the numbers to mean something. The plan is in document 05 |

## Will not do in version 1

Alcohol, sugar, a timer, accounts, an online leaderboard, a backend, an analytics tool. The reasons are in [01-product-brief.md](01-product-brief.md).
