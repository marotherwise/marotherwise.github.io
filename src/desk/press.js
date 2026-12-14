// The left hand reaches over the keyboard and presses a button with its
// index finger, the same press the floppy eject uses. Times are seconds.
// The hand travels about five units each way: smootherstep peaks at
// 5.8 x distance / time^2, so the trips take long enough to keep the
// whole hand under about 50 units/s^2.
const REACH = .8, DOWN = .97, UP = 1.13, BACK = 1.22, END = 2.1;

// Point like the pointing-hand emoji: a straight index finger, the
// others curled into the palm, the thumb tucked against the middle finger.
// [knuckle, spread, middle joint].
const POINT = [[-.2, -.06, -.55], [1.25, -.02, 1.35], [1.3, -.06, 1.4],
  [1.3, -.15, 1.35], [.55, .3, .45]];
// Keep the knuckles high and the straight finger level, so the pad meets
// the button rather than the nail. [yaw, roll, pitch] as
// hands.js orient() takes them; the floppy eject tips its hand down at .29.
const LEVEL = [-.53, -.08, -.2];

const clamp = x => Math.max(0, Math.min(1, x));
// Smootherstep: zero velocity and acceleration at both ends, so the hand
// starts and stops without a jolt (smoothstep stops with a kink).
const ease = x => {
  const u = clamp(x);
  return u * u * u * (u * (6 * u - 15) + 10);
};

// push: the world direction the fingertip presses in. sink: how far the
// button travels when fully pressed, in its own coordinates. pressing:
// the hand's turn at the button, [yaw, roll, pitch]. face: how far the
// pressed face sits in front of the button's centre. pace: stretches every
// time above, for a button the hand travels further to reach. bend: when
// given, the hand hovers this high over the button and only the index
// finger snaps down, its [knuckle, spread, middle joint] bent by bend.
export function createButtonPress(button, { push, sink, pressing = LEVEL, face = .022, pace = 1, bend = null, hover = .06 }) {
  const rest = button.position.clone();
  const anchor = button.getWorldPosition(button.position.clone());
  const along = (v, d) => v.set(v.x + push[0] * d, v.y + push[1] * d, v.z + push[2] * d);
  // press stays 1: the hand blends from its typing shape to the pointing
  // fist with reach alone, so the fingers change no faster than it moves.
  const pose = { anchor, button: anchor.clone(), reach: 0, grip: 0, push: 0, press: 1, yaw: 0, tilt: 0, roll: 0, angles: POINT, pressing, direction: push, tap: 0, bend };
  let action = null;

  // fire runs once, when the button bottoms out.
  function begin(now, fire) {
    if (action) return false;
    action = { start: now, fire };
    return true;
  }

  function update(now) {
    if (!action) return null;
    const t = Math.max(0, (now - action.start) / 1000 / pace);
    const ramp = (a, b) => ease((t - a) / (b - a));
    button.getWorldPosition(pose.button);
    // Hover a little in front of the button, then seat the fingertip on it.
    along(anchor.copy(pose.button), -.29);
    pose.reach = ramp(0, REACH) - ramp(BACK, END);
    // Only the fingertip travels for the click itself.
    const poke = ramp(REACH - .1, DOWN) - ramp(DOWN + .04, UP);
    if (bend) {
      along(pose.button, -(face + hover));
      pose.tap = poke;
    } else along(pose.button, -(face + .1 * (1 - poke)));
    const depth = ramp(DOWN - .05, DOWN) - ramp(DOWN + .04, UP - .04);
    button.position.set(rest.x + sink[0] * depth, rest.y + sink[1] * depth, rest.z + sink[2] * depth);
    if (t >= DOWN && action.fire) {
      const fire = action.fire;
      action.fire = null;
      fire();
    }
    if (t >= END) {
      button.position.copy(rest);
      action = null;
    }
    return pose.reach > 0 ? pose : null;
  }

  return {
    begin, update,
    get busy() { return !!action; },
  };
}
