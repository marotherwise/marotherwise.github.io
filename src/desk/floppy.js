// A 3.5-inch disk spins at 300 RPM. Each seek is a short run of head steps.
const seeks=[[.24,9,.012],[.53,3,.016],[.83,6,.014],[1.23,2,.021],[1.52,4,.017]];

function sample(ctx,kind){
  const rate=ctx.sampleRate;
  const duration={lift:.39,insert:.48,read:2.16,eject:.32,rest:.19}[kind];
  const buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate);
  const data=buffer.getChannelData(0);
  const noise=()=>Math.random()*2-1;
  const tau=Math.PI*2;
  function tap(time,strength,pitch){
    const at=Math.round(time*rate);
    for(const [freq,weight,decay] of [[248,.42,.013],[640,.31,.007],[1240,.36,.005],[3310,.19,.003]]){
      let level=strength*weight;
      const angle=tau*freq*pitch/rate, fall=Math.exp(-1/(rate*decay));
      for(let i=at;i<data.length&&level>.00001;i++,level*=fall)
        data[i]+=level*Math.sin(angle*(i-at));
    }
    for(let j=0;j<.009*rate;j++)data[at+j]+=noise()*strength*.53*Math.exp(-j/(rate*.002));
  }
  function slide(time,length,strength){
    let slow=0,fast=0;
    for(let j=0;j<length*rate;j++){
      const n=noise(),t=j/rate;
      slow+=.08*(n-slow);fast+=.38*(n-fast);
      data[Math.round(time*rate)+j]+=strength*(fast-slow)*Math.sin(Math.PI*t/length)*(1+.22*Math.sin(162*t));
    }
  }
  switch(kind){
    case "lift":
      slide(0,.14,.27);tap(.032,.24,.92);tap(.127,.29,1.24);
      tap(.242,.09,2.18);tap(.249,.12,1.95);break;
    case "insert":
      tap(.012,.36,1.32);slide(.012,.22,.35);tap(.113,.23,2.3);
      tap(.235,.86,.84);tap(.251,.46,1.43);tap(.278,.33,.66);break;
    case "read":{
      let phase=0,air=0;
      for(let i=0;i<data.length;i++){
        const t=i/rate;
        const speed=(1-Math.exp(-t/.082))*Math.min(1,(duration-t)/.4);
        phase+=tau*5*speed/rate;
        air+=.12*(noise()-air);
        data[i]=speed*(1+.115*Math.sin(phase))*(.114*air+
          .041*Math.sin(phase*24)+.025*Math.sin(phase*48)+.009*Math.sin(phase*96));
      }
      for(const [at,count,interval] of seeks){
        for(let n=0;n<count;n++)tap(at+n*interval,.21+Math.random()*.075,1.27+noise()*.04);
        tap(at+count*interval,.17,.72);
      }
      break;
    }
    case "eject":tap(0,.54,.78);slide(.018,.17,.31);tap(.103,.32,1.52);tap(.16,.18,2);break;
    case "rest":tap(0,.44,.75);tap(.013,.24,1.26);slide(.012,.12,.15);break;
  }
  return buffer;
}

export function createDiskAudio(ctx,bus,camera,disk,computer){
  const clips=new Map();
  const position=disk.position.clone();
  function play(kind){
    if(!clips.has(kind))clips.set(kind,sample(ctx,kind));
    const source=ctx.createBufferSource(),pan=ctx.createPanner(),gain=ctx.createGain();
    source.buffer=clips.get(kind);
    gain.gain.value=kind==="read" ? .115 : .092;
    pan.panningModel="HRTF";
    pan.refDistance=4;
    pan.rolloffFactor=.65;
    const moving=kind==="lift"||kind==="rest";
    function track(initial=false){
      if(moving)disk.getWorldPosition(position);
      else computer.localToWorld(position.set(1,.58,2.105));
      position.applyMatrix4(camera.matrixWorldInverse);
      for(const axis of ["X","Y","Z"]){
        const param=pan["position"+axis],value=position[axis.toLowerCase()];
        if(initial)param.value=value;
        else param.setTargetAtTime(value,ctx.currentTime,.032);
      }
    }
    track(true);
    active.add(track);
    source.connect(gain).connect(pan).connect(bus);
    source.onended=()=>{
      active.delete(track);
      source.disconnect();gain.disconnect();pan.disconnect();
    };
    source.start();
  }
  const active=new Set();
  return {play,update(){for(const track of active)track()}};
}

// The disk, hand and sound cues share one clock. Anchor the wrist to the
// disk until its back edge needs a final push, then to the drive itself.
export function createFloppy(disk,home,computer,light,ejectButton,hooks){
  const slot=home.p.clone(), approach=slot.clone();
  const anchor=home.p.clone(),restButton=ejectButton.position.z;
  const pose={anchor,reach:0,grip:0,push:0,press:0,yaw:0,tilt:0,roll:0};
  const ease=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u)};
  let action=null;
  function begin(now){
    if(!action)action={start:now,ejectAt:Infinity};
  }
  function canEject(){
    return !!action?.loaded && action.ejectAt===Infinity;
  }
  function requestEject(now){
    // A press during a read waits for the motor to spin down.
    if(canEject())action.ejectAt=Math.max(now,action.start+5130);
  }
  function update(now){
    if(!action){
      disk.position.copy(home.p);
      disk.rotation.set(0,home.r,0);
      disk.visible=true;
      return null;
    }
    const t=Math.max(0,(now-action.start)/1000);
    const out=Math.max(0,(now-action.ejectAt)/1000);
    const ramp=(a,b)=>ease((t-a)/(b-a));
    const release=(a,b)=>ease((out-a)/(b-a));
    const cue=(kind,at,time=t)=>{
      if(time<at||action[kind])return;
      action[kind]=true;
      if(time-at<.42)hooks.sound(kind);
    };
    computer.localToWorld(slot.set(1,.58,2.105));
    approach.copy(slot);approach.z-=.68;

    const carry=ramp(.77,1.91)-release(1.87,3.01);
    const arc=Math.sin(Math.PI*carry);
    disk.position.copy(home.p).lerp(approach,carry);
    // Lift before crossing the raised keycaps, then level out at the slot.
    disk.position.y+=arc*(1.1+.94*(1-arc)**2);
    disk.position.z-=arc*.21;
    pose.yaw=(home.r-Math.PI)*(1-carry);
    pose.tilt=arc*(.48-.14*carry);
    pose.roll=.22*arc;
    disk.rotation.set(pose.tilt,Math.PI+pose.yaw,-pose.roll,"YXZ");

    // Hold the plastic by the exposed edges. The drive spring takes only
    // the last few millimetres after the latch catches.
    const guide=ramp(1.91,2.21)-release(1.52,1.87);
    const push=ramp(2.54,2.9);
    const eject=release(.87,1.10);
    disk.position.z+=.39*guide+.665*(push-eject)+.15*(ramp(2.9,3)-eject);
    disk.visible=t<3||out>=.81;
    const buttonDepth=release(.68,.81)-release(.81,.91);
    ejectButton.position.z=restButton-.021*buttonDepth;

    pose.reach=ramp(0,.54)-ramp(3.03,3.72)+release(0,.66)-release(3.21,3.81);
    pose.grip=ramp(.53,.76)-ramp(2.21,2.36)+release(1.29,1.52)-release(3.01,3.21);
    pose.push=ramp(2.24,2.54)-ramp(4,5);
    pose.press=out>0?1-release(1,1.29):0;
    anchor.copy(disk.position);
    if(t>=2.9&&t<5)anchor.z=slot.z+.375-.12*ramp(2.92,3.12);
    if(out>0&&out<1.29){
      // The button sits below and to the right of the slot. Withdraw
      // clear of the spring-loaded shutter before taking the edges again.
      anchor.z=slot.z-.29;
    }
    pose.button=ejectButton.getWorldPosition(pose.button||home.p.clone());
    const withdraw=release(.81,1.03);
    pose.button.x-=.11*withdraw;
    pose.button.z-=.022+.79*withdraw+.065*(1-release(.62,.73));
    cue("lift",.59);
    cue("insert",2.62);
    if(t>=2.94&&!action.loaded){
      action.loaded=true;
      hooks.load();
    }
    cue("read",2.97);
    const elapsed=t-2.97;
    const seeking=seeks.some(([start,count,step])=>elapsed>=start&&elapsed<start+count*step+.09);
    light.material.emissiveIntensity=seeking?2.5:elapsed>=0&&elapsed<2?.6:0;
    if(t>=4.5&&canEject()&&!action.opened&&hooks.ready()){
      action.opened=true;
      hooks.open();
    }
    cue("eject",.81,out);
    cue("rest",3.01,out);
    if(out>=3.81)action=null;
    return pose.reach>0?pose:null;
  }
  return {begin,update,canEject,requestEject,get mounted(){return canEject()&&action.opened},get onDesk(){return !action}};
}
