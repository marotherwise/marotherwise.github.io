import { threshold } from "./print.js";

const dither=(x,y,v)=>threshold[(x&3)+4*(y&3)]<v;

export function landscape(style, ink="#000", paper="#fff", red="#f00") {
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
