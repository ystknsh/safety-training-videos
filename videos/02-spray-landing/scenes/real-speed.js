// The accident at its real speed, shared by two beats: "reconstruction" (from just before the landing to just after
// the hit, its narration telling the motion as it happens) and "impact" (the rest, while the injuries are told). The time code counts from
// the landing (05:38:05).
// [event second, caption], at real speed; after the hit the hit caption, then the crash stop.
const REAL_CAPTIONS = [
  [-99, 'バッテリー交換のため、手動で着陸'],
  [EV.slowDown[0], 'プロペラの回転を下げる'],
  [EV.spinUp[0], '回転が、意図に反して再び上がる'],
  [EV.tilt[0], '左に大きく傾き、地面を擦りながら西へ'],
  [EV.throttleMax, '西へ加速（最大 秒速 5.6 m）'],
  [EV.hit, '補助者の両手にプロペラが当たる'],
  [EV.crashStop, 'クラッシュ判定で、全モーターが停止'],
];
// Framed so the landing spot stays left of the transmitter panel and the swing's end stays on screen.
const REAL_CAMERA = { target: new THREE.Vector3(-3.0, 0.6, 1.2), radius_m: 20, el_deg: 32 };

function showRealPeople(stage, world, te) {
  pinLabel(stage, 'la', world.assistant.worldOf('head'), { anchor: 'above', dy: -14 });
  pinLabel(stage, 'lp', world.pilot.worldOf('head'), { anchor: 'above', dy: -14 });
  const hit = sinceHit(te) >= 0;
  el('lc').style.opacity = hit ? 1 : 0;
  if (hit) pinLabel(stage, 'lc', world.assistant.worldOf('head'), { anchor: 'above', dy: -40 });
}

// One frame of the real-speed view at event time te, from camera { target, radius_m, az_deg }.
function viewRealSpeed(stage, world, te, camera) {
  orbit(stage, camera.target, camera.radius_m, camera.az_deg, REAL_CAMERA.el_deg);
  el('cap').textContent = REAL_CAPTIONS.filter(([at]) => te >= at).pop()[1];
  el('tc').textContent = `T+${Math.max(0, te).toFixed(1)}s`;
  showRc(te, { warn: te >= 0 });   // the spray mode turns red once it has landed in it
  showRealPeople(stage, world, te);
}

const realSpeedScene = (clock, cameraAt) => ({
  build(root) {
    const world = buildStage(root);
    useEventClock(world, clock);
    return world;
  },
  update: (world, t) => stageAt(world, t),
  view: (stage, world, t) => viewRealSpeed(stage, world, world.clock(t), cameraAt(t)),
  solids: stageSolids,
  hazards: stageHazards,
  checks: stageChecks,
  maxSpeed_mps: STAGE_MAX_SPEED_MPS,
});
// The two beats split at this event second, just after the hit: "impact" names the injuries straight away.
const REAL_SPLIT_S = EV.hit + 0.45;
// "reconstruction" starts during the last of the descent (the setup beat ends here), so its narration's sentences meet
// the motion: the rotor slow-down at the landing, the spin-up, the tilt, and the slide ending at the hit.
const REAL_START_S = -3.7;
const REAL_AZ = { from: 10, to: 2 };
