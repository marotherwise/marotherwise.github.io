// The floppy film takes over the CRT without replacing the open desktop.
const ink="#000", paper="#fff", red="#f00";
const clock=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");

export function createCinema({ctx,box,outline,line,text,center,panel,tr,inside,pointer,
  state,sound,toggleSound,say,videoAlpha,beforePlay,syncPlayback}){
  let file=null, video=null, failed=false, yes=true, controlsUntil=0, frame=0, callback;
  const exit={x:362,y:0,w:38,h:36};
  const accept={x:206,y:185,w:119,h:25}, cancel={x:75,y:185,w:119,h:25};
  const syncSound=()=>{if(video)video.muted=!state.soundOn};
  function release(){
    if(!video)return;
    const old=video;
    video=null;
    if(callback!=null)old.cancelVideoFrameCallback(callback);
    callback=null;
    old.onended=old.onerror=old.onpause=old.onplaying=null;
    old.pause();
    old.removeAttribute("src");
    old.load();
    syncPlayback();
  }
  function close(){
    file=null;
    release();
  }
  function fail(source){
    if(video!==source)return;
    release();
    failed=yes=true;
  }
  function play(source){
    source.play().catch(error=>{
      if(error.name!=="AbortError")fail(source);
    });
  }
  function start(){
    beforePlay();
    const v=video=document.createElement("video");
    v.playsInline=true;
    syncSound();
    v.onended=()=>{close();say("filmDone")};
    v.onerror=()=>fail(v);
    v.onplaying=v.onpause=syncPlayback;
    v.src=file.url;
    frame=0;
    if(v.requestVideoFrameCallback){
      const decoded=()=>{
        if(v!==video)return;
        frame++;
        callback=v.requestVideoFrameCallback(decoded);
      };
      callback=v.requestVideoFrameCallback(decoded);
    }
    move();
    play(v);
  }
  function move(){controlsUntil=performance.now()+2200}
  function toggle(){
    move();
    if(video.paused)play(video);
    else video.pause();
  }
  function seek(t){
    if(Number.isFinite(video.duration))video.currentTime=Math.max(0,Math.min(t,video.duration));
    move();
  }
  function down(p){
    if(!video){
      if(inside(p,accept))start();
      else if(inside(p,cancel))close();
    }else if(inside(p,exit))close();
    else if(p.y>=263&&p.x>=347)toggleSound();
    else if(p.y>=263&&p.x>=66&&p.x<=342){scrubbing=true;scrub(p)}
    else toggle();
  }
  // Press on the timeline and drag to pick a moment; the bar's ends clamp.
  let scrubbing=false;
  function scrub(p){seek(Math.max(0,Math.min(1,(p.x-74)/263))*video.duration)}
  function drag(p){if(scrubbing&&video)scrub(p)}
  function up(){scrubbing=false}
  function key({key,repeat}){
    if(key==="Escape")close();
    else if(!video){
      if(key.startsWith("Arrow")||key==="Tab")yes=!yes;
      if(!repeat&&(key==="Enter"||key===" "))yes?start():close();
    }else if(key==="ArrowRight"||key==="ArrowLeft")seek(video.currentTime+(key==="ArrowRight"?5:-5));
    else if(!repeat&&(key===" "||key==="Enter"))toggle();
    else if(!repeat&&key.toLowerCase()==="m")toggleSound();
    return key!=="Tab"||!video;
  }
  function choice(rect,label,selected){
    const {x,y,w,h}=rect;
    const hot=inside(pointer,rect);
    if(selected)outline(x-3,y-3,w+6,h+6);
    box(x,y,w,h,hot?red:selected?ink:paper);
    outline(x,y,w,h);
    center(label,x+w/2,y+17,12,selected||hot?paper:ink);
  }
  function dialog(){
    panel(44,60,312,172,4);
    box(47,63,306,19,ink);
    for(let y=68;y<79;y+=3){
      box(52,y,83,1,paper);box(265,y,82,1,paper);
    }
    text(file.title,200,77,{s:12,w:700,a:"center",dir:"ltr",c:paper});
    // A floppy leaking more red ink than it can hold.
    box(65,101,43,44);box(65,101,38,4,red);box(66,105,41,38,red);
    box(72,101,27,14);box(74,101,23,12,paper);box(89,103,5,9);
    panel(71,122,31,22,0);
    box(75,126,23,2);box(75,131,14,2);
    for(const [x,w,h] of [[69,5,7],[74,4,16],[78,6,4],[84,5,10],[97,6,5]]){
      box(x,142,w,h,red);
    }
    box(75,161,3,3,red);box(67,167,21,2,red);box(91,167,5,2,red);
    center(failed?tr("Disk hiccup!","القرص علّق!"):tr("Heads up!","تنبيه!"),229,114,16);
    if(failed){
      center(tr("The film couldn't load.","ما قدرنا نشغّل الفيلم."),229,135,11);
      center(tr("Blow on the disk and try again.","انفخ في القرص وجرّب مرّة ثانية."),229,150,11);
    }else{
      center(tr("This film has flashing lights.","الفيلم فيه أضواء وامضة."),229,138,11);
      center(tr("3:07","٣:٠٧"),229,158,10,red);
    }
    choice(cancel,tr("Not now","مو الحين"),!yes);
    choice(accept,failed?tr("Try again","جرّب ثانية"):tr("Play","شغّل"),yes);
  }
  function draw(time){
    if(!video){dialog();return null}
    box(0,0,400,300);
    const ready=video.readyState>=2;
    if(ready){
      ctx.clearRect(0,37,400,225);
      box(0,37,400,225,"rgba(0,0,0,"+videoAlpha/255+")");
    }else center(tr("Reading floppy...","جاري قراءة القرص..."),200,154,13,paper);
    if(video.paused||time<controlsUntil||!ready){
      box(13,15,7,7,red);
      text("A:\\"+file.title,27,23,{s:11,w:700,c:paper,dir:"ltr"});
      text("ESC",350,23,{s:10,w:700,c:paper,a:"center",dir:"ltr"});
      box(370,10,17,17,red);
      line(374,14,382,22,paper);line(382,14,374,22,paper);
      if(video.paused){
        for(let i=0;i<8;i++)box(14+i,276+Math.floor(i/2),1,9-2*Math.floor(i/2),paper);
      }else{box(14,276,3,10,paper);box(20,276,3,10,paper)}
      text(clock(video.currentTime),33,285,{s:11,w:700,c:paper,dir:"ltr"});
      const played=video.duration?Math.round(263*video.currentTime/video.duration):0;
      box(74,280,263,2,paper);box(74,279,played,4,red);box(72+played,277,5,8,red);
      center(state.soundOn?tr("Sound","صوت"):tr("Muted","صامت"),371,285,10,state.soundOn?paper:red);
    }
    return ready?{source:video,stamp:callback==null?video.currentTime:frame,
      x:0,y:37,width:400,height:225,film:true,live:!video.paused&&!video.ended}:null;
  }
  return {draw,close,move,drag,up,down,key,syncSound,
    pause(){if(video&&!video.paused){video.pause();move()}},
    ask(entry){file=entry;yes=true;failed=false;sound.open();say("filmAsk")},
    get open(){return !!file},
    get watching(){return !!video},
    get playing(){return !!video&&!video.paused},
    get hideCursor(){return video&&!video.paused&&performance.now()>controlsUntil}
  };
}
