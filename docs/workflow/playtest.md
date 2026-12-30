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

## Automated evidence

Use the [test guide](../development/testing.md). Run `npm run test:devices`
(Chromium), then `npm run test:devices:webkit` (WebKit) after the production
build. Record the cases actually exercised. A viewport in Playwright cannot
prove OS behaviour, physical touch, Safari compatibility or device performance.
Separate automated results, hands-on checks and outstanding hardware coverage.
Use real hardware for device claims. Document any missing release evidence.

## Manual checks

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
