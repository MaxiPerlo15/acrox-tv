# Promote full develop to main
Integration base: remote `main` `37845dbb9213be54b8e1c324e0b4e9eea9a366ba`; approved input: local `develop` `240ed6c961cb5749e7bc3c7b725e0dd142afa425`.
Scope is the full branch, not just the design. Integrate in an isolated same-clone worktree; do not take files from the dirty primary worktree.

## Specs

- S1: “Bien, mergea a main y verifica el redeploy en vercel”
- S2: “si, es todo”
- S3: “Algo que me acaba de decir Guillermo, para alta data tampoco estan bien definidos los sponsors porque fueron cambiando y demas, deberian verse igual que en mas que nutricion”

## Tasks

- T1 — S1, S2 — Resolve consent, privacy, and related test conflicts (worker `mxsbc78a-b-1qcr`) — commit: pending — all staged; focused checks passed; exact integration checks pending.
- T2 — S1, S2 — Resolve YouTube client and thumbnails, preserving legacy and scoped feeds (worker `mxsbc78t-c-9aa1`) — commit: pending — conflicts resolved and focused contracts passed.
- T3 — S1, S2 — Reconcile README's existing production and program guidance (parent) — commit: pending — conflict resolved and documentation contract passed.
- T4 — S1, S2, S3 — Verify the full merged candidate, independent high-risk checks and native review when due (parent/verify) — commit: pending.
- T5 — S1 — Promote the tested merge to remote `main` without rewriting history, then verify the exact Vercel production deployment (parent) — commit: pending.
- T6 — S3 — Show Alta Data in the same unconfirmed-sponsors state as Más que Nutrición, with one canonical accessible sponsor invitation and no unconfirmed brand names (worker `mxsbelur-e-15n3`) — commit: pending — in progress, to stage after merge-resolution commit.

## Log

- L1: Bien, mergea a main y verifica el redeploy en vercel
- L2: si, es todo
- L3: Git merge-tree shows nine conflict paths crossing consent, privacy, analytics tests, YouTube and documentation; the user requested depth and confirmed the full branch after the explanation. `main` and `develop` differ directly in 358 files, including 198 evidence files. Production currently serves `37845db`. Existing production `playlistItems` HTTP 400 is a separate incident, not a stated fix in this release.
- L4: Algo que me acaba de decir Guillermo, para alta data tampoco estan bien definidos los sponsors porque fueron cambiando y demas, deberian verse igual que en mas que nutricion
- L5: The full no-commit merge reproduced the nine forecast paths. README keeps both endpoint contracts. The YouTube worker preserved both routes and a null-safe thumbnail selector and reproduced RED with missing metadata in stage 3; 18 provider contracts and three Node cases passed. Parent staged only these resolved paths and README and confirmed 19 scoped contracts using the worktree's own Playwright package (a previous attempt loaded two installations and executed zero tests). At that point six consent conflict paths remained assigned. Sponsor fallback is an isolated visual/data change, not an API fix.
- L6: Consent worker resolved all six paths and preserved a single clean-URL analytics path, explicit focus, and one preference control. Focused RED found zero views after reacceptance instead of one; reset deduplication on revoke to fix it. Worker reported 15/15 Chromium tests and 7/7 Node tests in its scratch. Staged exact resolution tree `91980e9647850e1fead873a24bdcee5890e81cc5`; zero unresolved paths and scoped diff checks passed. This staged tree differs from approved develop in 19 paths (397 additions, 46 deletions), retaining main documentation, local SEO/content/hotfix and the tested merge resolutions. Exact staged-tree verification started; sponsor work remains unstaged and separate.
