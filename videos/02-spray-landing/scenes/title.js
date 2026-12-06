// html: <canvas id="gl"></canvas><div class="cover"><div class="no">ドローン安全講習 02</div><div class="name">着陸したあとに<br>動き出した散布ドローン</div><div class="sub">運輸安全委員会 航空事故調査報告書 AA2026-1-1（2024年の事故）にもとづく再現</div></div>
// Opening: the sprayer flying its spray line over the paddy, the two people on the levee.
const TITLE_FLIGHT_S = 4;   // a moment of the setup's spray run

const SCENE = {
  build: (root) => buildStage(root),
  update(world, t) {
    placeInFlight(world.sprayer, TITLE_FLIGHT_S + 0.4 * t);
    holdWithBothHands(world.pilot, world.transmitter, HOLD.transmitter);
    holdWithBothHands(world.assistant, world.tablet, HOLD.tablet);
    world.assistant.group.rotation.y = Math.PI;
  },
  view(stage, world, t) {
    // the target sits left of the scene, so the paddy, machine and people fill the right half beside the title
    orbit(stage, new THREE.Vector3(-7.5, 2.2, -5), 19, lerp(30, 22, easeOut(t / D)), 13);
  },
  solids: stageSolids,
  hazards: stageHazards,
  checks: stageChecks,
};
