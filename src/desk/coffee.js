// The handle, lip, drink and hand all use the same mug-local coordinates.
// Measure volume in servings, keeping it independent of frame rate.
const servings = 6;
const floor = .112, full = .863, radius = .381;
const clamp = x=>Math.max(0,Math.min(1,x));
function ease(x) {
  const n=clamp(x);
  return n*n*(3-2*n);
}

// Liquid stays horizontal as the mug tilts. At low levels the back of the
// base becomes exposed. Integrate the circular segments to conserve volume.
function heightAt(volume, slope) {
  const depth=volume*(full-floor);
  if (slope*radius<=depth) return floor+depth;
  const span=slope*radius;
  let lo=-span, hi=depth;
  for(let i=0;i<12;i++) {
    const h=(lo+hi)/2, z=h/span, chord=Math.sqrt(Math.max(0,1-z*z));
    const avg=(h*(Math.asin(z)+Math.PI/2+z*chord)+2*span*chord**3/3)/Math.PI;
    if (avg<depth) lo=h;
    else hi=h;
  }
  return floor+(lo+hi)/2;
}

export function fillCup({surface,rim}, fraction, angle) {
  const visible=fraction>.001;
  surface.visible=rim.visible=visible;
  if(!visible)return;
  const slope=Math.tan(angle), center=heightAt(fraction,slope);
  // A chord cuts off the dry portion of the circle, leaving the exposed
  // porcelain visible without stretching the coffee texture over the base.
  const cut=slope>.001 ? Math.min(radius,(center-floor)/slope) : radius;
  const angleAtBase=Math.asin(Math.max(-1,cut/radius));
  const middle=(cut-radius)*.5;
  const top=surface.geometry.attributes, edge=rim.geometry.attributes.position;
  const sides=top.position.count-2;
  const level=z=>Math.min(.984,center-z*slope);
  top.position.setXYZ(0,0,level(middle),middle);
  top.uv.setXY(0,.5,.5-middle/(radius*2));
  // Follow the wet arc of the wall, then close its two ends with a chord.
  // Clamping a whole circle to the chord would fold the triangles over.
  for(let i=0;i<=sides;i++) {
    const t=i===sides?0:i/(cut===radius?sides:sides-1);
    const theta=angleAtBase-t*(Math.PI+2*angleAtBase);
    const nx=Math.cos(theta),nz=Math.sin(theta);
    const y=level(nz*radius), r=.368+.017*clamp((y-.17)/.82);
    const x=r*nx, z=r*nz, yp=level(z);
    top.position.setXYZ(i+1,x,yp,z);
    top.uv.setXY(i+1,.5+nx*.5,.5-nz*.5);
    edge.setXYZ(2*i,x*1.004,yp+.012,z*1.004);
    edge.setXYZ(2*i+1,x*.978,yp+.001,z*.978);
  }
  top.position.needsUpdate=top.uv.needsUpdate=edge.needsUpdate=true;
  surface.geometry.computeVertexNormals();
  rim.geometry.computeVertexNormals();
}

export function createCoffee(mug, liquid, hooks) {
  const start=mug.position.clone();
  const pivot=start.clone().set(0,1,-.395);
  const mouth=start.clone().set(-.16,5.63,2.72);
  const restLip=start.clone().add(pivot), lip=start.clone(), offset=start.clone();
  let remaining=servings, action=null, level=1, lastLevel=-1, lastAngle=-1;
  function begin(time, idle=false) {
    if(action)return;
    const refill=remaining===0;
    action={time,idle,refill,lifted:false,sipped:false,returning:false,landed:false};
    if(refill)hooks.pour();
    else if(!idle)hooks.reach(remaining===servings);
  }
  function interruptIdle(time) {
    if(!action?.idle)return;
    action.idle=false;
    // Retrace the reach before the sip, or finish putting the cup down afterwards.
    action.interrupted=time;
    action.progress=action.elapsed ?? 0;
    action.reverse=!action.sipped;
  }
  function update(time) {
    let frame=0,angle=0;
    if(action) {
      let t=Math.max(0,(time-action.time)*.001);
      if(action.interrupted!=null){
        const delta=Math.max(0,time-action.interrupted)*.001;
        t=Math.max(0,action.progress+delta*(action.reverse ? -2 : 1.8));
      }
      action.elapsed=t;
      if(action.refill) {
        level=ease(t/1.45);
        if(t>=1.45) {
          remaining=servings;
          action=null;
        }
      } else {
        const lift=ease((t-.88)/1.04)*(1-ease((t-2.92)/1.02));
        const tip=ease((t-1.52)/.55)*(1-ease((t-2.79)/.64));
        const drink=ease((t-2.02)/.73);
        frame=3*ease(t/.88)*(1-ease((t-3.94)/.77))+3*lift;
        level=(remaining-drink)/servings;
        if(t>=.76 && !action.lifted) {
          action.lifted=true;
          if(t<1.52)hooks.pickup(level);
        }
        if(t>=2.02 && !action.sipped) {
          action.sipped=true;
          if(t<2.92)hooks.sip(remaining===1);
        }
        if(t>=3.04 && !action.returning) {
          action.returning=true;
          if(t<3.7 && level>0)hooks.lower(level);
        }
        // Keep the lip at the mouth while tipping further for the last sips.
        const safeHeight=heightAt(level,0);
        let slope=(.976-safeHeight)/radius;
        for(let i=0;i<5;i++) slope=(.976-heightAt(level,slope))/radius;
        angle=Math.atan(Math.min(slope,4.2))*tip;
        lip.copy(restLip).lerp(mouth,lift);
        lip.y+=.42*Math.sin(Math.PI*lift);
        lip.x-=.31*Math.sin(Math.PI*lift);
        mug.rotation.x=-angle;
        offset.copy(pivot).applyQuaternion(mug.quaternion);
        mug.position.copy(lip).sub(offset);
        if(t>=3.94 && !action.landed) {
          action.landed=true;
          if(t<4.71)hooks.land(level);
        }
        if(action.reverse && t===0) {
          if(action.lifted)hooks.land(level);
          action=null;
        } else if(t>=4.71) {
          remaining--;
          action=null;
          if(!remaining)hooks.empty();
        }
      }
    }
    if(lastLevel!==level || lastAngle!==angle) {
      fillCup(liquid,level,angle);
      lastLevel=level;lastAngle=angle;
    }
    return frame;
  }
  return {begin,update,interruptIdle,get canSip(){return !action && remaining>1},get level(){return level},get drinking(){return !!action&&!action.refill}};
}

// Build a short mono foley sample on demand. Turbulent air through the lips,
// a train of liquid bubbles and a lower, muffled swallow overlap in time.
function liquidSound(context, pour=false, last=false) {
  const rate=context.sampleRate, seconds=pour?1.48:1.04;
  const buffer=context.createBuffer(1,Math.ceil(seconds*rate),rate);
  const samples=buffer.getChannelData(0);
  const speed=.96+.08*Math.random();
  // Resonant cavities color both the intake and the swallow. The moving
  // center frequencies keep the breath from sounding like flat white noise.
  function resonator(width) {
    const decay=Math.exp(-Math.PI*width/rate);
    const energy=Math.sqrt(1-decay*decay);
    let re=0,im=0;
    return (n,hz)=>{
      const a=2*Math.PI*hz/rate;
      const c=decay*Math.cos(a),s=decay*Math.sin(a);
      const next=energy*n+c*re-s*im;
      im=s*re+c*im;
      re=next;
      return im;
    };
  }
  const lips=resonator(126),cup=resonator(73),mouth=resonator(192),gulp=resonator(98);
  let drift=0,flutter=0,hiss=0,breathy=0;
  const filter=f=>1-Math.exp(-2*Math.PI*f/rate);
  const breath=filter(12), jitter=filter(68), high=filter(3900), low=filter(1630);
  for(let i=0;i<samples.length;i++) {
    const t=i/rate, n=Math.random()*2-1;
    drift+=(n-drift)*breath;
    hiss+=(n-hiss)*high;breathy+=(hiss-breathy)*low;
    flutter+=(n-flutter)*jitter;
    const flow=pour?ease(t/.16)*ease((1.38-t)/.17):ease(t/.14)*ease((.64-t)/.102);
    const opening=pour ? 0.48+.55*t : 0.56+.49*ease(t/.54)-.29*ease((t-.51)/.14);
    const pitch=speed*(opening+.03*Math.sin(48*t)+drift*3.4+flutter*.53);
    const lip=lips(n,1130+pitch*910);
    const cavity=cup(n,270+pitch*475);
    const air=mouth(n,875+pitch*295);
    const throat=gulp(n,285-125*ease((t-.61)/.19)+flutter*250);
    const intake=(.045*lip+.058*air+.047*cavity+.13*(hiss-breathy))*(.73+drift*5+flutter*1.7);
    const swallow=ease((t-.60)/.065)*ease((.89-t)/.17);
    const exhale=ease((t-.78)/.09)*ease((1.03-t)/.16);
    samples[i]=pour?flow*(.045*air+.058*cavity+.02*lip)
      :flow*intake+swallow*(.083*throat+.022*cavity)+exhale*.017*air;
  }
  function bubble(at,hz,duration,gain,shift) {
    const start=Math.floor(at*rate), end=Math.min(samples.length,start+Math.ceil(duration*rate));
    let phase=0;
    for(let i=start;i<end;i++) {
      const t=(i-start)/rate, p=t/duration;
      phase+=2*Math.PI*hz*speed*(1+shift*p)/rate;
      samples[i]+=gain*Math.sin(phase)*ease(t/.004)*Math.exp(-5.4*p);
    }
  }
  for(let i=0,n=pour?224:(last?39:25);i<n;i++) {
    const t=.045+Math.random()*(pour?1.31 : 0.605);
    const hz=pour?350+230*t+Math.random()**2*1220:560+t*1050+Math.random()*1280;
    bubble(t,hz,.016+Math.random()*.038,pour ? .074+.061*Math.random() : .022+.044*Math.random(),.46);
  }
  if(!pour) {
    bubble(.58,775,.026,.059,.21);
    bubble(.615,432,.038,.073,-.32);
    bubble(.64,241,.109,.058,-.43);
    bubble(.685,137,.134,.041,.23);
  }
  return buffer;
}

// The coffee damps the porcelain and lowers its resonances. Wood has a
// shorter, lower response than the rim. Two impacts model the foot settling.
function cupSound(ctx,kind,level){
  const rate=ctx.sampleRate, landing=kind==="land", pickup=kind==="pickup";
  const buffer=ctx.createBuffer(1,Math.ceil(rate*(landing ? .58 : 1.14)),rate);
  const samples=buffer.getChannelData(0);
  const noise=()=>Math.random()*2-1;
  function impact(at,strength){
    const start=Math.floor(at*rate);
    const pitch=1-.17*level;
    for(const [hz,amount,decay] of [
      [124,.35,.024],[286,.28,.014],[614,.12,.01],
      [1270*pitch,.105,.043-.021*level],[2460*pitch,.13,.064-.028*level],
      [3880*pitch,.05,.029]
    ]){
      const step=2*Math.PI*hz/rate;
      const damper=Math.exp(-1/(rate*decay));
      let amplitude=strength*amount;
      for(let i=start;i<samples.length&&amplitude>.0001;i++){
        samples[i]+=amplitude*Math.sin((i-start)*step);
        amplitude*=damper;
      }
    }
    for(let i=0;i<rate*.02;i++)samples[start+i]+=strength*.36*noise()*Math.exp(-i/(rate*.003));
  }
  if(landing){
    impact(0,1);
    impact(.009+.006*Math.random(),.36);
  }else if(pickup){
    impact(.018,.23);
    impact(.11,.12);
  }
  let slow=0,fast=0,rub=0,swirl=0;
  for(let i=0;i<samples.length;i++){
    const t=i/rate,n=noise();
    slow+=(n-slow)*.046;
    fast+=(n-fast)*.36;
    rub+=(n-rub)*.8;
    swirl+=(slow-swirl)*.014;
    if(pickup&&t<.13){
      const friction=ease(t/.04)*ease((.13-t)/.038);
      samples[i]+=friction*(.13*(fast-slow)+.033*(rub-fast))*(1+.22*Math.sin(190*t));
    }
    const start=landing ? .04 : pickup ? .19 : 0;
    const u=(t-start)/(landing ? .46 : .92);
    const wash=ease(u/.24)*ease((1-u)/.42)*(.62+.38*Math.cos(13*u-3));
    samples[i]+=wash*(slow-swirl)*.22*Math.sqrt(level);
  }
  return buffer;
}

export function createCoffeeAudio(ctx,output,mug,camera){
  const pan=ctx.createPanner(),filter=ctx.createBiquadFilter();
  const volume=ctx.createGain(),close=ctx.createGain();
  const point=mug.position.clone();
  let until=-1;
  pan.panningModel="HRTF";
  pan.rolloffFactor=0;
  filter.type="lowpass";
  filter.Q.value=-2;
  volume.connect(filter).connect(pan).connect(output);
  // The short path from the lip to the listener fills in the center at the mouth.
  close.gain.value=0;
  filter.connect(close).connect(output);

  function update(initial=false){
    const now=ctx.currentTime;
    if(now>until)return;
    const tilt=clamp(-mug.rotation.x*2.6);
    point.set(0,.53+.47*tilt,-.395*tilt);
    mug.localToWorld(point).applyMatrix4(camera.matrixWorldInverse);
    const distance=point.length();
    const near=ease((4.2-distance)/2.5);
    const smooth=(param,value)=>{
      if(initial)param.setValueAtTime(value,now);
      else param.setTargetAtTime(value,now,.04);
    };
    smooth(pan.positionX,point.x);
    smooth(pan.positionY,point.y);
    smooth(pan.positionZ,point.z);
    smooth(volume.gain,1/Math.sqrt(1+(distance/3.6)**2));
    smooth(filter.frequency,3400+3700*near);
    smooth(close.gain,.26*near*tilt);
  }
  function play(kind,level){
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    const liquid=kind==="sip"||kind==="pour";
    source.buffer=liquid?liquidSound(ctx,kind==="pour",level===0):cupSound(ctx,kind,level);
    source.playbackRate.value=.985+.03*Math.random();
    gain.gain.value={pickup:.25,sip:.26,lower:.23,land:.125,pour:.24}[kind];
    source.connect(gain).connect(volume);
    source.onended=()=>{source.disconnect();gain.disconnect()};
    until=ctx.currentTime+source.buffer.duration+.12;
    update(kind==="pickup"||kind==="pour");
    source.start();
  }
  return {play,update};
}
