// html: <!--include:real-overlay.html--><!--include:rc-panel.html-->
// The accident at real speed, continued from "reconstruction": the swing past the people and the crash stop, then the
// stage held still while the injuries are told. The camera starts where the first beat left it and closes in on the
// assistant.
const IMPACT_HOLD_S = EV.crashStop + EV.spinDown_s + 0.5;   // event second at which the picture stops moving
const IMPACT_CLOSE = { at: new THREE.Vector3(PLACES.assistant[0] - 0.6, 0.8, PLACES.assistant[1]), radius_m: 11, over_s: [0.5, 3.5] };
function impactCamera(t) {
  const k = easeIO(seg(t, ...IMPACT_CLOSE.over_s));
  return { target: REAL_CAMERA.target.clone().lerp(IMPACT_CLOSE.at, k), radius_m: lerp(REAL_CAMERA.radius_m, IMPACT_CLOSE.radius_m, k), az_deg: REAL_AZ.to };
}
const SCENE = realSpeedScene((t) => Math.min(REAL_SPLIT_S + t, IMPACT_HOLD_S), impactCamera);
