# MuscleSire: MakeHuman body rebuild (6 parts, about 1 hour each)

Goal: replace the smooth procedural 3D figure with the free MakeHuman body (CC0 base mesh,
163-bone skeleton, skin weights; github.com/makehumancommunity/makehuman, makehuman/data/3dobjs
and makehuman/data/rigs). Work happens ONLY on this branch (makehuman-body). The live site (main)
and the Claude app stay on the current body until Part 6 passes every check.

Rules: all boxes closed by default on open; keep the app uncluttered; male and female bodies;
no change to exercise data unless a move needs it.

1. Body prep: fetch base mesh + male/female targets, strip helper geometry, build male and
   female meshes, decimate, export compressed GLB (target about 0.5 MB each).
2. Skeleton fit, part A: load the GLB as a three.js SkinnedMesh; drive bones from the existing
   3D joints (hips, spine, neck, shoulders, elbows, wrists, knees, ankles) for the standing moves.
3. Skeleton fit, part B: floor, bench, kneeling, hanging and kettlebell moves; hands and feet
   planted; all 90 moves playing.
4. Muscle glow and labels: paint muscle regions on the new skin (from bone weights plus hand
   touch-up), blended glow, steady labels, secondary muscles.
5. Checks rebuilt for the new body: floor, floating, equipment, weights inside the body; fix
   every failure; contact sheets of all 90 moves at three points in the rep, both bodies.
6. Changeover: full app, live coach (corner demo) and layout tests on both copies; merge to
   main; update the website and the Claude app together.

Progress
- [ ] Part 1
- [ ] Part 2
- [ ] Part 3
- [ ] Part 4
- [ ] Part 5
- [ ] Part 6
