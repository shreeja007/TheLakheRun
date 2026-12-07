# Pre-commit check: feat/t065-anime-look + uncommitted leftovers (2026-12-06, Claude)

Scope: last overnight commits (T065–T068, QA fixes) plus the uncommitted R3-01 guard and `?anime=dark` mode.
Machine: Windows 11, headless Chrome 158.0.8127.108 (auto-updated 2026-12-01) with SwiftShader. No real phone/GPU.

## Results
- `tsc --noEmit` and `npm run build`: pass.
- Full run, 24 suites against a race-enabled preview (`RACE_TEST_HOOKS=1`, port 4380): 21 pass on the first try.
- `test:escape`: intermittent. Fails at the rematch step when the machine is busy (3 of 6 early runs);
  passed 7 runs in a row once the machine was quieter (rematch running after ~5 s). Probable cause: the race
  server cancels a round when a "started" message arrives > 3 s late (anti-cheat window, unchanged since T042/T047).
  Not touched by the overnight work.
- `test:character-polish`: screenshot after the triple hop times out (one ~36 s frame in the software renderer).
  The **same failure happens on committed HEAD and on staging_v2**, so it was not caused by the overnight work.
  With a 2-minute screenshot timeout (scratch copy), all cases A–F pass on the current build.
- `test:delivery`: size checks pass (5.6 MB, 0 duplicates); start-up guard 2.5 s fails at ~3.0 s.
  staging_v2 measures the same (~3.0 s) today, so this is the machine, not a regression.
- Anime capture re-run (normal / `?anime=1` / `?anime=dark`, phone + desktop): 0 page errors. The blank
  `normal_desktop_pine.jpg` from 2026-11-20 was a one-off capture glitch; the re-take renders normally.

## Not verified
- Real Android phone, iPhone/Safari, real GPU.
- Why Chrome 158 SwiftShader produces a ~36 s frame (test-environment issue; may need longer test timeouts).

## Suggested follow-up (not started)
- Make the three tests tolerant of slow software rendering (longer screenshot/rematch timeouts, start-up guard
  measured on the machine's own baseline), so the suite is reliable again on this machine.
