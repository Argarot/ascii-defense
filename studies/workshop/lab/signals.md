# When should the player commit?

**Try revealing the suppliers over three drafts.** In generation five,
each of two opening pairs has one family with three parts in stock. Its
partner has one. Draft two names the two winners. Draft three adds the
other two well-stocked families. All four have the same parts available as
in generation four. Stock means a possible find, never a guaranteed deal.

## Try the same decision

[Open the first draft][first] or [jump to draft two][second]. Island 24012,
army 24212 and draw 24412 are a selected example from development. The
opening pairs are Foldgate or Last Wager, and Tumbler or Skipper. Buy
one Skipper, then check which supplier came through. Try each continuation
using the links to the launch that decided it.

- [Keep buying Skippers][stay] and the Core falls on wave six.
- [Move new spending to Tumblers][switch] and keep 8 HP.
- [Chase Yoke on the third draft][chase] and the Core falls on wave six.

The opposite lesson holds on island 25001. [Stay with Wreck Kiln][hold]
and lose on wave five, or [take Yoke on the third draft][turn] and finish
untouched. Six other cases on the confirmation panel went the other way.

## Independent comparison

Freeze the same [one-family priority list](manifest.mjs), site scoring,
component preferences, budget and opening Escapement. At a designated
draft, choose the highest-ranked family among the candidates or confirmed
suppliers, then give it all future purchases until the next designated draft.
Keep earlier towers. Never look ahead at future offers. A shift in priority
can change the following hands through the towers actually bought.

| Supply information and purchasing rule | Wins / 64 | Untouched | Paired gains / losses |
| --- | ---: | ---: | ---: |
| v4, inspect the full list once | 60 | 47 | — |
| v5, stick with the first guess | 42 | 28 | — |
| v5, read again on draft two | 53 | 35 | 11 / 0 vs first guess |
| v5, also re-evaluate on draft three | 48 | 32 | 1 / 6 vs reading twice |
| v5, defer the second purchase until draft two | 52 | 26 | 1 / 2 vs reading twice |

Reading twice changed purchase targets in 35 runs. It increased final HP in
16 and decreased it in two. The win over the first guess is useful evidence
for a consequential second decision. **A fixed list still wins 53/64 times
after consulting two signals.** The [forecast-aware player](player.md)
won 50/64, 27 untouched. Its opening, sites and preferences differ. No
human decision or enjoyment was measured.

### Alternatives screened in the lab

- Name two winners immediately, then two more. Following the first two won
  56 games. Checking again won 53, gaining four and losing seven.
- Show the stock status of only the families on the cards. Choose a ranked
  full-stock family among all those seen so far, falling back to Escapement.
  One look won 55. Three looks won 56, gaining two and losing one.
- Require an activation of a fitted part on wave two before the player can
  learn which two suppliers won. There were 43 activations across 64 runs
  when counted once per run. This gate cost five wins and gained none
  against unconditional confirmation. Leave it out.

## Reproduce

From the repository root run `node studies/workshop/lab/signals.mjs`.
The [script](signals.mjs) uses Direct fit with 64 fresh input triples.
Start at island 25001, army 25201 and draw 25401. Increase all three IDs
by one together. Keep every loss. This measures variation across 64 coupled
triples and cannot isolate island differences from army or draw differences.
The first 32 exploratory cases used base 23000. The next 48 used base
24000. Neither contributes to the table.

[first]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MjQwMTIsImFybXkiOjI0MjEyLCJkcmF3IjoyNDQxMiwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJlc2NhcGVtZW50IiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjo1fSxbWyJidXkiLDUsImVzY2FwZW1lbnQiXSxbIndhdmUiXV1d

[second]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MjQwMTIsImFybXkiOjI0MjEyLCJkcmF3IjoyNDQxMiwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJlc2NhcGVtZW50IiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjo1fSxbWyJidXkiLDUsImVzY2FwZW1lbnQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDgsIndoZWVsIl0sWyJmaXQiLDUsImVzY2FwZW1lbnQtZmFuIl0sWyJ3YXZlIl1dXQ

[stay]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MjQwMTIsImFybXkiOjI0MjEyLCJkcmF3IjoyNDQxMiwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJlc2NhcGVtZW50IiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjo1fSxbWyJidXkiLDUsImVzY2FwZW1lbnQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDgsIndoZWVsIl0sWyJmaXQiLDUsImVzY2FwZW1lbnQtZmFuIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5Iiw5LCJ3aGVlbCJdLFsiZml0Iiw4LCJ3aGVlbC1idXJyIl0sWyJmaXQiLDksIndoZWVsLWJ1cnIiXSxbIndhdmUiXSxbImNob29zZSIsLTFdLFsiYnV5IiwwLCJ3aGVlbCJdLFsiZml0IiwwLCJ3aGVlbC1idXJyIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbImJ1eSIsNCwid2hlZWwiXSxbImZpdCIsNCwid2hlZWwtYnVyciJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDcsIndoZWVsIl0sWyJmaXQiLDcsIndoZWVsLWJ1cnIiXV1d

[switch]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MjQwMTIsImFybXkiOjI0MjEyLCJkcmF3IjoyNDQxMiwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJlc2NhcGVtZW50IiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjo1fSxbWyJidXkiLDUsImVzY2FwZW1lbnQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDgsIndoZWVsIl0sWyJmaXQiLDUsImVzY2FwZW1lbnQtZmFuIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiYnV5Iiw5LCJ0b3NzIl0sWyJmaXQiLDksInRvc3MtbmV0Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5IiwwLCJ0b3NzIl0sWyJmaXQiLDksInRvc3MtZnVzZSJdLFsiZml0IiwwLCJ0b3NzLW5ldCJdLFsiZml0IiwwLCJ0b3NzLWZ1c2UiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDQsInRvc3MiXSxbImZpdCIsOSwidG9zcy1za2lkIl0sWyJmaXQiLDAsInRvc3Mtc2tpZCJdLFsiZml0Iiw0LCJ0b3NzLW5ldCJdLFsiZml0Iiw0LCJ0b3NzLWZ1c2UiXSxbImZpdCIsNCwidG9zcy1za2lkIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbImJ1eSIsNywidG9zcyJdLFsiZml0Iiw3LCJ0b3NzLW5ldCJdLFsiZml0Iiw3LCJ0b3NzLWZ1c2UiXSxbImZpdCIsNywidG9zcy1za2lkIl1dXQ

[chase]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MjQwMTIsImFybXkiOjI0MjEyLCJkcmF3IjoyNDQxMiwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJlc2NhcGVtZW50IiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjo1fSxbWyJidXkiLDUsImVzY2FwZW1lbnQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDgsIndoZWVsIl0sWyJmaXQiLDUsImVzY2FwZW1lbnQtZmFuIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiYnV5Iiw5LCJ0b3NzIl0sWyJmaXQiLDksInRvc3MtbmV0Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbImJ1eSIsMCwieW9rZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDQsInlva2UiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDcsInlva2UiXSxbImZpdCIsMCwieW9rZS1zbmFwIl0sWyJmaXQiLDQsInlva2Utc25hcCJdLFsiZml0Iiw3LCJ5b2tlLXNuYXAiXV1d

[hold]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MjUwMDEsImFybXkiOjI1MjAxLCJkcmF3IjoyNTQwMSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJlc2NhcGVtZW50IiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjo1fSxbWyJidXkiLDYsImVzY2FwZW1lbnQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDQsImVzY2FwZW1lbnQiXSxbImZpdCIsNiwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0Iiw0LCJlc2NhcGVtZW50LXRocm93Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDBdLFsiYnV5IiwyLCJraWxuIl0sWyJmaXQiLDIsImtpbG4tcGVlbCJdLFsiZml0IiwyLCJraWxuLXdpbmNoIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDBdLFsiYnV5IiwxMCwia2lsbiJdLFsiZml0IiwyLCJraWxuLXJldHVybiJdLFsiZml0IiwxMCwia2lsbi1wZWVsIl0sWyJmaXQiLDEwLCJraWxuLXdpbmNoIl0sWyJmaXQiLDEwLCJraWxuLXJldHVybiJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDksImtpbG4iXSxbImZpdCIsOSwia2lsbi1wZWVsIl0sWyJmaXQiLDksImtpbG4td2luY2giXSxbImZpdCIsOSwia2lsbi1yZXR1cm4iXV1d

[turn]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MjUwMDEsImFybXkiOjI1MjAxLCJkcmF3IjoyNTQwMSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJlc2NhcGVtZW50IiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjo1fSxbWyJidXkiLDYsImVzY2FwZW1lbnQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDQsImVzY2FwZW1lbnQiXSxbImZpdCIsNiwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0Iiw0LCJlc2NhcGVtZW50LXRocm93Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDBdLFsiYnV5IiwyLCJraWxuIl0sWyJmaXQiLDIsImtpbG4tcGVlbCJdLFsiZml0IiwyLCJraWxuLXdpbmNoIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5IiwxMCwieW9rZSJdLFsiZml0IiwxMCwieW9rZS1mb3JrIl0sWyJmaXQiLDEwLCJ5b2tlLXNuYXAiXSxbIndhdmUiXSxbImNob29zZSIsLTFdLFsiYnV5Iiw5LCJ5b2tlIl0sWyJmaXQiLDksInlva2UtZm9yayJdLFsiZml0Iiw5LCJ5b2tlLXNuYXAiXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDMsInlva2UiXSxbImZpdCIsMTAsInlva2UtbGVkZ2VyIl0sWyJmaXQiLDksInlva2UtbGVkZ2VyIl0sWyJmaXQiLDMsInlva2UtZm9yayJdLFsiZml0IiwzLCJ5b2tlLXNuYXAiXSxbImZpdCIsMywieW9rZS1sZWRnZXIiXV1d
