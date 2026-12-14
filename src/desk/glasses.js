// Pinch the left hinge between index finger and thumb. The other fingers
// curl outside the frame, leaving room for the arm to swing open.
const HOLD = {
  palm: [.24, .55, -.46, .12],
  pads: [
    [[0, .04, 0], [0, 1, 0]],
    [[.18, .10, -.06], [0, 1, 0]],
    [[.29, .16, -.17], [0, 1, 0]],
    [[.4, .18, -.26], [0, 1, 0]],
    [[-.06, -.015, -.05], [-1, 0, -.4]],
  ],
};

const clamp = x => Math.max(0, Math.min(1, x));
function ease(x) {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
}

// Follow the same path backwards to take them off. Times are in seconds.
const PICKUP = .46, FLICK = .83, WEAR = 1.43, END = 1.9;

export function createGlasses({ frame, temples, opacity }, camera, hooks) {
  const rest = frame.quaternion.clone();
  const hinge = temples[0].position.clone();
  hinge.y = 0;
  const pinch = frame.localToWorld(hinge.clone());
  hinge.multiply(frame.scale);
  const anchor = pinch.clone(), offset = pinch.clone();
  const pose = { anchor, button: pinch, reach: 0, grip: 0, push: 0, press: 0, yaw: 0, tilt: 0, roll: 0, hold: HOLD };
  let worn = hooks.worn;
  let action = null;

  function begin(now) {
    if (action) return false;
    const on = !worn;
    const change = () => {
      worn = on;
      hooks.wear(on);
    };
    const cues = on
      ? [[PICKUP, hooks.tap], [FLICK + .02, hooks.snap], [WEAR, change]]
      : [[WEAR, change], [FLICK + .07, hooks.fold], [PICKUP, hooks.tap]];
    action = { start: now, on, cues };
    return true;
  }

  function update(now) {
    if (!action) {
      frame.visible = !worn;
      return null;
    }
    const { start, on, cues } = action;
    const elapsed = Math.max(0, (now - start) / 1000);
    const t = on ? elapsed : END - elapsed;
    const ramp = (a, b) => ease((t - a) / (b - a));
    const lift = ramp(PICKUP, .9);
    const flick = ramp(.75, .85) - ramp(.85, 1.03);
    const seat = ramp(.97, WEAR);
    pose.reach = ramp(0, .34) - ramp(1.54, END);
    pose.grip = ramp(.32, PICKUP) - ramp(WEAR, 1.55);
    pose.yaw = -.45 - .38 * lift - .18 * flick;
    pose.tilt = .48 * lift + .22 * flick + .15 * seat;
    pose.roll = -.78 * lift - .22 * flick - .12 * seat;

    // Aim in camera space so the bridge lines up with the eyes at either
    // zoom. Leave room in front of the CRT for the unfolding frame.
    const depth = Math.min(2.75, hooks.screenDistance() * .72);
    anchor.set(
      hinge.x - .12 * (1 - seat),
      hinge.z - .27 * (1 - seat) + .09 * flick,
      -depth + (depth - .32) * seat,
    ).applyQuaternion(camera.quaternion).add(camera.position);
    anchor.lerp(pinch, 1 - lift);
    anchor.y += .48 * Math.sin(Math.PI * lift);

    // Rotate about the actual grip, including the last few inches at the face.
    frame.rotation.set(-Math.PI / 2 + .76 * (1 - seat) - .24 * flick,
      -.32 * (1 - seat), -.1 * (1 - seat) + .18 * flick, "YXZ");
    frame.quaternion.premultiply(camera.quaternion).slerp(rest, 1 - lift);
    frame.position.copy(anchor).sub(offset.copy(hinge).applyQuaternion(frame.quaternion));

    // Fold more slowly than the snap open. Let the inner arm lie flat
    // before the outer one closes over it.
    for (let i = 0; i < temples.length; i++) {
      const arm = temples[i];
      const delay = i === 0 ? (on ? .03 : .07) : 0;
      const u = clamp((t - FLICK - delay) / (on ? .13 : .09));
      const fold = on ? (1 - u) ** 3 * (1 - 2.2 * u) : 1 - ease(u);
      arm.rotation.z = arm.userData.fold * fold;
    }
    opacity(1 - ramp(1.27, WEAR));
    frame.visible = t < WEAR;

    // A late frame can cross several cues in either direction.
    while (cues.length) {
      const [at, fire] = cues[0];
      if (on ? t < at : t > at) break;
      cues.shift();
      fire();
    }
    if (elapsed >= END) action = null;
    return pose.reach > 0 ? pose : null;
  }

  return {
    begin, update,
    get busy() { return !!action; },
    get freeAt() { return action ? action.start + END * 1000 : 0; },
  };
}
