# When is changing course worth the cost?

The test starts with a family chosen from terrain and the visible army. It
keeps buying that family until the first Cargo offer arrives. The prediction
is that some of these offers rescue losing positions and others ruin good
ones. Accepting every shipment should have a real cost.

## Frozen comparison

Run `sh tools/cloud.sh node studies/workshop/lab/pivot.mjs` at the repository
root to write `out/workshop/pivot-v3.json`. This is a separate discovery panel.
It never loads showcase fittings or grants free money.

- Play Direct fit version 3. Pair island and army 16001–16016, using four fresh
  consecutive draws per island, 16101–16164 overall. Keep all 64 starts,
  including losses before the offer and offers the player cannot act on.
- Use [the informed opening](player.md) to choose a family. Rank sites using
  [the rival's fork rule](rival.md) for that opening weapon. Buy whenever
  affordable. Take the first compatible piece in catalogue order and fit every
  known part for that family, up to three. Decline unusable offers.
- At the first Cargo, split the same legal state. Stay follows the original
  plan. Switch takes the two-part shipment and uses the new family for all
  subsequent purchases. Preserve existing machines. Prefer parts for the
  new family in later drafts, then the old one. Ignore later Cargo.
- Isolate the pair by replaying Switch with neither shipment part fitted,
  each alone and both. The omitted parts stay in inventory. Record every
  action through the public replay interface. Keep future purchases on the
  same sites across alternatives and pay full price as each wave starts.
  The game may deal different cards to boards with different families.
  A loss can end spending early.
- Report the win difference in both directions and ties. Select examples
  preferring wins that require both pieces and losses where staying wins.
  Check that the links replay, and supply the pre-purchase state for branching.

This is a test of moving future spending from one family to another. It
does not optimise the new family's placement, force liquidation of the
opening towers or predict what a person would notice.

## Generation 3

All 64 starts reached the first shipment and could afford it. Each row uses
the same 64 starts. Four draws share each island and army.

| Future purchases | Wins | Untouched Core |
| --- | ---: | ---: |
| Stay with opening family | 45 | 34 |
| Switch without fitting either Cargo part | 39 | 21 |
| Switch with first part | 46 | 26 |
| Switch with second part | 45 | 26 |
| Switch with both | 57 | 38 |

**16 rescues and 4 reversals.** Both strategies survived 41 times and
both lost 3 times. Of the 16 rescues, eight survived the switch even with
neither Cargo part equipped. Only one required fitting both. A free matching
pair can hide the contribution of the new weapon and subsequent offers.

### A rescue worth playing

[Open island 16010 before the decision](https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MTYwMTAsImFybXkiOjE2MDEwLCJkcmF3IjoxNjEzNywibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJraWxuIiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjozfSxbWyJidXkiLDcsImtpbG4iXSxbImJ1eSIsMSwia2lsbiJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsNywia2lsbi1iZWxsb3dzIl0sWyJmaXQiLDEsImtpbG4tYmVsbG93cyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImJ1eSIsNSwia2lsbiJdLFsiZml0Iiw3LCJraWxuLXdpbmNoIl0sWyJmaXQiLDEsImtpbG4td2luY2giXSxbImZpdCIsNSwia2lsbi1iZWxsb3dzIl0sWyJmaXQiLDUsImtpbG4td2luY2giXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDEwLCJraWxuIl0sWyJmaXQiLDcsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDUsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEwLCJraWxuLWJlbGxvd3MiXSxbImZpdCIsMTAsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEwLCJraWxuLXdpbmNoIl0sWyJ3YXZlIl1dXQ).
In draw 16137, four Wreck Kilns kept all 15 HP. Press **Open Forge** before
wave five. Take **Blood price** and spend 50 of the remaining 60 Scrap on a
Yoke at site 10. Fit Bloodhound and Old debts. Before wave six, take Extra
knot, purchase a second Yoke at site 12 and equip all three on both.

[Launch with the Yokes](https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MTYwMTAsImFybXkiOjE2MDEwLCJkcmF3IjoxNjEzNywibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJraWxuIiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjozfSxbWyJidXkiLDcsImtpbG4iXSxbImJ1eSIsMSwia2lsbiJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsNywia2lsbi1iZWxsb3dzIl0sWyJmaXQiLDEsImtpbG4tYmVsbG93cyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImJ1eSIsNSwia2lsbiJdLFsiZml0Iiw3LCJraWxuLXdpbmNoIl0sWyJmaXQiLDEsImtpbG4td2luY2giXSxbImZpdCIsNSwia2lsbi1iZWxsb3dzIl0sWyJmaXQiLDUsImtpbG4td2luY2giXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDEwLCJraWxuIl0sWyJmaXQiLDcsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDUsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEwLCJraWxuLWJlbGxvd3MiXSxbImZpdCIsMTAsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEwLCJraWxuLXdpbmNoIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiYnV5Iiw5LCJ5b2tlIl0sWyJmaXQiLDksInlva2Utc2NlbnQiXSxbImZpdCIsOSwieW9rZS1sZWRnZXIiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDExLCJ5b2tlIl0sWyJmaXQiLDksInlva2UtZm9yayJdLFsiZml0IiwxMSwieW9rZS1mb3JrIl0sWyJmaXQiLDExLCJ5b2tlLXNjZW50Il0sWyJmaXQiLDExLCJ5b2tlLWxlZGdlciJdXV0).
The last wave recorded 37 Bloodhound target changes and 27 Old debts
activations. The run finished on 10 HP. Leaving out either Cargo part
killed the Core even with Extra knot. Spending the same 100 Scrap on
[two more fully fitted Kilns](https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MTYwMTAsImFybXkiOjE2MDEwLCJkcmF3IjoxNjEzNywibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJraWxuIiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjozfSxbWyJidXkiLDcsImtpbG4iXSxbImJ1eSIsMSwia2lsbiJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsNywia2lsbi1iZWxsb3dzIl0sWyJmaXQiLDEsImtpbG4tYmVsbG93cyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImJ1eSIsNSwia2lsbiJdLFsiZml0Iiw3LCJraWxuLXdpbmNoIl0sWyJmaXQiLDEsImtpbG4td2luY2giXSxbImZpdCIsNSwia2lsbi1iZWxsb3dzIl0sWyJmaXQiLDUsImtpbG4td2luY2giXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDEwLCJraWxuIl0sWyJmaXQiLDcsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDUsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEwLCJraWxuLWJlbGxvd3MiXSxbImZpdCIsMTAsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDEwLCJraWxuLXdpbmNoIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbImJ1eSIsOSwia2lsbiJdLFsiZml0Iiw5LCJraWxuLWJlbGxvd3MiXSxbImZpdCIsOSwia2lsbi1yZXR1cm4iXSxbImZpdCIsOSwia2lsbi13aW5jaCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJidXkiLDExLCJraWxuIl0sWyJmaXQiLDExLCJraWxuLWJlbGxvd3MiXSxbImZpdCIsMTEsImtpbG4tcmV0dXJuIl0sWyJmaXQiLDExLCJraWxuLXdpbmNoIl1dXQ)
also lost.

### The opposite decision

[Open island 16005 before the decision](https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MTYwMDUsImFybXkiOjE2MDA1LCJkcmF3IjoxNjExOCwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ5b2tlIiwiYnVpbGQiOiIiLCJ2ZXJzaW9uIjozfSxbWyJidXkiLDUsInlva2UiXSxbImJ1eSIsNywieW9rZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsNSwieW9rZS1zY2VudCJdLFsiZml0Iiw3LCJ5b2tlLXNjZW50Il0sWyJ3YXZlIl1dXQ).
In draw 16118, two Yokes face Twin lights. Switching to Brake drum Kilns
before wave three lost on wave five. Staying with Yokes finished with
5 HP. Both lines started the decision with 15 HP and 80 Scrap.

Keep the ability to decline. In the next comparison, show the incoming
pair alongside an actual option for the current family. A compulsory gap
in local supplies can make switching look more attractive.

A later generation can be tested by passing its integer version to the
same command. Each version above 3 shifts both seed ranges forward by
1,000 to draw fresh examples. Use matched fields for a direct comparison
between versions.
