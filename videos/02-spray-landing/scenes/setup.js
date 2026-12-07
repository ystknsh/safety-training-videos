// html: <canvas id="gl"></canvas><div class="title"><div class="no">状況</div><div class="name">散布の途中、バッテリー交換のために着陸</div></div><!--include:rc-panel.html--><div id="cap" class="tag caption">—</div><div id="la" class="tag">補助者（バッテリー残量の係）</div><div id="lp" class="tag">操縦者</div><div id="lbArrow" class="arrow"></div><div id="lb" class="tag callout danger">バッテリー残量 30% 未満</div><div id="lh" class="tag">水田</div><div class="preload">水田に除草剤を散布散布の線に沿って、自動で飛ぶモードバッテリー残量 30% 未満 → 交換のため、手動であぜ道に着陸補助者は操縦者の左斜め前で、タブレットで残量を監視着陸した場所から補助者まで、約 9 m</div><div id="lv" class="tag">あぜ道</div><div id="l9" class="tag danger">約 9 m</div>
// Before the accident: the spray run in the automatic mode, then the manual descent onto the levee. It runs on the
// event clock (setup second = event second + FLIGHT.landAt) and stops just before the landing, where
// "reconstruction" carries on the same motion from the same camera. Seconds follow the narration's sentences.
const SETUP = { battery: 9.7, people: 18.3, distance: 21.2 };
// The camera follows the machine on its spray run, then settles on the real-speed view of the landing spot and the
// two people, where "reconstruction" starts.
// The battery callout points at the tablet, so it waits until the turn has brought the people into frame.
const SETUP_CAMERA = { toPeople: [9.7, 17.5], peopleInView: 14, follow: { radius_m: 11, az_deg: 30, el_deg: 16 } };
const CAPTIONS = [
  [0, '水田に除草剤を散布'],
  [4.0, '散布の線に沿って、自動で飛ぶモード'],
  [SETUP.battery, 'バッテリー残量 30% 未満 → 交換のため、手動であぜ道に着陸'],
  [SETUP.people, '補助者は操縦者の左斜め前で、タブレットで残量を監視'],
  [SETUP.distance, '着陸した場所から補助者まで、約 9 m'],
];
// The stick for this beat: centred while the machine flies itself, then pulled down for the descent (the record's
// stick takes over from there in "reconstruction").
const setupStick = (t) => ({ throttle: -0.6 * seg(t, FLIGHT.descend[0], FLIGHT.descend[0] + 0.4), roll: 0 });

function showSetupLabels(stage, world, t) {
  pinLabel(stage, 'la', world.assistant.worldOf('head'), { anchor: 'above', dy: -14 });
  pinLabel(stage, 'lp', world.pilot.worldOf('head'), { anchor: 'above', dy: -14 });
  pinLabel(stage, 'lh', new THREE.Vector3(-1, 0, -8));
  pinLabel(stage, 'lv', new THREE.Vector3(2.5, 0, 1.6));
  const opacity = calloutOpacityAt(t, SETUP_CAMERA.peopleInView, SETUP.distance);
  pinCallout(stage, 'lb', world.tablet.position, { dx: 150, dy: 90, opacity });
  showNineMetres(stage, world, clamp01((t - SETUP.distance) / 0.4));
}

function viewSetup(stage, t) {
  const k = easeIO(seg(t, ...SETUP_CAMERA.toPeople)), F = SETUP_CAMERA.follow;
  const target = flightPosition(t).lerp(REAL_CAMERA.target, k);
  orbit(stage, target, lerp(F.radius_m, REAL_CAMERA.radius_m, k), lerp(F.az_deg, REAL_AZ.from, k), lerp(F.el_deg, REAL_CAMERA.el_deg, k));
}

const calloutOpacityAt = (t, from, to) => Math.min(clamp01((t - from) / 0.4), clamp01((to - t) / 0.4));

// The setup must end where "reconstruction" starts: event second REAL_START_S, just before the landing.
const SETUP_LENGTH_S = FLIGHT.landAt + REAL_START_S;

const SCENE = {
  build(root) {
    const world = buildStage(root);
    world.clock = (t) => t - FLIGHT.landAt;
    world.dim9 = addNineMetres(root);
    return world;
  },
  update: (world, t) => stageAt(world, t),
  view(stage, world, t) {
    viewSetup(stage, t);
    el('cap').textContent = CAPTIONS.filter(([at]) => t >= at).pop()[1];
    showRc(t, { warn: false, stick: setupStick(t) });
    showSetupLabels(stage, world, t);
  },
  solids: stageSolids,
  hazards: stageHazards,
  checks: (world, t) => [...stageChecks(world, t),
    ...(Math.abs(D - SETUP_LENGTH_S) > 1e-3 ? [`beat is ${D}s; it must be ${SETUP_LENGTH_S.toFixed(3)}s to meet "reconstruction"`] : [])],
};
