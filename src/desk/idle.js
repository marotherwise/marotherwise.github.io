// Times are in seconds. Each pulse leaves and returns to rest at zero velocity.
function pulse(time, start, duration) {
  const phase = (time - start) / duration;
  return phase > 0 && phase < 1 ? Math.sin(Math.PI * phase) ** 2 : 0;
}

const between = (min, max) => min + Math.random() * (max - min);

export function createIdleMotion() {
  const pose = { lift: [0, 0, 0, 0], stretch: 0, shift: 0, lean: 0 };
  let start = null;
  let nextHand, nextCough, nextLean, nextSip, nextAction;
  let gesture = -1, gestureStart = -10, direction = 1;
  let leanStart = -10, leanSide = 1;

  function reset() {
    start = null;
  }

  function update(now, dt, available, options) {
    if (!available) reset();
    if (available && start === null) {
      start = now;
      nextHand = 7;
      nextCough = between(13, 23);
      nextLean = between(36, 42);
      nextSip = between(48, 55);
      nextAction = 0;
      gestureStart = leanStart = -10;
    }
    const seconds = start === null ? 0 : (now - start) / 1000;
    let action = null;
    // Reserve time for each action so two overdue gestures never start together.
    if (available && options.free && seconds >= nextAction) {
      if (options.voice && seconds >= 30) {
        action = "voice";
        nextAction = seconds + 5;
      } else if (options.motion && seconds >= nextLean) {
        leanStart = seconds;
        leanSide *= -1;
        nextLean = seconds + between(55, 90);
        nextAction = seconds + 6;
      } else if (options.motion && options.coffee && seconds >= nextSip) {
        action = "sip";
        nextSip = seconds + between(120, 195);
        nextAction = seconds + 8;
      } else if (options.sound && seconds >= nextCough) {
        action = "cough";
        nextCough = seconds + between(28, 55);
        nextAction = seconds + 4;
      } else if (options.motion && seconds >= nextHand) {
        gesture = gesture < 0 ? 0 : (gesture + 1 + Math.floor(Math.random() * 2)) % 3;
        direction = Math.random() < .5 ? -1 : 1;
        gestureStart = seconds;
        nextHand = seconds + between(11, 21);
        nextAction = seconds + 3;
      }
    }

    // Fade out from the current pose when input interrupts a gesture.
    const elapsed = seconds - gestureStart;
    const blend = 1 - Math.exp(-16 * dt);
    const stretch = gesture === 1 ? pulse(elapsed, 0, 1.85) : 0;
    const shift = gesture === 2 ? direction * pulse(elapsed, 0, 1.25) : 0;
    const lean = leanSide * pulse(seconds, leanStart, 4.8);
    pose.stretch += (stretch - pose.stretch) * blend;
    pose.shift += (shift - pose.shift) * blend;
    pose.lean += (lean - pose.lean) * blend;
    for (let i = 0; i < 4; i++) {
      const lift = gesture === 0 && i < 3
        ? (.16 - i * .018) * pulse(elapsed, (2 - i) * .24, .56)
        : stretch * (.15 - i * .012);
      pose.lift[i] += (lift - pose.lift[i]) * blend;
    }
    return { pose, action };
  }
  return { reset, update };
}
