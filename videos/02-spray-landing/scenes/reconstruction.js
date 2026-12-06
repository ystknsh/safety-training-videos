// html: <canvas id="gl"></canvas><div class="title"><div class="no">再現</div><div class="name">着陸のあと、機体が横へ動き出す</div></div><div id="tc" class="tc">T+0.0s</div><div class="tag" style="right:40px;top:400px;font-size:14px">当たるまでは時間を引き延ばして表示</div><!--include:rc-panel.html--><div id="cap" class="tag caption">—</div><div id="la" class="tag">補助者</div><div id="lp" class="tag">操縦者</div><div id="lc" class="tag danger">両手: 右手指の骨折、左尺骨神経の断裂（重傷）</div><div class="preload">バッテリー交換のため、手動で着陸プロペラの回転を下げる回転が、意図に反して再び上がる左に大きく傾き、地面を擦りながら西へ滑る最大で秒速 5.6 m補助者の両手にプロペラが当たる</div>
// The accident from just before the landing. The time code counts from the landing (05:38:05). Up to the hit the
// clock runs slower than real time, so each stage lands on the sentence that tells it; from the hit on it runs at
// real speed. [scene second, event second]
const RECON_CLOCK = [[0, -1.5], [4.7, EV.spinUp[0]], [9.0, EV.tilt[0]], [15.7, EV.throttleMax], [18.9, 7.6], [40, 28.7]];
// [event second, caption], following the narration.
const CAPTIONS = [
  [-99, 'バッテリー交換のため、手動で着陸'],
  [EV.slowDown[0], 'プロペラの回転を下げる'],
  [EV.spinUp[0], '回転が、意図に反して再び上がる'],
  [EV.tilt[0], '左に大きく傾き、地面を擦りながら西へ滑る'],
  [EV.throttleMax, '最大で秒速 5.6 m'],
];

function showContact(stage, world, t) {
  const hit = sinceContact(world, t) >= 0;
  el('lc').style.opacity = hit ? 1 : 0;
  if (!hit) return;
  pinLabel(stage, 'lc', world.assistant.worldOf('head'), { anchor: 'above', dy: -40 });
}

function showPeople(stage, world) {
  pinLabel(stage, 'la', world.assistant.worldOf('head'), { anchor: 'above', dy: -14 });
  pinLabel(stage, 'lp', world.pilot.worldOf('head'), { anchor: 'above', dy: -14 });
}

const SCENE = {
  build(root) {
    const world = buildStage(root);
    world.clock = (t) => levelAt(RECON_CLOCK, t);
    return world;
  },
  update: (world, t) => stageAt(world, t),
  view(stage, world, t) {
    const te = world.clock(t);
    orbit(stage, new THREE.Vector3(-3.6, 0.6, 1.2), 17, lerp(10, 2, t / D), 30);
    el('cap').textContent = sinceContact(world, t) >= 0 ? '補助者の両手にプロペラが当たる' : CAPTIONS.filter(([at]) => te >= at).pop()[1];
    el('tc').textContent = `T+${Math.max(0, te).toFixed(1)}s`;
    showRc(te);
    showPeople(stage, world);
    showContact(stage, world, t);
  },
  solids: stageSolids,
  hazards: stageHazards,
  checks: stageChecks,
  maxSpeed_mps: STAGE_MAX_SPEED_MPS,
};
