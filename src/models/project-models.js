// The project windows live on the 400 × 300 CRT canvas. Rasterize their
// small models directly into its pixel grid, without another WebGL context.
// Blocks are [center x,y,z, width,height,depth, finish, optional yaw in degrees].
const finishes = {ink:.058,slate:.32,metal:.74,paper:1,red:-1};
const bayer = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const canvas=document.createElement("canvas");
const ctx=canvas.getContext("2d");
let models=[], buffer, depths, shades;

function assemble({blocks, arrays=[], stamp}) {
  const parts=blocks.slice();
  for(const {count,step,parts:group} of arrays) {
    for(let i=0;i<count;i++)for(const block of group) {
      const copy=block.slice();
      for(let a=0;a<3;a++) copy[a]+=step[a]*i;
      parts.push(copy);
    }
  }
  // Run-length merge adjacent pixels of raised lettering.
  if(stamp) {
    const {grid,size,z,color,depth=.32}=stamp;
    grid.forEach((row,j)=>{
      for(const run of row.matchAll(/1+/g)) {
        const width=run[0].length;
        parts.push([(run.index+(width-row.length)/2)*size,((grid.length-1)/2-j)*size,
          z,width*size,size,depth,color]);
      }
    });
  }
  return parts.map(([x,y,z,w,h,d,material,yaw=0])=>{
    const a=yaw*Math.PI/180;
    return {x,y,z,w,h,d,shade:finishes[material],cos:Math.cos(a),sin:Math.sin(a)};
  });
}

fetch(new URL("./objects.json?v=1216w",import.meta.url)).then(response=>response.json())
  .then(data=>{models=data.map(assemble)})
  .catch(()=>{ /* The desktop supplies an icon when model data is unavailable. */ });

// Orthographic parallelogram. Inverse-map each pixel to the two edge vectors
// and depth test it so tiny overlapping details stay intact at oblique angles.
function face(size,x,y,z,a,b,tint) {
  const det=a.x*b.y-a.y*b.x;
  if(Math.abs(det)<.001)return;
  const w=(Math.abs(a.x)+Math.abs(b.x))*.5,h=(Math.abs(a.y)+Math.abs(b.y))*.5;
  const x0=Math.max(0,Math.ceil(x-w)),x1=Math.min(size-1,Math.floor(x+w));
  const y0=Math.max(0,Math.ceil(y-h)),y1=Math.min(size-1,Math.floor(y+h));
  for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++) {
    const u=((px-x)*b.y-(py-y)*b.x)/det;
    const v=((py-y)*a.x-(px-x)*a.y)/det;
    if(Math.abs(u)>.50001||Math.abs(v)>.50001)continue;
    const i=py*size+px, depth=z+u*a.z+v*b.z;
    if(depth>depths[i]) {depths[i]=depth;shades[i]=tint}
  }
}

export function drawProject(target,index,cx,cy,radius,yaw,pitch) {
  const model=models[index];
  if(!model)return false;
  const size=Math.max(8,Math.round(radius*2)),scale=size/36,mid=size*.5;
  if(!buffer||canvas.width!==size) {
    canvas.width=canvas.height=size;
    buffer=ctx.createImageData(size,size);
    depths=new Float32Array(size*size);
    shades=new Float32Array(size*size);
  }
  const pixels=buffer.data;
  pixels.fill(0);
  depths.fill(-Infinity);
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  for(const part of model) {
    const {x,y,z,w,h,d,shade,cos,sin}=part;
    const depth=z*c-x*s;
    const ox=mid+scale*(x*c+z*s),oy=mid-scale*(y*cp-depth*sp),oz=scale*(y*sp+depth*cp);
    const ca=c*cos-s*sin,sa=s*cos+c*sin;
    const axes=[
      {x:ca*w*scale,y:-sa*sp*w*scale,z:-sa*cp*w*scale},
      {x:0,y:-cp*h*scale,z:sp*h*scale},
      {x:sa*d*scale,y:ca*sp*d*scale,z:ca*cp*d*scale}
    ];
    for(let j=0;j<3;j++){
      const n=axes[j], dir=Math.sign(n.z);
      const light=dir*(-.42*n.x-.58*n.y+.69*n.z)/Math.hypot(n.x,n.y,n.z);
      const tint=shade*(.36+.65*Math.max(0,light));
      face(size,ox+dir*n.x/2,oy+dir*n.y/2,oz+dir*n.z/2,axes[(j+1)%3],axes[(j+2)%3],tint);
    }
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++) {
    const k=j*size+i;
    if(depths[k]===-Infinity)continue;
    const edge=depths[k]-Math.min(depths[k-1],depths[k+1],depths[k-size],depths[k+size])>2.8;
    const red=shades[k]<0;
    const lit=!edge&&shades[k]*16>bayer[(j&3)*4+(i&3)]+.5;
    pixels[k*4]=red?214:lit?226:16;
    pixels[k*4+1]=red?52:lit?232:18;
    pixels[k*4+2]=red?34:lit?222:16;
    pixels[k*4+3]=255;
  }
  ctx.putImageData(buffer,0,0);
  target.drawImage(canvas,Math.round(cx-mid),Math.round(cy-mid));
  return true;
}
