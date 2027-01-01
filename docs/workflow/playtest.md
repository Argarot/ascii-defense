# Playable QA across devices

Start with the approved experience and one failure that would matter.
Record revision, URL, seed, mode, viewport, browser version, input and
expected behaviour. Use a disposable signed-out profile. A targeted fix
starts with the affected setup and another input method. Before public
playable delivery cover the matrix below. No single device sets the design.

| Context | Exercise |
| --- | --- |
| Phone | Narrow portrait and short landscape, thumb reach, browser bars, safe areas, accidental scroll and drag cancellation. |
| Tablet including iPad | Both orientations, touch without hover, pinch and pan near edges, controls after rotating during selection. |
| Windows laptop | Mouse and keyboard, browser zoom, small window, scaling and switching tabs. Check a supported Chromium browser. |
| Mac laptop | Trackpad gestures, keyboard, window resize, Safari focus and returning from sleep. |

## Preview a candidate

After [setup](../development/setup.md), choose one command at the repository
root. Each builds the production site and prints a link to The Crossing
on island 1. Remove the `seed` parameter and keep `cb` to test the
[Arsenal trial](../../studies/arsenal/README.md) at the same root.
Try `?arsenal=full`, `?arsenal=rotating` and `?arsenal=discovery`.
Add `&field=1` for matched starts or use `?field=1` alone for the older
[Field Workshop](../../studies/field/README.md).
Use `?workshop=1` for the [previous Workshop](../lab/workshop.md) and
`?classic=1` for The Crossing. Compare the same viewport. Verify the
projected island, camera, ASCII artwork and build panel. Start with
nothing built. Confirm a placement, launch and earn a discovery.
Check that one part fits different weapons. Load `#field/fire` and
`#field/grenade` on this build and compare wave six. Open an older
`#try/lanterns` link in the same tab and switch back.

- **On this machine** run `npm run candidate`. In Cloud use
  `sh tools/cloud.sh npm run candidate`. The link stays on that machine.
- **Across devices** run `npm run candidate -- --lan` on a laptop on
  trusted private Wi-Fi. Open the printed link on devices on that network.
  If several addresses appear, choose the laptop's Wi-Fi IPv4 address
  with `npm run candidate -- --lan --address <IP>`. Anyone who can reach
  that address and port can read the built site over unencrypted HTTP.
  Avoid public Wi-Fi, tunnels and port forwarding. Keep the address private.

The preview checks the served HTML, build record and entry bundle before
printing the link. Record the commit and bundle name. **DIRTY** means Git
detected local changes before or after the build. Its revision is unverified.
Repeat from a clean checkout for release evidence. Stop with
**Ctrl+C** before rebuilding or leaving the network. This command does
not publish anything. Follow [release](release.md) for public playtests.

## Automated evidence

Use the [test guide](../development/testing.md). After building, run
`node tools/arsenal-browser.mjs` to check the new trial on laptop,
phone and tablet layouts in Chromium and WebKit. After deployment repeat
with `node tools/arsenal-browser.mjs https://argarot.github.io/ascii-defense/`.
Use `npm run test:workshop:browser` separately for the previous Workshop.
In Cloud prefix the commands with `sh tools/cloud.sh`.

For The Crossing the gate includes
`npm run test:interactions` for pinch, rotation and interruption in
development Chromium. Run `npm run test:devices`
(Chromium), then `npm run test:devices:webkit` (WebKit) after the production
build. Record the cases actually exercised. A viewport in Playwright cannot
prove OS behaviour, physical touch, Safari compatibility or device performance.
Separate automated results, hands-on checks and outstanding hardware coverage.
Use real hardware for device claims. Document any missing release evidence.

## Manual checks

- **Test Arsenal.** Start with an empty board. Verify that weapon access
  matches the selected shop. Check both forecast waves before choosing a
  part. Compare `#arsenal/repeat` with `#arsenal/refit` at normal speed.
  Open the earlier replays in the same tab. Check that undo, retry,
  placement cancellation and free refits survive touch and keyboard input.
- **Test the Field Workshop.** Check free placement, paid foundations, the
  range warning, keyboard tile picker, changing an aim and both old and
  new replay links. Compare one, two and three approaches. Ask the player
  what they expect a fitted part to do before seeing it fire.
- **Test the previous Workshop.** Launch a prepared build, rewind the wave, change
  a part and compare the result. Open a shared link in a fresh profile.
  In Discovery, cancel a placement, buy a tower, earn and fit a part,
  then retry. Check the same actions with touch and keyboard.
- **Complete a decision.** On the same seed inspect a threat, select a
  coastal site, preview and cancel, build, launch, inspect, pause and retry.
  Exercise the changed path in a crowded fight. Verify a rejected purchase
  spends nothing and the visible effect matches the resulting state.
- **Reach the controls.** Check touch without hover and keyboard alone.
  Follow focus into and out of menus, check visible focus, names and states
  with assistive technology, readable contrast, non-colour cues and reduced
  motion. At 200% browser zoom look for clipped text or unreachable controls.
  Record limitations against the [current contract](../PRD.md#screens-learning-and-recovery).
- **Interrupt and recover.** Rotate or resize during a gesture. Switch
  tabs, lose focus, background and resume. Check camera, selection, island,
  funds and elapsed battle time against the applicable rules. Watch for a
  stuck drag, duplicate purchase or input passing through a menu. Distinguish
  a return to a live page from a reload.
- **Measure motion.** Compare the same busy encounter and camera on the
  same hardware before and after. Record a time window, displayed frames,
  distinct visible updates, stalls and input delay where measurable. Check
  the [motion targets](../PRD.md#interface-art-and-sound). Simulation ticks
  and a passing smoke test do not establish smoothness.

Report the smallest reproduction and impact, separately from judgement of
feel. Use the [stranger test](../STRANGER-TEST.md) for first-use claims.
Keep private recordings and identifying information out of public artifacts.

## Device result

Copy these lines into the review for each setup. Omit private addresses.

- [ ] Build, bundle, seed, mode and public link if applicable
- [ ] Physical or emulated device, OS, browser version, viewport, orientation and input
- [ ] Pass, fail or untested for controls, accessibility, interruption and motion
- [ ] Smallest failing steps, expected and observed result, impact and next check
