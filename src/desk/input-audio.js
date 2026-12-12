// Short mechanical impacts: the cap or switch, the shell, then the desk.
// Frequencies are in Hz and decay times in seconds.
const keyModes=[[175,.019,.28],[366,.012,.35],[689,.009,.24],[1290,.006,.32],[2580,.004,.23],[4070,.003,.16]];
const mouseModes=[[510,.009,.16],[1080,.005,.21],[2150,.0035,.38],[3620,.003,.3],[5280,.002,.18]];
const wheelModes=[[420,.008,.16],[1170,.005,.3],[1860,.003,.2],[3400,.002,.17]];

function impact(ctx,modes,size,up,seed){
  const rate=ctx.sampleRate;
  const buffer=ctx.createBuffer(1,Math.ceil(rate*(modes===keyModes ? .098 : .052)),rate);
  const samples=buffer.getChannelData(0);
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const weight=Math.log2(size);
  const pitch=(up?1.19:1)*(1-.125*weight);
  function strike(time,level){
    const offset=Math.round(time*rate);
    for(const [freq,decay,strength] of modes){
      const step=2*Math.PI*freq*pitch*(.94+.12*rand())/rate;
      const fall=Math.exp(-1/(decay*rate*(up ? .68 : 1)));
      let amp=level*strength*(.72+.42*rand());
      for(let i=offset;i<samples.length&&amp>.0001;i++){
        samples[i]+=amp*Math.sin((i-offset)*step);
        amp*=fall;
      }
    }
    // Short, damped burst of plastic contact, with no sustained hiss.
    let low=0,high=0;
    for(let i=offset;i<samples.length&&i<offset+.024*rate;i++){
      const x=rand()*2-1;
      low+=.16*(x-low);
      high+=.61*(x-high);
      samples[i]+=(high-low)*level*1.4*Math.exp(-(i-offset)/(.004*rate));
    }
  }
  strike(0,1);
  strike(.0014+.0017*rand(),.33);
  if(size>1.5)strike(.006+rand()*.004,.15+.06*weight);
  return buffer;
}

export function createInputAudio(ctx,output,camera,model){
  const point=camera.position.clone();
  const relative=point.clone();
  const samples=new Map(),presses=new Map();
  let nextTick=0;

  function play(modes,id,size,up,level,delay=0){
    const key=modes===keyModes?"k":modes===mouseModes?"m":"w";
    const contact=key+id,now=ctx.currentTime;
    if(up&&!presses.has(contact))return;
    const name=key+id+(up?"u":"d");
    if(!samples.has(name))samples.set(name,impact(ctx,modes,size,up,1031*(id+1)+(up?413:0)));
    const source=ctx.createBufferSource(), gain=ctx.createGain(), pan=ctx.createPanner();
    source.buffer=samples.get(name);
    source.playbackRate.value=.981+Math.random()*.038;
    // One wheel movement can produce several ticks at the same world point.
    relative.copy(point).applyMatrix4(camera.matrixWorldInverse);
    pan.panningModel="HRTF";
    pan.refDistance=4;
    pan.rolloffFactor=.68;
    pan.positionX.value=relative.x;
    pan.positionY.value=relative.y;
    pan.positionZ.value=relative.z;
    gain.gain.value=level*(.91+.17*Math.random());
    source.connect(gain).connect(pan).connect(output);
    let when=now+delay;
    if(modes!==wheelModes){
      if(up){
        when=Math.max(when,presses.get(contact)+.038);
        presses.delete(contact);
      }else presses.set(contact,now);
    }
    source.onended=()=>{source.disconnect();gain.disconnect();pan.disconnect()};
    source.start(when);
  }
  function key(cap,down){
    point.fromArray(cap.press);
    const units=(cap.width+.023)/.293;
    play(keyModes,cap.i,units,!down,(down ? .062 : .029)*(1+.07*Math.log2(units)));
  }
  function button(index,down){
    model.buttons[index].localToWorld(point.set(index===0 ? .162 : -.185,-.055,index===0 ? .344 : .448));
    play(mouseModes,index,1,!down,down ? .053 : .031);
  }
  function roll(steps){
    model.wheel.getWorldPosition(point);
    const now=ctx.currentTime;
    for(let i=0;i<Math.abs(steps)&&nextTick<now+.045;i++){
      nextTick=Math.max(now,nextTick);
      play(wheelModes,steps<0?2:3,1,false,.031,nextTick-now);
      nextTick+=.022;
    }
  }
  return {key,button,roll};
}
