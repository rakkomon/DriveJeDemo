# P0: Merge revision-3 into pilot (Git Bash, you run these)

```bash
cd /c/Users/harre/Projects/DriveJe-Portal
git status                      # must be clean; stash or commit first
git fetch origin
git switch pilot
git log --oneline -1            # pilot tip (expect 3f10ed0 if nothing moved since)
git log --oneline pilot..revision-3 | head -20   # expect 14 commits, tip 0b1cab6 "Document revision-3 verification..."

git merge --ff-only revision-3   # should fast-forward to 0b1cab6; if it refuses, pilot moved: use
# git merge --no-ff revision-3 -m "Merge revision-3 into pilot"
# If conflicts: git status, resolve, git add <files>, git commit

npm ci
npm run                         # list the real script names
npm test -- --runInBand         # expect 90 suites, 490 tests
npm run test:emulator           # expect >= 78
npm run test:prototype          # expect >= 43
npm run portal:build            # the verified build command
npm run test:local              # 3 launcher safety tests

git log --oneline -3
```

Push only when everything is green (you push; Claude and Codex never do):

```bash
git push -u origin pilot
git tag -a pilot-baseline-2026-11-20 -m "pilot after revision-3 merge" && git push origin pilot-baseline-2026-11-20
```

Then ask Aldo for the Vercel preview of `pilot` pointing at staging (message in chat).

## Pattern for every later prompt

```bash
git switch pilot && git pull
git switch -c feat/learner-profile     # P1 is feat/learner-profile (P2: qa/ws1-unit, P3: qa/ws2-inspection, P4: ops/ws3-staging, P5: sec/ws4-pentest, P6: qa/ws5-e2e)
# ... run Codex ...
npm test && npm run test:emulator && npm run test:prototype && npm run test:local && npm run portal:build
git add -A && git commit -m "<summary>"
git switch pilot && git merge --no-ff feat/learner-profile && git push
```

Freeze on Tue 1 Dec:

```bash
git switch pilot && git pull
git tag -a pilot-rc1 -m "Feature freeze 1 Dec 2026" && git push origin pilot-rc1
```
