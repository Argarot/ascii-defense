# One less Long throw saves the Core

[Open the loss][full]. Run wave six, rewind, select site **03** and
remove **Long throw**. [The edited defence][rescue] holds **10 HP**
instead of losing. Both versions produce 21 pulses that wave. Six
Lanterns slip past the original defence and one escapes the edited one.
Removing the part lets that Escapement cut to the leader again and
takes it out of the pool of reload receivers.

In the [final comparison](../evidence/finals.csv), Switchboard gave
[Engineer](engineer.md) five wins and cost one against Direct fit.
This is that loss. Island 41029, army 42029 and draw 43029 use generation
five. Both modes took identical actions. [Direct fit][direct] entered
wave six at 10 HP and finished at four. Switchboard entered with 13 HP
and fell despite 45 successful pulses over the run.

## What the wires changed

Keep the Switchboard opening, 13 HP and every fitting. Mute wires only
for the final wave in the lab. All four cases retain the parts' own effects.

| Live wires | Pulses | Lanterns through | Core HP |
| --- | ---: | ---: | ---: |
| None | 0 | 1 | 7 |
| Stop teeth → Long throw | 19 | 4 | 4 |
| Fan belt → Extra knot | 6 | 1 | 3 |
| Both | 21 | 6 | 0 |

Adding the second wire to the first produces just one Yoke strike. At
14.4 seconds the strike takes a Clasp from 45 to 35 HP and a Lantern
from 109 to 95. The Clasp dies at 15.9 seconds. With reload alone,
it survives at one HP. At 16.75 seconds the Escapement at site 08 pins
the **lower** road with both wires and the **upper** road with reload
alone. The next cuts now sweep different groups. Extra damage can change
later targeting. Counting pulses alone hides that trade.

The site 03 edit came from trying individual removals after seeing the
loss. It demonstrates a possible rescue. Whether a player could anticipate
it is open. Run `node studies/workshop/lab/wire-loss.mjs` to check the
four controlled outcomes, changed targets and three playable links.

[full]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6NDEwMjksImFybXkiOjQyMDI5LCJkcmF3Ijo0MzAyOSwibW9kZSI6InJlbGF5Iiwic3RhcnRlciI6ImVzY2FwZW1lbnQiLCJidWlsZCI6IiIsInZlcnNpb24iOjV9LFtbImJ1eSIsNywiZXNjYXBlbWVudCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImJ1eSIsNSwieW9rZSJdLFsiZml0Iiw3LCJlc2NhcGVtZW50LXBhd2wiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDIsImVzY2FwZW1lbnQiXSxbImZpdCIsMiwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0IiwyLCJlc2NhcGVtZW50LXBhd2wiXSxbImZpdCIsNywiZXNjYXBlbWVudC10aHJvdyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMTEsImVzY2FwZW1lbnQiXSxbImZpdCIsMiwiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsNywiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsMTEsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsMTEsImVzY2FwZW1lbnQtZmFuIl0sWyJmaXQiLDExLCJlc2NhcGVtZW50LXBhd2wiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDgsImVzY2FwZW1lbnQiXSxbImZpdCIsOCwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0Iiw4LCJlc2NhcGVtZW50LWZhbiJdLFsiZml0Iiw4LCJlc2NhcGVtZW50LXBhd2wiXSxbImZpdCIsNSwieW9rZS1mb3JrIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbImJ1eSIsMCwiZXNjYXBlbWVudCJdLFsiZml0IiwwLCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDAsImVzY2FwZW1lbnQtZmFuIl0sWyJmaXQiLDAsImVzY2FwZW1lbnQtcGF3bCJdXV0
[rescue]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6NDEwMjksImFybXkiOjQyMDI5LCJkcmF3Ijo0MzAyOSwibW9kZSI6InJlbGF5Iiwic3RhcnRlciI6ImVzY2FwZW1lbnQiLCJidWlsZCI6IiIsInZlcnNpb24iOjV9LFtbImJ1eSIsNywiZXNjYXBlbWVudCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImJ1eSIsNSwieW9rZSJdLFsiZml0Iiw3LCJlc2NhcGVtZW50LXBhd2wiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDIsImVzY2FwZW1lbnQiXSxbImZpdCIsMiwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0IiwyLCJlc2NhcGVtZW50LXBhd2wiXSxbImZpdCIsNywiZXNjYXBlbWVudC10aHJvdyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMTEsImVzY2FwZW1lbnQiXSxbImZpdCIsMiwiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsNywiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsMTEsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsMTEsImVzY2FwZW1lbnQtZmFuIl0sWyJmaXQiLDExLCJlc2NhcGVtZW50LXBhd2wiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDgsImVzY2FwZW1lbnQiXSxbImZpdCIsOCwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0Iiw4LCJlc2NhcGVtZW50LWZhbiJdLFsiZml0Iiw4LCJlc2NhcGVtZW50LXBhd2wiXSxbImZpdCIsNSwieW9rZS1mb3JrIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbImJ1eSIsMCwiZXNjYXBlbWVudCJdLFsiZml0IiwwLCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDAsImVzY2FwZW1lbnQtZmFuIl0sWyJmaXQiLDAsImVzY2FwZW1lbnQtcGF3bCJdLFsiZml0IiwyLCJlc2NhcGVtZW50LXRocm93Il1dXQ
[direct]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6NDEwMjksImFybXkiOjQyMDI5LCJkcmF3Ijo0MzAyOSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJlc2NhcGVtZW50IiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjo1fSxbWyJidXkiLDcsImVzY2FwZW1lbnQiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDUsInlva2UiXSxbImZpdCIsNywiZXNjYXBlbWVudC1wYXdsIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5IiwyLCJlc2NhcGVtZW50Il0sWyJmaXQiLDIsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsMiwiZXNjYXBlbWVudC1wYXdsIl0sWyJmaXQiLDcsImVzY2FwZW1lbnQtdGhyb3ciXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDExLCJlc2NhcGVtZW50Il0sWyJmaXQiLDIsImVzY2FwZW1lbnQtZmFuIl0sWyJmaXQiLDcsImVzY2FwZW1lbnQtZmFuIl0sWyJmaXQiLDExLCJlc2NhcGVtZW50LXRocm93Il0sWyJmaXQiLDExLCJlc2NhcGVtZW50LWZhbiJdLFsiZml0IiwxMSwiZXNjYXBlbWVudC1wYXdsIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5Iiw4LCJlc2NhcGVtZW50Il0sWyJmaXQiLDgsImVzY2FwZW1lbnQtdGhyb3ciXSxbImZpdCIsOCwiZXNjYXBlbWVudC1mYW4iXSxbImZpdCIsOCwiZXNjYXBlbWVudC1wYXdsIl0sWyJmaXQiLDUsInlva2UtZm9yayJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDAsImVzY2FwZW1lbnQiXSxbImZpdCIsMCwiZXNjYXBlbWVudC10aHJvdyJdLFsiZml0IiwwLCJlc2NhcGVtZW50LWZhbiJdLFsiZml0IiwwLCJlc2NhcGVtZW50LXBhd2wiXV1d
