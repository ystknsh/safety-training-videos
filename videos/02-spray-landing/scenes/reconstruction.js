// html: <!--include:real-overlay.html--><!--include:rc-panel.html-->
// The accident at real speed, from just before the landing to just after the hit (real-speed.js). The narration is
// over before the machine starts to slide: the slide itself runs in silence.
const RECON_LENGTH_S = REAL_SPLIT_S - REAL_START_S;
const SCENE = realSpeedScene(
  (t) => REAL_START_S + t,
  (t) => ({ target: REAL_CAMERA.target, radius_m: REAL_CAMERA.radius_m, az_deg: lerp(REAL_AZ.from, REAL_AZ.to, t / RECON_LENGTH_S) }),
);
// "impact" picks up at REAL_SPLIT_S, so this beat's `seconds` in video.mjs must be exactly its length.
const sceneChecks = SCENE.checks;
SCENE.checks = (world, t) => [...sceneChecks(world, t),
  ...(Math.abs(D - RECON_LENGTH_S) > 1e-3 ? [`beat is ${D}s; it must be ${RECON_LENGTH_S.toFixed(3)}s to meet "impact"`] : [])];
