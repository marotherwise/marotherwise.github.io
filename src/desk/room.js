// Source positions are in the computer's local coordinates. Transform them
// into the camera frame so the first-person voice can stay head-relative.
export function createMachineAudio(ctx, master, computer, camera) {
  const ambience=ctx.createGain();
  ambience.gain.value=.58;
  ambience.connect(master);
  function gain(level) {
    const node=ctx.createGain();
    node.gain.value=level;
    return node;
  }
  function filter(type,hz,q){
    const node=ctx.createBiquadFilter();
    node.type=type;
    node.frequency.value=hz;
    node.Q.value=q;
    return node;
  }
  function tone(hz,level,to){
    const node=ctx.createOscillator();
    node.frequency.value=hz;
    node.connect(gain(level)).connect(to);
    node.start();
    return node;
  }
  function emitter(x,y,z) {
    const local=computer.position.clone().set(x,y,z);
    const point=local.clone();
    const level=gain(0), air=filter("lowpass",1200,-2);
    const pan=ctx.createPanner();
    pan.panningModel="HRTF";
    pan.rolloffFactor=0; // Use a softened falloff near the cabinet.
    air.connect(level).connect(pan).connect(ambience);
    // Quiet scattered sound keeps the room audible off-axis.
    level.connect(gain(.14)).connect(ambience);
    const target=[pan.positionX,pan.positionY,pan.positionZ,air.frequency,level.gain];
    const last=[];
    function move(now){
      point.copy(local).applyMatrix4(computer.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      const distance=point.length();
      const near=1/Math.sqrt(1+(distance/3.2)**2);
      const values=[point.x,point.y,point.z,620+near*2900,near];
      for(let i=0;i<values.length;i++){
        if(last[i]!==undefined&&Math.abs(last[i]-values[i])<(i===3?4:.002))continue;
        target[i].setTargetAtTime(values[i],now,.075);
        last[i]=values[i];
      }
    }
    return {input:air,move};
  }
  const fan=emitter(-.65,.52,1.85), crt=emitter(.16,2.63,.35);
  const motor=gain(0), power=gain(0);
  motor.connect(fan.input);
  power.connect(crt.input);

  // Air through a small vent, with slight irregular changes in speed.
  const noise=ctx.createBufferSource();
  noise.buffer=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate);
  const samples=noise.buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  noise.loop=true;
  const grille=filter("lowpass",970,-2);
  const airflow=gain(.032);
  noise.connect(filter("highpass",95,-2)).connect(grille).connect(airflow).connect(motor);
  noise.start();
  tone(.19,.0016,airflow.gain);
  tone(.071,.0011,airflow.gain);
  // Seven blades at roughly 1,620 rpm, plus a quieter bearing vibration.
  const blades=tone(189,.0025,motor), bearing=tone(54,.0018,motor);
  const drift=gain(1);
  tone(.137,1.7,drift);
  tone(.053,.85,drift);
  drift.connect(blades.frequency);
  drift.connect(gain(2/7)).connect(bearing.frequency);
  drift.connect(gain(15)).connect(grille.frequency);

  // A 60 Hz supply with rectifier and cabinet harmonics. Avoid a piercing
  // horizontal scan tone, particularly for headphone listeners.
  tone(60,.0024,power);
  tone(120,.0034,power);
  tone(180,.0013,power);
  tone(360,.00042,power);
  tone(960,.00014,power);

  let running=false,lastMove=-1;
  return function update(on){
    const now=ctx.currentTime;
    if(on!==running){
      running=on;
      motor.gain.setTargetAtTime(on?1:0,now,on?.38:.46);
      power.gain.setTargetAtTime(on?1:0,now,on?.095:.055);
      for(const [osc,hz] of [[blades,189],[bearing,54]]){
        if(lastMove<0)osc.frequency.value=hz*.48;
        osc.frequency.setTargetAtTime(hz*(on?1:.48),now,on?.33:.65);
      }
    }
    if(!running||now-lastMove<1/30)return;
    lastMove=now;
    fan.move(now);
    crt.move(now);
  };
}
