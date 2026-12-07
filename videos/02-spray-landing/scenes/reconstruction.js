// html: <!--include:real-overlay.html--><!--include:rc-panel.html--><div id="l9" class="tag danger">約 9 m</div>
// The accident at real speed, from just before the landing to just after the hit (real-speed.js). The narration tells
// the motion as it happens.
// It starts during the last of the setup's descent, from the setup's last camera, so the two beats play as one shot.
const RECON_LENGTH_S = REAL_SPLIT_S - REAL_START_S;
const realScene = realSpeedScene(
  (t) => REAL_START_S + t,
  (t) => ({ target: REAL_CAMERA.target, radius_m: REAL_CAMERA.radius_m, az_deg: lerp(REAL_AZ.from, REAL_AZ.to, t / RECON_LENGTH_S) }),
);
// The setup's 9 m line stays on the ground until the rotors reach the assistant.
const SCENE = {
  ...realScene,
  build(root) {
    const world = realScene.build(root);
    world.dim9 = addNineMetres(root);
    return world;
  },
  view(stage, world, t) {
    realScene.view(stage, world, t);
    showNineMetres(stage, world, clamp01((EV.hit - world.clock(t)) / 0.3));
  },
  // "impact" picks up at REAL_SPLIT_S, so this beat's `seconds` in video.mjs must be exactly its length.
  checks: (world, t) => [...realScene.checks(world, t),
    ...(Math.abs(D - RECON_LENGTH_S) > 1e-3 ? [`beat is ${D}s; it must be ${RECON_LENGTH_S.toFixed(3)}s to meet "impact"`] : [])],
};
