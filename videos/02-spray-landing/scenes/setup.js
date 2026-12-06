// html: <canvas id="gl"></canvas><div class="title"><div class="no">状況</div><div class="name">散布の途中、バッテリー交換のために着陸</div></div><!--include:rc-panel.html--><div id="cap" class="tag caption">—</div><div id="la" class="tag">補助者（バッテリー残量の係）</div><div id="lp" class="tag">操縦者</div><div id="lbArrow" class="arrow"></div><div id="lb" class="tag callout danger">バッテリー残量 30% 未満</div><div id="lh" class="tag">水田</div><div class="preload">水田に除草剤を散布散布の線に沿って、自動で飛ぶモードバッテリー残量 30% 未満 → 交換のため、手動であぜ道に着陸補助者は操縦者の左斜め前で、タブレットで残量を監視</div><div id="lv" class="tag">あぜ道</div>
// Before the accident: the spray run in the automatic mode, then the manual landing on the levee. Seconds follow the
// narration's sentences.
const SETUP = { battery: 10.6, people: 20.5 };
// The camera follows the machine on its spray run, then pulls back to the landing spot and the two people.
const SETUP_CAMERA = { toPeople: [10, 19], people: new THREE.Vector3(-3.8, 0.6, 1.2) };
const CAPTIONS = [
  [0, '水田に除草剤を散布'],
  [4.0, '散布の線に沿って、自動で飛ぶモード'],
  [SETUP.battery, 'バッテリー残量 30% 未満 → 交換のため、手動であぜ道に着陸'],
  [SETUP.people, '補助者は操縦者の左斜め前で、タブレットで残量を監視'],
];
// The stick for this beat: centred while the machine flies itself, then pulled down for the landing.
const setupStick = (t) => ({ throttle: -0.6 * seg(t, FLIGHT.descend[0], FLIGHT.descend[0] + 0.4) - 0.4 * seg(t, FLIGHT.descend[1] - 0.3, FLIGHT.descend[1]), roll: 0 });

function placeSetup(world, t) {
  const s = world.sprayer;
  placeInFlight(s, t);
  const landed = t >= FLIGHT.descend[1];
  s.setSpin(DRONE.visibleSpin_rps * t, landed ? 0.35 : 1);
  holdWithBothHands(world.pilot, world.transmitter, HOLD.transmitter);
  world.assistant.group.rotation.y = Math.PI;
  holdWithBothHands(world.assistant, world.tablet, HOLD.tablet);
}

function showSetupLabels(stage, world, t) {
  pinLabel(stage, 'la', world.assistant.worldOf('head'), { anchor: 'above', dy: -14 });
  pinLabel(stage, 'lp', world.pilot.worldOf('head'), { anchor: 'above', dy: -14 });
  pinLabel(stage, 'lh', new THREE.Vector3(6, 0, -8));
  pinLabel(stage, 'lv', new THREE.Vector3(5, 0, 1.6));
  const opacity = calloutOpacityAt(t, SETUP.battery, D + 1);
  pinCallout(stage, 'lb', world.tablet.position, { dx: 150, dy: 90, opacity });
}

const calloutOpacityAt = (t, from, to) => Math.min(clamp01((t - from) / 0.4), clamp01((to - t) / 0.4));

const SCENE = {
  build: (root) => buildStage(root),
  update: (world, t) => placeSetup(world, t),
  view(stage, world, t) {
    const k = easeIO(seg(t, SETUP_CAMERA.toPeople[0], SETUP_CAMERA.toPeople[1]));
    const target = flightPosition(t).lerp(SETUP_CAMERA.people, k);
    orbit(stage, target, lerp(11, 15, k), lerp(30, 8, k), lerp(16, 30, k));
    el('cap').textContent = CAPTIONS.filter(([at]) => t >= at).pop()[1];
    showRc(t, { warn: false, stick: setupStick(t) });
    showSetupLabels(stage, world, t);
  },
  solids: stageSolids,
  hazards: stageHazards,
  checks: stageChecks,
};
