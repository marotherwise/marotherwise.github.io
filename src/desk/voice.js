import { timings } from "../../assets/audio/timings.js?v=1218a";


// The listener and mouth move together. Keep the direct path centered and
// put the stereo cues in early reflections, where the desk and walls are.
function roomImpulse(ctx) {
  const rate=ctx.sampleRate;
  const ir=ctx.createBuffer(2,Math.ceil(rate*.32),rate);
  const taps=[
    [[3.4,.11],[8.8,-.064],[13.2,.052],[18.6,.028],[26.3,-.021]],
    [[3.6,.105],[9.3,-.059],[15.4,.055],[21.1,.032],[24.8,-.018]]
  ];
  let seed=1729;
  taps.forEach((channel,side)=>{
    const data=ir.getChannelData(side);
    for(const [ms,level] of channel)data[Math.round(rate*ms/1000)]=level;
    // Short diffuse decay after the first few bounces.
    for(let i=Math.ceil(.023*rate);i<data.length;i++){
      seed=(1664525*seed+1013904223)>>>0;
      const t=i/rate-.023;
      data[i]+=(seed/2147483648-1)*.003*Math.sqrt(44100/rate)*Math.exp(-30*t);
    }
  });
  return ir;
}

export function createDeskVoice(ctx,master) {
  const filter=(type,hz,db=0)=>{
    const node=ctx.createBiquadFilter();
    node.type=type;
    node.frequency.value=hz;
    node.gain.value=db;
    node.Q.value=.65;
    return node;
  };
  const gainAt=level=>{
    const node=ctx.createGain();
    node.gain.value=level;
    return node;
  };
  // Keep the clone at its recorded pitch. A faint band-limited layer
  // gives the desk its radio color without distorting the direct voice.
  const input=filter("highpass",58);
  const voice=gainAt(.30);
  input.connect(gainAt(.93)).connect(voice);
  input.connect(filter("highpass",190)).connect(filter("lowpass",3800))
    .connect(gainAt(.07)).connect(voice);
  voice.connect(master);

  const room=ctx.createConvolver();
  room.normalize=false;
  room.buffer=roomImpulse(ctx);
  const reflections=ctx.createStereoPanner();
  voice.connect(filter("lowpass",3400)).connect(room).connect(gainAt(.46)).connect(reflections).connect(master);

  // Only decode lines as needed. Keep a few recent ones for repeated actions.
  const cache=new Map();
  function load(key){
    if(!cache.has(key)){
      const url=new URL("../../assets/audio/"+key+".mp3",import.meta.url);
      url.search=/-(glasses|film)/.test(key)?"?v=1217m":key.endsWith("-p5")?"?v=1217l":key==="ar-mug"?"?v=1218c":
        (key.endsWith("-notes") || key.endsWith("-contact"))?"?v=1215g":key.startsWith("ar-")?"?v=1215e":key==="en-corny"?"?v=1214m":key==="en-idle"?"?v=1212v":key.startsWith("en-")?"?v=1212r":"?v=1212s";
      const buffer=fetch(url).then(r=>{
        if(!r.ok)throw Error("Missing voice clip "+key);
        return r.arrayBuffer();
      }).then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>{
        cache.delete(key);
        return null;
      });
      cache.set(key,buffer);
      if(cache.size>8)cache.delete(cache.keys().next().value);
    }
    return cache.get(key);
  }

  let gesture=null, cough=null;
  const sounds=["cough-0","cough-1","throat-clear"];
  let variant=Math.floor(Math.random()*sounds.length);
  function cancelCough(){
    const now=ctx.currentTime;
    if(gesture && gesture.cancel==null)gesture.cancel=now;
    const old=cough;
    cough=null;
    if(old?.source){
      old.gain.gain.setTargetAtTime(0,now,.008);
      old.source.stop(now+.045);
    }
  }
  function startCough(){
    if(current || cough || gesture)return;
    const token=cough={};
    // Choose a different recorded take without changing the clone's pitch.
    variant=(variant+1+Math.floor(Math.random()*(sounds.length-1)))%sounds.length;
    load(sounds[variant]).then(buffer=>{
      if(cough!==token)return;
      if(!buffer||document.hidden||ctx.state!=="running"){cough=null;return}
      const source=ctx.createBufferSource(), gain=gainAt(.34+Math.random()*.08);
      Object.assign(token,{source,gain});
      source.buffer=buffer;
      source.connect(gain).connect(input);
      source.onended=()=>{
        source.disconnect();gain.disconnect();
        if(cough===token)cough=null;
      };
      // Schedule the sound after the hand has had time to leave the keys.
      const start=ctx.currentTime+.53;
      gesture={start,variant};
      source.start(start);
    });
  }

  // Pulse centers follow the bursts in the three recordings, in audio seconds.
  const bursts=[[[.085,.86],[.215,.52]],[[.16,1]],[[.24,.36]]];
  function coughPose(){
    if(!gesture)return null;
    const {start,variant,cancel}=gesture;
    const t=ctx.currentTime-start;
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    const up=x=>ease((x+.53)/.51);
    const down=x=>ease((x-[.54,.44,.51][variant])/.62);
    let lift=up(t)*(1-down(t)), dip=0;
    for(const [at,weight] of bursts[variant]){
      const x=t-at;
      dip+=weight*ease((x+.085)/.105)*(1-ease((x-.02)/.21));
    }
    if(cancel!=null){
      const cut=cancel-start;
      lift=up(cut)*(1-down(cut))*(1-ease((t-cut)/.35));
      dip*=1-ease((t-cut)/.12);
    }
    if(lift<=0&&t>-.52){gesture=null;return null}
    return {lift,dip};
  }

  let current=null;
  function stop(){
    const line=current;
    if(!line)return;
    current=null;
    line.ended=true;
    if(line.source){
      const now=ctx.currentTime;
      line.gain.gain.setTargetAtTime(0,now,.006);
      line.source.stop(now+.032);
    }
  }
  function play(lang,id,text=""){
    cancelCough();
    stop();
    const key=lang+"-"+id, times=timings[key];
    if(lang!=="en"&&lang!=="ar"||lang==="en"&&!times)return null;
    const line={ended:false,started:false,shown:0,length:text.length};
    current=line;
    const requested=performance.now();
    load(key).then(buffer=>{
      if(current!==line)return;
      if(!buffer||performance.now()-requested>900||ctx.state!=="running"){
        stop();return;
      }
      const source=ctx.createBufferSource(), gain=ctx.createGain();
      source.buffer=buffer;
      if(lang==="ar"){
        source.detune.value=-70;
        gain.gain.value=.9;
      }
      if(key==="en-gift")gain.gain.value=.86;
      if(key==="en-corny")gain.gain.value=1.42;
      source.connect(gain).connect(input);
      const start=ctx.currentTime+.012;
      Object.assign(line,{source,gain,started:true,duration:buffer.duration*1000 / 2**(source.detune.value/1200)});
      source.onended=()=>{
        source.disconnect();gain.disconnect();
        if(current===line){line.ended=true;current=null}
      };
      // Follow the audio clock even when the renderer misses a frame.
      line.advance=()=>{
        const ms=((ctx.currentTime-start)*1000+55)*2**(source.detune.value/1200);
        if(times){
          while(line.shown<times.length&&times[line.shown]<=ms)line.shown++;
        }else{
          line.shown=Math.min(line.length,Math.floor(ms/Math.max(1,line.duration)*line.length));
        }
        return line.shown;
      };
      source.start(start);
    }).catch(()=>{if(current===line)stop()});
    return line;
  }
  let lastPan=0;
  function look(horizontal){
    const pan=(horizontal-.5)*.24;
    if(!current||Math.abs(pan-lastPan)<.005)return;
    reflections.pan.setTargetAtTime(pan,ctx.currentTime,.09);
    lastPan=pan;
  }
  function prepare(lang){
    if(lang==="en"){load("en-desk");load("en-welcome")}
    else if(lang==="ar"){load("ar-desk");load("ar-welcome")}
  }
  return {play,stop,look,prepare,prepareGift:()=>load("en-gift"),prepareReaction:()=>load("en-corny"),startCough,cancelCough,coughPose};
}
