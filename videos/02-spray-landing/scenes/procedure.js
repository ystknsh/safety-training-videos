// html: <canvas id="gl"></canvas><div class="title"><div class="no">正しい手順</div><div class="name">こうしていれば、けがは防げた</div></div><!--include:rc-panel.html--><div class="steps" style="top:130px;bottom:auto;max-width:860px"><div id="s1" class="tag safe">着陸の前に GPS（手動）モードへ。着陸したら、モーターが止まるまでスティックを下げ続ける</div><div id="s2" class="tag safe">操縦者も補助者も、機体から 20 m 以上離れる。バッテリーの係は操縦者の後ろ</div><div id="s3" class="tag safe">思わぬ動きをしたら、すぐに緊急停止</div></div><div id="la" class="tag">補助者</div><div id="lp" class="tag">操縦者</div><div id="ld" class="tag safe">20 m 以上</div>
// The safe version: both people stand outside a 20 m ring, the machine comes down in the manual mode and the stick is
// held down until the rotors stop. Seconds follow the narration's sentences.
const SAFE = {
  pilotAt: [-12.5, 16], assistantAt: [-13.6, 17.8],   // 20.3 m and 22.4 m from the landing spot; assistant behind
  ringRadius_m: 20,
  descend: [2.0, 7.0], spinDown: [7.5, 10.5],         // the rotors take a few seconds to stop with the stick held down
  steps: [2.0, 10.8, 19.5],
};
const safeStick = (t) => ({ throttle: t < SAFE.descend[0] ? 0 : t < SAFE.spinDown[1] ? -1 : 0, roll: 0 });

function placeSafe(world, t) {
  const s = world.sprayer, down = easeIO(seg(t, ...SAFE.descend));
  s.group.rotation.set(0, Math.PI, 0);
  s.group.position.set(PLACES.land[0], lerp(FLIGHT.sprayHeight_m, SPRAYER.landedHeight_m, down), PLACES.land[1]);
  const ramp = { from: 1, to: 0, t0: SAFE.spinDown[0], t1: SAFE.spinDown[1] };
  s.setSpin(spinTurns(t, ramp), spinLevel(t, ramp));
  holdWithBothHands(world.pilot, world.transmitter, HOLD.transmitter);
  holdWithBothHands(world.assistant, world.tablet, HOLD.tablet);
}

function facePlace(person, [x, z]) {
  person.group.position.set(x, 0, z);
  person.group.rotation.y = Math.atan2(PLACES.land[0] - x, PLACES.land[1] - z);
}

function showSafeLabels(stage, world) {
  pinLabel(stage, 'la', world.assistant.worldOf('head'), { anchor: 'above', dy: -14 });
  pinLabel(stage, 'lp', world.pilot.worldOf('head'), { anchor: 'above', dy: -14 });
  world.dim.set(new THREE.Vector3(PLACES.land[0], 0.05, PLACES.land[1]), new THREE.Vector3(SAFE.pilotAt[0], 0.05, SAFE.pilotAt[1]));
  pinLabel(stage, 'ld', world.dim.mid, { anchor: 'above', dy: -8 });
}

const SCENE = {
  build(root) {
    const world = buildStage(root);
    facePlace(world.pilot, SAFE.pilotAt);
    facePlace(world.assistant, SAFE.assistantAt);
    const ring = makeZone(SAFE.ringRadius_m, COLORS.safe, { width: 0.12 });
    ring.position.set(PLACES.land[0], 0, PLACES.land[1]);
    world.dim = makeDimension({ color: COLORS.safe, radius: 0.04, tick: 0.6 });
    root.add(ring, world.dim.group);
    return world;
  },
  update: (world, t) => placeSafe(world, t),
  view(stage, world, t) {
    // looking across the line from the landing spot to the people (spot on the right, people on the left), with the
    // view's target raised so both sit in the lower half, below the step tags
    orbit(stage, new THREE.Vector3(-6.2, 6, 8), 26, lerp(49, 55, t / D), 18);
    showRc(t, { mode: 'gps', stick: safeStick(t) });
    SAFE.steps.forEach((at, i) => { el(`s${i + 1}`).style.opacity = clamp01((t - at) / 0.4); });
    showSafeLabels(stage, world);
  },
  solids: stageSolids,
  hazards: stageHazards,
  checks: stageChecks,
};
