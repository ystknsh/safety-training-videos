// A generic quadcopter (not modelled on any product). Needs kit.js. Origin = centre of the body; +z = nose.
// States the videos need: props spinning / stopped, prop guards on / off, one blade broken (with a loose fragment),
// and a battery that later scenes can swell, smoke or ignite.

const DRONE = {
  diagonal_m: 0.9,          // motor-to-motor across the diagonal (a mid-size industrial machine)
  body: [0.24, 0.085, 0.32],
  shell_r: 0.12,
  battery: [0.13, 0.05, 0.2],
  arm_r: 0.016,
  motor_r: 0.032, motor_h: 0.045,
  blade_len_m: 0.21, blade_root_w: 0.042, blade_tip_w: 0.016, blade_t: 0.005, blade_pitch_deg: 12,
  guard_gap_m: 0.025, guard_tube_r: 0.007,
  gear_h: 0.17, gear_track: 0.22, skid_len: 0.36, gear_r: 0.009,
  gimbal: [0.06, 0.06, 0.07],
  broken_keep: 0.42,        // share of a broken blade that stays on the hub
  break_jag_m: 0.008,       // depth of the ragged break edge
  visibleSpin_rps: 1.4,     // blades are drawn turning slowly (stroboscopic look) so the eye can follow them
  blurOpacity: 0.32,
};
const DRONE_COLORS = { prop: 0x59616a, motor: 0x2b2f34, battery: 0x4b5158, blur: 0x8f979f, guard: 0x3a3f45, navFront: 0xe0322b };

const droneMaterials = () => ({
  shell: new THREE.MeshStandardMaterial({ color: COLORS.drone, roughness: 0.45, metalness: 0.05 }),
  carbon: new THREE.MeshStandardMaterial({ color: COLORS.carbon, roughness: 0.6 }),
  motor: new THREE.MeshStandardMaterial({ color: DRONE_COLORS.motor, roughness: 0.4, metalness: 0.3 }),
  prop: new THREE.MeshStandardMaterial({ color: DRONE_COLORS.prop, roughness: 0.5, side: THREE.DoubleSide }),
  battery: new THREE.MeshStandardMaterial({ color: DRONE_COLORS.battery, roughness: 0.55 }),
  blur: new THREE.MeshBasicMaterial({ color: DRONE_COLORS.blur, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
  guard: new THREE.MeshStandardMaterial({ color: DRONE_COLORS.guard, roughness: 0.6 }),
  nav: new THREE.MeshBasicMaterial({ color: DRONE_COLORS.navFront }),
});

const motorOffset = () => DRONE.diagonal_m / 2 / Math.SQRT2;
// The swept disc of a spinning rotor: out to the rounded blade tip, as thick as the pitched blade.
// P: the rotor's dimensions (DRONE, or another machine's spec with the same blade_* / motor_* / guard_* fields).
const rotorReach_m = (P = DRONE) => P.blade_len_m + P.blade_tip_w / 2;
const rotorHalfThickness_m = (P = DRONE) => P.blade_t / 2 + (P.blade_root_w / 2) * Math.sin(P.blade_pitch_deg * DEG);

const bladeHalfWidth = (x, P = DRONE) => lerp(P.blade_root_w, P.blade_tip_w, x / P.blade_len_m) / 2;
const breakAt_m = (P = DRONE) => P.blade_len_m * P.broken_keep;

// The ragged edge of a break at x, walked from the -y side to the +y side (reverse = the other piece's edge).
const breakEdge = (x, P = DRONE) => {
  const w = bladeHalfWidth(x, P), j = P.break_jag_m;
  return [[x, -w], [x + j, -w / 3], [x - j, w / 3], [x, w]];
};

// The part of the blade between x0 and x1 (metres from the hub, tip along +x, lying in the x-z plane).
// A cut end gets the ragged break edge, so the stump (0..cut) and the fragment (cut..tip) fit together exactly.
function bladeGeometry(x0 = 0, x1 = DRONE.blade_len_m, P = DRONE) {
  const D = P, s = new THREE.Shape();
  s.moveTo(x0, -bladeHalfWidth(x0, P));
  if (x1 < D.blade_len_m) breakEdge(x1, P).forEach(([x, y]) => s.lineTo(x, y));
  else { s.lineTo(x1, -bladeHalfWidth(x1, P)); s.quadraticCurveTo(x1 + D.blade_tip_w, 0, x1, bladeHalfWidth(x1, P)); }
  if (x0 > 0) breakEdge(x0, P).reverse().forEach(([x, y]) => s.lineTo(x, y));
  else s.lineTo(x0, bladeHalfWidth(x0, P));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: D.blade_t, bevelEnabled: false });
  g.translate(0, 0, -D.blade_t / 2); // centre the thickness on the rotor plane (the hazard disc assumes this)
  g.rotateX(Math.PI / 2);
  return g;
}

function makeBlade(mat, side, P = DRONE) {
  const pivot = new THREE.Group();
  pivot.rotation.y = side === 0 ? 0 : Math.PI;
  const blade = shadowed(new THREE.Mesh(bladeGeometry(0, P.blade_len_m, P), mat));
  const stump = shadowed(new THREE.Mesh(bladeGeometry(0, breakAt_m(P), P), mat));
  [blade, stump].forEach((m) => { m.rotation.x = P.blade_pitch_deg * DEG; pivot.add(m); });
  stump.visible = false;
  return { pivot, blade, stump };
}

function makeGuard(mat, P = DRONE) {
  const r = P.blade_len_m + P.guard_gap_m;
  const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(r, P.guard_tube_r, 8, 72), mat));
  ring.rotation.x = Math.PI / 2;
  return ring;
}

function makeRotor(M, index, x, z, P = DRONE) {
  const rotor = new THREE.Group();
  rotor.position.set(x, 0, z);
  const motor = tagCollider(shadowed(new THREE.Mesh(new THREE.CylinderGeometry(P.motor_r, P.motor_r, P.motor_h, 24), M.motor)), `motor${index}`, { kind: 'box' });
  motor.position.y = P.motor_h / 2;
  const hub = new THREE.Group();
  hub.position.y = P.motor_h + P.blade_t;
  tagCollider(hub, `rotor${index}`, { kind: 'disc', solid: false, R: rotorReach_m(P), halfThickness: rotorHalfThickness_m(P) });
  const blades = [makeBlade(M.prop, 0, P), makeBlade(M.prop, 1, P)];
  blades.forEach((b) => hub.add(b.pivot));
  const blur = new THREE.Mesh(new THREE.CircleGeometry(P.blade_len_m, 64), M.blur);
  blur.rotation.x = -Math.PI / 2;
  blur.position.y = hub.position.y + P.blade_t;
  const guard = makeGuard(M.guard, P);
  guard.position.y = hub.position.y;
  guard.visible = false;
  rotor.add(motor, hub, blur, guard);
  return { group: rotor, hub, blades, blur, guard, direction: index % 2 === 0 ? 1 : -1, phase: index * 0.7 };
}

function addArm(group, mat, x, z) {
  const arm = tagCollider(shadowed(makeRod(DRONE.arm_r, mat)), 'arm', { kind: 'rod' });
  rodBetween(arm, new THREE.Vector3(0, 0, 0), new THREE.Vector3(x, 0, z));
  group.add(arm);
}

function addBody(group, M) {
  const D = DRONE;
  group.add(tagCollider(shadowed(new THREE.Mesh(new THREE.BoxGeometry(...D.body), M.shell)), 'body', { kind: 'box' }));
  const shell = shadowed(new THREE.Mesh(new THREE.SphereGeometry(D.shell_r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.shell));
  shell.scale.set(1, 0.55, 1.3);
  tagCollider(shell, 'shell', { kind: 'box' });
  shell.position.y = D.body[1] / 2;
  const battery = tagCollider(shadowed(new THREE.Mesh(new THREE.BoxGeometry(...D.battery), M.battery)), 'battery', { kind: 'box' });
  battery.position.y = D.body[1] / 2 + D.shell_r * 0.55 + D.battery[1] / 2 - 0.01;
  const gimbal = tagCollider(shadowed(new THREE.Mesh(new THREE.BoxGeometry(...D.gimbal), M.carbon)), 'gimbal', { kind: 'box' });
  gimbal.position.set(0, -D.body[1] / 2 - D.gimbal[1] / 2, D.body[2] / 2 - D.gimbal[2]);
  group.add(shell, battery, gimbal);
  return battery;
}

function addLandingGear(group, mat) {
  const D = DRONE, y0 = -D.body[1] / 2, y1 = y0 - D.gear_h;
  [-1, 1].forEach((side) => {
    const x = side * D.gear_track / 2;
    [-1, 1].forEach((end) => {
      const leg = tagCollider(shadowed(makeRod(D.gear_r, mat)), 'leg', { kind: 'rod' });
      rodBetween(leg, new THREE.Vector3(x * 0.5, y0, end * D.skid_len * 0.25), new THREE.Vector3(x, y1, end * D.skid_len * 0.3));
      group.add(leg);
    });
    const skid = tagCollider(shadowed(makeRod(D.gear_r, mat)), side < 0 ? 'skidR' : 'skidL', { kind: 'rod' });
    rodBetween(skid, new THREE.Vector3(x, y1, -D.skid_len / 2), new THREE.Vector3(x, y1, D.skid_len / 2));
    group.add(skid);
  });
  return -y1 + D.gear_r; // height of the body centre above the ground when landed (skid bottom on the floor)
}

// A point on a landing skid in the drone's own frame. side: 'L' (+x) or 'R' (-x); along: 0 = rear end, 1 = nose end.
function skidLocalPoint(side, along) {
  const D = DRONE, x = (side === 'L' ? 1 : -1) * D.gear_track / 2;
  return new THREE.Vector3(x, -D.body[1] / 2 - D.gear_h, lerp(-D.skid_len / 2, D.skid_len / 2, along));
}

function addNavLights(group, mat, rotors) {
  rotors.filter((r) => r.group.position.z > 0).forEach((r) => {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), mat);
    led.position.set(r.group.position.x, -DRONE.motor_h * 0.2, r.group.position.z);
    group.add(led);
  });
}

// The piece that breaks off. Its geometry keeps the blade's own coordinates (it starts at x = cut), so giving it the
// blade's world transform (drone.bladeMatrix(i)) puts it exactly where it was before the break.
function makeFragment(mat) {
  return shadowed(new THREE.Mesh(bladeGeometry(breakAt_m(), DRONE.blade_len_m), mat));
}

function makeDrone({ guards = false } = {}) {
  const M = droneMaterials(), group = new THREE.Group(), d = motorOffset();
  const rotors = [[d, d], [-d, d], [-d, -d], [d, -d]].map(([x, z], i) => makeRotor(M, i, x, z));
  rotors.forEach((r) => { addArm(group, M.carbon, r.group.position.x, r.group.position.z); group.add(r.group); });
  const battery = addBody(group, M);
  const landedHeight_m = addLandingGear(group, M.carbon);
  addNavLights(group, M.nav, rotors);
  const drone = { group, rotors, battery, materials: M, landedHeight_m, fragment: makeFragment(M.prop) };
  drone.setGuards = (on) => rotors.forEach((r) => { r.guard.visible = on; });
  drone.setSpin = (turns, spin) => spinRotors(rotors, turns, spin);
  drone.setBroken = (index, broken) => breakBlade(rotors[index], broken);
  drone.bladeMatrix = (index) => bladeWorldMatrix(rotors[index].blades[0].blade);
  drone.skidPoint = (side, along) => skidLocalPoint(side, along);
  drone.armPoint = (index, along) => rotors[index].group.position.clone().multiplyScalar(along);
  drone.toWorld = (local) => { group.updateMatrixWorld(true); return group.localToWorld(local.clone()); };
  drone.setGuards(guards);
  drone.setSpin(0, 0);
  return drone;
}

// turns: how many (visible) revolutions so far — use spinTurns() so speed changes stay continuous.
// spin: 0 = stopped, 1 = full speed; drives the blur disc and whether the swept disc is a hazard at all
// (a stopped rotor has no swept disc; its blades are not modelled as solids).
function spinRotors(rotors, turns, spin) {
  rotors.forEach((r) => {
    r.hub.rotation.y = r.phase + r.direction * 2 * Math.PI * turns;
    r.blur.material.opacity = DRONE.blurOpacity * spin;
    r.hub.userData.collider.active = spin > 0;
  });
}

// Revolutions at time t for a rotor whose speed ramps linearly from `from` to `to` (0..1 of full) between t0 and t1,
// holding `from` before t0 and `to` after t1. Exact integral, so every frame can be drawn on its own.
function spinTurns(t, { from = 1, to = 1, t0 = 0, t1 = 0 } = {}) {
  const rps = DRONE.visibleSpin_rps;
  const before = Math.min(t, t0), ramp = Math.max(0, Math.min(t, t1) - t0), after = Math.max(0, t - t1);
  const k = t1 > t0 ? ramp / (t1 - t0) : 1;
  const rampTurns = ramp * (from + (from + (to - from) * k)) / 2;
  return rps * (from * before + rampTurns + to * after);
}
const spinLevel = (t, { from = 1, to = 1, t0 = 0, t1 = 0 } = {}) => {
  if (t1 > t0) return lerp(from, to, seg(t, t0, t1));
  return t < t0 ? from : to;
};

function bladeWorldMatrix(blade) {
  blade.updateWorldMatrix(true, false);
  return blade.matrixWorld.clone();
}

function breakBlade(rotor, broken) {
  rotor.blades[0].blade.visible = !broken;
  rotor.blades[0].stump.visible = broken;
}
