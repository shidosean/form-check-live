/* MuscleSire Live: the coaching engine.
 * Pure logic, no DOM: smooths the tracked body points, picks the side facing the camera, counts reps,
 * measures each rep against coaching standards and decides what to say. Unit-tested in test/engine.test.js.
 * Landmark indices follow MediaPipe Pose (33 points). Coordinates must be aspect-correct (x scaled by width/height).
 */
(function (root) {
  'use strict';
  const IDX = {
    L: { ear: 7, shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 },
    R: { ear: 8, shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 },
  };
  const deg = r => r * 180 / Math.PI;
  const ang = (a, b, c) => {
    const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    const d = (v1[0] * v2[0] + v1[1] * v2[1]) / ((Math.hypot(...v1) * Math.hypot(...v2)) || 1);
    return deg(Math.acos(Math.max(-1, Math.min(1, d))));
  };
  /** angle of the line lo->hi from vertical, 0 = straight up (image y points down) */
  const fromVert = (lo, hi) => Math.abs(deg(Math.atan2(hi[0] - lo[0], lo[1] - hi[1])));
  /** signed lean of lo->hi: + = toward facing direction f */
  const leanSigned = (lo, hi, f) => deg(Math.atan2((hi[0] - lo[0]) * f, lo[1] - hi[1]));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /* One Euro filter: smooth when still, responsive when moving (Casiez et al., 2012). */
  class OneEuro {
    constructor(minCutoff = 1.4, beta = 0.04, dCutoff = 1.0) { this.mc = minCutoff; this.b = beta; this.dc = dCutoff; this.x = null; this.dx = 0; this.t = null; }
    static alpha(cut, dt) { const tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); }
    filter(v, t) {
      if (this.x == null || this.t == null || t <= this.t) { this.x = v; this.t = t; return v; }
      const dt = Math.min(0.25, t - this.t); this.t = t;
      const dx = (v - this.x) / dt, ad = OneEuro.alpha(this.dc, dt); this.dx = ad * dx + (1 - ad) * this.dx;
      const a = OneEuro.alpha(this.mc + this.b * Math.abs(this.dx), dt); this.x = a * v + (1 - a) * this.x; return this.x;
    }
  }

  // ---- exercises: what drives a rep, when a rep starts and ends, and what is checked
  const EX = {
    squat: { name: 'Squat', restN: 158, kind: 'squat', angle: 'knee', active: a => a < 125, rest: a => a > 158, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['quads', 'glutes'], help: ['adductors', 'hams'] },
    'bw-squat': { restN: 158, name: 'Bodyweight squat', kind: 'squat', angle: 'knee', active: a => a < 125, rest: a => a > 158, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['quads', 'glutes'], help: ['adductors', 'hams'] },
    'goblet-squat': { restN: 158, name: 'Goblet squat', kind: 'squat', angle: 'knee', active: a => a < 125, rest: a => a > 158, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['quads', 'glutes'], help: ['adductors', 'upperback'] },
    pushup: { restN: 150, name: 'Push-up', kind: 'pushup', angle: 'elbow', active: a => a < 125, rest: a => a > 150, needs: ['shoulder', 'elbow', 'wrist', 'hip', 'ankle'], muscles: ['chest', 'triceps'], help: ['delts', 'abs'] },
    lunge: { restN: 155, name: 'Lunge', kind: 'lunge', angle: 'frontKnee', active: a => a < 130, rest: a => a > 155, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['quads', 'glutes'], help: ['hams', 'calves'] },
    curl: { name: 'Dumbbell curl', kind: 'curl', angle: 'elbow', active: a => a < 90, rest: a => a > 140, needs: ['shoulder', 'elbow', 'wrist', 'hip'], muscles: ['biceps'], help: ['forearms'] },
    ohp: { name: 'Overhead press', kind: 'press', angle: 'elbow', active: a => a > 145, rest: a => a < 100, needs: ['shoulder', 'elbow', 'wrist', 'hip'], muscles: ['delts', 'triceps'], help: ['upperback', 'abs'] },
    rdl: { restN: 163, name: 'Romanian deadlift', kind: 'hinge', angle: 'hip', active: a => a < 140, rest: a => a > 163, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['hams', 'glutes'], help: ['lowerback'] },
    deadlift: { restN: 163, name: 'Deadlift', kind: 'hinge', angle: 'hip', active: a => a < 140, rest: a => a > 163, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['glutes', 'hams', 'lowerback'], help: ['quads', 'traps'], deadlift: true },
    plank: { name: 'Plank', kind: 'plank', angle: 'line', hold: true, needs: ['shoulder', 'hip', 'ankle'], muscles: ['abs'], help: ['obliques', 'glutes'] },
  };

  // ---- the rest of the library: rep counted on one measured angle, checked with simple per-rep rules.
  // dir 'down': a rep starts when the angle drops below act and ends when it rises above rest; 'up' is the reverse.
  // checks: {at:'min'|'max'|'range'|'top', m: metric, gt|lt: limit, st, title, cue}; live: same during the rep, said at once.
  const G = (name, cam, angle, dir, act, rest, peak, needs, muscles, help, checks = [], live = []) => ({ name, cam, kind: 'gen', angle, dir, act, rest_: rest, peak, restN: dir === 'down' ? rest : null, needs, muscles, help, checks, live });
  const LEGS = ['hip', 'knee', 'ankle'], ARM = ['shoulder', 'elbow', 'wrist'];
  const C = (at, m, op, v, st, title, cue) => ({ at, m, [op]: v, st, title, cue });
  Object.assign(EX, {
    'front-squat': { ...EX.squat, name: 'Front squat', help: ['abs', 'upperback'] },
    'split-squat': { ...EX.lunge, name: 'Bulgarian split squat' },
    'step-up': G('Step-up', 'side', 'knee', 'up', 160, 120, 175, ['shoulder', ...LEGS], ['quads', 'glutes'], ['hams', 'calves'], [C('range', 'lean', 'gt', 25, 'amber', 'Leaning to push up', 'Drive through the top foot')]),
    'hip-thrust': G('Hip thrust', 'bench', 'hip', 'up', 162, 130, 178, ['shoulder', 'hip', 'knee'], ['glutes'], ['hams', 'quads'], [C('max', 'hip', 'lt', 168, 'amber', 'Not reaching full lockout', 'Squeeze to a straight line')]),
    'glute-bridge': G('Glute bridge', 'floor', 'hip', 'up', 158, 135, 175, ['shoulder', 'hip', 'knee'], ['glutes'], ['hams', 'abs'], [C('max', 'hip', 'lt', 165, 'amber', 'Hips not high enough', 'Squeeze and lift higher')]),
    'calf-raise': G('Standing calf raise', 'side', 'heelRise', 'up', 6, 3, 14, ['knee', 'ankle', 'heel', 'toe'], ['calves'], [], [C('max', 'heelRise', 'lt', 9, 'amber', 'Short range', 'Rise all the way up'), C('min', 'knee', 'lt', 160, 'amber', 'Bending the knees', 'Keep the legs straight')]),
    'leg-press': G('Leg press', 'machine', 'knee', 'down', 110, 150, 85, LEGS, ['quads', 'glutes'], ['adductors', 'hams'], [C('min', 'knee', 'gt', 100, 'amber', 'Short range', 'Lower to about 90 degrees'), C('max', 'knee', 'gt', 177, 'amber', 'Locking the knees hard', 'Keep a soft knee at the top')]),
    'leg-extension': G('Leg extension', 'machine', 'knee', 'up', 155, 115, 175, LEGS, ['quads'], [], [C('max', 'knee', 'lt', 163, 'amber', 'Not straightening fully', 'Straighten and squeeze'), C('range', 'lean', 'gt', 12, 'amber', 'Body moving', 'Sit still, just the legs move')]),
    'leg-curl': G('Seated leg curl', 'machine', 'knee', 'down', 100, 150, 80, LEGS, ['hams'], ['calves'], [C('min', 'knee', 'gt', 95, 'amber', 'Short range', 'Curl further back')]),
    'lying-leg-curl': G('Lying leg curl', 'machine', 'knee', 'down', 110, 150, 75, LEGS, ['hams'], ['calves'], [C('min', 'knee', 'gt', 95, 'amber', 'Short range', 'Heels toward your glutes'), C('range', 'hip', 'gt', 15, 'amber', 'Hips lifting', 'Keep your hips down')], [C('range', 'hip', 'gt', 18, 'amber', '', 'Hips down')]),
    'bench-press': G('Bench press', 'bench', 'elbow', 'down', 110, 150, 80, ARM, ['chest', 'triceps'], ['delts'], [C('min', 'elbow', 'gt', 95, 'amber', 'Short range', 'Bar to your chest'), C('max', 'elbow', 'lt', 155, 'amber', 'Not locking out', 'Press all the way up')]),
    'incline-press': G('Incline dumbbell press', 'bench', 'elbow', 'down', 110, 150, 80, ARM, ['chest', 'delts'], ['triceps'], [C('min', 'elbow', 'gt', 95, 'amber', 'Short range', 'Lower to your upper chest'), C('max', 'elbow', 'lt', 155, 'amber', 'Not locking out', 'Press all the way up')]),
    'db-bench': G('Dumbbell bench press', 'bench', 'elbow', 'down', 110, 150, 80, ARM, ['chest', 'triceps'], ['delts'], [C('min', 'elbow', 'gt', 95, 'amber', 'Short range', 'Lower to chest level'), C('max', 'elbow', 'lt', 155, 'amber', 'Not locking out', 'Press all the way up')]),
    'chest-press': G('Chest press machine', 'machine', 'elbow', 'up', 150, 110, 170, ARM, ['chest', 'triceps'], ['delts'], [C('min', 'elbow', 'gt', 100, 'amber', 'Short range', 'Let the handles come back further'), C('range', 'lean', 'gt', 12, 'amber', 'Body rocking', 'Back flat on the pad')]),
    dips: G('Dips', 'hang', 'elbow', 'down', 115, 150, 85, ARM, ['chest', 'triceps'], ['delts'], [C('min', 'elbow', 'gt', 100, 'amber', 'Short range', 'Lower until arms are level'), C('max', 'elbow', 'lt', 155, 'amber', 'Not locking out', 'Press all the way up')]),
    pullup: G('Pull-up', 'hang', 'elbow', 'down', 95, 150, 60, ARM.concat('hip'), ['lats', 'upperback'], ['biceps', 'forearms'], [C('min', 'elbow', 'gt', 80, 'amber', 'Not pulling high enough', 'Chest to the bar'), C('top', 'elbow', 'lt', 150, 'amber', 'Not hanging fully', 'Full hang at the bottom'), C('range', 'lean', 'gt', 25, 'red', 'Swinging', 'No kipping')], [C('range', 'lean', 'gt', 28, 'red', '', 'No swinging')]),
    chinup: G('Chin-up', 'hang', 'elbow', 'down', 95, 150, 55, ARM.concat('hip'), ['lats', 'biceps'], ['upperback'], [C('min', 'elbow', 'gt', 75, 'amber', 'Not pulling high enough', 'Chin over the bar'), C('top', 'elbow', 'lt', 150, 'amber', 'Not hanging fully', 'Full hang at the bottom'), C('range', 'lean', 'gt', 25, 'red', 'Swinging', 'No kipping')], [C('range', 'lean', 'gt', 28, 'red', '', 'No swinging')]),
    'lat-pulldown': G('Lat pulldown', 'machine', 'elbow', 'down', 100, 150, 65, ARM.concat('hip'), ['lats'], ['biceps', 'upperback'], [C('min', 'elbow', 'gt', 85, 'amber', 'Short pull', 'Bar to your upper chest'), C('max', 'lean', 'gt', 35, 'amber', 'Leaning back too far', 'Stay more upright')], [C('max', 'lean', 'gt', 40, 'amber', '', 'Less lean')]),
    'cable-row': G('Seated cable row', 'machine', 'elbow', 'down', 105, 150, 70, ARM.concat('hip'), ['upperback', 'lats'], ['biceps', 'lowerback'], [C('min', 'elbow', 'gt', 95, 'amber', 'Short pull', 'Handle to your stomach'), C('range', 'lean', 'gt', 22, 'red', 'Rocking', 'Sit tall, no rocking')], [C('range', 'lean', 'gt', 25, 'red', '', 'No rocking')]),
    'bent-row': G('Bent-over row', 'side', 'elbow', 'down', 110, 150, 75, ARM.concat('hip', 'knee'), ['upperback', 'lats'], ['biceps', 'lowerback', 'hams'], [C('min', 'elbow', 'gt', 100, 'amber', 'Short pull', 'Pull to your lower ribs'), C('range', 'lean', 'gt', 15, 'red', 'Standing up as you pull', 'Keep your back still'), C('min', 'lean', 'lt', 35, 'amber', 'Too upright', 'Hinge over more')], [C('range', 'lean', 'gt', 18, 'red', '', 'Back still')]),
    'face-pull': G('Face pull', 'side', 'elbow', 'down', 100, 140, 70, ARM, ['delts', 'upperback'], ['traps'], [C('max', 'upperArmH', 'lt', 60, 'amber', 'Elbows too low', 'Elbows up high')], [C('max', 'upperArmH', 'lt', 50, 'amber', '', 'Elbows up')]),
    'back-ext': G('Back extension', 'machine', 'hip', 'up', 158, 130, 175, ['shoulder', 'hip', 'knee'], ['lowerback', 'glutes'], ['hams'], [C('max', 'hip', 'lt', 160, 'amber', 'Not rising fully', 'Up to a straight line')]),
    ohp: EX.ohp,
    'db-press': { ...EX.ohp, name: 'Seated dumbbell press', cam: 'bench' },
    'shoulder-press-m': { ...EX.ohp, name: 'Shoulder press machine', cam: 'machine' },
    'lateral-raise': G('Lateral raise', 'front', 'shAbd', 'up', 70, 35, 90, ['shoulder', 'elbow', 'hip'], ['delts'], ['traps'], [C('max', 'shAbd', 'lt', 75, 'amber', 'Not reaching shoulder height', 'Raise to shoulder height'), C('max', 'shAbd', 'gt', 105, 'amber', 'Going too high', 'Stop at shoulder height')]),
    'front-raise': G('Front raise', 'side', 'shAbd', 'up', 70, 35, 90, ['shoulder', 'elbow', 'hip'], ['delts'], ['chest'], [C('max', 'shAbd', 'gt', 110, 'amber', 'Going too high', 'Stop at shoulder height'), C('range', 'lean', 'gt', 10, 'red', 'Swinging', 'No swinging')]),
    'hammer-curl': { ...EX.curl, name: 'Hammer curl' },
    'preacher-curl': G('Preacher curl', 'machine', 'elbow', 'down', 85, 140, 50, ARM, ['biceps'], ['forearms'], [C('min', 'elbow', 'gt', 60, 'amber', 'Short at the top', 'Curl higher'), C('top', 'elbow', 'lt', 145, 'amber', 'Not lowering fully', 'Lower almost straight')]),
    pushdown: G('Triceps pushdown', 'side', 'elbow', 'up', 155, 110, 172, ARM, ['triceps'], [], [C('max', 'elbow', 'lt', 160, 'amber', 'Not locking out', 'Push all the way down'), C('max', 'upperArm', 'gt', 25, 'red', 'Elbows moving', 'Elbows pinned to your sides')], [C('max', 'upperArm', 'gt', 30, 'red', '', 'Elbows pinned')]),
    skullcrusher: G('Skull crusher', 'bench', 'elbow', 'down', 100, 145, 70, ARM, ['triceps'], [], [C('min', 'elbow', 'gt', 90, 'amber', 'Short range', 'Lower to your forehead'), C('top', 'elbow', 'lt', 150, 'amber', 'Not straightening fully', 'Press to straight')]),
    'oh-ext': G('Overhead triceps extension', 'side', 'elbow', 'down', 95, 140, 60, ARM, ['triceps'], [], [C('min', 'elbow', 'gt', 80, 'amber', 'Short range', 'Lower behind your head'), C('range', 'leanS', 'gt', 12, 'amber', 'Arching the back', 'Ribs down')]),
    'bench-dip': G('Bench dip', 'bench', 'elbow', 'down', 115, 150, 90, ARM, ['triceps'], ['chest', 'delts'], [C('min', 'elbow', 'gt', 100, 'amber', 'Short range', 'Lower to about 90 degrees'), C('min', 'elbow', 'lt', 70, 'amber', 'Going too deep', 'Stop at 90 degrees')]),
    crunch: G('Crunch', 'floor', 'trunkCurl', 'up', 14, 6, 30, ['shoulder', 'hip', 'knee'], ['abs'], ['obliques'], [C('max', 'trunkCurl', 'lt', 18, 'amber', 'Small curl', 'Ribs toward your hips')]),
    'leg-raise': G('Hanging leg raise', 'hang', 'line', 'down', 125, 160, 90, ['shoulder', 'hip', 'ankle'], ['abs', 'hipflexors'], ['forearms', 'lats'], [C('min', 'line', 'gt', 110, 'amber', 'Legs not high enough', 'Legs to hip height'), C('range', 'leanS', 'gt', 20, 'red', 'Swinging', 'No swinging')], [C('range', 'leanS', 'gt', 24, 'red', '', 'No swinging')]),
    'dead-bug': G('Dead bug', 'floor', 'kneeEither', 'up', 150, 120, 170, ['shoulder', 'hip', 'knee', 'ankle'], ['abs'], ['obliques', 'hipflexors'], [C('max', 'kneeEither', 'lt', 155, 'amber', 'Leg not reaching out', 'Reach the leg out long')]),
    'mountain-climber': G('Mountain climber', 'floor', 'hipEither', 'down', 120, 150, 80, ['shoulder', 'hip', 'knee', 'ankle'], ['abs', 'hipflexors'], ['delts', 'quads'], [C('min', 'line', 'lt', 150, 'amber', 'Hips bouncing', 'Keep hips level')]),
    'kb-swing': G('Kettlebell swing', 'side', 'hip', 'up', 160, 125, 175, ['shoulder', 'hip', 'knee', 'ankle'], ['glutes', 'hams'], ['lowerback', 'abs', 'delts'], [C('min', 'knee', 'lt', 120, 'amber', 'Squatting the swing', 'Hinge, don\'t squat'), C('max', 'hip', 'lt', 168, 'amber', 'Not standing tall', 'Snap the hips through')]),
    'kb-swing-1arm': G('One-arm kettlebell swing', 'side', 'hip', 'up', 160, 125, 175, ['shoulder', 'hip', 'knee', 'ankle'], ['glutes', 'hams'], ['obliques', 'lowerback', 'delts'], [C('min', 'knee', 'lt', 120, 'amber', 'Squatting the swing', 'Hinge, don\'t squat'), C('max', 'hip', 'lt', 168, 'amber', 'Not standing tall', 'Snap the hips through')]),
    'kb-american-swing': G('American kettlebell swing', 'side', 'hip', 'up', 160, 125, 175, ['shoulder', 'hip', 'knee', 'ankle'], ['glutes', 'hams', 'delts'], ['lowerback', 'abs', 'traps'], [C('min', 'knee', 'lt', 120, 'amber', 'Squatting the swing', 'Hinge, don\'t squat'), C('max', 'hip', 'lt', 168, 'amber', 'Not standing tall', 'Ribs down, stand tall')]),
    'kb-clean': G('Kettlebell clean', 'side', 'hip', 'up', 160, 125, 175, ['shoulder', 'hip', 'knee', 'ankle'], ['glutes', 'hams'], ['upperback', 'obliques', 'forearms'], [C('max', 'hip', 'lt', 168, 'amber', 'Not standing tall in the rack', 'Stand tall, squeeze your glutes')]),
    'kb-snatch': G('Kettlebell snatch', 'side', 'hip', 'up', 160, 125, 175, ['shoulder', 'hip', 'knee', 'ankle'], ['glutes', 'hams', 'delts'], ['traps', 'upperback', 'obliques'], [C('min', 'knee', 'lt', 120, 'amber', 'Squatting the snatch', 'Hinge, don\'t squat'), C('max', 'hip', 'lt', 168, 'amber', 'Not standing tall', 'Snap the hips, lock out tall')]),
    'kb-high-pull': G('Kettlebell high pull', 'side', 'hip', 'up', 160, 125, 175, ['shoulder', 'hip', 'knee', 'ankle'], ['traps', 'glutes', 'delts'], ['hams', 'upperback'], [C('max', 'hip', 'lt', 168, 'amber', 'Not finishing the hip drive', 'Hips first, then pull')]),
    'kb-floor-press': G('Kettlebell floor press', 'floor', 'elbow', 'up', 150, 105, 170, ARM, ['chest', 'triceps'], ['delts'], [C('max', 'elbow', 'lt', 155, 'amber', 'Not locking out', 'Press all the way up')]),
    'kb-renegade-row': G('Kettlebell renegade row', 'floor', 'elbow', 'down', 110, 150, 75, ARM.concat('hip'), ['upperback', 'lats', 'abs'], ['obliques', 'biceps'], [C('min', 'elbow', 'gt', 100, 'amber', 'Short pull', 'Bell to your ribs')]),
    'jumping-jack': G('Jumping jack', 'front', 'shAbd', 'up', 130, 60, 165, ['shoulder', 'elbow', 'hip'], ['calves', 'delts'], ['quads', 'glutes'], [C('max', 'shAbd', 'lt', 140, 'amber', 'Arms not all the way up', 'Arms right up')]),
  });
  Object.assign(EX, {
    'kb-deadlift': { ...EX.deadlift, name: 'Kettlebell deadlift', muscles: ['glutes', 'hams'], help: ['quads', 'lowerback'] },
    'kb-sumo-deadlift': { ...EX.deadlift, name: 'Kettlebell sumo deadlift', muscles: ['glutes', 'quads', 'adductors'], help: ['hams', 'lowerback'] },
    'kb-suitcase-deadlift': { ...EX.deadlift, name: 'Kettlebell suitcase deadlift', muscles: ['glutes', 'quads', 'obliques'], help: ['hams', 'lowerback'] },
    'kb-single-leg-rdl': { ...EX.rdl, name: 'Kettlebell single-leg deadlift', muscles: ['hams', 'glutes'], help: ['lowerback', 'obliques'] },
    'kb-press': { ...EX.ohp, name: 'Kettlebell overhead press' }, 'kb-bottoms-up-press': { ...EX.ohp, name: 'Bottoms-up kettlebell press' },
    'kb-push-press': { ...EX.ohp, name: 'Kettlebell push press' }, 'kb-clean-press': { ...EX.ohp, name: 'Kettlebell clean and press' },
    'kb-goblet-squat': { ...EX['goblet-squat'], name: 'Kettlebell goblet squat' }, 'kb-front-squat': { ...EX['front-squat'], name: 'Racked kettlebell front squat' },
    'kb-thruster': { ...EX['front-squat'], name: 'Kettlebell thruster', muscles: ['quads', 'glutes', 'delts'], help: ['triceps', 'abs'] },
    'kb-racked-lunge': { ...EX.lunge, name: 'Racked kettlebell reverse lunge' },
    'kb-row': { ...EX['bent-row'], name: 'One-arm kettlebell row' }, 'kb-gorilla-row': { ...EX['bent-row'], name: 'Kettlebell gorilla row' },
    'kb-curl': { ...EX.curl, name: 'Kettlebell horn curl' }, 'kb-oh-ext': { ...EX['oh-ext'], name: 'Kettlebell overhead triceps extension' },
    'kb-calf-raise': { ...EX['calf-raise'], name: 'Kettlebell calf raise' }, 'kb-glute-bridge': { ...EX['glute-bridge'], name: 'Kettlebell glute bridge' },
    'kb-goblet-reverse-lunge': { ...EX.lunge, name: 'Goblet reverse lunge' }, 'kb-half-kneeling-press': { ...EX.ohp, name: 'Half-kneeling kettlebell press', muscles: ['delts', 'triceps'], help: ['abs', 'obliques', 'glutes'] },
    'kb-situp': { ...EX.crunch, name: 'Kettlebell sit-up', muscles: ['abs'], help: ['hipflexors', 'obliques'] }, 'kb-good-morning': { ...EX.rdl, name: 'Kettlebell good morning', muscles: ['hams', 'glutes'], help: ['lowerback', 'upperback'] },
    'kb-dead-bug': { ...EX['dead-bug'], name: 'Kettlebell dead bug' },
  });
  for (const id of ['squat', 'bw-squat', 'goblet-squat', 'front-squat', 'lunge', 'split-squat', 'rdl', 'deadlift', 'ohp', 'curl', 'hammer-curl']) EX[id].cam = EX[id].cam || 'side';
  for (const id of ['pushup', 'plank']) EX[id].cam = 'floor';
  EX.plank.cam = 'floor';
  for (const [id, e] of Object.entries(EX)) if (id.startsWith('kb-') && !e.cam) e.cam = 'side';
  for (const [id, e] of Object.entries(EX)) {
    if (e.kind !== 'gen') continue;
    e.active = e.dir === 'down' ? a => a < e.act : a => a > e.act;
    e.rest = e.dir === 'down' ? a => a > e.rest_ : a => a < e.rest_;
  }

  const PRAISE = ['Good', 'Nice', 'Solid', 'Good rep', 'Nice depth', 'Strong'];
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

  function createSession(exId, opts = {}) {
    const ex = EX[exId] || EX.squat;
    const filters = Array.from({ length: 33 }, () => [new OneEuro(), new OneEuro()]);
    const S = {
      ex, exId, side: null, sideVotes: 0, facing: 1, reps: [], state: 'rest', cur: null, lastSay: -99, lastSayText: '', hiddenSince: null,
      topAngle: null, baseHeelGap: null, hold: { good: 0, total: 0, lastT: null, nextCall: 10 }, liveSaid: {},
    };
    const say = (out, text, t, prio = 1, gap = 2.2) => {
      if (!text) return;
      if (prio < 2 && t - S.lastSay < gap) return;
      if (text === S.lastSayText && t - S.lastSay < 4) return;
      S.lastSay = t; S.lastSayText = text; out.say = text; out.prio = prio;
    };
    function pick(lm) {
      const vis = s => Object.values(IDX[s]).slice(1, 8).reduce((a, i) => a + (lm[i] ? lm[i].visibility ?? 1 : 0), 0);
      const vl = vis('L'), vr = vis('R'), best = vl >= vr ? 'L' : 'R';
      if (!S.side) S.side = best;
      else if (best !== S.side && Math.abs(vl - vr) > 0.9) { if (++S.sideVotes > 8) { S.side = best; S.sideVotes = 0; } }
      else S.sideVotes = 0;
      const near = IDX[S.side], far = IDX[S.side === 'L' ? 'R' : 'L'], P = {}, V = {};
      for (const k in near) { const p = lm[near[k]]; if (p) { P[k] = [p.x, p.y]; V[k] = p.visibility ?? 1; } }
      for (const k of ['knee', 'ankle', 'hip', 'heel', 'toe', 'shoulder', 'elbow', 'wrist']) { const p = lm[far[k]]; if (p) { P['far_' + k] = [p.x, p.y]; V['far_' + k] = p.visibility ?? 1; } }
      if (lm[0]) { P.nose = [lm[0].x, lm[0].y]; V.nose = lm[0].visibility ?? 1; }
      // facing: toes point the way the person faces; for push-ups/planks the head end does
      if (ex.kind === 'pushup' || ex.kind === 'plank') { if (P.shoulder && P.ankle) S.facing = P.shoulder[0] > P.ankle[0] ? 1 : -1; }
      else if (P.toe && P.heel && Math.abs(P.toe[0] - P.heel[0]) > 0.01) S.facing = P.toe[0] > P.heel[0] ? 1 : -1;
      return { P, V };
    }
    function metrics(P) {
      const m = {}, f = S.facing;
      if (P.hip && P.knee && P.ankle) m.knee = ang(P.hip, P.knee, P.ankle);
      if (P.shoulder && P.elbow && P.wrist) m.elbow = ang(P.shoulder, P.elbow, P.wrist);
      if (P.shoulder && P.hip && P.knee) m.hip = ang(P.shoulder, P.hip, P.knee);
      if (P.shoulder && P.hip && P.ankle) {
        m.line = ang(P.shoulder, P.hip, P.ankle);
        const t = (P.hip[0] - P.ankle[0]) / ((P.shoulder[0] - P.ankle[0]) || 1e-6), ly = P.ankle[1] + t * (P.shoulder[1] - P.ankle[1]);
        m.sag = P.hip[1] > ly ? 1 : -1;
      }
      if (P.hip && P.shoulder) { m.lean = fromVert(P.hip, P.shoulder); m.leanS = leanSigned(P.hip, P.shoulder, f); }
      if (P.ankle && P.knee) m.shin = fromVert(P.ankle, P.knee);
      if (P.shoulder && P.elbow) m.upperArm = fromVert(P.elbow, P.shoulder);
      if (P.ankle && P.knee && P.hip) m.legLen = dist(P.ankle, P.knee) + dist(P.knee, P.hip);
      if (ex.kind === 'lunge' && P.knee && P.ankle) {
        let front = { k: P.knee, a: P.ankle }, back = P.far_knee && P.far_ankle ? { k: P.far_knee, a: P.far_ankle } : null;
        if (back && (back.a[0] - front.a[0]) * f > 0) [front, back] = [back, front];
        if (P.hip) m.frontKnee = ang(P.hip, front.k, front.a);
        m.front = front; m.back = back;
        if (back && m.legLen) m.backKneeH = (front.a[1] - back.k[1]) / (m.legLen * 2.2);
      }
      if (P.heel && P.toe && m.legLen) { m.heelGap = (P.toe[1] - P.heel[1]) / m.legLen; m.heelRise = m.heelGap * 100; }
      if (P.hip && P.shoulder && P.elbow) m.shAbd = ang(P.hip, P.shoulder, P.elbow);
      if (m.upperArm != null) m.upperArmH = m.upperArm;
      if (P.far_hip && P.far_knee && P.shoulder) { const h2 = ang(P.shoulder, P.far_hip, P.far_knee); m.hipEither = Math.min(m.hip ?? 180, h2); } else if (m.hip != null) m.hipEither = m.hip;
      if (P.far_hip && P.far_knee && P.far_ankle) m.kneeEither = Math.max(m.knee ?? 0, ang(P.far_hip, P.far_knee, P.far_ankle)); else if (m.knee != null) m.kneeEither = m.knee;
      if (m.hip != null) { if (S.trunkBase == null || (S.state === 'rest' && m.hip > S.trunkBase)) S.trunkBase = S.trunkBase == null ? m.hip : Math.max(m.hip, S.trunkBase * .995 + m.hip * .005); m.trunkCurl = Math.max(0, S.trunkBase - m.hip); }
      return m;
    }
    function evaluate(rep) {
      const F = [], m = rep.atMin, k = ex.kind;
      const add = (st, title, cue) => F.push({ st, title, cue });
      if (k === 'squat') {
        const below = rep.minPts.hip && rep.minPts.knee && rep.minPts.hip[1] >= rep.minPts.knee[1] - .03 * (m.legLen || .5);
        if (!below) add(rep.min <= 105 ? 'amber' : 'red', rep.min <= 105 ? 'Nearly deep enough' : 'Half squat', rep.min <= 105 ? 'A bit deeper' : 'Go deeper');
        if (rep.maxLeanGap > 25) add('red', 'Chest dropping', 'Chest up'); else if (rep.maxLeanGap > 15) add('amber', 'Leaning forward', 'Chest up');
        if (rep.heelLift) add('amber', 'Heels lifting', 'Heels down');
        if (rep.top != null && rep.top < 160) add('amber', 'Not standing tall', 'Stand all the way up');
      }
      if (k === 'pushup') {
        if (rep.min > 115) add('red', 'Half rep', 'All the way down'); else if (rep.min > 95) add('amber', 'Nearly deep enough', 'Chest lower');
        if (rep.minLine < 155) add('red', rep.lineSag > 0 ? 'Hips sagging' : 'Hips piked', rep.lineSag > 0 ? 'Hips up' : 'Hips down');
        else if (rep.minLine < 165) add('amber', rep.lineSag > 0 ? 'Hips dropping a little' : 'Hips a little high', 'Body straight');
        if (rep.top != null && rep.top < 150) add('amber', 'Not locking out', 'Push all the way up');
      }
      if (k === 'lunge') {
        if (rep.min < 75) add('amber', 'Front foot too close', 'Longer step');
        else if (rep.min > 125) add('red', 'Too shallow', 'Drop the back knee');
        else if (rep.min > 105) add('amber', 'Nearly there', 'A bit lower');
        if (rep.maxLean > 25) add('red', 'Leaning forward', 'Chest up'); else if (rep.maxLean > 15) add('amber', 'Leaning forward', 'Chest up');
      }
      if (k === 'curl') {
        if (rep.min > 60) add('amber', 'Short at the top', 'Curl higher');
        if (rep.maxArmDrift > 30) add('red', 'Elbows swinging forward', 'Elbows in'); else if (rep.maxArmDrift > 20) add('amber', 'Elbows drifting', 'Elbows in');
        if (rep.leanRange > 12) add('red', 'Body swinging', 'No swinging');
        if (rep.top != null && rep.top < 145) add('amber', 'Not straightening fully', 'Straighten your arms');
      }
      if (k === 'press') {
        if (rep.max < 160) add('amber', 'Not locking out', 'Lock out overhead');
        if (rep.minLeanS < -10) add('red', 'Leaning back', 'Squeeze glutes, stay tall');
      }
      if (k === 'hinge') {
        if (!ex.deadlift && rep.minKnee < 135) add('amber', 'Too much knee bend', 'Push hips back');
        if (rep.top != null && rep.top < 165) add('amber', 'Not finishing tall', 'Stand tall at the top');
        if (rep.minLeanS < -8) add('amber', 'Leaning back at the top', "Don't lean back");
      }
      if (k === 'gen') for (const ch of ex.checks) {
        const v = ch.at === 'range' ? (rep.maxs[ch.m] ?? 0) - (rep.mins[ch.m] ?? 0) : ch.at === 'min' ? rep.mins[ch.m] : ch.at === 'max' ? rep.maxs[ch.m] : rep.top;
        if (v != null && (('gt' in ch && v > ch.gt) || ('lt' in ch && v < ch.lt))) add(ch.st, ch.title, ch.cue);
      }
      const reds = F.filter(x => x.st === 'red').length, ambers = F.filter(x => x.st === 'amber').length;
      rep.score = Math.max(20, 100 - reds * 30 - ambers * 12);
      rep.st = reds ? 'red' : ambers ? 'amber' : 'green';
      rep.faults = F;
      return rep;
    }
    function update(lm, t) {
      const out = { t, say: null, prio: 0, repDone: null, live: null };
      if (!lm || lm.length < 33) {
        if (S.hiddenSince == null) S.hiddenSince = t;
        if (t - S.hiddenSince > 1.2) { out.status = 'lost'; say(out, 'Step into view', t, 1, 6); }
        return out;
      }
      const sm = lm.map((p, i) => ({ x: filters[i][0].filter(p.x, t), y: filters[i][1].filter(p.y, t), visibility: p.visibility }));
      const { P, V } = pick(sm);
      const missing = ex.needs.filter(k => !P[k] || (V[k] ?? 1) < 0.45);
      out.P = P; out.V = V; out.side = S.side; out.facing = S.facing;
      if (missing.length) {
        if (S.hiddenSince == null) S.hiddenSince = t;
        out.status = 'partial'; out.missing = missing;
        if (t - S.hiddenSince > 1.2) say(out, 'Step back so I can see all of you', t, 1, 6);
        return out;
      }
      S.hiddenSince = null; out.status = 'ok';
      const m = metrics(P); out.m = m;
      if (ex.hold) {
        const H = S.hold, good = m.line >= 165, dt = H.lastT == null ? 0 : Math.min(.25, t - H.lastT); H.lastT = t; H.total += dt; if (good) H.good += dt;
        out.hold = { good: H.good, total: H.total, ok: good }; out.phase = 1;
        if (m.line < 158 && H.total > 1.5) { out.live = { st: 'red', text: m.sag > 0 ? 'Hips up' : 'Hips down' }; say(out, out.live.text, t, 1, 3); }
        else if (H.good >= H.nextCall) { say(out, `${H.nextCall} seconds`, t, 2); H.nextCall += 10; }
        return out;
      }
      const a = m[ex.angle]; out.angle = a; if (a == null) return out;
      if (S.state === 'rest' && ex.restN) {
        if (a > ex.restN) S.seenTop = true;
        if (S.seenTop && a < ex.restN - 14) S.shallow = true;
        else if (S.shallow && a > ex.restN) { S.shallow = false; S.partials = (S.partials || 0) + 1; out.live = { st: 'amber', text: 'Go lower' }; say(out, ex.kind === 'pushup' ? 'All the way down' : 'Go lower, that one didn\'t count', t, 2); }
      }
      if (S.state === 'rest') {
        S.topAngle = S.topAngle == null ? a : ((ex.kind === 'press' || ex.dir === 'up') ? Math.min(S.topAngle, a) : Math.max(S.topAngle, a));
        if (ex.kind === 'squat' && m.heelGap != null) S.baseHeelGap = S.baseHeelGap == null ? m.heelGap : S.baseHeelGap * .95 + m.heelGap * .05;
        if (ex.active(a)) {
          S.state = 'active'; S.shallow = false; S.liveSaid = {};
          S.cur = { n: S.reps.length + 1, t0: t, min: a, max: a, top: S.topAngle, minPts: { ...P }, atMin: m, maxLeanGap: 0, maxLean: 0, minLine: 180, lineSag: 0, heelLift: false, maxArmDrift: 0, leanLo: m.leanS ?? 0, leanHi: m.leanS ?? 0, minLeanS: m.leanS ?? 0, minKnee: m.knee ?? 180, mins: {}, maxs: {} };
        }
      }
      if (S.state === 'active') {
        const c = S.cur;
        if (a < c.min) { c.min = a; c.minPts = { ...P }; c.atMin = m; }
        if (a > c.max) c.max = a;
        if (m.lean != null && m.shin != null) c.maxLeanGap = Math.max(c.maxLeanGap, m.lean - m.shin);
        if (m.lean != null) c.maxLean = Math.max(c.maxLean, m.lean);
        if (m.line != null && m.line < c.minLine) { c.minLine = m.line; c.lineSag = m.sag; }
        if (m.upperArm != null) c.maxArmDrift = Math.max(c.maxArmDrift, m.upperArm);
        if (m.leanS != null) { c.leanLo = Math.min(c.leanLo, m.leanS); c.leanHi = Math.max(c.leanHi, m.leanS); c.minLeanS = Math.min(c.minLeanS, m.leanS); }
        if (m.knee != null) c.minKnee = Math.min(c.minKnee, m.knee);
        for (const [k, v] of Object.entries(m)) if (typeof v === 'number') { c.mins[k] = Math.min(c.mins[k] ?? v, v); c.maxs[k] = Math.max(c.maxs[k] ?? v, v); }
        if (ex.kind === 'gen') for (const L of ex.live) { const v = L.at === 'range' ? (c.maxs[L.m] ?? 0) - (c.mins[L.m] ?? 0) : L.at === 'min' ? c.mins[L.m] : c.maxs[L.m]; if (v != null && (('gt' in L && v > L.gt) || ('lt' in L && v < L.lt))) { if (!S.liveSaid[L.cue]) { S.liveSaid[L.cue] = 1; out.live = { st: L.st, text: L.cue }; say(out, L.cue, t, 2); } } }
        if (ex.kind === 'squat' && S.baseHeelGap != null && m.heelGap != null && m.heelGap - S.baseHeelGap > .05) c.heelLift = true;
        // live warnings, once per rep, said at the moment they happen
        const warn = (key, st, text) => { if (S.liveSaid[key]) return; S.liveSaid[key] = 1; out.live = { st, text }; say(out, text, t, 2); };
        if (ex.kind === 'pushup' && m.line < 152) warn('line', 'red', m.sag > 0 ? 'Hips up' : 'Hips down');
        if (ex.kind === 'squat' && m.lean - m.shin > 28) warn('lean', 'red', 'Chest up');
        if (ex.kind === 'lunge' && m.lean > 24) warn('lean', 'red', 'Chest up');
        if (ex.kind === 'curl' && m.upperArm > 32) warn('drift', 'red', 'Elbows in');
        if (ex.kind === 'curl' && c.leanHi - c.leanLo > 14) warn('swing', 'red', 'No swinging');
        if (ex.kind === 'press' && m.leanS < -12) warn('lean', 'red', 'Stay tall');
        if (ex.kind === 'hinge' && !ex.deadlift && m.knee < 130) warn('knee', 'amber', 'Push hips back');
        if (ex.rest(a)) {
          S.state = 'rest'; S.topAngle = a;
          if (t - c.t0 < 0.35) { S.cur = null; return out; }   // a flicker, not a rep
          c.t1 = t; c.max = Math.max(c.max, a);
          const rep = evaluate(c); S.reps.push(rep); S.cur = null; out.repDone = rep;
          const worst = rep.faults.find(x => x.st === 'red') || rep.faults.find(x => x.st === 'amber');
          const num = WORDS[rep.n] || String(rep.n);
          say(out, `${num}. ${worst ? worst.cue : PRAISE[rep.n % PRAISE.length]}`, t, 2);
        }
      }
      // phase 0 (rest) .. 1 (deepest) for meters and muscle glow
      const lo = ex.kind === 'press' ? 175 : ex.kind === 'curl' ? 45 : ex.kind === 'pushup' ? 85 : ex.kind === 'hinge' ? 90 : 85;
      const hi = ex.kind === 'press' ? 80 : ex.kind === 'curl' ? 165 : ex.kind === 'hinge' ? 175 : 175;
      out.phase = ex.kind === 'gen' ? Math.max(0, Math.min(1, (a - ex.rest_) / ((ex.peak - ex.rest_) || 1))) : Math.max(0, Math.min(1, (hi - a) / (hi - lo)));
      out.state = S.state;
      return out;
    }
    function summary() {
      const R = S.reps, n = R.length, avg = n ? Math.round(R.reduce((x, r) => x + r.score, 0) / n) : 0, counts = {};
      for (const r of R) for (const f of r.faults) { const c = counts[f.title] || (counts[f.title] = { title: f.title, cue: f.cue, st: f.st, n: 0 }); c.n++; if (f.st === 'red') c.st = 'red'; }
      const top = Object.values(counts).sort((a, b) => b.n - a.n);
      return { reps: n, partials: S.partials || 0, avg, best: n ? Math.max(...R.map(r => r.score)) : 0, faults: top, list: R.map(r => ({ n: r.n, score: r.score, st: r.st, min: Math.round(r.min), faults: r.faults.map(f => f.title) })), hold: ex.hold ? { good: S.hold.good, total: S.hold.total } : null };
    }
    return { update, summary, get reps() { return S.reps; }, ex };
  }

  const api = { EX, createSession, ang, fromVert, OneEuro, IDX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LiveEngine = api;
})(typeof self !== 'undefined' ? self : this);
