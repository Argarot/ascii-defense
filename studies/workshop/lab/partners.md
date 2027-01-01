# When does a second weapon earn its site?

**Try [a Dynamo next to an Escapement][mix].** Press Launch wave. On island
38041 against Tow train the two towers keep all 15 Core HP. A [second
Dynamo][aa] leaves 3 HP. A [second Escapement][bb] leaves 2 HP.

The Dynamo on site 05 gets an extra charge when it fires while the
Escapement on site 08 is reloading. In turn, each overload can shorten
the mechanical tower’s reload by up to 0.4 seconds. Carbon brush triggered
35 times and Jump leads 24 times. Long throw changed the cut 11 times.
Fan belt never caught anyone outside the wire here.

Try Rewind wave, then select site 05 to remove Carbon brush. The defence
now finishes with 8 HP. Removing Jump leads instead leaves 11, and removing
both leaves 5. Starting again and removing both parts on the Escapement
instead still leaves 11 HP. A plain neighbour can be worth buying.

## Transfer to unfamiliar fields

On 48 new fields we held the sites, orientation and fittings rule fixed.
The mix finished with more HP than **both** duplicate defences 20 times,
with less than the stronger duplicate once, and tied the better one 27 times.
It saved 78 Core HP in total against that demanding comparison.

| First site | Second site | Survived | Undamaged |
|---|---|---:|---:|
| Dynamo | Dynamo | 45 | 17 |
| Escapement | Escapement | 47 | 20 |
| Dynamo | Escapement | 47 | 35 |
| Escapement | Dynamo | 47 | 37 |

The gain primarily protects health. No field required the mixed pair to
survive. On [38043 against Switchyard][reversal] the chosen layout leaves
4 HP, while [two Escapements][duplicate] leave 5. [Trading their sites][swap]
also recovers that point. Even 19 Carbon brush activations and 12 reloads
do not guarantee a better defence. On 38044 all four defences fell.

**Recommendation.** Retain the mutual recharge. Show the link when previewing
a different family within six tiles, then let the player judge whether the
new neighbour covers enough traffic. The [Dynamo tests](../weapons/signal.test.mjs)
and [repetitive buyer study](exploits.md) cover the danger of self-feeding
charge. This experiment grants the parts in advance. It cannot establish how
often the same build emerges in a Discovery run or whether the link is clear
to a human player.

## Reproduce

Run `sh tools/cloud.sh node studies/workshop/lab/partners.mjs` from the repo
root in Cloud. The [script](partners.mjs) writes `out/workshop/partners.json`.
Health arrays and replay links follow the table order above. Site indices in
the file start at zero. Replay links open immediately before launch. The quick
encounter title names the original preset. The two actual purchases replace it.

- Use the generation-four Workshop, wave five, 15 HP and unrestricted
  fittings. Clear the preset sites, spend 100 Scrap and equip the first
  listed kit of each family. A duplicate gets the same two parts twice.
- Take the site nearest (10, 6), then the available site nearest (15, 6)
  within six tiles of the first. If none is close, use the nearest remaining
  site. Keep the exact two sites for every team on that field.
- Screen all 45 distinct family pairs in both orientations on islands
  37001–37016. Use the island seed plus 800 as the army seed throughout,
  covering each army twice. Reuse the ten duplicate results per field.
  Rank by extra victories where both duplicates lose, then net HP against
  the stronger duplicate, then fewer losses where a duplicate wins.
  No mixed pairing rescued an otherwise lost field in this screen.
- Freeze the leader and its orientation before testing islands 38001–38048.
  For the winning orientation remove each part and each host’s fittings in turn.
  Removing Carbon brush reduced undamaged defences from 35 to 20. Removing
  Jump leads reduced them to 24. The two linked examples are selected
  extremes from this confirmation set.

[mix]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MzgwNDEsImFybXkiOjM4ODQxLCJkcmF3IjozODA0MSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoid2hlZWwxIiwidmVyc2lvbiI6NH0sW1sicmVzZXQiXSxbImJ1eSIsNCwiZHluYW1vIl0sWyJmaXQiLDQsImR5bmFtby1icnVzaCJdLFsiZml0Iiw0LCJkeW5hbW8tc3RhcnRlciJdLFsiYnV5Iiw3LCJlc2NhcGVtZW50Il0sWyJmaXQiLDcsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsNywiZXNjYXBlbWVudC1mYW4iXV1d
[aa]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MzgwNDEsImFybXkiOjM4ODQxLCJkcmF3IjozODA0MSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoid2hlZWwxIiwidmVyc2lvbiI6NH0sW1sicmVzZXQiXSxbImJ1eSIsNCwiZHluYW1vIl0sWyJmaXQiLDQsImR5bmFtby1icnVzaCJdLFsiZml0Iiw0LCJkeW5hbW8tc3RhcnRlciJdLFsiYnV5Iiw3LCJkeW5hbW8iXSxbImZpdCIsNywiZHluYW1vLWJydXNoIl0sWyJmaXQiLDcsImR5bmFtby1zdGFydGVyIl1dXQ
[bb]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MzgwNDEsImFybXkiOjM4ODQxLCJkcmF3IjozODA0MSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoid2hlZWwxIiwidmVyc2lvbiI6NH0sW1sicmVzZXQiXSxbImJ1eSIsNCwiZXNjYXBlbWVudCJdLFsiZml0Iiw0LCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDQsImVzY2FwZW1lbnQtZmFuIl0sWyJidXkiLDcsImVzY2FwZW1lbnQiXSxbImZpdCIsNywiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0Iiw3LCJlc2NhcGVtZW50LWZhbiJdXV0
[reversal]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MzgwNDMsImFybXkiOjM4ODQzLCJkcmF3IjozODA0MywibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoid2hlZWwxIiwidmVyc2lvbiI6NH0sW1sicmVzZXQiXSxbImJ1eSIsNCwiZHluYW1vIl0sWyJmaXQiLDQsImR5bmFtby1icnVzaCJdLFsiZml0Iiw0LCJkeW5hbW8tc3RhcnRlciJdLFsiYnV5Iiw2LCJlc2NhcGVtZW50Il0sWyJmaXQiLDYsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsNiwiZXNjYXBlbWVudC1mYW4iXV1d
[duplicate]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MzgwNDMsImFybXkiOjM4ODQzLCJkcmF3IjozODA0MywibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoid2hlZWwxIiwidmVyc2lvbiI6NH0sW1sicmVzZXQiXSxbImJ1eSIsNCwiZXNjYXBlbWVudCJdLFsiZml0Iiw0LCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDQsImVzY2FwZW1lbnQtZmFuIl0sWyJidXkiLDYsImVzY2FwZW1lbnQiXSxbImZpdCIsNiwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0Iiw2LCJlc2NhcGVtZW50LWZhbiJdXV0
[swap]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MzgwNDMsImFybXkiOjM4ODQzLCJkcmF3IjozODA0MywibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoid2hlZWwxIiwidmVyc2lvbiI6NH0sW1sicmVzZXQiXSxbImJ1eSIsNCwiZXNjYXBlbWVudCJdLFsiZml0Iiw0LCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDQsImVzY2FwZW1lbnQtZmFuIl0sWyJidXkiLDYsImR5bmFtbyJdLFsiZml0Iiw2LCJkeW5hbW8tYnJ1c2giXSxbImZpdCIsNiwiZHluYW1vLXN0YXJ0ZXIiXV1d
