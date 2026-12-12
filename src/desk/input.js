const pitch = .293;
const layout = [
  "Escape Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace:2",
  "Tab:1.5 KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash:1.5",
  "CapsLock:1.75 KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter:2.25",
  "ShiftLeft:2.25 KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight:2.75",
  "ControlLeft:1.25 MetaLeft:1.25 AltLeft:1.25 Space:6.25 AltRight:1.25 MetaRight:1.25 Fn:1.25 ControlRight:1.25",
];

// Finger order on each hand is index, middle, ring, little, thumb.
const assignments = {
  L: [
    "KeyF KeyG KeyR KeyT KeyV KeyB Digit4 Digit5",
    "KeyD KeyE KeyC Digit3",
    "KeyS KeyW KeyX Digit2",
    "KeyA KeyQ KeyZ Digit1 Escape Tab CapsLock ShiftLeft ControlLeft",
    "Space MetaLeft AltLeft",
  ],
  R: [
    "KeyJ KeyH KeyU KeyY KeyM KeyN Digit6 Digit7",
    "KeyK KeyI Comma Digit8",
    "KeyL KeyO Period Digit9 Fn",
    "Semicolon KeyP Slash Digit0 Minus Equal Backspace BracketLeft BracketRight Backslash Quote Enter ShiftRight ControlRight",
    "AltRight MetaRight",
  ],
};

export function keyboardLayout() {
  const fingers = new Map();
  for (const [side, groups] of Object.entries(assignments)) {
    groups.forEach((group, finger) => {
      for (const code of group.split(" ")) fingers.set(code, {side, finger});
    });
  }
  const keys = [];
  layout.forEach((row, index) => {
    let start = 0;
    for (const token of row.split(" ")) {
      const [code, size] = token.split(":");
      const units = Number(size ?? 1);
      const x = (7.5 - start - units / 2) * pitch;
      const z = (2 - index) * pitch;
      const width = units * pitch - .023;
      keys.push({code, x, z, width, i: keys.length, ...fingers.get(code)});
      start += units;
    }
  });
  return keys;
}

const homeKeys = {
  L: ["KeyF", "KeyD", "KeyS", "KeyA", "Space"],
  R: ["KeyJ", "KeyK", "KeyL", "Semicolon", "Space"],
};

const clamp=(value,low=-1,high=1)=>Math.min(high,Math.max(low,value));
const smooth=x=>x*x*(3-2*x);

// Targets are points of contact on the keycaps. The hand surface and
// knuckles are solved from these points, never translated with a single key.
export function typingRig(side,caps) {
  const sign=side==="L"?1:-1;
  const fingers=homeKeys[side].map((code,i)=>{
    const home=caps.get(code).home.slice();
    if(i===4) {
      home[0]+=sign*.241;
      home[1]+=.045;
    }
    return {home,current:home.slice(),start:home.slice(),target:home.slice(),
      pad:0,key:null,progress:1,duration:1,arc:0};
  });
  const center=(fingers[0].home[0]+fingers[3].home[0])/2;
  return {fingers,center,sign,palm:[0,0,0],tilt:0,dirty:true};
}

export function moveTyping(rig,active,dt) {
  const {fingers,palm}=rig;
  let count=0,dx=0,dz=0,tilt=0;
  for(let i=0;i<5;i++) {
    const key=active[i];
    if(!key)continue;
    const home=fingers[i].home;
    dx+=key.press[0]-home[0];
    dz+=key.press[2]-home[2];
    tilt+=(i===4?-.65:(i-1.5)/2);
    count++;
  }
  const amount=Math.max(1,count);
  const reach=Math.hypot(dx,dz)/amount;
  const share=Math.min(.84,.45+reach*.53)/amount;
  const x=clamp(dx*share,-.75,.75),z=clamp(dz*share,-.39,.48);
  const wristEase=1-Math.exp(-(count?33:22)*dt);
  let dirty=rig.dirty;
  rig.dirty=false;
  const goals=[x,Math.min(.084,reach*.102)-(count ? 0.014:0),z];
  for(let i=0;i<3;i++) {
    const delta=goals[i]-palm[i];
    if(delta!==0)dirty=true;
    palm[i]+=Math.abs(delta)<.00008?delta:delta*wristEase;
  }
  const roll=tilt/amount-rig.tilt;
  if(roll!==0)dirty=true;
  rig.tilt+=Math.abs(roll)<.0001?roll:roll*wristEase;

  for(let i=0;i<5;i++) {
    const f=fingers[i], key=active[i];
    if(f.key!==key) {
      f.key=key;
      f.progress=0;
      const goal=key?key.press:f.home;
      for(let a=0;a<3;a++) {f.start[a]=f.current[a];f.target[a]=goal[a]}
      const distance=Math.hypot(goal[0]-f.start[0],goal[2]-f.start[2]);
      f.duration=key ? 0.048+Math.min(.038,distance*.062) : 0.086+Math.min(.06,distance*.09);
      f.arc=Math.min(.155,distance*.23)+(key ? 0.014 : 0.029);
    }
    if(f.progress<1)dirty=true;
    f.progress=Math.min(1,f.progress+dt/f.duration);
    const phase=smooth(f.progress);
    // The unused fingers float with the palm and rise over neighbouring rows.
    const follow=key?0:phase*(i===4 ? 0.68 : 0.87);
    const lift=(Math.abs(palm[0])+Math.abs(palm[2]))*.14;
    for(let a=0;a<3;a++) {
      const to=f.target[a]+follow*(a===1?lift:palm[a]);
      f.current[a]=f.start[a]+(to-f.start[a])*phase;
    }
    f.current[1]+=f.arc*Math.sin(Math.PI*f.progress);
  }
  return dirty;
}
