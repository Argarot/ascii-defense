# Can a player stick with one tower?

The [final discovery study](../evidence/finals.csv) raised a question
about Escapement. In Direct fit, both Engineer and the fixed Escapement
list won 31 of 34 games where the starter had three parts in stock.
Where it had just one, Engineer won 24 of 30 and the list won 12.
Those groups contained different islands and armies. We followed up on
fresh fields using both stock levels on every island.

**Let a strong opener carry a run when its pieces come through.** Make
it easy to see which other weapon can use a promising find. On these
fields, all 20 rescues by Engineer came on draws with limited starter
supply. When the starter was well supplied the fixed list won one more.

| Escapement stock | Engineer wins (clean) | Trained list | Matched list | Engineer gains / losses vs trained |
| --- | ---: | ---: | ---: | ---: |
| Three parts | 46 (34) | 47 (33) | 47 (33) | 0 / 1 |
| One part | 37 (25) | 17 (6) | 17 (6) | 20 / 0 |

Each line uses the same 48 fields. Engineer bought at least one other
family in 7 of the 48 well-supplied draws and 46 of the limited draws.
This counts purchases, including neighbours for an existing build. It
cannot tell us how often a human would want to change course.

Holding the strategy fixed and comparing the three-part draw to the
one-part draw, the trained list gained 30 wins and lost none. Engineer
gained ten and lost one. Changing only the list's opening to match
Engineer left the Core at the same HP after every wave as the original
list on all 96 attempts.

## One island where the winner flipped

Try island 51006, army 52006. Each link opens the last wave. These are
selected examples of a reversal. Press Launch and check the Core.

- **Draw 448272, one part.** Both reach the last wave with 15 HP.
  [Engineer][limited-engineer] keeps the first two Escapements and
  adds four Yokes. It survives with 7 HP. [Six Escapements][limited-trained]
  lose the Core.
- **Draw 448273, three parts.** Both reach the last wave with 9 HP
  and six Escapements. [The trained list][full-trained] saves 7 HP.
  [Engineer][full-engineer] loses. Their first five sites and all three
  parts on every tower match at launch. The trained list puts the last
  Escapement on site 12. Engineer puts it on site 01.

## Matched test

Use generation five, Direct fit, islands 51001–51048 and armies
52001–52048 in order. For each island, draw a number from 100000 to
899999 using the seeded stream `stock-pair-v5`. Pair it with the nearest
draw where the starter has the opposite supply, breaking ties with the
next roll. Fix all 96 draws before launching a wave. Keep every loss.

- [Engineer](engineer.md) opens with one Escapement. It can bank Scrap,
  read the clues and buy another family.
- The [trained list](rival.md) buys two Escapements, repeats that purchase
  and takes only compatible finds. Use the exact [frozen plan](../evidence/finals.json).
- The matched list takes Engineer's opening action and hands every later
  purchase and fitting to the trained list. This checks how much depends
  on the first placement and banking 50 Scrap.

Each player repeats its opening on both draws. The test checks identical
opening commands and first-wave health. A well-stocked family has three
parts available in the pool. It might never see them all in hand.
Changing draws also changes other families, the shipment schedule and
the order of offers. This tests real deals under each supply condition.
It cannot isolate the effect of changing a single missing part.

Run `node studies/workshop/lab/stock.mjs` from the project root to write
`out/workshop/stock.json`. Compare [the recorded results](../evidence/stock.json)
including purchases by site, health after each wave and the original draw.

[full-engineer]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6NTEwMDYsImFybXkiOjUyMDA2LCJkcmF3Ijo0NDgyNzMsIm1vZGUiOiJkaXJlY3QiLCJzdGFydGVyIjoiZXNjYXBlbWVudCIsImJ1aWxkIjoiIiwidmVyc2lvbiI6NX0sW1siYnV5Iiw4LCJlc2NhcGVtZW50Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiYnV5IiwzLCJlc2NhcGVtZW50Il0sWyJmaXQiLDMsImVzY2FwZW1lbnQtcGF3bCJdLFsiZml0Iiw4LCJlc2NhcGVtZW50LXBhd2wiXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDYsImVzY2FwZW1lbnQiXSxbImZpdCIsMywiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsNiwiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsNiwiZXNjYXBlbWVudC1wYXdsIl0sWyJmaXQiLDgsImVzY2FwZW1lbnQtZmFuIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiYnV5IiwxMCwiZXNjYXBlbWVudCJdLFsiZml0IiwzLCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDYsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsOCwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0IiwxMCwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0IiwxMCwiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsMTAsImVzY2FwZW1lbnQtcGF3bCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDksImVzY2FwZW1lbnQiXSxbImZpdCIsOSwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0Iiw5LCJlc2NhcGVtZW50LWZhbiJdLFsiZml0Iiw5LCJlc2NhcGVtZW50LXBhd2wiXSxbIndhdmUiXSxbImNob29zZSIsLTFdLFsiYnV5IiwwLCJlc2NhcGVtZW50Il0sWyJmaXQiLDAsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsMCwiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsMCwiZXNjYXBlbWVudC1wYXdsIl1dXQ
[full-trained]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6NTEwMDYsImFybXkiOjUyMDA2LCJkcmF3Ijo0NDgyNzMsIm1vZGUiOiJkaXJlY3QiLCJzdGFydGVyIjoiZXNjYXBlbWVudCIsImJ1aWxkIjoiIiwidmVyc2lvbiI6NX0sW1siYnV5Iiw4LCJlc2NhcGVtZW50Il0sWyJidXkiLDEwLCJlc2NhcGVtZW50Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiZml0Iiw4LCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDEwLCJlc2NhcGVtZW50LXRocm93Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDBdLFsiYnV5Iiw2LCJlc2NhcGVtZW50Il0sWyJmaXQiLDgsImVzY2FwZW1lbnQtcGF3bCJdLFsiZml0IiwxMCwiZXNjYXBlbWVudC1wYXdsIl0sWyJmaXQiLDYsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsNiwiZXNjYXBlbWVudC1wYXdsIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiYnV5IiwzLCJlc2NhcGVtZW50Il0sWyJmaXQiLDgsImVzY2FwZW1lbnQtZmFuIl0sWyJmaXQiLDEwLCJlc2NhcGVtZW50LWZhbiJdLFsiZml0Iiw2LCJlc2NhcGVtZW50LWZhbiJdLFsiZml0IiwzLCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDMsImVzY2FwZW1lbnQtZmFuIl0sWyJmaXQiLDMsImVzY2FwZW1lbnQtcGF3bCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDksImVzY2FwZW1lbnQiXSxbImZpdCIsOSwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0Iiw5LCJlc2NhcGVtZW50LWZhbiJdLFsiZml0Iiw5LCJlc2NhcGVtZW50LXBhd2wiXSxbIndhdmUiXSxbImNob29zZSIsLTFdLFsiYnV5IiwxMSwiZXNjYXBlbWVudCJdLFsiZml0IiwxMSwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0IiwxMSwiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsMTEsImVzY2FwZW1lbnQtcGF3bCJdXV0
[limited-engineer]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6NTEwMDYsImFybXkiOjUyMDA2LCJkcmF3Ijo0NDgyNzIsIm1vZGUiOiJkaXJlY3QiLCJzdGFydGVyIjoiZXNjYXBlbWVudCIsImJ1aWxkIjoiIiwidmVyc2lvbiI6NX0sW1siYnV5Iiw4LCJlc2NhcGVtZW50Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiYnV5IiwzLCJlc2NhcGVtZW50Il0sWyJmaXQiLDMsImVzY2FwZW1lbnQtZWNobyJdLFsiZml0Iiw4LCJlc2NhcGVtZW50LWVjaG8iXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDYsInlva2UiXSxbImZpdCIsNiwieW9rZS1mb3JrIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5IiwxMCwieW9rZSJdLFsiZml0Iiw2LCJ5b2tlLXNuYXAiXSxbImZpdCIsMTAsInlva2UtZm9yayJdLFsiZml0IiwxMCwieW9rZS1zbmFwIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDBdLFsiYnV5Iiw5LCJ5b2tlIl0sWyJmaXQiLDYsInlva2Utc2NlbnQiXSxbImZpdCIsOSwieW9rZS1mb3JrIl0sWyJmaXQiLDksInlva2Utc25hcCJdLFsiZml0Iiw5LCJ5b2tlLXNjZW50Il0sWyJmaXQiLDEwLCJ5b2tlLXNjZW50Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbImJ1eSIsMCwieW9rZSJdLFsiZml0IiwwLCJ5b2tlLWZvcmsiXSxbImZpdCIsMCwieW9rZS1zbmFwIl0sWyJmaXQiLDAsInlva2Utc2NlbnQiXV1d
[limited-trained]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6NTEwMDYsImFybXkiOjUyMDA2LCJkcmF3Ijo0NDgyNzIsIm1vZGUiOiJkaXJlY3QiLCJzdGFydGVyIjoiZXNjYXBlbWVudCIsImJ1aWxkIjoiIiwidmVyc2lvbiI6NX0sW1siYnV5Iiw4LCJlc2NhcGVtZW50Il0sWyJidXkiLDEwLCJlc2NhcGVtZW50Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiZml0Iiw4LCJlc2NhcGVtZW50LWVjaG8iXSxbImZpdCIsMTAsImVzY2FwZW1lbnQtZWNobyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDYsImVzY2FwZW1lbnQiXSxbImZpdCIsNiwiZXNjYXBlbWVudC1lY2hvIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbImJ1eSIsMywiZXNjYXBlbWVudCJdLFsiZml0IiwzLCJlc2NhcGVtZW50LWVjaG8iXSxbIndhdmUiXSxbImNob29zZSIsLTFdLFsiYnV5Iiw5LCJlc2NhcGVtZW50Il0sWyJmaXQiLDksImVzY2FwZW1lbnQtZWNobyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDExLCJlc2NhcGVtZW50Il0sWyJmaXQiLDExLCJlc2NhcGVtZW50LWVjaG8iXV1d
