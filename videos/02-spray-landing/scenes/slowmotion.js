// html: <canvas id="gl"></canvas><div class="title"><div class="no">飛行の記録で見る</div><div class="name">自動散布のモードのまま着陸していた</div></div><div id="tc" class="tc">T+0.0s</div><!--include:rc-panel.html--><div id="zoom" class="tag" style="right:40px;top:345px;font-size:14px">左右の入力は 5 倍に拡大して表示</div><div class="log"><div id="g0" class="tag"><b>T+0.0</b>着陸。飛行モードは AB2 点間（自動散布）のまま</div><div id="g1" class="tag"><b>T+1.4</b>モーターが止まる前に、スティックを中央へ戻す</div><div id="g2" class="tag"><b>T+1〜3</b>着陸と判定されず、回転が再び上がる</div><div id="g3" class="tag"><b>T+3.1</b>スティックを一番下へ。わずかに左（約 8.6%）</div><div id="g4" class="tag danger"><b>T+3.2</b>「左へ 4 m 散布ライン変更」の指令</div><div id="g5" class="tag"><b>T+3 頃</b>右側（No.1〜3）のモーターの出力が大きく上がる</div><div id="g6" class="tag"><b>T+4〜6</b>左へ傾き（最大 約 55°）、横へ動き出す</div></div><div id="pair" class="pair" style="opacity:0"><div class="tag"><b>操縦者のつもり</b>止めるため、スティックを下へ</div><div class="to">→</div><div class="tag danger"><b>機体が受け取ったこと</b>散布の線を左へ 4 m 移す</div></div><div id="l4Arrow" class="arrow"></div><div id="l4" class="tag callout danger">左へ 4 m</div>
// The first seconds after the landing, slowed down and annotated with the flight record. The clock maps scene seconds
// to event seconds piece by piece, so each record entry lands on the sentence that explains it.
// [scene second, event second]
const SLOW_CLOCK = [[0, -0.6], [4.1, 0], [7.9, EV.stickCentre], [13.3, EV.spinUp[0] + 0.6], [21, EV.spinUp[1]], [23.5, EV.stickMin],
  [28.7, EV.lineChange], [35, 5.2], [99, 6.0]];
// Event second at which each log line (g0..g6) appears.
const LOG_AT = [0, EV.stickCentre, EV.spinUp[0] + 0.6, EV.stickMin, EV.lineChange, EV.surge[1], EV.tilt[0]];
const ROLL_ZOOM = 5;
const LINE_ARROW = { dx: 170, dy: 50 };   // to the right of the target, clear of the log above it

function showLog(te) {
  LOG_AT.forEach((at, i) => { el(`g${i}`).style.opacity = clamp01((te - at) / 0.15); });
}

const SCENE = {
  build(root) {
    const world = buildStage(root);
    useEventClock(world, (t) => levelAt(SLOW_CLOCK, t));
    return world;
  },
  update: (world, t) => stageAt(world, t),
  view(stage, world, t) {
    const te = world.clock(t);
    orbit(stage, new THREE.Vector3(-1.6, 1.6, 0.2), 8.2, lerp(28, 14, t / D), 20);   // raised: the 4 m mark sits below the log
    el('tc').textContent = `T+${Math.max(0, te).toFixed(1)}s`;
    showRc(te, { rollZoom: ROLL_ZOOM });
    showLog(te);
    const target = new THREE.Vector3(PLACES.land[0] - 4, 0, PLACES.land[1]);
    pinCallout(stage, 'l4', target, { ...LINE_ARROW, opacity: clamp01((te - EV.lineChange) / 0.15) });
    el('pair').style.opacity = clamp01((te - EV.lineChange) / 0.15);
  },
  solids: stageSolids,
  hazards: stageHazards,
  checks: stageChecks,
  maxSpeed_mps: STAGE_MAX_SPEED_MPS,
};
