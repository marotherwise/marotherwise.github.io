import { smallMark, pixels, stampMark } from "../mark.js";
import { contents } from "../../files/index.js?v=1214s";
import { applyPrint, threshold } from "./print.js";
import { mail } from "../portfolio.js?v=1215j";

// Artwork and UI share the CRT's native 400 × 300 pixel grid.
// Mark photo pixels for the CRT pass. Opaque windows and the cursor overwrite this flag.
export const PHOTO_ALPHA=250, VIDEO_ALPHA=128;
const ink="#000", paper="#fff", red="#f00";
const inside=(p,r)=>r&&p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
const dither=(x,y,v)=>threshold[(x&3)+4*(y&3)]<v;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

function landscape(style) {
  const bitmap=document.createElement("canvas");
  bitmap.width=400;bitmap.height=300;
  const ctx=bitmap.getContext("2d");
  let seed=1053;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const box=(x,y,w,h,c=ink)=>{
    ctx.fillStyle=c;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  const night=style===1;
  box(0,0,400,300,night?ink:paper);
  if(style===2) {
    for(let y=0;y<300;y+=2)for(let x=y%4;x<400;x+=4)box(x,y,1,1);
    return bitmap;
  }
  const sky=night?ink:paper, contrast=night?paper:ink;
  for(let i=0;i<(night?90:0);i++) {
    const x=rand()*400,y=20+rand()*118;
    box(x,y,1,1,paper);
    if(i%13===0){box(x-1,y,3,1,paper);box(x,y-1,1,3,paper)}
  }
  for(let y=20;y<70&&!night;y++)for(let x=0;x<400;x++)
    if(dither(x,y,Math.floor((70-y)/11)))box(x,y,1,1);
  // Slit sunset and thin wind-swept clouds.
  const sun=163;
  for(let j=-46;j<=46;j++) {
    const r=Math.round(Math.sqrt(46**2-j*j));
    if(j>0 && (j%8===0||j>22&&j%8===1))continue;
    box(sun-r,106+j,2*r+1,1,night?paper:red);
    if(night&&Math.abs(j+8)<41) {
      const s=Math.round(Math.sqrt(41**2-(j+8)**2));
      box(sun+17-s,106+j,2*s+1,1,ink);
    }
  }
  for(const [x,y,l] of [[42,81,84],[13,92,52],[217,69,65],[181,108,103],[81,114,71]]) {
    for(let i=0;i<7;i++) {
      const w=l*(.19+rand()*.72);
      box(x+rand()*(l-w),y+rand()*5,w,1,sky);
    }
    for(let j=0;j<l;j++)if((j+y)%3===0)box(x+j,y+5,1,1,contrast);
  }
  // Jagged ridges with streaks of snow on their lit faces.
  function ridge(points,tone,grain) {
    let rough=0;
    for(let k=1;k<points.length;k++) {
      const [x0,y0]=points[k-1], [x1,y1]=points[k];
      for(let x=x0;x<x1;x++) {
        rough=rough*.74+(rand()-.5)*3;
        const top=Math.round(y0+(y1-y0)*(x-x0)/(x1-x0)+rough);
        const light=(y1>y0)===(x<sun);
        for(let y=top;y<=185;y++) {
          const h=y-top, striation=Math.sin(.33*x+(light?-.41:.43)*y);
          const value=tone+(light?-3:2)+Math.min(4,h*.11)+striation*grain;
          box(x,y,1,1,dither(x,y,value)?ink:paper);
        }
        box(x,top,1,1,night?paper:ink);
      }
    }
  }
  ridge([[0,121],[50,98],[112,151],[134,135],[169,158],[209,119],[221,126],
    [259,86],[271,99],[282,95],[334,141],[399,101]],night?10:6,2.5);
  ridge([[0,116],[27,126],[49,114],[99,156],[113,154],[152,176],[201,161],
    [262,141],[292,122],[343,155],[399,136]],night?12:10,1.6);
  function pine(x,y,h,c=ink) {
    box(x,y-h,h>35?2:1,h,c);
    for(let i=2;i<h*.91;i++){
      const w=(i*.26+.6)*(1-.4*((i%6)/6))*(.68+rand()*.45);
      box(x-w,y-h+i,w*1.9+1,1,c);
    }
  }
  for(let x=0;x<400;x++) {
    const y=182-Math.round(Math.abs(x-sun)*.073+Math.sin(x*.068)*2);
    box(x,y,1,187-y);
    if(rand()<.64)pine(x,y+2,rand()*9+3);
  }
  // The lake cuts into the dark banks. Its reflection breaks up toward shore.
  box(0,187,400,113,night?ink:paper);
  for(let y=187;y<300;y++) {
    const depth=y-187;
    for(let i=0;i<44;i++) {
      const x=rand()*400;
      box(x,y,rand()*(4+depth*.12),1,Math.abs(x-sun)<12+depth*.46?red:contrast);
    }
    box(sun-4-rand()*(14+depth*.28),y,8+rand()*(19+depth*.5),1,rand()<.72?red:sky);
    const left=59+depth*.6+Math.sin(y*.14)*21;
    const right=308-depth*.85-Math.sin(y*.087)*19;
    box(0,y,left+rand()*9,1);box(right-rand()*7,y,400-right+10,1);
  }
  for(let i=0;i<17;i++) {
    pine(rand()*66,202+rand()*36,28+rand()*69);
    pine(308+rand()*92,208+rand()*32,16+rand()*49);
  }
  for(let x=0;x<400;x++) {
    const bank=285-Math.abs(x-167)*.22+6*Math.sin(x*.044)+rand()*3;
    box(x,bank,1,301-bank);
    if(rand()<.72)pine(x,bank+3,rand()*12+3);
  }
  pine(14,265,150);pine(46,266,106);pine(77,264,66);pine(301,260,86);
  // A cabin on the near bank. Leave one pixel of rim light on the roof.
  {
    const x=38,y=219;
    box(x,y,37,19);
    box(x+28,y-17,4,10,paper);
    for(let j=0;j<12;j++){
      box(x+j-1,y-j,39-2*j,1);
      box(x+j-1,y-j,2,1,paper);
      box(x+20-j,y-j,j===11?18:2,1,paper);
    }
    box(x-2,y,42,1,paper);
    for(const dx of [4,9,23,28])for(const dy of [5,10])box(x+dx,y+dy,4,4,red);
    for(let j=0;j<3;j++)box(x+23-j*4,y-20-j*3,6,1,paper);
    for(let j=0;j<8;j++)box(x+rand()*35,y+17+rand()*5,2+rand()*6,1,paper);
  }
  for(const [x,y] of [[71,62],[90,66],[99,54],[238,86]]) {
    box(x,y,3,1,contrast);box(x+3,y+1,2,1,contrast);box(x+5,y+2,1,1,contrast);
    box(x+6,y+1,2,1,contrast);box(x+8,y,3,1,contrast);
  }
  return bitmap;
}

// Fourteen-pixel marks, shared by the launcher, window chrome and taskbar.
const marks = {
  audio:[".......#######","...###########","...##.......##","...##.......##","...##.......##","...##.......##","...##.......##","...##....rrrrr","rrrrr....rrrrr","rrrrr....rrrr.","rrrr.........."],
  picture:[
    "##############","#............#","#........rrr.#","#........rrr.#","#...##....r..#","#..####......#","#.######..##.#",
    "########.#####","##############","##############","#............#","##############","..............",".............."
  ],
  document:[
    ".#########....",".#.......##...",".#.......#.#..",".#.......####.",".#..........#.",".#.rrrrrrrr.#.",".#..........#.",
    ".#.########.#.",".#..........#.",".#.######...#.",".#..........#.",".#.####.....#.",".#..........#.",".############."
  ],
  github: [
    "....######....","..##########..",".############.",".##..####..##.","###........###","##..........##","##..........##",
    "###........###","####......####",".#####..#####.",".##.##..#####.","..#..#..####..","....##..##....","....##..##...."
  ],
  instagram: [
    "...########...","..##########..",".##........##.","##........rr##","##...####.rr##","##..######..##","##..##..##..##",
    "##..##..##..##","##..######..##","##...####...##","##..........##",".##........##.","..##########..","...########..."
  ],
  x: [
    "..............","#####......###",".#####....###.","..##.#...###..","..##.##.###...","...##.####....","....##.##.....",
    ".....##.##....","....###.##....","...###.##.#...","..###...##.#..",".###....##.##.","###......#####",".............."
  ],
  bluesky: [
    "..............","##..........##","####......####","#####....#####","######..######","######..######","##############",
    ".############.","...########...","..##########..",".#####..#####.",".#####..#####.","..###....###..","...#......#..."
  ],
  sharp: [
    "...##....##...","...##....##...","...##....##...","#############.","#############.","...##....##...","...##....##...",
    "...##....##...",".#############",".#############","...##....##...","...##....##...","...##....##...","...rr....rr..."
  ],
  lmzh: [
    "...#..#..#....",".############.",".#..........#.","##..######..##",".#..######..#.",".#..##rr##..#.","##..##rr##..##",
    ".#..######..#.",".#..######..#.","##..........##",".############.","...#..#..#....","..............",".............."
  ],
  prayer: [
    ".....####.....","..#####.......",".#####........",".####.....r...","####.....rrr..","####....rrrrr.","####.....rrr..",
    "####......r...","#####.........",".#####.......#",".#######...###","..###########.","....#######...",".............."
  ],
  marker: [
    "..........##..",".........####.","........######",".......######.","......######..",".....######...","....######....",
    "...######.....","..#..###......","..##..#.......",".####.........",".##...........","rrrrrrrrrrrrrr","rrrrrrrrrrrrrr"
  ],
  readme: [
    "##############","#............#","#.##..##..#..#","#.######..#..#","#.#.##.#.###.#","#.#....#..#..#","#............#",
    "##############","..............","##########....","..............","##############","..............","rrrrrr........"
  ],
};

export function createOS({ctx,state,strings,projects,notes,contact,pointer,sound,say,
  text,measure,wrap,box,line,outline,model,language,toggleSound,toggleMusic,shutdown,
  storage,editor,drawEditor,reduced,listenToFile,diskMounted,ejectDisk}) {
  const recording=new Audio();
  let player=null,videoSurface=null;
  function syncPlayback(){
    listenToFile(!recording.paused || (!!player && !player.video.paused));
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
  function openVideo(win,url){
    const video=document.createElement("video");
    video.playsInline=true;
    video.preload="auto";
    video.src=url;
    win.preview=true;
    win.poster=new Image();
    win.poster.src=new URL("../../assets/videos/sharp-preview.jpg",import.meta.url).href;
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
  const windows=[], icons=["work","about","notes","contact","trash"];
  const metrics={files:[364,248],work:[304,213],about:[296,166],notes:[302,185],contact:[314,250],mail:[328,250],
    trash:[216,101],pc:[265,132],scratch:[303,195],p:[318,201],n:[294,184]};
  const wallpapers=[];
  let style=clamp(parseInt(storage("mo-wallpaper"),10)||0,0,2);
  let pendingLink=null,selection=-1, menu=false, menuIndex=-1, drag=null, serial=0;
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
    else hit?.fn(pointer);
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
    } else if(id==="trash") {
      panel(x+6,y+7,18,18);panel(x+11,y+1,8,5,0);panel(x+4,y+4,22,4,1);
      for(let i=10;i<23;i+=4)box(x+i,y+11,1,11);
      box(x+7,y+8,16,2,red);
    } else {
      panel(x+1,y+1,28,20);panel(x+3,y+21,25,4,1);
      box(x+4,y+4,22,13);box(x+9,y+7,2,4,paper);box(x+19,y+7,2,4,paper);
      box(x+12,y+13,6,1,paper);box(x+11,y+12,1,1,paper);box(x+18,y+12,1,1,paper);
      box(x+21,y+18,4,2,red);
    }
  }
  function boot(ms) {
    box(0,0,400,300,paper);
    stampMark(ctx,183,93,2);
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
    const videoURL=id.startsWith("p:") && projects[+id.slice(2)].video;
    const [width,height]=videoURL?[376,246]:metrics[id.split(":")[0]]||metrics.about;
    const shift=windows.length%4*6;
    const win={id,w:width,h:height,x:videoURL?Math.round((400-width)/2):((id==="files"?400:333)-width)/2+shift,y:30+shift,
      hits:[],t:performance.now()};
    if(videoURL)openVideo(win,videoURL);
    fit(win);windows.push(win);focus(win);sound.open();
    say(id.startsWith("p:")?"p"+id.slice(2):id.startsWith("n:")?"note":id);
  }
  function eject(){
    const fileWindow=windows.find(w=>w.id==="files");
    if(fileWindow)close(fileWindow);
    else ejectDisk();
  }
  function close(win) {
    closeVideo(win);
    if(win.id==="files"){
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
      const x=362,y=29+i*49,title=label(id);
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
    const hot=menu||pointer.y<19&&pointer.x>=0&&pointer.x<118;
    if(hot)box(0,0,118,19);
    drawMark(5,5);
    text("marotherwise",20,14,{s:12,w:700,c:hot?paper:ink,dir:"ltr"});
    for(let j=0;j<4;j++)box(107+j,8+j,7-j*2,1,hot?paper:ink);
    bar.push({x:0,y:0,w:118,h:20,fn:()=>{menu=true;menuIndex=-1;sound.menu()}});
    const w=active(),title=w?label(w.id):tr("Desktop","سطح المكتب");
    box(118,4,1,11);
    text(title,126,14,{s:measure(title,11,600)>133?9:11,w:600,a:"left"});
    const date=new Date();
    const clock=[date.getHours(),date.getMinutes()].map(n=>String(n).padStart(2,"0")).join(":");
    text(clock,393,14,{a:"right",s:11,w:700,dir:"ltr"});
    const lang={x:266,y:0,w:55,h:19,fn:language},snd={x:325,y:0,w:24,h:19,fn:toggleSound};
    if(inside(pointer,lang))box(266,0,55,19);
    center(local().lang,294,14,11,inside(pointer,lang)?paper:ink);
    box(322,4,1,11);box(350,4,1,11);
    const c=inside(pointer,snd)?red:ink;
    for(let i=0;i<6;i++)box(330+i,8-Math.floor(i/2),1,4+2*Math.floor(i/2),c);
    if(state.soundOn){box(338,8,1,4,c);box(341,6,1,8,c)}
    else{line(338,7,343,12,red);line(343,7,338,12,red)}
    bar.push(lang,snd);
    if(!menu)return;
    const commands=[
      [local().about,()=>open("pc")],
      [tr("Notepad","دفتر"),()=>open("scratch")],
      [tr("Wallpaper","الخلفية")+"  "+[tr("Sunset","غروب"),tr("Night","ليل"),tr("Classic","كلاسيكي")][style],
        ()=>{style=(style+1)%3;storage("mo-wallpaper",String(style))}],
      [state.soundOn?local().soundOn:local().soundOff,toggleSound],
      [state.musicOn?local().musicOn:local().musicOff,toggleMusic],

      [local().lang,language],[local().off,shutdown]
    ];
    panel(1,19,176,commands.length*22+5,3);
    items=commands.map(([title,fn],i)=>{
      const r={x:3,y:21+i*22,w:172,h:22,fn};
      const hover=inside(pointer,r)||i===menuIndex;
      if(hover)box(r.x,r.y,r.w,r.h);
      else if(i===1||i===3||i===5||i===6)for(let x=5;x<173;x+=2)box(x,r.y,1,1);
      write(title,12,r.y+15,153,12,600,hover?paper:ink);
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
    }else if(type==="trash"){
      panel(x+3,y+3,10,11,0);box(x+1,y+2,14,2);box(x+6,y,4,2,red);
      for(let i=5;i<=11;i+=3)box(x+i,y+6,1,6);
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
      const on=win===front,x=3+i*step;
      const r={x,y:279,w:step,h:21,fn:()=>on?hide(win):focus(win)};
      if(on)outline(x+1,280,step-2,18);
      if(inside(pointer,r))outline(x+1,280,step-2,18,red);
      miniIcon(win.id,x+Math.floor((step-16)/2),282);
      box(x+(on?3:8),298,step-(on?6:16),2,on?red:ink);
      return r;
    });
    box(375,282,1,15);
    tasks.push({x:375,y:279,w:25,h:21,fn:()=>{
      mail.blur();
      if(active()){
        pauseVideo();
        editor().blur();
        windows.forEach(w=>w.hidden=true);
      }
      else windows.forEach(w=>w.hidden=false);
      sound.drop();
    }});
    outline(380,284,15,11);box(381,285,13,2,red);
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
  // My Files: a floppy browser with a path bar, icon and list views, and a status line.
  const fileKind=entry=>entry.waveform?"audio":
    entry.preview||entry.wallpaper!==undefined||/\.(png|webp|gif|jpe?g|avif)$/i.test(entry.name)?"picture":
    entry.url?"file":"text";
  const fileLabel=entry=>entry.waveform?entry[state.L]:entry.name;
  // Keep numeric filenames and their extensions together in the Arabic layout.
  const displayName=name=>ar()?"\u2066"+name+"\u2069":name;
  function fileType(entry){
    const kind=fileKind(entry);
    if(kind==="audio")return tr("Voice note","تسجيل صوتي");
    if(kind==="picture")return tr("Picture","صورة");
    if(kind==="text")return tr("Text","نص");
    return entry.name.split(".").pop().slice(0,8).toUpperCase();
  }
  function fileNote(entry){
    const kind=fileKind(entry);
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
    applyPrint(pixels,.66,PHOTO_ALPHA);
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
  // 32-pixel file icons. bg is the colour behind the icon, used for the page's cut corner.
  function fileIcon(entry,x,y,bg){
    const kind=fileKind(entry);
    if(kind==="audio"){
      panel(x+1,y+6,30,21,1);
      box(x+4,y+9,24,5,red);
      outline(x+7,y+16,18,7);
      box(x+9,y+18,3,3);box(x+20,y+18,3,3);box(x+12,y+19,8,1);
      box(x+8,y+25,16,1);
    }else if(kind==="picture"){
      panel(x-7,y-5,46,46,2);
      const pic=picture(entry);
      if(pic?.width&&pic?.height)drawSquare(entry,pic,x-5,y-3,42);
      else mark("picture",x+9,y+10);
    }else{
      panel(x+6,y+1,21,29,1);
      for(let i=0;i<6;i++)box(x+22+i,y+1+i,6-i,1,bg);
      line(x+21,y+1,x+26,y+6);box(x+21,y+1,1,6);box(x+21,y+6,6,1);
      box(x+10,y+9,9,2,red);
      for(let j=0;j<4;j++)box(x+10,y+14+j*3,j===3?8:13,1);
      if(kind==="file"){
        box(x+3,y+19,27,10,red);
        center(fileType(entry).slice(0,4),x+16,y+27,8,paper);
      }
    }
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
      const left=rtl?x+58:x+6,drive=rtl?x+w-32:x+14;
      outline(left,y+4,w-64,19);
      box(drive,y+10,18,7);box(drive+3,y+12,12,1,paper);box(drive+13,y+14,4,2,red);
      write(tr("3½ Floppy (A:)","القرص المرن (A:)"),rtl?left+8:left+35,y+17,w-108,11,700);
      text("A:\\",rtl?left+8:left+w-72,y+17,{s:11,w:700,a:rtl?"left":"right",dir:"ltr"});
    }
    box(x,y+27,w,1);
    if(file)return;
    [["grid",rtl?x+6:x+w-50],["list",rtl?x+28:x+w-28]].forEach(([view,bx])=>{
      chip(win,bx,y+5,20,()=>{
        if(win.view===view)return;
        win.view=view;win.page=0;win.keyboardIndex=undefined;
        storage("mo-files-view",view);sound.click();
      },c=>{
        if(view==="grid")for(let j=0;j<2;j++)for(let i=0;i<2;i++)box(bx+5+i*6,y+9+j*6,4,4,c);
        else for(let j=0;j<3;j++){box(bx+5,y+9+j*4,2,2,c);box(bx+9,y+9+j*4,6,2,c)}
      },win.view===view);
    });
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
    const status=info?displayName(fileLabel(info))+"  ·  "+fileNote(info):
      tr(contents.length+(contents.length===1?" item":" items"),"عدد الملفات  "+contents.length);
    write(clip(status,room,10,600),rtl?x+w-8-room:x+8,sy+13,room,10,600);
  }
  function openEntry(entry,change){
    const kind=fileKind(entry);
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
      center(file.subtitle[state.L],x+w/2,y+48,12);
      const left=x+Math.floor((w-file.waveform.length*3)/2);
      const span=file.waveform.length*3;
      const progress=duration?at/duration:0;
      file.waveform.forEach((level,i)=>{
        box(left+i*3,y+87-level,2,2*level+1,i<progress*file.waveform.length?red:ink);
      });
      box(left,y+112,span,1);
      box(left+Math.round((span-3)*progress),y+109,3,7,red);
      if(loading||failed)center(failed?tr("Unable to play","تعذر التشغيل"):tr("Loading…","جارٍ التحميل"),x+w/2,y+137);
      else text(clock(at)+"  /  "+(duration?clock(duration):"--:--"),x+w/2,y+137,{s:11,w:700,a:"center",dir:"ltr"});
      button(win,ar()?x+11:x+w-112,y+h-29,101,loading?tr("Cancel","إلغاء"):failed?tr("Retry","إعادة المحاولة"):recording.paused?tr("Play","تشغيل"):tr("Pause","إيقاف مؤقت"),toggleFile,true);
      win.hits.push({x:left,y:y+60,w:span,h:60,fn:p=>{
        if(p===true)toggleFile();
        else if(duration)recording.currentTime=duration*clamp((p.x-left)/span,0,1);
      }});
      filesHeader(win,x,y,w,file,back);
      return;
    }
    if(file){
      if(fileKind(file)==="picture"){
        const pic=viewerPicture(file);
        if(pic?.width&&pic?.height){
          box(x,y+28,w,h-57);
          const size=Math.min(w-8,h-65);
          drawSquare(file,pic,x+Math.round((w-size)/2),y+28+Math.round((h-57-size)/2),size);
        }else center(pic?.complete?tr("Preview unavailable","المعاينة غير متاحة"):tr("Loading…","جارٍ التحميل"),x+w/2,y+h/2);
        const bx=ar()?x+10:x+w-129;
        if(file.url){
          button(win,bx,y+h-25,119,tr("Open original","فتح الأصل"),file.url,true);
          const photos=contents.filter(p=>p.url&&fileKind(p)==="picture");
          const index=photos.indexOf(file),mid=ar()?x+w-60:x+60;
          if(photos.length>1){
            for(const d of [-1,1]){
              const cx=mid+38*d;
              const next=(index+(ar()?-d:d)+photos.length)%photos.length;
              chip(win,cx-12,y+h-23,24,()=>change(photos[next]),c=>chevron(cx,y+h-15,d,c));
            }
            text((index+1)+" / "+photos.length,mid,y+h-11,{s:11,w:700,a:"center",dir:"ltr"});
          }
        }else button(win,bx,y+h-25,119,tr("Set wallpaper","تعيين الخلفية"),()=>{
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
    const view=win.view??=storage("mo-files-view")==="list"?"list":"grid";
    const per=view==="grid"?10:Math.floor((h-67)/21), pages=Math.max(1,Math.ceil(contents.length/per));
    const page=win.page=Math.min(win.page??0,pages-1);
    let info=null;
    if(view==="list"){
      text(tr("Name","الاسم"),ar()?x+w-30:x+30,y+40,{s:10,w:700,a:ar()?"right":"left"});
      text(tr("Kind","النوع"),ar()?x+24:x+w-24,y+40,{s:10,w:700,a:ar()?"left":"right"});
      box(x,y+44,w,1);
    }
    contents.slice(page*per,page*per+per).forEach((entry,i)=>{
      const action=openEntry(entry,change);
      if(view==="grid"){
        const cw=Math.floor(w/5),rh=Math.floor((h-50)/2),col=i%5,row=Math.floor(i/5);
        const cx=ar()?x+w-(col+1)*cw:x+col*cw,cy=y+29+row*rh;
        const hit=actionHit({x:cx+2,y:cy,w:cw-4,h:rh-1},action);
        const hot=active()===win&&(inside(pointer,hit)&&!menu||win.keyboardIndex===win.hits.length);
        if(hot)info=entry;
        const ix=cx+Math.floor((cw-32)/2);
        if(hot)outline(ix-10,cy+3,52,52,red);
        fileIcon(entry,ix,cy+11,paper);
        const name=fileLabel(entry),room=cw-6;
        const size=measure(name,10,700)>room?9:10;
        let lines=wrap(name,room,size,700);
        if(lines.length>2)lines=[lines[0],lines.slice(1).join(" ")];
        lines.slice(0,2).forEach((s,j)=>{
          const ext=s.match(/\.[a-z0-9]+$/i)?.[0]??"";
          const shown=ext&&measure(s,size,700)>room?
            clip(s.slice(0,-ext.length),room-measure(ext,size,700),size)+ext:clip(s,room,size);
          const lw=Math.min(cw-2,Math.ceil(measure(shown,size,700))+8);
          if(hot)box(cx+Math.floor((cw-lw)/2),cy+57+j*12,lw,13);
          center(displayName(shown),cx+cw/2,cy+67+j*12,size,hot?paper:ink);
        });
        win.hits.push(hit);
      }else{
        const ry=y+45+i*21;
        const hit=actionHit({x:x+1,y:ry,w:w-2,h:21},action);
        const hot=active()===win&&(inside(pointer,hit)&&!menu||win.keyboardIndex===win.hits.length);
        if(hot){info=entry;box(x,ry,w,21)}
        const fg=hot?paper:ink,kind=fileKind(entry);
        const photo=kind==="picture"&&picture(entry);
        if(photo?.width)drawSquare(entry,photo,ar()?x+w-24:x+8,ry+2,16);
        else mark(kind==="audio"?"audio":kind==="picture"?"picture":"document",ar()?x+w-24:x+10,ry+4,1,fg);
        const type=fileType(entry),tw=Math.ceil(measure(type,10,600));
        const room=w-70-tw;
        write(displayName(clip(fileLabel(entry),room,11)),ar()?x+30+tw+10:x+30,ry+15,room,11,700,fg);
        text(type,ar()?x+24:x+w-24,ry+15,{s:10,a:ar()?"left":"right",c:fg});
        const tip=ar()?x+8:x+w-10,d=ar()?1:-1;
        if(hit.url)arrow(ar()?x+7:x+w-15,ry+7,red);
        else{line(tip,ry+10,tip+4*d,ry+6,fg);line(tip,ry+10,tip+4*d,ry+14,fg)}
        for(let k=7;k<w-6;k+=2)box(x+k,ry+20,1,1);
        win.hits.push(hit);
      }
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
      videoSurface={source:poster?win.poster:video,stamp:poster?0:stamp,x,y,width,height};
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
    win.hits.push({x:start,y:controls,w:span,h:21,fn:p=>{
      if(p===true)return toggle();
      if(!duration)return;
      win.preview=false;
      video.currentTime=duration*clamp((p.x-start)/span,0,1);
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
      button(win,margin,y+h-29,74,messages.work,()=>{close(win);open("work")});
      const dest=entry.target==="repo"?"GitHub":entry.target==="store"?tr("Chrome Store","متجر كروم"):tr("Open app","افتح التطبيق");
      button(win,x+w/2-61,y+h-29,122,dest,entry.url,true);
      arrow(x+w/2+46,y+h-22,red);
      button(win,x+w-86,y+h-29,74,tr("Next →","التالي ←"),()=>{
        close(win);open("p:"+((index+1)%projects.length));
      });
    } else if(id.startsWith("n:")) {
      const [title,date,copy]=notes[+id.slice(2)][lang];
      write(title,margin,y+23,wide,14,700);write(date,margin,y+40,wide,11);
      paragraph(copy,margin,y+63,wide);
      button(win,margin,y+h-29,78,messages.notes,()=>{close(win);open("notes")});
    } else if(id==="about"||id==="pc") {
      const about=id==="about";
      icon("about",ar()?x+w-43:margin,y+12);
      write(about?tr("Omar Alhami","عمر"):messages.pcTitle,x+53,y+30,w-106,14,700);
      paragraph(about?messages.aboutTxt:messages.pcTxt,margin,y+56,wide);
      if(about)button(win,margin,y+h-30,98,messages.contact,()=>open("contact"),true);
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
      field("message",y+80,h-132,tr("Write a message…","اكتب رسالة…"));
      write(tr("Email and message via FormSubmit","البريد والرسالة عبر FormSubmit"),margin,y+h-37,wide,10);
      write(mail.feedback,ar()?margin+85:margin,y+h-14,wide-85,10,600);
      button(win,ar()?margin:x+w-91,y+h-29,79,mail.busy?"…":tr("Send","إرسال"),()=>mail.submit(),true);
    } else if(id==="contact") {
      button(win,margin,y+8,wide,tr("Write to Omar","اكتب لعمر"),()=>open("mail"),true);
      center(tr("I’ll reply, I promise.","أوعدك أرد عليك."),x+w/2,y+45);
      text(contact.email,margin,y+69,{s:12,w:700,dir:"ltr"});
      const status=win.feedback&&time-win.feedback.time<2000?win.feedback.title:messages.copy;
      button(win,x+w-92,y+55,80,status,async()=>{
        try {
          await navigator.clipboard.writeText(contact.email);
          win.feedback={time:performance.now(),title:messages.copied};sound.copy();
          if(state.L==="en" && active()===win)say("copied");
        }catch{
          win.feedback={time:performance.now(),title:tr("Unavailable","غير متاح")};sound.error();
        }
      });
      write(messages.elsewhere,margin,y+96,wide,11,700);
      box(x,y+101,w,1);
      contact.profiles.forEach(({name,handle,id,url},i)=>{
        listRow(win,x,y+102+i*31,w,name,handle,i,url,id);
      });
    } else if(id==="trash") {
      icon("trash",margin,y+17);
      write(messages.trashTxt,x+51,y+33,w-60,12);
      button(win,x+w-62,y+h-28,50,tr("OK","حسنًا"),()=>{close(win);say("trash")});
    } else if(id==="scratch") {
      drawEditor(win,x,y,w,h-28);
      box(x,y+h-28,w,1);
      write(tr("Characters","الأحرف")+"  "+editor().value.length,margin,y+h-10,w-120,10);
      button(win,x+w-89,y+h-24,83,tr("Save .txt","حفظ .txt"),()=>{
        const a=document.createElement("a");
        a.href=URL.createObjectURL(new Blob([editor().value],{type:"text/plain;charset=utf-8"}));
        a.download="notepad.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      });
    }
  }


  function drawWindow(win,time) {
    const {x,y,w,h}=win, front=active()===win;
    panel(x,y,w,h,2);
    miniIcon(win.id,x+4,y+3);
    if(front)for(let j=4;j<19;j+=3)box(x+23,y+j,w-81,1);
    box(x,y+20,w,1);
    const title=label(win.id), width=Math.ceil(measure(title,11,700))+12;
    const mid=x+(w-35)/2;
    box(Math.floor(mid-width/2),y+1,width,19,paper);
    center(title,mid,y+14);
    win.chrome=[
      {x:x+w-19,y,w:19,h:20,fn:()=>close(win)},
      {x:x+w-57,y,w:19,h:20,fn:()=>hide(win)},
      {x:x+w-38,y,w:19,h:20,fn:()=>maximize(win)}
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
    slot=0;
    desktop();
    for(const win of top().reverse())if(!win.hidden)drawWindow(win,time);
    layout.length=slot;
    if(!windows.some(win=>win.file?.url&&!win.file.waveform))fullPhoto=null;
    taskbar();toolbar();
  }
  function down(p) {
    pendingLink=null;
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
    if(drag)sound.drop();
    drag=null;
    if(released&&inside(pointer,hit))visit(hit.url);
  }
  function key(event) {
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
    get videoSurface(){return videoSurface},
    photoLayer,get photoVersion(){return photoVersion},get menu(){return menu}};
}
