// A generic six-rotor crop sprayer (not modelled on any product). Needs kit.js and drone.js (the rotor builders).
// Origin = centre of the body; +z = nose, +x = the machine's left. Sized from a 28.5 kg class sprayer: rotor axes
// 1.5 m apart across the machine, about 2.2 m tip to tip, about 0.75 m tall on its skids.

const SPRAYER = {
  motorRing_m: 0.75,            // body centre to each motor axis (1.5 m between opposite motors)
  // Rotor numbers 1..6, as angles from the nose toward the left (+x). 1-3 on the right, 4-6 on the left, 5 straight out
  // to the left. The numbering is this model's: only "1, 2, 3 on the right" and "5 on the left" are given.
  rotorAngles_deg: [330, 270, 210, 150, 90, 30],
  rotor: {
    blade_len_m: 0.34, blade_root_w: 0.07, blade_tip_w: 0.03, blade_t: 0.008, blade_pitch_deg: 10,
    motor_r: 0.05, motor_h: 0.06, guard_gap_m: 0.03, guard_tube_r: 0.01, broken_keep: 0.42, break_jag_m: 0.012,
  },
  body: [0.44, 0.16, 0.56],
  tank: [0.36, 0.28, 0.36],      // below the body
  battery: [0.12, 0.11, 0.26],   // two, side by side on top
  arm_r: 0.022,
  gear: { track_m: 0.9, skid_len_m: 1.0, r: 0.016, legSplay_m: 0.12 },
  landedHeight_m: 0.5,           // body centre above the ground when standing on its skids
  colors: { tank: 0xdfe3e6, battery: 0x4b5158 },
};

// The rotors' own numbering (1..6) -> index in sprayer.rotors.
const rotorIndex = (no) => no - 1;

function addSprayerRotors(group, M) {
  const S = SPRAYER;
  return S.rotorAngles_deg.map((deg, i) => {
    const x = S.motorRing_m * Math.sin(deg * DEG), z = S.motorRing_m * Math.cos(deg * DEG);
    const arm = tagCollider(shadowed(makeRod(S.arm_r, M.carbon)), 'arm', { kind: 'rod' });
    rodBetween(arm, new THREE.Vector3(0, 0, 0), new THREE.Vector3(x, 0, z));
    group.add(arm);
    const rotor = makeRotor(M, i + 1, x, z, S.rotor);
    group.add(rotor.group);
    return rotor;
  });
}

function addSprayerBody(group, M) {
  const S = SPRAYER;
  group.add(tagCollider(shadowed(new THREE.Mesh(new THREE.BoxGeometry(...S.body), M.shell)), 'body', { kind: 'box' }));
  const tank = tagCollider(shadowed(new THREE.Mesh(new THREE.BoxGeometry(...S.tank), new THREE.MeshStandardMaterial({ color: S.colors.tank, roughness: 0.5 }))), 'tank', { kind: 'box' });
  tank.position.y = -S.body[1] / 2 - S.tank[1] / 2;
  group.add(tank);
  const batteryMat = new THREE.MeshStandardMaterial({ color: S.colors.battery, roughness: 0.55 });
  const batteries = [-1, 1].map((side) => {
    const b = tagCollider(shadowed(new THREE.Mesh(new THREE.BoxGeometry(...S.battery), batteryMat)), 'battery', { kind: 'box' });
    b.position.set(side * (S.battery[0] / 2 + 0.01), S.body[1] / 2 + S.battery[1] / 2, 0);
    group.add(b);
    return b;
  });
  return { tank, batteries };
}

// Two skids along the machine (nose to tail), each on two legs from the body's underside.
function addSprayerGear(group, mat) {
  const S = SPRAYER, G = S.gear, y1 = -S.landedHeight_m + G.r, y0 = -S.body[1] / 2;
  [-1, 1].forEach((side) => {
    const x = side * G.track_m / 2;
    [-1, 1].forEach((end) => {
      const leg = tagCollider(shadowed(makeRod(G.r, mat)), 'leg', { kind: 'rod' });
      rodBetween(leg, new THREE.Vector3(side * (S.body[0] / 2 - 0.02), y0, end * G.skid_len_m * 0.25), new THREE.Vector3(x, y1, end * (G.skid_len_m * 0.25 + G.legSplay_m)));
      group.add(leg);
    });
    const skid = tagCollider(shadowed(makeRod(G.r, mat)), side > 0 ? 'skidL' : 'skidR', { kind: 'rod' });
    rodBetween(skid, new THREE.Vector3(x, y1, -G.skid_len_m / 2), new THREE.Vector3(x, y1, G.skid_len_m / 2));
    group.add(skid);
  });
}

// The bottom line of a skid in the machine's frame (side 'L' = +x), at `along` 0 = tail .. 1 = nose.
function sprayerSkidPoint(side, along = 0.5) {
  const G = SPRAYER.gear;
  return new THREE.Vector3((side === 'L' ? 1 : -1) * G.track_m / 2, -SPRAYER.landedHeight_m, lerp(-G.skid_len_m / 2, G.skid_len_m / 2, along));
}

function makeSprayer() {
  const M = droneMaterials(), group = new THREE.Group();
  const rotors = addSprayerRotors(group, M);
  const { tank, batteries } = addSprayerBody(group, M);
  addSprayerGear(group, M.carbon);
  const sprayer = { group, rotors, tank, batteries, landedHeight_m: SPRAYER.landedHeight_m };
  sprayer.setSpin = (turns, spin) => spinRotors(rotors, turns, spin);
  sprayer.setBroken = (no, broken) => breakBlade(rotors[rotorIndex(no)], broken);
  sprayer.rotorCentre = (no) => rotors[rotorIndex(no)].hub.getWorldPosition(new THREE.Vector3());
  sprayer.skidPoint = sprayerSkidPoint;
  sprayer.toWorld = (local) => { group.updateMatrixWorld(true); return group.localToWorld(local.clone()); };
  sprayer.setSpin(0, 0);
  return sprayer;
}
