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
- [x] Part 1 (1 Jan 2027): body/body.glb built by body/build_body.py (needs the MakeHuman repo's
  makehuman/data 3dobjs, rigs and targets/macrodetails). 13,380 points, 26,756 triangles, 68 bones
  (spine, neck, head, clavicle, shoulder, upper arm x2, forearm x2, wrist, 15 finger bones per hand,
  pelvis, thigh x2, shin x2, foot, toes). Male is the base shape (1.79 m), female is a morph target
  named 'female' (1.70 m). 0.72 MB, 0.50 MB gzipped. Bone names use _ not . (three.js strips dots).
  glTF extras hold each body's joint spots (head and tail of every bone) for part 2.
  body/view.html renders both bodies; skinning checked with a test pose.
  Notes for part 2:
  - Big arm raises crease at the top of the shoulder and the armpit. Smoothing the weights did not
    help (measured), so spread every arm raise over clavicle, shoulder01 and upperarm01 (shoulder
    rhythm), and move spine weights on the deltoid cap onto shoulder01 if it still creases.
  - The female morph moves the joints: rebuild bone rest positions and inverse bind matrices from
    extras.female at load, or the female body shifts when posed.
  - Chest still shows small nipple detail: cover it in part 4 with painted sports top and shorts.
- [x] Part 2 (1 Jan 2027): body/mhpose.js poses the body from the app's 3D joints (figure.js pose3 J):
  trunk frame from hips and pelvis-to-chest, shoulder twist spread over 5 spine bones, neck keeps the
  body's own angle plus the app's lean, two-bone IK for arms and legs (pole = app elbow/knee),
  shoulder rhythm (collarbone 12%, shoulder blade 18% of the arm's turn, scaled by arm height),
  wrist aimed 7 cm short of the app's grip point, feet aimed at the app's toe, relaxed finger curl.
  Male and female rebind at their own joint spots (setSex). body/test.html renders any moves
  (?ids=..&mix=..&sex=f&view=side). All 90 moves pose without errors; standing moves look right.
  Hip fix (after review): the glute (pelvis bone) follows the thigh 40% of the way, and the pelvis
  leans 25% less than the trunk with the spine rounding to make up the rest. Removes the folds where
  the bum meets the thigh in squats, deadlifts, lunges and single-leg RDLs.
  Notes for part 3:
  - Rounding the lower back shortens the reach a little: in deadlifts one hand can stop short of
    the bar. Let the shoulder blade reach further when the hand can't get there.
  - Palms turn the wrong way on some grips (curls, hammer curls, presses): add a forearm roll per
    grip (bar overhand/underhand, neutral, kettlebell handle) and a full-grip finger curl.
  - Lying, bench, floor and hanging moves need the benches, mat and bars in the test scene, and
    checks that the back sits on the bench and hands meet the bar.
  - Back squat hands: wide grip on the bar behind the neck; check once the bar is drawn.
- [x] Part 3 (1 Jan 2027): the new body is inside the app's real 3D scene (body/body3d.src.js, built to
  js/body3d.mjs on this branch only). It is OFF unless the page sets window.MH_BODY = true, so the
  branch files cannot change the live look by accident. body.glb is read by mhpose.js itself (no
  GLTFLoader). Grips per exercise (gripFor): overhand, underhand, neutral, flat (floor); forearm roll
  split one third upper forearm, two thirds lower; full finger wrap on handles, flat hands on the
  floor with the wrist bent back; shoulder blade reaches further when a hand can't reach (deadlift).
  body/sheet.html renders any moves exactly as the app draws them (?ids=..&mix=..&sex=f&v3=0&w=520).
  All 90 moves render with their equipment on both bodies, no errors.
  Notes for parts 4 and 5:
  - Female hair is missing (the old figure had a ponytail): add a simple hair shape in part 4.
  - Pads were fitted to the old body: leg press seat/back pad, back-extension pad and lying leg curl
    bench need refitting to the new body in part 5 (fitProps runs on the old shapes).
  - Turkish get-up floats off the mat; floor and float checks must measure the new skin in part 5.
  - Muscle glow and labels still use the old body (hidden): part 4.
- Alignment pass (2 Jan 2027, asked for after part 3; covers most of part 5):
  every check now measures the new body's real skin. body3d's pose() returns the new skin split into
  the old part names (hand, fore, upper, delt, torso, hipB, thigh, knee, shin, ankleB, foot, head,
  neck), so the floor, floating, equipment, weight and pad-fitting code all work on it unchanged.
  Corrections measured on the skin each frame (mhPose, up to 9 passes, best pass kept):
  - feet: hips drop when a leg is too short to reach its foot; each standing foot settles on the floor
  - lying moves (hips or shoulders at 13-14 cm in the app's data): back set onto the floor
  - benches and seats: hips, thighs, back and head set onto the pad top (never shins or feet)
  - fists: wrist target moved until the middle of the fist is on the handle (damped, 0.55 per pass)
  - free weights (bar, dumbbells, kettlebells, handles, cables) are drawn in the real hand; fixed bars
    (pull-up bar, dip rails) stay put and the body moves to them; on dip rails the hand sits on top
  - hands never sink into the floor
  - pads the body leans on (machine back pads, rollers, preacher pad, back-extension pad) move in to
    touch it, then a normal fit pass checks nothing sinks in
  Results, all 90 moves, both bodies: floor 0, floating 0, inside equipment 0, inside weights 0,
  every hand within 3 cm of its grip, every pad in contact. Weights move at most 8 cm to reach the
  shorter new arms. Check scripts: body/mh_*.py (run against the branch on port 8771 with ?mh=1).
  At changeover: bump WF_VER in figure.js (cached weight fixes were made for the old body).
- [x] Part 4 (2 Jan 2027): body.glb now carries 18 muscle maps (_MUS0.._MUS4, the app's muscle names:
  quads, hams, adductors, hipflexors, calves, biceps, triceps, delts, forearms, chest, abs, obliques,
  lats, upperback, lowerback, glutes, serratus, traps) painted in the rest pose by bone region, height
  and angle round the limb or trunk, softened over the skin; and clothing maps (_CLOTH: shorts for
  both, sports top for the female). body3d: mhSkinMat (same red-orange blended glow as the old body,
  a little through the shorts), mhMuscles sets it from the exercise's muscle list, mhHair adds her
  hair cap and ponytail on the head bone. Labels come from the app's joints, unchanged.
  Also fixed: the lower back only rounds upright or bent over (chest facing forward/down), so lying
  face-up moves (bench press, skull crusher) lie flat instead of bridging.
  All five checks rerun after: floor 0, floating 0, equipment 0, weights 0, hands within 3 cm, pads touching.
- Body-shape pass (2 Jan 2027, after review "a few funny body shapes"):
  - Skinning is now a 50/50 blend of dual quaternion and linear skinning (mhpose dqsPatch, updateDQ,
    skinVertex for the CPU checks). Straight-line skinning alone squashed armpits and knees; dual
    quaternion alone bulged shoulders. The blend fixes both.
  - Sit-bone helper bones (glute_L/R, 7 cm below and 6 cm behind each hip joint) carry 75% of the
    lower bum's thigh weight and turn 70% with the thigh, so the bum no longer balloons and droops in
    squats, deadlifts and goblet squats. Zone edge blended over the skin (10 passes).
  - Crunch: new 'head' grip, hands beside the ears, elbows out wide, fingers round the back of the head.
  - Kettlebells get 1.2 cm extra clearance on the new body (they follow the real hand between samples).
  All checks rerun: floor 0, floating 0, equipment 0, weights 0, hands within 3 cm, pads touching.
  For part 6 (performance): the skin is measured on the processor in every pass of mhPose (13,380
  points, up to 9 passes per frame). Precompute the corrections per exercise, body and point in the
  rep (like the weight fixes, cached), and measure on every 3rd point except the hands.
- [x] Part 5 (2 Jan 2027):
  - Contact sheets of all 90 moves at the start and end of the rep, both bodies (mid-rep done in
    part 4): fixed the glute bridge (new 'side' grip: arms long on the floor, palms down, elbows
    bend out along the floor) and the step-up (the box was being treated as a seat: the body was
    lowered 21 cm). Steps and foot-only benches (step-up box, split-squat bench, bench-dip bench)
    are no longer seats.
  - Phone speed: the new body's corrections are worked out at 24 points per rep for every exercise
    and both bodies, and shipped with the app in data/body-fixes.json (48 KB over the network),
    together with the weight fixes and the pad fits (including stretched equipment legs). The
    figure blends the saved corrections each frame (pose3 gives o.mh, passed as spec.mhOpts), so
    drawing does no skin measuring. Timing in this test browser: a frame 54-63 ms (old body 72-89),
    first frame of an exercise about 60 ms (old body 75-123). Rebuild the file with
    body/build_fixes.py (then it runs compact_fixes.py) after any change to the body or the moves.
  - Solver fixes found on the way: the 'nothing below the floor' rule no longer counts standing feet
    or arms (elbows lift on their own, elift); hands lift at most 6 cm; benches only settle the body
    down (or lift it up to 3 cm), never 26 cm; each point starts from the previous point's answer.
  - Checks (all on the shipped, blended corrections): hands on grips 0 misses, pads touching (one
    2.2 cm gap: preacher pad, female), floating 0, inside equipment 0.
  Still to fix, first thing in part 6 (before the changeover):
  - body/mh_smooth.py finds 29 parts jumping 3-10 cm in one 1/48 step (e.g. leg raise hips, lateral
    raise and hammer curl hands, jumping jack hands, Turkish get-up, mountain climber): smooth the
    corrections through the rep and make the rules switch gradually instead of on/off.
  - Floor: feet 2 cm under at the very end of the suitcase carry, rack carry and waiter walk; 1 cm
    hand in the get-up, 1 cm foot in the push-up. Weights: 2 cm upper arm in the clean and press,
    1 cm torso in the sumo deadlift.
- [ ] Part 6

## Part 6 notes (fixes before the changeover)
- Pops: 29 parts jumped more than 3 cm in one step; now 6, all smooth fast moves (no snaps).
- App side: knees and elbows keep one bend side between two keys that agree; when keys disagree, the switch happens at the straighter key. Fixed keys: leg raise knees (were bending backwards), face pull elbows, dead bug, windmill and get-up free arm.
- New body: the foot-reach hip drop fades out as the foot rises (hanging moves jumped at exactly 20 cm); knees turn toward the app's way instead of mixing two opposite ways, and never point backwards; arms keep the Part 5 rule (checked against every grip).
- Corrections: first point solved twice; smoothing never lowers a needed hand or elbow lift.
- Checks: hands within 3-4 cm of grips, floating 0, props 0, floor 2 (get-up hand 3 cm, floor press hand 2 cm), weights 1 (glute bridge 1 cm).
