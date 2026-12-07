# 2026-12-07 | claude | Idea: keep only master + staging

Verdict:   BUILD NOW (answers part of open question 5)
Why:       6 branches across 2 laptops caused the drift. All 6 are one straight line, so 2 are enough.
Best path: fast-forward staging to the latest commit, delete staging_v2 + the 3 feat/* branches
           (local + GitHub), tag the last fully tested point. master stays = live site until owner accepts + deploys.
Cost:      ~5 minutes, 0 commits lost (checked: every branch is fully inside feat/concept-look-and-rath).
Sources:   https://www.git-tower.com/learn/git/faq/delete-merged-branches
           https://community.atlassian.com/forums/Bitbucket-questions/Should-I-delete-merged-branches/qaq-p/1408775
           https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/dl.scm.2-keep-feature-branches-short-lived.html

## Evidence (git, 2026-12-07)
master (390dfda, T040) -> staging +28 -> staging_v2 +11 -> feat/t065-anime-look +14 -> feat/intensive-polish +7
-> feat/concept-look-and-rath +4 (+ brain commit bb332a2). No branch, local or on GitHub, has a commit missing from the latest.

## Plan
1. `staging` fast-forward to bb332a2 (no merge commit, no conflicts possible); push.
2. Tag `t072-tested` at 7279892 (last commit with tickets + 25/25 suites) as a bookmark before the unticketed Dec 6-7 work.
3. Delete staging_v2, feat/t065-anime-look, feat/intensive-polish, feat/concept-look-and-rath locally and on GitHub.
4. Drop this laptop's 2 stashes (identical leftovers + screenshot noise).
5. Record the switch in DECISIONS.md (replaces the 2026-11-19 "staging_v2" decision); rule in START_HERE:
   work on staging; master changes only on owner acceptance + deploy.
6. Other laptop, once: `git fetch --prune`, `git switch staging`, `git pull`, then delete its old local branches.
   If it has unpushed commits on an old branch, merge them into staging first.

## Risk
- Vercel production deploys from master (GitHub default branch) - INFERRED, not checked in the Vercel dashboard.
  Pushing staging may create a Vercel preview build, same as the feat/* pushes already did.
