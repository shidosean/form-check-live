# MuscleSire

A live exercise coach that runs in the phone's browser. Prop the phone up, press start and train:
the page tracks your body on the phone, counts reps, measures each one against coaching standards
and speaks cues ("go deeper", "hips up", "chest up") while you move.

App: https://shidosean.github.io/form-check-live/ · Live coach: https://shidosean.github.io/form-check-live/live/

## What it does

- Body tracking on the device with MediaPipe Pose Landmarker (no video is uploaded)
- Rep counting with a state machine and a check for shallow reps that don't count
- Per-rep checks: depth, back angle against shin angle, body line, elbow drift, swinging, lockout, heel lift
- Spoken rep counts and cues, on-screen cue banner, depth meter, glowing working muscles
- Set summary with a score per rep and what to fix next set; optional marked-up video download
- Exercises: squat, bodyweight squat, goblet squat, lunge, push-up, plank, Romanian deadlift, deadlift, overhead press, dumbbell curl

Link straight to an exercise with `?ex=pushup` (any id from `js/engine.js`).

## Files

- `index.html`, `js/app.js`, `js/figure.js`, `data/exercises.json`: the full app (plan, exercise library with demos, clip form check on the phone, goals and nutrition)
- `live/`: the live coach

- `live/index.html`: live coach layout
- `live/js/engine.js`: the coaching engine (smoothing, rep counting, form rules, what to say); no browser APIs
- `live/js/app.js`: camera, tracker, drawing, voice, recording, summary
- `test/engine.test.js`: run `node test/engine.test.js`

## Notes

General coaching guidance, not medical advice. Thresholds follow the same standards as the
MuscleSire clip review (NSCA exercise technique guidance and the studies it cites).
