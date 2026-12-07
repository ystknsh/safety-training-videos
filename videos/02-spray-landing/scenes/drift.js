// html: <canvas id="gl"></canvas><div class="title"><div class="no">飛行の記録で見る</div><div class="name">なぜ 4 m で止まらず、9 m 先まで行ったのか</div></div><div id="tc" class="tc">T+0.0s</div><!--include:rc-panel.html--><div class="log"><div id="d0" class="tag"><b>T+4〜6</b>目標 30° を超えて、約 55° 傾く</div><div id="d1" class="tag danger">スキッドを着けたまま横へ → 左のプロペラ（No.5）が折れ、立て直せない（と考えられる）</div><div id="d2" class="tag danger"><b>T+6.9</b>スティックを一番上へ（スロットル最大）</div><div id="d3" class="tag"><b>T+4〜8</b>西へ加速、最大 秒速 5.6 m</div></div><div id="l4" class="tag">4 m（散布の線を移す幅）</div><div id="l9" class="tag danger">約 9 m</div><div id="pair" class="pair" style="opacity:0"><div class="tag"><b>操縦者</b>とっさに機体を制御しようとした（可能性）</div><div class="to">→</div><div class="tag danger"><b>機体</b>傾いたまま、西へ加速</div></div>
// Why the 4 m line change became a 9 m slide (report, 3 analysis): tipped too far on its skid, rotor 5 broken so it
// cannot right itself, then full throttle while tilted drives it west. The clock maps scene seconds to event seconds
// piece by piece, so each stage lands on the sentence that explains it. [scene second, event second]
const DRIFT_CLOCK = [[0, 3.2], [5.6, EV.tilt[0]], [11.5, EV.tilt[0] + 1], [16, EV.rotor5Breaks + 0.1], [23.8, EV.throttleMax - 0.3],
  [25.2, EV.throttleMax], [32.5, EV.throttleMax + 0.1], [39.8, EV.hit], [41.5, EV.hit + 0.2]];
// Event second at which each log line (d0..d3) appears, and the pair below.
const DRIFT_LOG_AT = [EV.tilt[0], EV.rotor5Breaks, EV.throttleMax, EV.throttleMax + 0.1];
const DRIFT_PAIR_AT = EV.throttleMax + 0.05;   // on the sentence about the pilot's reaction
const LINE_CHANGE_M = 4;
const DIM_NORTH_OF_LEVEE_M = 1.1;   // the 4 m line runs just south of the paddy edge, clear of the slide

const SCENE = {
  build(root) {
    const world = buildStage(root);
    useEventClock(world, (t) => levelAt(DRIFT_CLOCK, t));
    const [x0, z0] = PLACES.land;
    world.dim4 = addGroundDimension(root, [x0, z0 - DIM_NORTH_OF_LEVEE_M], [x0 - LINE_CHANGE_M, z0 - DIM_NORTH_OF_LEVEE_M], COLORS.ink);
    world.dim9 = addGroundDimension(root, PLACES.land, PLACES.assistant, COLORS.danger);
    return world;
  },
  update: (world, t) => stageAt(world, t),
  view(stage, world, t) {
    const te = world.clock(t);
    orbit(stage, new THREE.Vector3(-2.6, 0, 0.6), 18, lerp(6, 2, t / D), 55);   // landing spot left of the panel
    el('tc').textContent = `T+${Math.max(0, te).toFixed(1)}s`;
    showRc(te);
    DRIFT_LOG_AT.forEach((at, i) => { el(`d${i}`).style.opacity = clamp01((te - at) / 0.15); });
    el('pair').style.opacity = clamp01((te - DRIFT_PAIR_AT) / 0.15);
    pinLabel(stage, 'l4', world.dim4.mid, { anchor: 'above', dy: -8 });
    pinLabel(stage, 'l9', world.dim9.mid, { anchor: 'below', dy: 10 });
  },
  solids: stageSolids,
  hazards: stageHazards,
  checks: stageChecks,
  maxSpeed_mps: STAGE_MAX_SPEED_MPS,
};
