import { marks } from "./marks.js?v=1216w";
import { createCinema } from "./cinema.js?v=1218zz";
import { smallMark, pixels, stampAvatar, smallAvatar } from "../mark.js?v=1216w";
import { contents } from "../../files/index.js?v=1218zz";
import { landscape } from "./landscape.js";
import { applyPrint } from "./print.js";
import { mail } from "../portfolio.js?v=1218zz";

// Artwork and UI share the CRT's native 400 × 300 pixel grid.
// Mark photo pixels for the CRT pass. Opaque windows and the cursor overwrite this flag.
export const PHOTO_ALPHA=250, VIDEO_ALPHA=128;
const ink="#000", paper="#fff", red="#f00";
// While a modal is up, nothing drawn behind it reacts to the pointer.
let veiled=false;
const inside=(p,r)=>!veiled&&r&&p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

export function createOS({ctx,state,strings,projects,notes,contact,pointer,sound,say,
  text,measure,wrap,box,line,outline,model,toggleSound,toggleMusic,toggleClear,shutdown,
  storage,editor,drawEditor,reduced,listenToFile,diskMounted,ejectDisk}) {
  const recording=new Audio();
  let player=null,videoSurface=null;
  function syncPlayback(){
    listenToFile(cinema.playing || !recording.paused || (!!player && !player.video.paused));
  }
  function pauseVideo(){
    player?.video.pause();
  }
  function closeVideo(win){
    if(!player || player!==win)return;
    const video=win.video;
    player=null;
    if(win.frameCallback!=null)video.cancelVideoFrameCallback(win.frameCallback);
    videoSurface=null;
    delete win.video;
    video.pause();
    video.removeAttribute("src");
    video.load();
    syncPlayback();
  }
  function toggleVideo(win){
    const video=win.video;
    if(!video.paused)return video.pause();
    pauseFile();
    video.muted=!state.soundOn;
    win.preview=false;
    if(video.error)video.load();
    win.playFailed=false;
    video.play().catch(error=>{
      if(win.video===video && error.name!=="AbortError")win.playFailed=true;
    });
  }
  function openVideo(win,url,poster){
    const video=document.createElement("video");
    video.playsInline=true;
    video.preload="auto";
    video.src=url;
    win.preview=true;
    win.poster=new Image();
    win.poster.src=poster;
    win.frameNumber=0;
    if(video.requestVideoFrameCallback){
      const decoded=()=>{
        win.frameNumber++;
        win.frameCallback=video.requestVideoFrameCallback(decoded);
      };
      win.frameCallback=video.requestVideoFrameCallback(decoded);
    }
    player=win;
    win.video=video;
    video.onplaying=video.onpause=video.onended=video.onerror=syncPlayback;
  }
  function syncVideoSound(){
    cinema.syncSound();
    if(player)player.video.muted=!state.soundOn;
  }
  let failed=false, loading=false, requestedFile=null, clipURL=null, track=null;
  // Local static servers can ignore Range requests. A blob lets the browser
  // seek and resume the short recording even on those servers.
  async function playFile(file){
    pauseFile();
    pauseVideo();
    track=file;
    if(clipURL&&!failed&&recording.dataset.file===file.url){
      recording.currentTime=0;
      toggleFile();
      return;
    }
    failed=false;
    const request=requestedFile=new AbortController();
    loading=true;
    try{
      const response=await fetch(file.url,{signal:request.signal});
      if(!response.ok)throw new Error(response.statusText);
      const blob=await response.blob();
      if(request.signal.aborted)return;
      if(clipURL)URL.revokeObjectURL(clipURL);
      recording.dataset.file=file.url;
      recording.src=clipURL=URL.createObjectURL(blob);
      loading=false;
      toggleFile();
    }catch(error){
      if(!request.signal.aborted){failed=true;loading=false}
    }
  }
  function pauseFile(){
    requestedFile?.abort();
    loading=false;
    recording.pause();
    syncPlayback();
  }
  function toggleFile(){
    if(loading||!recording.paused)return pauseFile();
    if(failed||!recording.src||recording.dataset.file!==track.url)return playFile(track);
    failed=false;
    pauseVideo();
    if(recording.error)recording.load();
    recording.play().catch(error=>{
      if(error.name!=="AbortError"){failed=error.name!=="NotAllowedError";pauseFile()}
    });
  }
  recording.onplaying=recording.onpause=syncPlayback;
  recording.onended=()=>{
    syncPlayback();
    if(recording.ended&&windows.some(win=>win.file===track))say("corny");
  };
  recording.onerror=()=>{failed=true;pauseFile()};
  const ar=()=>state.L==="ar", tr=(en,arabic)=>ar()?arabic:en;
  const local=()=>strings[state.L];
  const windows=[], icons=["work","about","notes","contact"];
  const metrics={files:[364,248],work:[304,213],about:[296,178],notes:[302,185],contact:[314,214],mail:[328,250],
    pc:[265,132],scratch:[303,195],p:[318,201],n:[294,184]};
  const wallpapers=[];
  let style=clamp(parseInt(storage("mo-wallpaper"),10)||0,0,2);
  let pendingLink=null,selection=-1, menu=false, menuIndex=-1, drag=null, serial=0, scrubbing=null;
  let shortcuts=[],bar=[],tasks=[],items=[],hovered=null;
  const active=()=>windows.reduce((best,w)=>!w.hidden&&(!best||w.z>best.z)?w:best,null);
  const top=()=>windows.slice().sort((a,b)=>b.z-a.z);
  const label=id=>id==="files"?tr("My Files","ملفاتي"):id==="mail"?tr("New message","رسالة جديدة"):id==="scratch"?tr("Notepad","دفتر"):id==="pc"?local().about:
    id.startsWith("p:")?projects[+id.slice(2)][state.L][0]:
    id.startsWith("n:")?notes[+id.slice(2)][state.L][0]:
    local()[id==="about"?"aboutme":id];
  const center=(s,x,y,size=11,c=ink)=>text(s,x,y,{s:size,w:700,a:"center",c});
  const write=(s,x,y,width,size=11,weight=600,c=ink)=>{
    text(s,ar()?x+width:x,y,{s:size,w:weight,c,a:ar()?"right":"left"});
  };
  function panel(x,y,w,h,shadow=2) {
    if(shadow)box(x+shadow,y+shadow,w,h);
    box(x,y,w,h,paper);outline(x,y,w,h);
  }
  const cinema=createCinema({ctx,box,outline,line,text,center,panel,tr,inside,pointer,state,sound,
    toggleSound,say,videoAlpha:VIDEO_ALPHA,syncPlayback,beforePlay(){pauseFile();pauseVideo()}});
  function drawMark(x,y) {
    pixels(smallMark,(i,j)=>box(x+i,y+j,1,1,red));
  }
  function mark(id,x,y,k=1,color=ink) {
    marks[id].forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!==".")
        box(x+i*k,y+j*k,k,k,row[i]==="r"?red:color);
    });
  }
  function arrow(x,y,c) {
    box(x,y,7,2,c);box(x+5,y,2,7,c);
    line(x,y+6,x+6,y,c);line(x+1,y+6,x+6,y+1,c);
  }
  function visit(url) {
    sound.click();
    window.open(url,"_blank","noopener,noreferrer");
  }
  // Release inside the shortcut to follow it, including on touchscreens.
  function activate(hit) {
    if(hit?.url)pendingLink=hit;
    else{
      hit?.fn(pointer);
      // Seek bars keep following the pointer until it is released.
      if(hit?.scrub)scrubbing=hit;
    }
  }
  function icon(id,x,y) {
    if(id==="work") {
      panel(x+2,y+3,14,9,1);panel(x+2,y+6,27,17,1);
      box(x+3,y+7,25,4,red);panel(x,y+10,29,15,2);
      box(x+3,y+13,10,2);box(x+20,y+18,6,4,red);
    } else if(id==="contact") {
      panel(x,y+4,30,20,2);
      line(x+1,y+22,x+13,y+12);line(x+28,y+22,x+16,y+12);
      for(let j=0;j<10;j++)box(x+1+j,y+5+j,28-2*j,1,paper);
      line(x+1,y+5,x+14,y+15);line(x+28,y+5,x+15,y+15);
      box(x+12,y+13,6,5,red);
    } else if(id==="notes"||id==="scratch") {
      panel(x+4,y+3,23,22);box(x+5,y+4,21,4,red);
      for(let i=7;i<26;i+=4)box(x+i,y,2,5);
      for(let j=11;j<22;j+=4)box(x+8,y+j,j===19?9:14,1);
    } else {
      panel(x+1,y+1,28,20);panel(x+3,y+21,25,4,1);
      box(x+4,y+4,22,13);box(x+9,y+7,2,4,paper);box(x+19,y+7,2,4,paper);
      box(x+12,y+13,6,1,paper);box(x+11,y+12,1,1,paper);box(x+18,y+12,1,1,paper);
      box(x+21,y+18,4,2,red);
    }
  }
  function boot(ms) {
    box(0,0,400,300,paper);
    stampAvatar(ctx,170,78,2,{k:ink,p:paper,r:red,s:ink});
    center("marotherwise",200,150,18);
    outline(130,166,140,10);
    const progress=clamp((ms-160)/1900,0,1);
    for(let j=0;j<Math.floor(progress*34);j++)box(132+j*4,168,3,6);
    center(local().booting,200,195,10);
  }


  function fit(w) {
    w.x=clamp(Math.round(w.x),1,398-w.w);
    w.y=clamp(Math.round(w.y),21,276-w.h);
  }
  function focus(w) {
    if(w.id!=="scratch")editor().blur();
    if(w.id!=="mail")mail.blur();
    else if(!mail.field)mail.focus();
    w.hidden=false;w.z=++serial;selection=-1;
    if(w.id==="scratch")editor().focus({preventScroll:true});
  }
  function open(id) {
    if(state.mode!=="desk"||(id==="files"&&!diskMounted()))return;
    menu=false;
    const existing=windows.find(w=>w.id===id);
    if(existing){focus(existing);sound.click();return}
    const project=id.startsWith("p:") ? projects[+id.slice(2)] : null;
    const videoURL=project?.video;
    const [width,height]=videoURL?[376,246]:metrics[id.split(":")[0]]||metrics.about;
    const shift=windows.length%4*6;
    const win={id,w:width,h:height,x:videoURL?Math.round((400-width)/2):((id==="files"?400:333)-width)/2+shift,y:30+shift,
      hits:[],t:performance.now()};
    // Arabic mirrors the desktop: icons sit on the left, so windows open to the right.
    if(ar()&&!videoURL&&id!=="files")win.x=400-win.x-width;
    if(videoURL){win.natural=!!project.natural;openVideo(win,videoURL,project.poster);}
    fit(win);windows.push(win);focus(win);sound.open();
    say(project ? project.voice : id.startsWith("n:") ? "note" : id);
  }
  function eject(){
    const fileWindow=windows.find(w=>w.id==="files");
    if(fileWindow)close(fileWindow);
    else ejectDisk();
  }
  function close(win) {
    closeVideo(win);
    if(win.id==="files"){
      cinema.close();
      pauseFile();
      ejectDisk();
    }
    if(win.id==="scratch")editor().blur();
    if(win.id==="mail")mail.blur();
    windows.splice(windows.indexOf(win),1);tasks=[];drag=null;sound.close();
  }
  function hide(win) {
    if(win===player)pauseVideo();
    if(win.id==="scratch")editor().blur();
    if(win.id==="mail")mail.blur();
    win.hidden=true;drag=null;sound.drop();
  }
  function maximize(win) {
    if(win.saved){Object.assign(win,win.saved);win.saved=null}
    else {
      const {x,y,w,h}=win;
      win.saved={x,y,w,h};
      Object.assign(win,{x:1,y:21,w:397,h:255});
    }
    sound.click();
  }
  function reset(){
    cinema.close();
    closeVideo(player);
    if(windows.some(w=>w.id==="files"))ejectDisk();
    tasks=[];
    pauseFile();
    mail.blur();editor().blur();windows.length=0;pendingLink=null;selection=-1;menu=false;drag=null;
  }
  function desktop() {
    if(!wallpapers[style])wallpapers[style]=landscape(style);
    ctx.drawImage(wallpapers[style],0,0);
    shortcuts=icons.map((id,i)=>{
      const x=ar()?38:362,y=29+i*49,title=label(id);
      const area={id,x:x-37,y:y-3,w:74,h:48,fn:()=>open(id)};
      const hot=selection===i||inside(pointer,area)&&!menu&&!windows.some(w=>!w.hidden&&inside(pointer,w));
      if(hot)box(x-19,y-3,39,34,red);
      icon(id,x-15,y);
      const width=Math.ceil(measure(title,11,700))+8;
      box(x-Math.floor(width/2),y+28,width,15,hot?ink:paper);
      center(title,x,y+39,11,hot?paper:ink);
      return area;
    });
  }
  function toolbar(){
    bar=[];items=[];
    box(0,0,400,20,paper);box(0,19,400,1);
    // Arabic mirrors the bar: the menu on the right, sound and clock on the left.
    const rtl=ar(),mx=(x,w=0)=>rtl?400-x-w:x;
    const mb=mx(0,118);
    const hot=menu||!veiled&&pointer.y<19&&pointer.x>=mb&&pointer.x<mb+118;
    if(hot)box(mb,0,118,19);
    stampAvatar(ctx,mb+4,5,1,{k:ink,p:paper,r:red,s:ink},smallAvatar);
    text("marotherwise",mb+20,14,{s:12,w:700,c:hot?paper:ink,dir:"ltr"});
    for(let j=0;j<4;j++)box(mb+107+j,8+j,7-j*2,1,hot?paper:ink);
    bar.push({x:mb,y:0,w:118,h:20,fn:()=>{menu=true;menuIndex=-1;sound.menu()}});
    const w=active(),title=w?label(w.id):tr("Desktop","سطح المكتب");
    box(mx(118,1),4,1,11);
    text(title,rtl?274:126,14,{s:measure(title,11,600)>133?9:11,w:600,a:rtl?"right":"left"});
    const date=new Date();
    const clock=[date.getHours(),date.getMinutes()].map(n=>String(n).padStart(2,"0")).join(":");
    text(clock,rtl?7:393,14,{a:rtl?"left":"right",s:11,w:700,dir:"ltr"});
    // Language lives in the page header, so the bar keeps only sound and the clock.
    const sx=mx(325,24),snd={x:sx,y:0,w:24,h:19,fn:toggleSound};
    box(sx-3,4,1,11);box(sx+25,4,1,11);
    const c=inside(pointer,snd)?red:ink;
    for(let i=0;i<6;i++)box(sx+5+i,8-Math.floor(i/2),1,4+2*Math.floor(i/2),c);
    if(state.soundOn){box(sx+13,8,1,4,c);box(sx+16,6,1,8,c)}
    else{line(sx+13,7,sx+18,12,red);line(sx+18,7,sx+13,12,red)}
    bar.push(snd);
    if(!menu)return;
    const commands=[
      [local().about,()=>open("pc")],
      [tr("Wallpaper","الخلفية")+"  "+[tr("Sunset","غروب"),tr("Night","ليل"),tr("Classic","كلاسيكي")][style],
        ()=>{style=(style+1)%3;storage("mo-wallpaper",String(style))}],
      [state.clear?local().clearOn:local().clearOff,toggleClear],
      [state.soundOn?local().soundOn:local().soundOff,toggleSound],
      [state.musicOn?local().musicOn:local().musicOff,toggleMusic],
      [local().off,shutdown]
    ];
    const px=rtl?223:1;
    panel(px,19,176,commands.length*22+5,3);
    items=commands.map(([title,fn],i)=>{
      const r={x:px+2,y:21+i*22,w:172,h:22,fn};
      const hover=inside(pointer,r)||i===menuIndex;
      if(hover)box(r.x,r.y,r.w,r.h);
      else if(i===1||i===5)for(let x=px+4;x<px+172;x+=2)box(x,r.y,1,1);
      write(title,px+11,r.y+15,153,12,600,hover?paper:ink);
      return r;
    });
  }
  // Draw at native resolution so thin strokes survive CRT quantization.
  function miniIcon(id,x,y) {
    const type=id.split(":")[0];
    if(type==="files"){
      box(x+1,y,14,14);box(x+4,y+1,8,5,paper);box(x+9,y+1,2,4);
      box(x+3,y+8,10,5,paper);box(x+3,y+8,10,2,red);
    }else if(type==="work"){
      panel(x,y+1,7,5,0);panel(x,y+3,16,10,0);
      box(x+1,y+4,14,2,red);box(x+10,y+9,4,2);
    }else if(type==="contact"||type==="mail"){
      panel(x,y+2,16,11,0);
      line(x+1,y+3,x+7,y+8);line(x+14,y+3,x+8,y+8);
      box(x+6,y+7,4,3,red);
      if(type==="mail")for(let j=0;j<9;j++)box(x+7+j,y+11-j,2,3,red);
    }else if(type==="about"||type==="pc"){
      panel(x,y,16,12,0);box(x+2,y+2,12,7);
      if(type==="about"){
        box(x+5,y+3,1,2,paper);box(x+10,y+3,1,2,paper);box(x+6,y+6,4,1,paper);
      }else drawMark(x+2,y+1);
      box(x+11,y+10,3,1,red);box(x+3,y+12,10,2);
    }else if(type==="p"){
      mark(projects[+id.slice(2)].icon,x+1,y);
    }else{
      panel(x+2,y+1,12,13,0);
      if(type==="notes"){
        box(x+3,y+2,10,2,red);
        for(let i=4;i<=12;i+=4)box(x+i,y,1,3);
      }
      for(let i=5;i<=11;i+=3)box(x+4,y+i,7,1);
      if(type==="scratch")for(let i=0;i<9;i++)box(x+7+i,y+11-i,2,3,red);
      if(type==="n")box(x+4,y+2,3+Number(id.slice(2))*2,2,red);
    }
  }
  function taskbar() {
    box(0,278,400,22,paper);box(0,278,400,1);
    const front=active();
    if(!windows.length){tasks=[];return}
    const step=Math.min(26,Math.floor(371/windows.length));
    tasks=windows.map((win,i)=>{
      const on=win===front,x=ar()?400-3-step-i*step:3+i*step;
      const r={x,y:279,w:step,h:21,fn:()=>on?hide(win):focus(win)};
      if(on)outline(x+1,280,step-2,18);
      if(inside(pointer,r))outline(x+1,280,step-2,18,red);
      miniIcon(win.id,x+Math.floor((step-16)/2),282);
      box(x+(on?3:8),298,step-(on?6:16),2,on?red:ink);
      return r;
    });
    const dx=ar()?0:375;
    box(ar()?24:375,282,1,15);
    tasks.push({x:dx,y:279,w:25,h:21,fn:()=>{
      mail.blur();
      if(active()){
        pauseVideo();
        editor().blur();
        windows.forEach(w=>w.hidden=true);
      }
      else windows.forEach(w=>w.hidden=false);
      sound.drop();
    }});
    outline(dx+5,284,15,11);box(dx+6,285,13,2,red);
  }
  function actionHit(rect,action) {
    if(typeof action==="function")return {...rect,fn:action};
    return {...rect,url:action,fn:()=>visit(action)};
  }
  function button(w,x,y,width,title,action,primary=false) {
    const hit=actionHit({x,y,w:width,h:21},action);
    const hot=w===active()&&inside(pointer,hit)&&!menu;
    const dark=hot!==primary;
    box(x,y,width,21,dark?ink:paper);outline(x,y,width,21);
    center(title,x+width/2,y+14,11,dark?paper:ink);
    if(hot)box(x,y+19,width,2,red);
    w.hits.push(hit);
  }
  function listRow(win,x,y,width,name,detail,index,action,glyph) {
    const hit=actionHit({x:x+1,y,w:width-2,h:31},action);
    const hot=active()===win&&inside(pointer,hit)&&!menu;
    const fg=hot?paper:ink;
    if(hot)box(x,y,width,31);
    const offset=ar()?x+width-29:x+8;
    if(glyph)mark(glyph,offset+3,y+8,1,fg);
    else {
      box(offset,y+7,19,17,red);
      center(String(index+1),offset+10,y+20,12,paper);
    }
    write(name,x+36,y+20,width-72,12,700,fg);
    text(detail,ar()?x+24:x+width-24,y+20,{s:10,a:ar()?"left":"right",c:fg,dir:hit.url?"ltr":undefined});
    const tip=ar()?x+8:x+width-10,d=ar()?1:-1;
    if(hit.url)arrow(ar()?x+7:x+width-15,y+12,red);
    else {line(tip,y+15,tip+4*d,y+11,fg);line(tip,y+15,tip+4*d,y+19,fg)}
    for(let i=7;i<width-6;i+=2)box(x+i,y+30,1,1);
    win.hits.push(hit);
  }
  function paragraph(str,x,y,width,size=12) {
    wrap(str,width,size,600).forEach((s,i)=>write(s,x,y+i*17,width,size));
  }
  // My Files: a 90s file manager. A path bar, a Name / Type / Size list, and a status line.
  const fileKind=entry=>entry.film?"film":entry.waveform?"audio":
    entry.preview||entry.wallpaper!==undefined||/\.(png|webp|gif|jpe?g|avif)$/i.test(entry.name)?"picture":
    entry.url?"file":"text";
  const fileLabel=entry=>entry.film?entry.title:entry.waveform?entry[state.L]:entry.name;
  // Keep numeric filenames and their extensions together in the Arabic layout.
  const displayName=name=>ar()?"\u2066"+name+"\u2069":name;
  function fileType(entry){
    const kind=fileKind(entry);
    if(kind==="film")return tr("Music video","فيديو موسيقي");
    if(kind==="audio")return tr("Voice note","تسجيل صوتي");
    if(kind==="picture")return tr("Picture","صورة");
    if(kind==="text")return tr("Text","نص");
    return entry.name.split(".").pop().slice(0,8).toUpperCase();
  }
  function fileNote(entry){
    const kind=fileKind(entry);
    if(kind==="film")return tr("3:07  ·  Music video","٣:٠٧  ·  فيديو موسيقي");
    if(kind==="audio")return entry.subtitle?.[state.L]??fileType(entry);
    if(kind==="text"){
      const count=(entry[state.L]??entry.en??"").length;
      return tr(count+" characters","عدد الأحرف  "+count);
    }
    if(kind==="picture")return entry.url?tr("Opens on screen","تُعرض على الشاشة"):tr("Wallpaper","خلفية");
    return tr("Opens in a new tab","يفتح في نافذة جديدة");
  }
  function picture(entry){
    if(entry.wallpaper!==undefined)return wallpapers[entry.wallpaper]??=landscape(entry.wallpaper);
    if(entry.url&&!entry.image){entry.image=new Image();entry.image.src=entry.preview??entry.url}
    return entry.image;
  }
  // Keep previews visible while the selected original decodes.
  let fullPhoto;
  function viewerPicture(file){
    const preview=picture(file);
    if(!file.url)return preview;
    const src=file.full??file.url;
    if(fullPhoto?.src!==src){
      fullPhoto=new Image();
      fullPhoto.decoding="async";
      fullPhoto.src=src;
    }
    return fullPhoto.complete&&fullPhoto.naturalWidth?fullPhoto:preview;
  }

  // The CRT uses this layer only under visible photo pixels. Cache the layout
  // so moving the pointer doesn't upload a new 1600 × 1200 texture every frame.
  const detail=4,photoLayer=document.createElement("canvas");
  photoLayer.width=photoLayer.height=1;
  let layout=[],photoVersion=0,slot=0;
  const prints=new WeakMap();
  function mediaLayer(){
    if(photoLayer.width===1){
      photoLayer.width=400*detail;photoLayer.height=300*detail;
    }
    return photoLayer.getContext("2d");
  }
  function printFrame(context,width,height){
    const pixels=context.getImageData(0,0,width,height);
    // A light print, like the work videos: the photo keeps its own colours.
    applyPrint(pixels,.2,PHOTO_ALPHA);
    context.putImageData(pixels,0,0);
  }
  function drawSquare(entry,pic,x,y,size){
    const side=Math.min(pic.width,pic.height);
    const sx=(pic.width-side)/2,sy=(pic.height-side)*(entry.cropY??.5);
    // Wallpapers are already pixel art. Crop only their file previews.
    if(!entry.url){
      ctx.drawImage(pic,sx,sy,side,side,x,y,size,size);
      return;
    }
    let sizes=prints.get(pic);
    if(!sizes)prints.set(pic,sizes=new Map());
    let print=sizes.get(size);
    if(!print){
      print=document.createElement("canvas");
      const res=size*detail;
      print.width=print.height=res;
      const c=print.getContext("2d");
      c.imageSmoothingQuality="high";
      c.fillStyle=paper;c.fillRect(0,0,res,res);
      c.drawImage(pic,sx,sy,side,side,0,0,res,res);
      printFrame(c,res,res);
      sizes.set(size,print);
    }
    const prev=layout[slot];
    if(prev?.print!==print||prev.x!==x||prev.y!==y){
      const layer=mediaLayer();
      layer.clearRect(x*detail,y*detail,print.width,print.height);
      layer.drawImage(print,x*detail,y*detail);
      layout[slot]={print,x,y};
      photoVersion++;
    }
    slot++;
    ctx.clearRect(x,y,size,size);
    ctx.drawImage(print,x,y,size,size);
  }
  function clip(s,width,size,weight=700){
    if(measure(s,size,weight)<=width)return s;
    let t=s;
    while(t.length&&measure(t+"…",size,weight)>width)t=t.slice(0,-1);
    return t.trimEnd()+"…";
  }
  // Sizes come from the server once, so the list needs no hand-kept numbers.
  const encoder=new TextEncoder();
  function fileBytes(entry){
    if(fileKind(entry)==="text")return encoder.encode(entry[state.L]??entry.en??"").length;
    if(!entry.url)return null;
    if(entry.bytes===undefined){
      entry.bytes=null;
      fetch(entry.url,{method:"HEAD"}).then(r=>{
        const n=Number(r.headers.get("content-length"));
        if(r.ok&&n>0)entry.bytes=n;
      }).catch(()=>{});
    }
    return entry.bytes;
  }
  function fileSize(entry){
    const n=fileBytes(entry);
    if(n==null)return entry.url?"…":"—";
    if(n<1024)return n+" B";
    if(n<1048576)return Math.round(n/1024)+" KB";
    return (n/1048576).toFixed(n<10485760?1:0)+" MB";
  }
  // A 120 MB 3½" SuperDisk, so the files really fit on the floppy.
  const DISK_MB=120;
  function diskUsed(){
    let total=0;
    for(const entry of contents){
      const n=fileBytes(entry);
      if(n==null&&entry.url)return null;
      total+=n??0;
    }
    return (total/1048576).toFixed(1)+" / "+DISK_MB+" MB";
  }
  function shortType(entry){
    const kind=fileKind(entry);
    if(kind==="film")return tr("Film","فيلم");
    if(kind==="audio")return tr("Voice","صوت");
    if(kind==="text")return tr("Text","نص");
    if(kind==="picture")return entry.url?tr("Photo","صورة"):tr("Wallpaper","خلفية");
    return fileType(entry);
  }
  // A 17-pixel control for the path and status bars; draw(fg) paints its face.
  function chip(win,x,y,width,fn,draw,on=false){
    const hit={x,y,w:width,h:17,fn};
    const hot=active()===win&&inside(pointer,hit)&&!menu;
    box(x,y,width,17,on||hot?ink:paper);outline(x,y,width,17);
    draw(on||hot?paper:ink);
    if(hot&&on)box(x,y+15,width,2,red);
    win.hits.push(hit);
  }
  function chevron(cx,cy,d,c){
    for(let k=0;k<2;k++){
      line(cx+3*d-k*d,cy,cx-2*d-k*d,cy-5,c);
      line(cx+3*d-k*d,cy,cx-2*d-k*d,cy+5,c);
    }
  }
  function filesHeader(win,x,y,w,file,back){
    const rtl=ar(),from=side=>rtl?x+w-side:x+side;
    // The window title already says My Files: the bar shows only where you are.
    if(file){
      chip(win,rtl?x+w-27:x+5,y+5,22,back,c=>chevron(from(16),y+13,rtl?1:-1,c));
      const room=w-44;
      write(displayName(clip(fileLabel(file),room,12)),rtl?x+8:x+34,y+18,room,12,700);
    }else{
      const left=x+6,drive=rtl?x+w-32:x+14;
      outline(left,y+4,w-12,19);
      box(drive,y+10,18,7);box(drive+3,y+12,12,1,paper);box(drive+13,y+14,4,2,red);
      write(tr("3½ Floppy (A:)","القرص المرن (A:)"),rtl?left+44:left+35,y+17,w-92,11,700);
      text("A:\\",rtl?left+8:left+w-20,y+17,{s:11,w:700,a:rtl?"left":"right",dir:"ltr"});
    }
    box(x,y+27,w,1);
  }
  function filesStatus(win,x,y,w,h,info,page,pages){
    const sy=y+h-21,rtl=ar();
    box(x,sy-1,w,1);
    const ejectX=rtl?x+5:x+w-65;
    chip(win,ejectX,sy+2,60,eject,c=>{
      const gx=ejectX+(rtl?47:7),gy=sy+6;
      for(let j=0;j<4;j++)box(gx+3-j,gy+j,1+2*j,1,c);
      box(gx,gy+6,7,2,c);
      text(tr("Eject","إخراج"),rtl?ejectX+40:ejectX+20,sy+13,{s:10,w:700,c,a:rtl?"right":"left"});
    });
    let room=w-82;
    if(pages>1){
      room=w/2-58;
      const turn=d=>{win.page=(page+d+pages)%pages;win.keyboardIndex=undefined;sound.click()};
      const mid=x+Math.round(w/2);
      chip(win,mid-38,sy+2,18,()=>turn(rtl?1:-1),c=>chevron(mid-29,sy+10,-1,c));
      text((page+1)+" / "+pages,mid,sy+14,{s:10,w:700,a:"center",dir:"ltr"});
      chip(win,mid+20,sy+2,18,()=>turn(rtl?-1:1),c=>chevron(mid+29,sy+10,1,c));
    }
    const used=diskUsed();
    const status=info?displayName(fileLabel(info))+"  ·  "+fileNote(info):
      tr(contents.length+(contents.length===1?" item":" items"),"عدد الملفات  "+contents.length)+
      (used?"  ·  "+displayName(used):"");
    write(clip(status,room,10,600),rtl?x+w-8-room:x+8,sy+13,room,10,600);
  }
  function openEntry(entry,change){
    const kind=fileKind(entry);
    if(kind==="film")return ()=>cinema.ask(entry);
    if(kind==="file")return entry.url;
    return ()=>{
      if(kind==="audio")playFile(entry);
      else if(kind==="picture")picture(entry);
      change(entry);
    };
  }
  function filesWindow(win,x,y,w,h){
    const file=win.file;
    const change=next=>{win.file=next;win.keyboardIndex=undefined;sound.click()};
    const back=()=>{if(file?.waveform)pauseFile();change(null)};
    if(file?.waveform){
      const duration=Number.isFinite(recording.duration)?recording.duration:0;
      const clock=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
      const at=recording.currentTime;
      // A classic sound player: a dark display, a seek bar and small transport keys.
      const rtl=ar(),dx=x+12,dy=y+36,dw=w-24,dh=86;
      box(dx,dy,dw,dh);
      box(dx,dy+dh,dw,1,paper);
      const status=loading||failed?(failed?tr("Unable to play","تعذر التشغيل"):tr("Loading…","جارٍ التحميل")):
        clock(at)+" / "+(duration?clock(duration):"--:--");
      text(status,rtl?dx+8:dx+dw-8,dy+14,{s:10,w:700,a:rtl?"left":"right",dir:"ltr",c:paper});
      const span=file.waveform.length*3,left=x+Math.floor((w-span)/2);
      const progress=duration?at/duration:0;
      file.waveform.forEach((level,i)=>{
        box(left+i*3,dy+52-level,2,2*level+1,i<progress*file.waveform.length?red:paper);
      });
      // Seek bar under the display.
      const sy=y+138,sx=dx+4,sw=dw-8;
      box(sx,sy,sw,3);box(sx,sy+3,sw,1,paper);
      box(sx,sy,Math.round(sw*progress),3,red);
      const knob=sx+Math.round((sw-7)*progress);
      box(knob,sy-5,7,13,paper);outline(knob,sy-5,7,13);box(knob+3,sy-2,1,7);
      const seek=p=>{if(duration)recording.currentTime=duration*clamp((p.x-sx-3)/(sw-7),0,1)};
      win.hits.push({x:dx,y:dy,w:dw,h:dh,fn:p=>p===true?toggleFile():seek(p)});
      win.hits.push({x:sx-6,y:sy-8,w:sw+12,h:19,scrub:true,fn:p=>p===true?toggleFile():seek(p)});
      // Bottom bar: what it is on the reading side, the transport on the other.
      const by=y+h-30;
      box(x,by,w,1);
      write(shortType(file)+"  ·  "+displayName(fileSize(file)),rtl?x+w-8-(w-120):x+8,by+18,w-120,10,600);
      const keys=[
        [()=>{if(duration)recording.currentTime=0},c=>(k)=>{box(k+7,y+h-21,2,11,c);for(let i=0;i<6;i++)box(k+9+i,y+h-16-i,1,1+2*i,c)}],
        [toggleFile,c=>(k)=>{
          if(recording.paused||loading||failed)for(let i=0;i<6;i++)box(k+9+i,y+h-21+i,1,11-2*i,c);
          else{box(k+7,y+h-21,3,11,c);box(k+13,y+h-21,3,11,c)}
        }],
        [()=>{pauseFile();if(duration)recording.currentTime=0},c=>(k)=>box(k+8,y+h-20,9,9,c)],
      ];
      let kx=rtl?x+8:x+w-8-keys.length*26+2;
      keys.forEach(([fn,face],i)=>{
        const k=kx;
        chip(win,k,y+h-24,24,fn,c=>face(c)(k),i===1&&!recording.paused);
        kx+=26;
      });
      filesHeader(win,x,y,w,file,back);
      return;
    }
    if(file){
      if(fileKind(file)==="picture"){
        // A classic picture viewer: the photo fitted on the page, with a plain shadow.
        const pic=viewerPicture(file),stageTop=y+28,stageH=h-58,rtl=ar();
        const size=Math.min(w-24,stageH-14);
        const px=x+Math.round((w-size)/2),py=stageTop+Math.round((stageH-size)/2);
        box(px+2,py+2,size,size);
        if(pic?.width&&pic?.height)drawSquare(file,pic,px,py,size);
        else{
          box(px,py,size,size,paper);
          center(pic?.complete?tr("Preview unavailable","المعاينة غير متاحة"):tr("Loading…","جارٍ التحميل"),px+size/2,py+size/2+4,11);
        }
        outline(px-1,py-1,size+2,size+2);
        // Bottom bar: what it is on the reading side, the action on the other.
        const by=y+h-30;
        box(x,by,w,1);
        const bx=rtl?x+10:x+w-129;
        const info=shortType(file)+(file.url?"  ·  "+displayName(fileSize(file)):"");
        write(clip(info,w-150,10,600),rtl?x+w-8-(w-150):x+8,by+18,w-150,10,600);
        if(file.url)button(win,bx,y+h-25,119,tr("Open original","فتح الأصل"),file.url,true);
        else button(win,bx,y+h-25,119,tr("Set wallpaper","تعيين الخلفية"),()=>{
          style=file.wallpaper;storage("mo-wallpaper",String(style));back();
        },true);
      }else{
        panel(x+12,y+38,w-26,h-50);
        for(let i=x+20;i<x+w-22;i+=2)box(i,y+46,1,1);
        paragraph(file[state.L]??file.en,x+22,y+66,w-46);
      }
      filesHeader(win,x,y,w,file,back);
      return;
    }
    const rowH=14,top=y+45,per=Math.floor((h-67)/rowH),pages=Math.max(1,Math.ceil(contents.length/per));
    const page=win.page=Math.min(win.page??0,pages-1),rtl=ar();
    // Columns read from the reading side: Name, then Type, then Size.
    const col=(from,width)=>rtl?{x:x+w-from-width,w:width}:{x:x+from,w:width};
    const cols=[col(0,w-130),col(w-130,72),col(w-58,58)];
    let info=null;
    [tr("Name","الاسم"),tr("Type","النوع"),tr("Size","الحجم")].forEach((title,i)=>{
      const c=cols[i];
      box(c.x,y+43,c.w,1);
      if(i)box(rtl?c.x+c.w-1:c.x,y+28,1,16);
      const end=i===2;
      text(title,end!==rtl?c.x+c.w-6:c.x+6,y+40,{s:10,w:700,a:end!==rtl?"right":"left"});
    });
    contents.slice(page*per,page*per+per).forEach((entry,i)=>{
      const action=openEntry(entry,change);
      const ry=top+i*rowH;
      const hit=actionHit({x:x+1,y:ry,w:w-2,h:rowH},action);
      const hot=active()===win&&(inside(pointer,hit)&&!menu||win.keyboardIndex===win.hits.length);
      if(hot){info=entry;box(x+1,ry,w-2,rowH)}
      const fg=hot?paper:ink,kind=fileKind(entry),[name,type,size]=cols;
      mark(kind==="film"?"film":kind==="audio"?"audio":kind==="picture"?"picture":"document",
        rtl?name.x+name.w-20:name.x+6,ry+1,1,fg);
      const room=name.w-34;
      write(displayName(clip(fileLabel(entry),room,11)),rtl?name.x+8:name.x+26,ry+11,room,11,700,fg);
      text(shortType(entry),rtl?type.x+type.w-6:type.x+6,ry+11,{s:10,w:600,a:rtl?"right":"left",c:fg});
      text(fileSize(entry),rtl?size.x+6:size.x+size.w-6,ry+11,{s:10,w:600,a:rtl?"left":"right",dir:"ltr",c:fg});
      if(hit.url)arrow(rtl?name.x+name.w-30:name.x+name.w-12,ry+3,hot?paper:red);
      win.hits.push(hit);
    });
    filesHeader(win,x,y,w,null,back);
    filesStatus(win,x,y,w,h,info,page,pages);
  }
  function drawVideo(win,x,y,width){
    const {video}=win;
    const height=Math.round(width*9/16);
    const failed=video.error || win.playFailed;
    const toggle=()=>toggleVideo(win);
    const duration=Number.isFinite(video.duration)?video.duration:0;
    const at=win.preview?0:video.currentTime;
    const controls=y+height;
    box(x,y,width,height+21,ink);
    const poster=win.preview && win.poster.naturalWidth>0;
    if(failed || (!poster && video.readyState<2)){
      center(failed?tr("Retry","إعادة المحاولة"):tr("Loading…","جارٍ التحميل"),x+width/2,y+height/2,11,paper);
    }else{
      // The CRT shader samples the video only where this mask stays visible.
      const stamp=win.frameCallback==null?video.currentTime:win.frameNumber;
      // Work videos keep their original colours under a faint dot pattern.
      videoSurface={source:poster?win.poster:video,stamp:poster?0:stamp,x,y,width,height,film:"soft",natural:win.natural};
      ctx.clearRect(x,y,width,height);
      box(x,y,width,height,"rgba(0,0,0,"+VIDEO_ALPHA/255+")");
    }
    const right=x+width;
    const play={x,y:controls,w:23,h:21,fn:toggle};
    const expand={x:right-22,y:controls,w:22,h:21,fn:()=>{
      win.expanded=!win.expanded;
      win.keyboardIndex=undefined;
    }};
    const hot=hit=>active()===win && !menu && inside(pointer,hit);
    box(x,controls,width,21,paper);
    outline(x,y,width,height+21);
    box(x,controls,width,1);
    box(x+22,controls,1,21);
    box(right-23,controls,1,21);
    box(x+1,controls+1,21,19,hot(play)?ink:red);
    if(video.paused){
      for(let i=0;i<6;i++)box(x+9+i,controls+5+i,1,11-2*i,paper);
    }else{
      box(x+7,controls+5,3,11,paper);
      box(x+13,controls+5,3,11,paper);
    }
    const start=x+30,span=width-117;
    const elapsed=duration?at/duration:0;
    box(start,controls+10,span,1);
    box(start,controls+9,Math.round(span*elapsed),3,red);
    box(start+Math.round((span-5)*elapsed),controls+6,5,9);
    const clock=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
    text(clock(at)+" / "+clock(duration),right-55,controls+14,{s:10,w:700,a:"center",dir:"ltr"});
    const color=hot(expand)?red:ink;
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const offset=win.expanded?2:6;
      const cx=right-12+dx*offset,cy=controls+10+dy*offset;
      const direction=win.expanded?1:-1;
      line(cx,cy,cx+dx*direction*4,cy,color);
      line(cx,cy,cx,cy+dy*direction*4,color);
    }
    win.hits.push({x,y,w:width,h:height,fn:toggle},play,expand);
    win.hits.push({x:start-6,y:controls,w:span+12,h:21,scrub:true,fn:p=>{
      if(p===true)return toggle();
      if(!duration)return;
      win.preview=false;
      // Match the knob: its centre travels from start+2 to start+span-3.
      video.currentTime=duration*clamp((p.x-start-2)/(span-5),0,1);
    }});
  }
  function content(win,x,y,w,h,time) {
    const {id}=win, messages=local(),lang=state.L;
    const margin=x+12,wide=w-24;
    if(id==="files")return filesWindow(win,x,y,w,h);
    if(id==="work"||id==="notes") {
      const work=id==="work",data=work?projects:notes;
      write(work?tr("My apps","تطبيقاتي"):tr("From the notebook","من الدفتر"),margin,y+19,wide,12,700);
      box(x,y+27,w,1);
      data.forEach((entry,i)=>{
        const [title,detail]=entry[lang];
        listRow(win,x,y+28+i*31,w,title,detail,i,
          ()=>open((work?"p:":"n:")+i),entry.icon);
      });
      if(!work)button(win,ar()?x+w-120:margin,y+h-29,108,tr("Open Notepad","افتح الدفتر"),()=>open("scratch"),true);
    } else if(id.startsWith("p:")) {
      const index=+id.slice(2),entry=projects[index],[title,meta,copy]=entry[lang];
      const yaw=(reduced?.36:(time-win.t)*.00068)+(pointer.seen?(pointer.x-200)*.01:0);
      const pitch=.35+(pointer.seen?(pointer.y-150)*.004:0);
      if(win.expanded){
        const width=Math.floor((h-23)*16/9);
        return drawVideo(win,x+Math.floor((w-width)/2),y+1,width);
      }
      if(win.video){
        const videoWidth=Math.round((h-105)*16/9);
        const bookWidth=w-videoWidth-24;
        const bookX=ar()?x+w-12-bookWidth/2:margin+bookWidth/2;
        model(entry.m,bookX,y+56,49,yaw,pitch);
        center(title,bookX,y+118,14);
        center(meta,bookX,y+135,11);
        drawVideo(win,ar()?margin:x+w-videoWidth-12,y+8,videoWidth);
        paragraph(copy,margin,y+h-61,wide);
      }else{
        const radius=Math.min(w*.2,(h-40)*.5);
        const cx=ar()?x+w-radius-5:x+radius+5;
        model(entry.m,cx,y+(h-30)/2,radius,yaw,pitch);
        const tx=ar()?margin:x+radius*2+12,tw=w-radius*2-24;
        write(title,tx,y+26,tw,14,700);
        write(meta,tx,y+43,tw,11,600);
        box(tx,y+52,tw,1);
        paragraph(copy,tx,y+71,tw);
      }
      // Only the way out remains: GitHub, plus the landing page when there is one.
      const dest=entry.target==="repo"?"GitHub":entry.target==="store"?tr("Chrome Store","متجر كروم"):tr("Open app","افتح التطبيق");
      const links=entry.site?[[tr("Website","الموقع"),entry.site,false],[dest,entry.url,true]]:[[dest,entry.url,true]];
      const bw=122,gap=10,total=links.length*bw+(links.length-1)*gap;
      let bx=x+Math.round((w-total)/2);
      (ar()?[...links].reverse():links).forEach(([title,url,primary])=>{
        button(win,bx,y+h-29,bw,title,url,primary);
        arrow(bx+107,y+h-22,primary?red:ink);
        bx+=bw+gap;
      });
    } else if(id.startsWith("n:")) {
      const [title,date,copy]=notes[+id.slice(2)][lang];
      write(title,margin,y+23,wide,14,700);write(date,margin,y+40,wide,11);
      paragraph(copy,margin,y+63,wide);
      button(win,margin,y+h-29,78,messages.notes,()=>{close(win);open("notes")});
    } else if(id==="about"||id==="pc") {
      const about=id==="about";
      icon("about",ar()?x+w-43:margin,y+12);
      write(about?tr("Omar Alhami","عمر الحامي"):messages.pcTitle,x+53,y+30,w-106,14,700);
      paragraph(about?messages.aboutTxt:messages.pcTxt,margin,y+56,wide);
      if(about){
        // The city sits quietly at the foot of the window, after a small red pin.
        const place=tr("Mecca, Saudi Arabia","مكة السعودية");
        for(let i=margin;i<x+w-12;i+=2)box(i,y+h-34,1,1);
        const pin=ar()?x+w-17:margin;
        [".rrr.","rr.rr","rr.rr","rrrrr",".rrr.","..r.."].forEach((row,j)=>{
          for(let i=0;i<5;i++)if(row[i]==="r")box(pin+i,y+h-22+j,1,1,red);
        });
        text(place,ar()?pin-4:pin+9,y+h-16,{s:10,w:600,a:ar()?"right":"left"});
      }
    } else if(id==="mail") {
      write(tr("To  ","إلى  ")+contact.email,margin,y+15,wide,11,700);
      const field=(key,top,height,hint)=>{
        const input=mail[key], cache=win[key]??={};
        outline(margin,top,wide,height,mail.field===input?red:ink);
        if(!input.value)write(hint,margin+10,top+17,wide-20,11);
        cache.hits=win.hits;
        drawEditor(cache,margin,top,wide,height,input);
      };
      field("email",y+21,26,tr("Your email","بريدك الإلكتروني"));
      const bw=Math.floor((wide-8)/3);
      mail.templates.forEach((t,i)=>button(win,margin+(ar()?2-i:i)*(bw+4),y+53,bw,t[lang][0],()=>mail.select(i,lang)));
      field("message",y+80,h-132,tr("Write a message…","اكتب رسالة"));
      write(tr("Email and message via FormSubmit","البريد والرسالة عبر FormSubmit"),margin,y+h-37,wide,10);
      write(mail.feedback,ar()?margin+85:margin,y+h-14,wide-85,10,600);
      button(win,ar()?margin:x+w-91,y+h-29,79,mail.busy?"…":tr("Send","إرسال"),()=>mail.submit(),true);
    } else if(id==="contact") {
      // A short note, the address with its own Copy, one Write button, then
      // the profiles as four quiet tiles.
      write(tr("Say hi","سلّم عليّ"),margin,y+26,wide,14,700);
      write(tr("I’ll reply, I promise.","أوعدك أرد عليك"),margin,y+43,wide,11);
      outline(margin,y+53,wide,27);
      const copyX=ar()?margin+3:x+w-77;
      const mailX=ar()?x+w-21-measure(contact.email,12,700):margin+9;
      text(contact.email,mailX,y+71,{s:12,w:700,dir:"ltr",a:"left"});
      const status=win.feedback&&time-win.feedback.time<2000?win.feedback.title:messages.copy;
      button(win,copyX,y+56,62,status,async()=>{
        try {
          await navigator.clipboard.writeText(contact.email);
          win.feedback={time:performance.now(),title:messages.copied};sound.copy();
          if(state.L==="en" && active()===win)say("copied");
        }catch{
          win.feedback={time:performance.now(),title:tr("Unavailable","غير متاح")};sound.error();
        }
      });
      button(win,margin,y+87,wide,tr("Write to Omar","أرسل لي رسالة"),()=>open("mail"),true);
      const label=messages.elsewhere,half=measure(label,10,700)/2+8;
      for(let i=margin;i<x+w-12;i+=2)if(Math.abs(i-(x+w/2))>half)box(i,y+126,1,1);
      center(label,x+w/2,y+130,10);
      const gap=6,tile=(wide-gap*3)/4;
      contact.profiles.forEach(({name,id,url},i)=>{
        const tx=Math.round(ar()?x+w-12-tile-i*(tile+gap):margin+i*(tile+gap)),ty=y+140;
        const hit=actionHit({x:tx,y:ty,w:Math.round(tile),h:50},url);
        const hot=active()===win&&inside(pointer,hit)&&!menu;
        const fg=hot?paper:ink;
        if(hot)box(tx,ty,Math.round(tile),50);
        outline(tx,ty,Math.round(tile),50);
        mark(id,Math.round(tx+tile/2-14),ty+6,2,fg);
        center(name,tx+tile/2,ty+45,10,fg);
        win.hits.push(hit);
      });
    } else if(id==="scratch") {
      drawEditor(win,x,y,w,h-28);
      box(x,y+h-28,w,1);
      write(tr("Characters","الأحرف")+"  "+editor().value.length,margin,y+h-10,w-120,10);
      button(win,x+w-89,y+h-24,83,tr("Save .txt","حفظ txt"),()=>{
        const a=document.createElement("a");
        a.href=URL.createObjectURL(new Blob([editor().value],{type:"text/plain;charset=utf-8"}));
        a.download="notepad.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      });
    }
  }


  function drawWindow(win,time) {
    const {x,y,w,h}=win, front=active()===win;
    panel(x,y,w,h,2);
    // Arabic mirrors the title bar: controls on the left, the app icon on the right.
    const rtl=ar();
    miniIcon(win.id,rtl?x+w-20:x+4,y+3);
    if(front)for(let j=4;j<19;j+=3)box(rtl?x+58:x+23,y+j,w-81,1);
    box(x,y+20,w,1);
    const title=label(win.id), width=Math.ceil(measure(title,11,700))+12;
    const mid=rtl?x+35+(w-35)/2:x+(w-35)/2;
    box(Math.floor(mid-width/2),y+1,width,19,paper);
    center(title,mid,y+14);
    win.chrome=[
      {x:rtl?x:x+w-19,y,w:19,h:20,fn:()=>close(win)},
      {x:rtl?x+38:x+w-57,y,w:19,h:20,fn:()=>hide(win)},
      {x:rtl?x+19:x+w-38,y,w:19,h:20,fn:()=>maximize(win)}
    ];
    win.chrome.forEach((hit,i)=>{
      const left=hit.x+4;
      box(left,y+4,12,12,i===0?red:paper);
      outline(left,y+4,12,12);
      if(i===0){line(left+3,y+7,left+8,y+12,paper);line(left+8,y+7,left+3,y+12,paper)}
      if(i===1)box(left+3,y+11,6,2);
      if(i===2)outline(left+3,y+7,6,6);
      if(front&&inside(pointer,hit))box(left,y+17,12,2,red);
    });
    win.hits=[];
    ctx.save();ctx.beginPath();ctx.rect(x+1,y+21,w-2,h-22);ctx.clip();
    content(win,x+1,y+21,w-2,h-22,time);
    const focus=win.hits[win.keyboardIndex];
    if(front&&focus)outline(focus.x+1,focus.y+1,focus.w-2,focus.h-2,red);
    ctx.restore();
  }
  function draw(time) {
    videoSurface=null;
    if(cinema.watching){videoSurface=cinema.draw(time);return}
    slot=0;
    veiled=cinema.open;
    desktop();
    for(const win of top().reverse())if(!win.hidden)drawWindow(win,time);
    layout.length=slot;
    if(!windows.some(win=>win.file?.url&&!win.file.waveform))fullPhoto=null;
    taskbar();toolbar();
    veiled=false;
    if(cinema.open)cinema.draw(time);
  }
  function down(p) {
    pendingLink=null;
    if(cinema.open)return cinema.down(p);
    if(menu){
      const item=items.find(r=>inside(p,r));
      menu=false;
      if(item){sound.menu();item.fn()}
      return;
    }
    const control=bar.concat(tasks).find(r=>inside(p,r));
    if(control){editor().blur();control.fn();return}
    const win=top().find(w=>!w.hidden&&inside(p,w));
    if(win) {
      focus(win);win.keyboardIndex=undefined;
      const hit=win.chrome?.find(r=>inside(p,r));
      if(hit){hit.fn();return}
      if(p.y<=win.y+20) {
        if(!win.saved)drag={win,x:p.x-win.x,y:p.y-win.y};
        return;
      }
      activate(win.hits.find(r=>inside(p,r)));
      return;
    }
    editor().blur();
    activate(shortcuts.find(r=>inside(p,r)));
    selection=-1;
  }
  function move(p) {
    if(cinema.open){cinema.drag(p);return cinema.move()}
    if(scrubbing){scrubbing.fn(p);return}
    if(drag) {
      const w=drag.win;
      w.x=p.x-drag.x;w.y=p.y-drag.y;fit(w);return;
    }
    const id=shortcuts.find(r=>inside(p,r))?.id;
    if(id&&id!==hovered&&!menu)sound.hover();
    hovered=id;
  }
  function up(released=false){
    const hit=pendingLink;
    pendingLink=null;
    scrubbing=null;cinema.up();
    if(drag)sound.drop();
    drag=null;
    if(released&&inside(pointer,hit))visit(hit.url);
  }
  function key(event) {
    if(cinema.open)return cinema.key(event);
    const k=event.key,back=k==="ArrowLeft"||k==="ArrowUp";
    if(menu) {
      if(k==="Escape")menu=false;
      else if(k==="Enter"&&items.length){menu=false;items[Math.max(0,menuIndex)].fn()}
      else if(k.startsWith("Arrow")&&items.length)menuIndex=((menuIndex<0&&back?0:menuIndex)+(back?-1:1)+items.length)%items.length;
      return true;
    }
    if(k==="Escape"){if(active())close(active());else selection=-1;return true}
    if(k.startsWith("Arrow")) {
      selection=((selection<0&&back?0:selection)+(back?-1:1)+icons.length)%icons.length;
      sound.hover();return true;
    }
    if(k==="Enter"&&selection>=0){shortcuts[selection]?.fn();selection=-1;return true}
    return false;
  }
  function mailKey(event){
    const win=active();
    if(win?.id!=="mail")return false;
    const k=event.key;
    if(k==="Escape"){close(win);return true}
    if(k==="Enter"&&(event.ctrlKey||event.metaKey)){mail.submit();return true}
    if(k==="Enter"&&mail.field===mail.email){mail.focus(mail.message);return true}
    if(k==="Tab"){
      const index=win.keyboardIndex??(mail.field===mail.message?4:0);
      const next=(index+(event.shiftKey?-1:1)+6)%6;
      win.keyboardIndex=next;
      if(next===0||next===4)mail.focus(next===0?mail.email:mail.message);
      else mail.field?.blur();
      return true;
    }
    if(!mail.field&&(k==="Enter"||k===" ")){
      win.hits[win.keyboardIndex]?.fn();
      win.keyboardIndex=undefined;
      return true;
    }
    return false;
  }
  return {toggleVideo,syncVideoSound,eject,pauseFile,toggleFile,draw,boot,down,move,up,open,close,active,key,reset,mailKey,mail,
    pauseFilm:()=>cinema.pause(),
    get cinemaOpen(){return cinema.open},get hideCursor(){return cinema.hideCursor},
    get videoSurface(){return videoSurface},
    photoLayer,get photoVersion(){return photoVersion},get menu(){return menu}};
}
