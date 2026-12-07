// The shared stage of video 02 (JTSB AA2026-1-1): a crop sprayer lands on the levee south of a rice paddy, speeds its
// rotors back up, tips onto its left skid, slides west, swings round and its rotors reach the hands of the assistant
// about 9 m away, then swings on past them and lies tilted until the crash detector stops it. Positions and the path
// follow the report's Figure 1 (an estimate from the record and the statements) as read off its scale; the times and
// figures are the flight record's.
// World axes: +x = east, -z = north. Needs every asset file.

const FIELD = {
  paddyFrom_z: -1.6,                     // the paddy lies north of this line, the levee south of it
  paddySize_m: [60, 40], paddyColor: 0x8d989f, rowColor: 0x7d878e, rowGap_m: 0.6, rowWidth_m: 0.06,
};
const PLACES = {
  land: [0, 0],                          // x, z where the sprayer lands (the levee)
  pilot: [-8.3, 3.6],                    // facing north (the paddy); the landing spot is on his right, along the levee
  assistant: [-8.9, 2.0],                // the pilot's front left, a step away; about 9 m west of the landing spot
};

const HIT_AT_S = 8.05;

// The flight record, as seconds after the landing (05:38:05). Where the record gives a range, the motion spans it.
const EV = {
  slowDown: [0, 0.5],                    // the pilot lowers the rotor speed after landing
  stickCentre: 1.4,                      // right stick back to the centre before the motors stopped
  spinUp: [1.0, 3.0],                    // motor commands creep back up
  stickMin: 3.1, rollInput: [3.0, 3.3], rollInput_pct: 8.6,
  lineChange: 3.2,                       // "move the spray line 4 m left"
  surge: [3.0, 3.3],                     // rotors 1-3 (right side) speed up
  tilt: [4.0, 6.0], tilt_deg: 55,        // target roll 30° at 4.0 s, actual 55° at about 6.0 s
  rotor5Breaks: 5.2,                     // rotor 5 (left) strikes the ground during the tilt: this model's moment
  // Builds while it scrapes on the left skid: about 3 m by full throttle, the 4 m of the line change passed at about
  // T+7.3 (this model's: the record gives no distances), so the rotors reach the hands at T+8 (report 3 (1): 05:38:13-14).
  slide: [4.0, 6.9], slideSpeed_mps: 2.1,
  throttleMax: 6.9,                      // right stick from bottom to top
  turn: [7.0, 8.0], yaw_deg: 180, pitch_deg: 54,   // ⑫: 05:38:12-13
  turnRoll_deg: 10,                      // the left tilt eases off during the turn: this model's (the record gives none)
  topSpeed_mps: 5.6, topSpeedAt: 8.0, surgePower: 3,
  lift_m: 0.3,                          // how far its lowest part comes off the ground once at full throttle: this model's
  crashStop: 11.2, spinDown_s: 0.8,      // the crash detector stops every motor
  // By this time the rotors have reached both hands (report 3 (1): 05:38:13-14); the scene checks hold the model to it.
  hit: HIT_AT_S,
  // After the hit it swings on round the assistant, north of him, and comes to rest still tilted west of him (Figure 1:
  // a short hook past the people, motors stopped there). The swing is this model's.
  afterHit: { swing_deg: 145, swing_s: 2.2, out_m: 0.5, drop_s: 0.6, recoil_s: 0.6, glow_s: 0.25, tabletFall_s: 0.45 },
};

// Rotor speed (0..1) through the event, as [time, level] points joined by straight lines.
const SPIN_POINTS = [[-1, 1], [EV.slowDown[1], 0.35], [EV.spinUp[0], 0.35], [EV.spinUp[1], 0.7], [EV.surge[1], 1],
  [EV.crashStop, 1], [EV.crashStop + EV.spinDown_s, 0]];

function levelAt(points, t) {
  if (t <= points[0][0]) return points[0][1];
  const next = points.findIndex(([at]) => at > t);
  if (next < 0) return points[points.length - 1][1];
  const [t0, v0] = points[next - 1], [t1, v1] = points[next];
  return lerp(v0, v1, (t - t0) / (t1 - t0));
}

// Revolutions since SPIN_ORIGIN_S: the exact area under the speed line, so any frame can be drawn on its own.
const SPIN_ORIGIN_S = -30;
function turnsAt(points, t) {
  const first = points[0], last = points[points.length - 1];
  const before = (Math.min(t, first[0]) - SPIN_ORIGIN_S) * first[1];
  const between = points.slice(1).reduce((sum, [t1], i) => {
    const t0 = points[i][0], end = Math.min(t, t1);
    return end <= t0 ? sum : sum + (end - t0) * (levelAt(points, t0) + levelAt(points, end)) / 2;
  }, 0);
  const after = Math.max(0, t - last[0]) * last[1];
  return DRONE.visibleSpin_rps * (before + between + after);
}

// Distance travelled west from the landing spot, before the hit (the speeds are the record's; the shape is this model's).
function slideDistance(t) {
  const [s0, s1] = EV.slide, a1 = EV.slideSpeed_mps / (s1 - s0);
  if (t <= s0) return 0;
  if (t <= s1) return a1 * (t - s0) ** 2 / 2;
  // From full throttle the speed rises from slideSpeed to topSpeed as (u / U) ** surgePower: slowly at first.
  const U = EV.topSpeedAt - s1, u = Math.min(t, EV.topSpeedAt) - s1, k = EV.surgePower;
  const d2 = a1 * (s1 - s0) ** 2 / 2 + EV.slideSpeed_mps * u + (EV.topSpeed_mps - EV.slideSpeed_mps) * U * (u / U) ** (k + 1) / (k + 1);
  return d2 + EV.topSpeed_mps * Math.max(0, t - EV.topSpeedAt);
}

// Event seconds since the hit (negative before it).
const sinceHit = (t) => t - EV.hit;

// Attitude (degrees) and how far the scraping skid is off the ground, at event time t (held after the hit, as it drops).
function attitudeAt(t) {
  const turn = easeIO(seg(t, ...EV.turn));
  return {
    roll: lerp(EV.tilt_deg * easeOut(seg(t, ...EV.tilt)), EV.turnRoll_deg, turn), yaw: EV.yaw_deg * turn, pitch: EV.pitch_deg * turn,
    lift: EV.lift_m * easeIO(seg(t, EV.throttleMax, EV.turn[1])),
  };
}

// After the hit it keeps its tilt (the crash detector stops it because the tilt stays far off its target), comes down
// onto the ground and turns with the swing.
function attitude(t) {
  if (t <= EV.hit) return attitudeAt(t);
  const A = EV.afterHit, at = attitudeAt(EV.hit), since = sinceHit(t);
  return { ...at, yaw: at.yaw + swingDeg(since), lift: lerp(at.lift, 0, easeIO(seg(since, 0, A.drop_s))) };
}

const swingDeg = (since) => EV.afterHit.swing_deg * easeOut(seg(since, 0, EV.afterHit.swing_s));

// Place the machine turned to the attitude, with the middle of its left skid over (x, z) and its lowest solid part
// (a skid, or the left arm and motor when it leans far over) at height lift. Nose north at 0°; yaw turns it
// anticlockwise seen from above, pitch puts the nose down, roll puts the left side (west) down.
function placeOnSkid(sprayer, ground, a) {
  const g = sprayer.group;
  g.rotation.set(a.pitch * DEG, Math.PI + a.yaw * DEG, -a.roll * DEG, 'YXZ');
  g.position.set(0, 0, 0);
  const skid = sprayer.toWorld(sprayer.skidPoint('L'));
  g.position.set(ground.x - skid.x, 0, ground.z - skid.z);
  g.position.y = ground.y - lowestSolidY(g);
}

// The body centre's offset from the middle of the left skid at an attitude.
function centreFromSkid(sprayer, a) {
  placeOnSkid(sprayer, new THREE.Vector3(0, 0, 0), a);
  return sprayer.group.position.clone();
}

// The body centre runs this far south of the assistant (toward the pilot, a step behind him), so the rotors meet his
// hands first (both were injured).
const SLIDE_AIM = { southOfAssistant_m: 0.32 };

// Where the left skid is (on or over the ground) at event time t, before the hit: the slide heads west so that, once
// turned, the body centre runs at the assistant.
function slideGround(world, t, lift) {
  const d = slideDistance(t), [x0, z0] = PLACES.land, [xa, za] = PLACES.assistant;
  const aimZ = za + SLIDE_AIM.southOfAssistant_m - world.turnedOffset.z;
  const across = (aimZ - z0) * clamp01(d / (x0 - xa));
  return new THREE.Vector3(x0 - SPRAYER.gear.track_m / 2 - d, lift, z0 + across);
}

// After the hit the whole machine turns round the assistant (anticlockwise seen from above, the way its nose was
// already turning) and moves out from him a little, so it passes north of him and ends west of him.
function swingGround(world, t, lift) {
  const since = sinceHit(t), A = EV.afterHit, [xa, za] = PLACES.assistant;
  const hitSkid = slideGround(world, EV.hit, 0), angle = swingDeg(since) * DEG;
  const rel = new THREE.Vector3(hitSkid.x - xa, 0, hitSkid.z - za).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
  const out = world.hitCentreDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle).multiplyScalar(A.out_m * easeOut(seg(since, 0, A.swing_s)));
  return new THREE.Vector3(xa + rel.x + out.x, lift, za + rel.z + out.z);
}

// The direction from the assistant to the body centre at the hit (on the ground plane).
function hitCentreDirection(world) {
  const [xa, za] = PLACES.assistant, s = world.sprayer;
  placeOnSkid(s, slideGround(world, EV.hit, 0), attitudeAt(EV.hit));
  return new THREE.Vector3(s.group.position.x - xa, 0, s.group.position.z - za).normalize();
}

// Before the landing (event time below 0) the machine is still flying the setup's spray run and descent, so the setup
// and the accident run on one clock and the landing flows straight into the accident.
const setupSecond = (te) => te + FLIGHT.landAt;

function placeSprayerAt(world, t) {
  const a = attitude(t), s = world.sprayer;
  world.turnedOffset = world.turnedOffset ?? centreFromSkid(s, attitudeAt(EV.turn[1]));
  world.hitCentreDir = world.hitCentreDir ?? hitCentreDirection(world);
  if (t < 0) placeInFlight(s, setupSecond(t));
  else placeOnSkid(s, t <= EV.hit ? slideGround(world, t, a.lift) : swingGround(world, t, a.lift), a);
  s.setSpin(turnsAt(SPIN_POINTS, t), levelAt(SPIN_POINTS, t));
  s.setBroken(5, t >= EV.rotor5Breaks);
}

// --- people ----------------------------------------------------------------------------------------------------
const HOLD = {
  tablet: { size: [0.26, 0.012, 0.19], at: [0, 1.12, 0.36], tilt_deg: -50, grip_m: 0.1 },  // in the assistant's own frame
  // Turned toward the machine, the hands come up and out in front (still holding the tablet): this model's
  guard: { at: [0, 1.22, 0.56], tilt_deg: -80, grip_m: 0.05 },
  transmitter: { size: [0.27, 0.07, 0.17], at: [0, 1.04, 0.3], tilt_deg: -20, grip_m: 0.105 },  // in the pilot's own frame
  turnToMachine: [6.2, 7.2],             // the assistant turns from the tablet to the noise: this model's
};

function makeHeldBox(size, color) {
  return shadowed(new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color, roughness: 0.5 })));
}

// Where the hands hold a box (spec.grip_m either side of its middle), in the world.
function holdPoints(item, spec) {
  return { L: item.localToWorld(new THREE.Vector3(spec.grip_m, 0, 0)), R: item.localToWorld(new THREE.Vector3(-spec.grip_m, 0, 0)) };
}

function placeHeld(person, item, spec) {
  person.group.updateMatrixWorld(true);
  item.position.copy(person.group.localToWorld(new THREE.Vector3(...spec.at)));
  item.quaternion.copy(person.group.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(spec.tilt_deg * DEG, 0, 0)));
  item.updateMatrixWorld(true);
}

// Elbows out and down while the hands hold something in front of the chest (dummy frame: +x is its left).
const HOLD_ELBOW_POLE = { L: [1, -0.7, 0], R: [-1, -0.7, 0] };

function holdWithBothHands(person, item, spec) {
  person.pose({});
  placeHeld(person, item, spec);
  const p = holdPoints(item, spec);
  ['L', 'R'].forEach((side) => person.reach(side, p[side], HOLD_ELBOW_POLE[side]));
}

function buildPeople(root) {
  const pilot = makeDummy(), assistant = makeDummy();
  pilot.group.position.set(PLACES.pilot[0], 0, PLACES.pilot[1]);
  pilot.group.rotation.y = Math.PI;
  assistant.group.position.set(PLACES.assistant[0], 0, PLACES.assistant[1]);
  const tablet = makeHeldBox(HOLD.tablet.size, 0x30353a), transmitter = makeHeldBox(HOLD.transmitter.size, 0x5b636b);
  root.add(pilot.group, assistant.group, tablet, transmitter);
  return { pilot, assistant, tablet, transmitter };
}

const assistantHeading = (t) => lerp(Math.PI, Math.PI / 2, easeIO(seg(t, ...HOLD.turnToMachine)));

// The tablet from reading position to held out in front, as the assistant turns.
function tabletHold(t) {
  const k = easeIO(seg(t, ...HOLD.turnToMachine)), T = HOLD.tablet, G = HOLD.guard;
  const mix = (key) => lerp(T[key], G[key], k);
  return { size: T.size, at: T.at.map((v, i) => lerp(v, G.at[i], k)), tilt_deg: mix('tilt_deg'), grip_m: mix('grip_m') };
}

// After the hit: both hands light up (both were injured), pull in, and the tablet drops to the ground.
function placeAssistant(world, t) {
  const { assistant, tablet } = world;
  assistant.group.rotation.y = assistantHeading(t);
  const hold = tabletHold(t);
  holdWithBothHands(assistant, tablet, hold);
  const since = sinceHit(t);
  ['L', 'R'].forEach((side) => assistant.hit(`hand${side}`, since < 0 ? 0 : seg(since, 0, EV.afterHit.glow_s)));
  if (since < 0) return;
  const grip = holdPoints(tablet, hold);
  dropTablet(tablet, since);
  const pull = easeOut(seg(since, 0, EV.afterHit.recoil_s));
  ['L', 'R'].forEach((side) => {
    const chest = assistant.group.localToWorld(new THREE.Vector3(side === 'L' ? 0.16 : -0.16, 1.22, 0.3));
    assistant.reach(side, grip[side].lerp(chest, pull), HOLD_ELBOW_POLE[side]);
  });
}

function dropTablet(tablet, since) {
  const k = seg(since, 0, EV.afterHit.tabletFall_s) ** 2;
  tablet.position.y = lerp(tablet.position.y, HOLD.tablet.size[1] / 2, k);
  tablet.rotation.x = lerp(tablet.rotation.x, 0, k);
}

// --- the whole stage ---------------------------------------------------------------------------------------------
function makePaddy() {
  const F = FIELD, g = new THREE.Group(), [w, d] = F.paddySize_m;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: F.paddyColor, roughness: 0.9 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.004, F.paddyFrom_z - d / 2);
  water.receiveShadow = true;
  g.add(water);
  const rowMat = new THREE.MeshBasicMaterial({ color: F.rowColor });
  Array.from({ length: Math.floor(d / F.rowGap_m) }, (_, i) => {
    const row = new THREE.Mesh(new THREE.PlaneGeometry(w, F.rowWidth_m), rowMat);
    row.rotation.x = -Math.PI / 2;
    row.position.set(0, 0.006, F.paddyFrom_z - F.rowGap_m * (i + 0.5));
    return row;
  }).forEach((row) => g.add(row));
  return g;
}

function buildStage(root) {
  root.add(makeGround(), makePaddy());
  const sprayer = makeSprayer();
  root.add(sprayer.group);
  return { sprayer, ...buildPeople(root), clock: (t) => t };
}

// A scene that runs on event time (the accident's own seconds) sets its clock here; the hit checks apply to it.
function useEventClock(world, clock) {
  world.clock = clock;
  world.eventClock = true;
}

// Everything at scene time t (world.clock turns it into event time).
function stageAt(world, t) {
  const te = world.clock(t);
  placeSprayerAt(world, te);
  holdWithBothHands(world.pilot, world.transmitter, HOLD.transmitter);
  placeAssistant(world, te);
}

// The machine slides at up to 5.6 m/s while turning 180° in under a second: its rotor tips pass 14 m/s.
const STAGE_MAX_SPEED_MPS = 18;

const stageSolids = ({ pilot, assistant, sprayer }) => [[assistant.group, sprayer.group], [pilot.group, sprayer.group]];
const stageHazards = ({ assistant, sprayer }) => [assistant.group, sprayer.group];
const GROUND_TOLERANCE_M = 0.003;
// The machine's solid parts must stay above the ground (the scene checks do not see the ground otherwise).
function sprayerAboveGround({ sprayer }) {
  const y = lowestSolidY(sprayer.group);
  return y < -GROUND_TOLERANCE_M ? [`sprayer sinks ${(-y * 1000).toFixed(0)} mm into the ground`] : [];
}
// The fixed hit must be what the geometry does: in a beat that spans it, the first contact is a hand just before it,
// and both hands are inside a rotor disc by then (the swing starts at EV.hit and takes the rotors away).
const HIT = { lookback_s: 0.1, step_s: 0.002, hands: ['handL', 'handR'] };

function handsReachedBy(world, te) {
  const root = world.sprayer.group.parent, clock = world.clock, reached = new Set();
  for (let at = te - HIT.lookback_s; at <= te + 1e-9; at += HIT.step_s) {
    world.clock = () => at;
    stageAt(world, 0);
    root.updateMatrixWorld(true);
    const discs = collidersOf(world.sprayer.group).filter((c) => !c.solid);
    collidersOf(world.assistant.group).filter((c) => HIT.hands.includes(c.name))
      .forEach((hand) => { if (discs.some((d) => gapBetween(hand, d) < 0)) reached.add(hand.name); });
  }
  world.clock = clock;
  return reached;
}

function hitProblems(world) {
  const spans = world.eventClock && world.clock(0) < EV.hit && world.clock(D) >= EV.hit;
  if (!spans) return [];
  const problems = [], c = world.firstContact, found = c ? world.clock(c.t) : null;
  if (!c) problems.push(`no rotor contact although the beat spans EV.hit (T+${EV.hit})`);
  else if (!HIT.hands.includes(c.a) || found > EV.hit || found < EV.hit - HIT.lookback_s) problems.push(`first contact ${c.a} at T+${found.toFixed(3)}, expected a hand within ${HIT.lookback_s}s before T+${EV.hit}`);
  world.handsReached = world.handsReached ?? handsReachedBy(world, EV.hit);
  HIT.hands.filter((h) => !world.handsReached.has(h)).forEach((h) => problems.push(`${h} never meets a rotor by T+${EV.hit}`));
  return problems;
}

// hitProblems() poses the world itself, so it runs once per world and the frame is posed again afterwards.
function onceHitProblems(world, t) {
  if (world.hitChecked) return [];
  world.hitChecked = true;
  const problems = hitProblems(world);
  stageAt(world, t);
  world.sprayer.group.parent.updateMatrixWorld(true);
  return problems;
}

const stageChecks = (world, t) => [...selfContacts(world.pilot), ...selfContacts(world.assistant), ...sprayerAboveGround(world), ...onceHitProblems(world, t)];

// --- distances drawn on the ground ------------------------------------------------------------------------------
const DIM_Y_M = 0.05;
const groundPoint = ([x, z]) => new THREE.Vector3(x, DIM_Y_M, z);

// A dimension line on the ground between two [x, z] places (added to root; .mid is where to pin its label).
function addGroundDimension(root, from, to, color) {
  const dim = makeDimension({ color, radius: 0.04, tick: 0.6 });
  dim.set(groundPoint(from), groundPoint(to));
  root.add(dim.group);
  return dim;
}

// The about 9 m from the landing spot to the assistant (markup: a label with id "l9").
const addNineMetres = (root) => addGroundDimension(root, PLACES.land, PLACES.assistant, COLORS.danger);
function showNineMetres(stage, world, opacity) {
  el('l9').style.opacity = opacity;
  world.dim9.group.visible = opacity > 0;
  pinLabel(stage, 'l9', world.dim9.mid, { anchor: 'below', dy: 10 });
}

// --- the transmitter overlay (markup: rc-panel.html) ------------------------------------------------------------
// The right stick as the record gives it: [time, throttle -1..1, roll -1..1 (left negative)].
const STICK_POINTS = [[-1, -0.6, 0], [0, -1, 0], [EV.stickCentre - 0.2, -1, 0], [EV.stickCentre, 0, 0], [EV.rollInput[0], 0, 0],
  [EV.stickMin, -1, -EV.rollInput_pct / 100], [EV.rollInput[1], -1, 0], [EV.throttleMax - 0.1, -1, 0], [EV.throttleMax, 1, 0]];
const RC = { stickHalf_px: 54 };

function stickAt(t) {
  const along = (i) => levelAt(STICK_POINTS.map((p) => [p[0], p[i]]), t);
  return { throttle: along(1), roll: along(2) };
}

// mode: 'ab' (the spray mode, the one the machine stayed in) or 'gps' (manual); warn colours the AB mode red.
// rollZoom scales the left-right input so a few per cent can be seen; stick overrides the record's stick.
function showRc(t, { mode = 'ab', warn = true, rollZoom = 1, stick = stickAt(t) } = {}) {
  el('rcDot').style.transform = `translate(${stick.roll * rollZoom * RC.stickHalf_px}px, ${-stick.throttle * RC.stickHalf_px}px)`;
  el('rcMode').textContent = mode === 'ab' ? 'AB2 点間（自動散布）' : 'GPS（手動）';
  el('rcMode').className = mode === 'gps' ? 'good' : warn ? 'bad' : '';
}

// --- before the accident: the spray run and the landing (title and setup beats) ----------------------------------
// Seconds of the setup beat: flying the spray line toward the levee, flown down by hand to just over the landing spot
// (by the end of the narration's landing sentence), then settled the last few centimetres. The touchdown (landAt) is
// event second 0: the setup stops just before it and "reconstruction" sets the machine down.
const FLIGHT = { sprayHeight_m: 4, lineFrom_z: -16, lineTo_z: -4, run: [0, 12], descend: [12.5, 18.0], hover_m: 0.15, landAt: 29.9 };

function flightPosition(t) {
  const F = FLIGHT, run = easeIO(seg(t, ...F.run)), down = easeIO(seg(t, ...F.descend)), settle = easeIO(seg(t, F.descend[1], F.landAt));
  const z = lerp(lerp(F.lineFrom_z, F.lineTo_z, run), PLACES.land[1], down);
  const y = lerp(F.sprayHeight_m, SPRAYER.landedHeight_m + F.hover_m, down) - F.hover_m * settle;
  return new THREE.Vector3(PLACES.land[0], y, z);
}

// The machine in level flight (nose north) at setup time t, rotors at full speed.
function placeInFlight(sprayer, t) {
  sprayer.group.rotation.set(0, Math.PI, 0);
  sprayer.group.position.copy(flightPosition(t));
  sprayer.setSpin(DRONE.visibleSpin_rps * t, 1);
}
