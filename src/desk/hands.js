import {typingRig,moveTyping} from "./input.js";
import {handMesh} from "./hand-mesh.js";

const pi=Math.PI, deg=pi/180;
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const skinTone=(light,warm=1)=>[.525*light,.255*light*warm,.142*light*warm];
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

// Joint ranges, measured from a straight finger in the plane of the palm.
// The thumb is limited relative to its baked pose instead: its axes are
// twisted against the palm and a flat reference means little there.
const limits={
  finger:{mcp:[-18*deg,88*deg],spread:[-20*deg,20*deg],pip:[3*deg,104*deg],dip:[-6*deg,78*deg]},
  thumb:{root:[-55*deg,55*deg],spread:[-50*deg,50*deg],mcp:[-40*deg,50*deg]},
};
const range=(x,[low,high])=>Math.min(high,Math.max(low,x));

// One pass of Loop subdivision over the baked skin, run once at load. The
// silhouette and shading lose their facets while the anatomy stays put. New
// edge vertices take the averaged bone weights of the edge they split.
function subdivide({count,positions,bones,weights,nail,faces}) {
  const edges=new Map(), ring=Array.from({length:count},()=>new Set());
  const key=(a,b)=>a<b?a*65536+b:b*65536+a;
  for(let t=0;t<faces.length;t+=3)for(let k=0;k<3;k++) {
    const a=faces[t+k],b=faces[t+(k+1)%3],c=faces[t+(k+2)%3];
    let e=edges.get(key(a,b));
    if(!e)edges.set(key(a,b),e={a,b,far:[],index:0});
    e.far.push(c);
    ring[a].add(b);ring[b].add(a);
  }
  const total=count+edges.size;
  const P=new Float32Array(total*3), B=new Uint8Array(total*4), W=new Float32Array(total*4);
  const N=new Float32Array(total);
  const edge=new Set();
  for(const e of edges.values())if(e.far.length===1){edge.add(e.a);edge.add(e.b)}
  for(let i=0;i<count;i++) {
    const near=[...ring[i]];
    let self,weight,around=near;
    if(edge.has(i)) {
      around=near.filter(j=>edge.has(j)&&edges.get(key(i,j)).far.length===1);
      self=.75;weight=.125;
    } else {
      const n=near.length, beta=n>3?3/(8*n):3/16;
      self=1-n*beta;weight=beta;
    }
    for(let c=0;c<3;c++) {
      let sum=positions[3*i+c]*self;
      for(const j of around)sum+=positions[3*j+c]*weight;
      P[3*i+c]=sum;
    }
    B.set(bones.subarray(4*i,4*i+4),4*i);
    W.set(weights.subarray(4*i,4*i+4),4*i);
    N[i]=nail[i];
  }
  let next=count;
  for(const e of edges.values()) {
    const i=e.index=next++, {a,b,far}=e;
    for(let c=0;c<3;c++)P[3*i+c]=far.length===2?
      .375*(positions[3*a+c]+positions[3*b+c])+.125*(positions[3*far[0]+c]+positions[3*far[1]+c]):
      .5*(positions[3*a+c]+positions[3*b+c]);
    const mix=new Map();
    for(const j of [a,b])for(let k=0;k<4;k++) {
      const w=weights[4*j+k];
      if(w)mix.set(bones[4*j+k],(mix.get(bones[4*j+k])||0)+w/2);
    }
    const top=[...mix].sort((x,y)=>y[1]-x[1]).slice(0,4), sum=top.reduce((s,x)=>s+x[1],0);
    top.forEach(([bone,w],k)=>{B[4*i+k]=bone;W[4*i+k]=w/sum});
    N[i]=(nail[a]+nail[b])/2;
  }
  const F=[];
  for(let t=0;t<faces.length;t+=3) {
    const [a,b,c]=[faces[t],faces[t+1],faces[t+2]];
    const ab=edges.get(key(a,b)).index, bc=edges.get(key(b,c)).index, ca=edges.get(key(c,a)).index;
    F.push(a,ab,ca, b,bc,ab, c,ca,bc, ab,bc,ca);
  }
  return {count:total,positions:P,bones:B,weights:W,nail:N,faces:F};
}
const smoothHand=subdivide(handMesh);

// The baked hand is one skin. Every frame each digit is solved so its pad
// meets the key, mouse button or mug handle, then the skin follows the bones.
export function createHands(parent,caps,cuffMaterial,{
  Geometry,Attribute,Mesh,Material,Vector,Quaternion
}) {
  const v=(x=0,y=0,z=0)=>new Vector(x,y,z);
  const X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1);
  const skin=new Material({vertexColors:true,roughness : 0.68});
  const cloth=new Material({vertexColors:true,roughness : 0.94});
  const orient=(y,z,x)=>new Quaternion().setFromAxisAngle(Y,y)
    .multiply(new Quaternion().setFromAxisAngle(Z,z))
    .multiply(new Quaternion().setFromAxisAngle(X,x));
  const handleAxis=orient(-Math.atan(.30),0,0);
  const sideways=orient(0,pi*.5,0);

  function surface(parent,material) {
    const geo=new Geometry(), mesh=new Mesh(geo,material);
    parent.add(mesh);
    mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=true;
    const indices=[],colors=[],uv=[];
    let count=0,position;
    function grid(rows,cols,paint,closed=true) {
      const start=count;
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++) {
        const a=count++, b=i===cols-1?a+1-cols:a+1;
        if(j<rows-1&&(i<cols-1||closed))indices.push(a,b,a+cols,b,b+cols,a+cols);
        if(paint)colors.push(...paint(j,i,pi*2*i/cols));
        else uv.push(i/(cols-1),j/(rows-1));
      }
      return start;
    }
    function finish() {
      position=new Attribute(new Float32Array(count*3),3);
      geo.setAttribute("position",position);
      if(colors.length)geo.setAttribute("color",new Attribute(new Float32Array(colors),3));
      if(uv.length)geo.setAttribute("uv",new Attribute(new Float32Array(uv),2));
      geo.setIndex(indices);
    }
    function set(i,c,a,x,b,y) {
      position.setXYZ(i,c.x+a.x*x+b.x*y,c.y+a.y*x+b.y*y,c.z+a.z*x+b.z*y);
    }
    function commit() {
      position.needsUpdate=true;
      geo.computeVertexNormals();
    }
    return {mesh,grid,finish,set,commit};
  }

  // Row-major 3x3 rotation of a quaternion, written at offset o.
  function rotationMatrix(q,out,o) {
    const {x,y,z,w}=q;
    out[o]=1-2*(y*y+z*z);out[o+1]=2*(x*y-z*w);out[o+2]=2*(x*z+y*w);
    out[o+3]=2*(x*y+z*w);out[o+4]=1-2*(x*x+z*z);out[o+5]=2*(y*z-x*w);
    out[o+6]=2*(x*z-y*w);out[o+7]=2*(y*z+x*w);out[o+8]=1-2*(x*x+y*y);
  }

  function hand(side) {
    const rig=typingRig(side,caps), sign=rig.sign;
    const mesh={...smoothHand,joints:handMesh.joints}, count=mesh.count;
    // Mirror the left hand for the right one and keep the faces outward.
    const rest=Float32Array.from(mesh.positions,(x,i)=>i%3?x:x*sign);
    const faces=Array.from(mesh.faces);
    if(sign<0)for(let t=0;t<faces.length;t+=3)[faces[t+1],faces[t+2]]=[faces[t+2],faces[t+1]];
    const geo=new Geometry(), body=new Mesh(geo,skin);
    parent.add(body);
    body.frustumCulled=false;
    body.castShadow=body.receiveShadow=true;
    const position=new Attribute(new Float32Array(count*3),3);
    geo.setAttribute("position",position);
    geo.setIndex(faces);
    const restPoint=i=>v(rest[3*i],rest[3*i+1],rest[3*i+2]);

    // Each digit: four joints from the knuckle (or thumb base) to the tip,
    // the axis it curls about and the axis it spreads about.
    const digits=mesh.joints.map((points,f)=>{
      const thumb=f===4;
      const joint=points.map(([x,y,z])=>v(x*sign,y,z));
      const bone=[0,1,2].map(s=>joint[s+1].clone().sub(joint[s]));
      const flex=v().crossVectors(bone[0],bone[1]).normalize();
      const spread=thumb?v().crossVectors(flex,bone[0]).normalize():Y.clone();
      const bend=(a,b)=>Math.atan2(v().crossVectors(a,b).dot(flex),a.dot(b));
      const restAngle=[Math.atan2(-bone[0].y,Math.hypot(bone[0].x,bone[0].z)),0,
        bend(bone[0],bone[1]),bend(bone[1],bone[2])];
      const distal=[];
      for(let i=0;i<count;i++)if(mesh.bones[4*i]===3*f+3&&mesh.weights[4*i]>.5)distal.push(i);
      // The back of the digit faces its nail. The pad lies opposite, a
      // little past the middle of the last bone.
      const nailSide=v(),offset=v(),axis=bone[2].clone().normalize();
      for(const i of distal) {
        offset.copy(restPoint(i)).sub(joint[2]);
        offset.addScaledVector(axis,-offset.dot(axis));
        nailSide.addScaledVector(offset,mesh.nail[i]);
      }
      nailSide.addScaledVector(axis,-nailSide.dot(axis)).normalize();
      const center=bone[2].clone().multiplyScalar(.58);
      let radius=0;
      for(const i of distal) {
        offset.copy(restPoint(i)).sub(joint[2]).sub(center);
        radius=Math.max(radius,-offset.dot(nailSide));
      }
      return {f,thumb,joint,bone,flex,spread,restAngle,distal,nailSide,center,radius,
        angles:[0,0,0],turn:[new Quaternion(),new Quaternion(),new Quaternion()],
        at:[joint[0].clone(),joint[1].clone(),joint[2].clone(),joint[3].clone()]};
    });

    // Skin colour, painted once on the rest pose: a faint blotchy variation,
    // redder knuckles, darker creases, pinker pads and nail beds.
    {
      const colors=new Float32Array(count*3);
      const seed=side==="L"?0:500, offset=v(), p=v();
      // Blotches come from the rest position, so neighbouring vertices agree
      // and the subdivided skin never shows its triangles.
      const mottle=p=>1+.025*Math.sin(p.x*31+seed)*Math.sin(p.z*23+1.7)
        +.02*Math.sin(p.y*47+p.z*19+seed*.3)*Math.sin(p.x*53-2.1)+.012*Math.sin((p.x+p.y+p.z)*97+seed);
      for(let i=0;i<count;i++) {
        p.copy(restPoint(i));
        const b=mesh.bones[4*i];
        let back,red=0,crease=0,pad=0,nail=0,edge=0;
        if(b===0) {
          back=smooth((p.y+.03)/.1);
          for(const d of digits.slice(0,4)) {
            const near=Math.exp(-(p.distanceToSquared(d.joint[0]))/.007);
            red+=back*near;
            crease+=(1-back)*Math.exp(-(((p.z-d.joint[0].z+.06)/.035)**2))*.6;
          }
        } else {
          const d=digits[(b-1)/3|0], s=(b-1)%3;
          const axis=d.bone[s].clone().normalize();
          offset.copy(p).sub(d.joint[s]);
          const t=offset.dot(axis)/d.bone[s].length();
          offset.addScaledVector(axis,-offset.dot(axis)).normalize();
          const dorsal=d.thumb?d.nailSide:v().crossVectors(axis,d.flex).normalize();
          const facing=offset.dot(dorsal);
          back=smooth(facing*.8+.5);
          // Joints sit at either end of each bone.
          const joint=Math.exp(-((t/.16)**2))+Math.exp(-(((t-1)/.16)**2))*(s<2?1:0);
          red=back*joint;
          crease=(1-back)*joint;
          if(s===2) {
            pad=(1-back)*smooth((t-.35)/.4);
            // The baked nail mask covers the whole back of the last bone; the
            // plate itself starts at the cuticle, about halfway out.
            nail=mesh.nail[i]*smooth((t-.4)/.1);
            edge=nail*smooth((t-.93)/.07);
          }
        }
        const fade=smooth((-p.z-.86)/.22);
        let light=(.87+.12*back)*(1-.08*red)*(1-.14*crease)*(1+.03*pad)*(1-.24*fade)*mottle(p);
        let color=skinTone(light,(1-.09*red)*(1-.07*pad));
        color=blend(color,[.73,.428,.293],nail*.85);
        color=blend(color,[.83,.64,.47],edge);
        colors.set(color,3*i);
      }
      geo.setAttribute("color",new Attribute(colors,3));
    }

    const arm=surface(body,cloth), band=surface(body,cuffMaterial);
    const armRows=23,around=48;
    arm.grid(armRows,around,(j,i,a)=>{
      const l=.88+.12*Math.cos(a*9+j*.51);
      return [.061*l,.073*l,.068*l];
    });
    band.grid(10,around+1,null,false);
    arm.finish();band.finish();

    // Bend one digit. Angles are the knuckle curl, the sideways spread and
    // the middle joint curl; the last joint follows the middle one. Returns
    // the centre of the pad sphere in palm space.
    const swing=new Quaternion();
    function pose(d,a,follow,bias) {
      const [mcp,spread,pip]=a;
      const last=d.thumb?follow*pip+bias:
        range(follow*(d.restAngle[2]+pip)+bias,limits.finger.dip)-d.restAngle[3];
      d.turn[0].setFromAxisAngle(d.spread,spread).multiply(swing.setFromAxisAngle(d.flex,mcp));
      d.turn[1].copy(d.turn[0]).multiply(swing.setFromAxisAngle(d.flex,pip));
      d.turn[2].copy(d.turn[1]).multiply(swing.setFromAxisAngle(d.flex,last));
      for(let s=0;s<3;s++)d.at[s+1].copy(d.bone[s]).applyQuaternion(d.turn[s]).add(d.at[s]);
      return padCenter.copy(d.center).applyQuaternion(d.turn[2]).add(d.at[2]);
    }
    const padCenter=v(), error=v(), probe=v();
    function bound(d,a) {
      if(d.thumb) {
        a[0]=range(a[0],limits.thumb.root);
        a[1]=range(a[1],limits.thumb.spread);
        a[2]=range(a[2],limits.thumb.mcp);
      } else {
        const r=d.restAngle, l=limits.finger;
        a[0]=range(a[0]+r[0],l.mcp)-r[0];
        a[1]=range(a[1],l.spread);
        a[2]=range(a[2]+r[2],l.pip)-r[2];
      }
    }
    // Damped Gauss–Newton on the three angles. Starting from last frame's
    // answer keeps the solution steady, so a finger never flips its bend.
    // An optional guide pulls one joint toward a point, more softly than
    // the pad is held to its contact.
    const columns=[v(),v(),v()], bends=[v(),v(),v()], stray=v(), knuckle=v();
    function aim(d,target,follow,bias,guide) {
      const a=d.angles, h=.0015, w=guide?guide.weight:0;
      for(let step=0;step<12;step++) {
        error.copy(pose(d,a,follow,bias)).sub(target);
        if(!w&&error.lengthSq()<1e-9)break;
        const base=padCenter.clone();
        if(w) {
          knuckle.copy(d.at[guide.joint]);
          stray.copy(knuckle).sub(guide.point);
        }
        for(let j=0;j<3;j++) {
          a[j]+=h;
          columns[j].copy(pose(d,a,follow,bias)).sub(base).multiplyScalar(1/h);
          if(w)bends[j].copy(d.at[guide.joint]).sub(knuckle).multiplyScalar(1/h);
          a[j]-=h;
        }
        const A=[[0,0,0],[0,0,0],[0,0,0]], b=[0,0,0];
        for(let r=0;r<3;r++) {
          for(let c=0;c<3;c++)A[r][c]=columns[r].dot(columns[c])+(w?w*bends[r].dot(bends[c]):0);
          A[r][r]+=.0016;
          b[r]=-columns[r].dot(error)-(w?w*bends[r].dot(stray):0);
        }
        // A weak preference for unspread fingers settles the sideways angle.
        A[1][1]+=.004;
        b[1]-=.004*a[1];
        const det=A[0][0]*(A[1][1]*A[2][2]-A[1][2]*A[2][1])-A[0][1]*(A[1][0]*A[2][2]-A[1][2]*A[2][0])
          +A[0][2]*(A[1][0]*A[2][1]-A[1][1]*A[2][0]);
        if(Math.abs(det)<1e-14)break;
        const solve=k=>{
          const M=A.map((row,r)=>row.map((x,c)=>c===k?b[r]:x));
          return (M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])
            +M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]))/det;
        };
        const delta=[solve(0),solve(1),solve(2)];
        const size=Math.hypot(...delta), cap=size>.35?.35/size:1;
        for(let j=0;j<3;j++)a[j]+=delta[j]*cap;
        bound(d,a);
        if(size<1e-5)break;
      }
      pose(d,a,follow,bias);
    }
    // Lowest point of the last bone along a direction, in palm space.
    function support(d,normal) {
      let low=Infinity;
      for(const i of d.distal) {
        probe.set(rest[3*i],rest[3*i+1],rest[3*i+2]).sub(d.joint[2])
          .applyQuaternion(d.turn[2]).add(d.at[2]);
        low=Math.min(low,probe.dot(normal));
      }
      return low;
    }

    // Linear blend skinning with the palm transform folded into each bone.
    const frames=new Float32Array(16*12), local=new Float32Array(9), palmTurn=new Float32Array(9);
    const duals=new Float64Array(16*8);
    function deform(rotation,center) {
      rotationMatrix(rotation,palmTurn,0);
      const P=palmTurn, origin=[center.x,center.y,center.z];
      for(let b=0;b<16;b++) {
        const o=12*b;
        let tx=0,ty=0,tz=0;
        if(b===0) {
          local.set([1,0,0,0,1,0,0,0,1]);
        } else {
          const d=digits[(b-1)/3|0], s=(b-1)%3, j=d.joint[s], at=d.at[s];
          rotationMatrix(d.turn[s],local,0);
          tx=at.x-(local[0]*j.x+local[1]*j.y+local[2]*j.z);
          ty=at.y-(local[3]*j.x+local[4]*j.y+local[5]*j.z);
          tz=at.z-(local[6]*j.x+local[7]*j.y+local[8]*j.z);
        }
        for(let r=0;r<3;r++) {
          for(let c=0;c<3;c++)frames[o+4*r+c]=P[3*r]*local[c]+P[3*r+1]*local[3+c]+P[3*r+2]*local[6+c];
          frames[o+4*r+3]=P[3*r]*tx+P[3*r+1]*ty+P[3*r+2]*tz+origin[r];
        }
      }
      // Each bone frame as a unit dual quaternion: rotation, then half the
      // translation carried by it.
      for(let b=0;b<16;b++) {
        const o=12*b, q=8*b, m=frames;
        const trace=m[o]+m[o+5]+m[o+10];
        let w,x,y,z;
        if(trace>0) {
          const s=.5/Math.sqrt(trace+1);
          w=.25/s;x=(m[o+9]-m[o+6])*s;y=(m[o+2]-m[o+8])*s;z=(m[o+4]-m[o+1])*s;
        } else if(m[o]>m[o+5]&&m[o]>m[o+10]) {
          const s=2*Math.sqrt(1+m[o]-m[o+5]-m[o+10]);
          w=(m[o+9]-m[o+6])/s;x=.25*s;y=(m[o+1]+m[o+4])/s;z=(m[o+2]+m[o+8])/s;
        } else if(m[o+5]>m[o+10]) {
          const s=2*Math.sqrt(1+m[o+5]-m[o]-m[o+10]);
          w=(m[o+2]-m[o+8])/s;x=(m[o+1]+m[o+4])/s;y=.25*s;z=(m[o+6]+m[o+9])/s;
        } else {
          const s=2*Math.sqrt(1+m[o+10]-m[o]-m[o+5]);
          w=(m[o+4]-m[o+1])/s;x=(m[o+2]+m[o+8])/s;y=(m[o+6]+m[o+9])/s;z=.25*s;
        }
        const tx=m[o+3],ty=m[o+7],tz=m[o+11];
        duals[q]=w;duals[q+1]=x;duals[q+2]=y;duals[q+3]=z;
        duals[q+4]=-.5*(tx*x+ty*y+tz*z);
        duals[q+5]=.5*(tx*w+ty*z-tz*y);
        duals[q+6]=.5*(-tx*z+ty*w+tz*x);
        duals[q+7]=.5*(tx*y-ty*x+tz*w);
      }
      // Blending the dual quaternions instead of the matrices keeps a
      // knuckle round and full as it bends, where a linear blend would pinch
      // the skin into a crease.
      const out=position.array, bones=mesh.bones, weights=mesh.weights, Q=duals;
      for(let i=0;i<count;i++) {
        const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2], lead=8*bones[4*i];
        if(weights[4*i]>.999) {
          const o=12*bones[4*i];
          out[3*i]=frames[o]*x+frames[o+1]*y+frames[o+2]*z+frames[o+3];
          out[3*i+1]=frames[o+4]*x+frames[o+5]*y+frames[o+6]*z+frames[o+7];
          out[3*i+2]=frames[o+8]*x+frames[o+9]*y+frames[o+10]*z+frames[o+11];
          continue;
        }
        let rw=0,rx=0,ry=0,rz=0,dw=0,dx=0,dy=0,dz=0;
        for(let k=0;k<4;k++) {
          let w=weights[4*i+k];
          if(!w)continue;
          const q=8*bones[4*i+k];
          if(Q[q]*Q[lead]+Q[q+1]*Q[lead+1]+Q[q+2]*Q[lead+2]+Q[q+3]*Q[lead+3]<0)w=-w;
          rw+=w*Q[q];rx+=w*Q[q+1];ry+=w*Q[q+2];rz+=w*Q[q+3];
          dw+=w*Q[q+4];dx+=w*Q[q+5];dy+=w*Q[q+6];dz+=w*Q[q+7];
        }
        const n=1/Math.hypot(rw,rx,ry,rz);
        rw*=n;rx*=n;ry*=n;rz*=n;dw*=n;dx*=n;dy*=n;dz*=n;
        // Rotate the rest point, then add the translation 2·d·r*.
        const cx=ry*z-rz*y+rw*x, cy=rz*x-rx*z+rw*y, cz=rx*y-ry*x+rw*z;
        out[3*i]=x+2*(ry*cz-rz*cy)+2*(rw*dx-dw*rx+ry*dz-rz*dy);
        out[3*i+1]=y+2*(rz*cx-rx*cz)+2*(rw*dy-dw*ry+rz*dx-rx*dz);
        out[3*i+2]=z+2*(rx*cy-ry*cx)+2*(rw*dz-dw*rz+rx*dy-ry*dx);
      }
      position.needsUpdate=true;
      geo.computeVertexNormals();
    }

    // The cloth leaves the wrist along the forearm stub of the skin, bends
    // over the desk edge toward an elbow and continues down beyond the near
    // field of both the wide and the portrait camera.
    // Desk top and front edge: the sleeve may not sink through them.
    // The floor sits .2 above the point the sleeve may reach, the top
    // less the depth the resting arm already lies at; soft() gives that
    // .2 back once a lift is under way.
    const deskFloor=2.48, deskEdge=2.2;
    // Depth below the floor with a quadratic start .4 wide: the sleeve
    // sweeps down at about 6 units/s, and a narrower start bent it at
    // 6^2/width, 450 units/s^2 at .08.
    const soft=d=>d<.4?d*d/.8:d-.2;
    // Behind the front edge the floor falls away steeply, a rounded corner
    // the sleeve drapes over. The rounding is .6 wide: sleeve points cross
    // it at about 4 units/s, and a .1 corner bent them at 480 units/s^2.
    const floorAt=z=>{
      const u=deskEdge-z;
      return deskFloor-3*(u<=0?0:u<.6?u*u/1.2:u-.3);
    };
    function forearm(wrist,back,across) {
      const elbow=v(sign*2.27+wrist.x*.32,2.94+.29*(wrist.y-3),1.18);
      const pull=wrist.clone().addScaledVector(back,.8).lerp(elbow,.14);
      const shoulder=v(sign*1.97,-3.9,-1.85);
      const axis=v(),width=v(),height=v(),c=v(),d=v();
      function point(t) {
        const u=1-t;
        c.copy(wrist).multiplyScalar(u*u*u).addScaledVector(pull,3*t*u*u)
          .addScaledVector(elbow,3*t*t*u).addScaledVector(shoulder,t*t*t);
        axis.subVectors(wrist,pull).multiplyScalar(u*u)
          .addScaledVector(d.subVectors(pull,elbow),2*t*u)
          .addScaledVector(d.subVectors(elbow,shoulder),t*t).normalize();
        width.copy(across).lerp(X,smooth(t*2.7));
        width.addScaledVector(axis,-width.dot(axis)).normalize();
        height.crossVectors(axis,width).normalize();
      }
      const sleeve=t=>.285+.155*smooth((t-.095)*4.2)+.062*Math.sin(t*4.2);
      // On a far reach the shoulder pulls the middle of the curve down
      // through the desk. Lift any row that sinks below the top, so the
      // sleeve drapes over the front edge.
      const sink=[];
      for(let j=0;j<armRows;j++) {
        const t=1-.906*j/(armRows-1);
        point(t);
        const r=sleeve(t)+.03;
        // A soft onset and a 6-norm in place of max keep the depth free of
        // kinks; a hard max popped the sleeve at 485 units/s^2.
        let deepest=0;
        for(let i=0;i<around;i++) {
          const a=2*pi*i/around, x=r*Math.cos(a), y=r*.884*Math.sin(a);
          const z=c.z+width.z*x+height.z*y;
          const under=floorAt(z)-(c.y+width.y*x+height.y*y);
          if(under>0)deepest+=soft(under)**6;
        }
        sink.push([t,deepest**(1/6)]);
      }
      // Each row rises by its own depth, which soft() keeps smooth along the
      // sleeve. Spreading the deepest row over its neighbours made the lift
      // hop from row to row as the sag travelled down the arm.
      const lift=t=>{
        for(let j=1;j<sink.length;j++) {
          const [k,d]=sink[j], [h,e]=sink[j-1];
          if(t>=k)return e+(d-e)*(t-h)/(k-h);
        }
        return sink[sink.length-1][1];
      };
      for(let j=0;j<armRows;j++) {
        const t=1-.906*j/(armRows-1);
        point(t);
        c.y+=lift(t);
        const size=sleeve(t);
        for(let i=0;i<around;i++) {
          const a=2*pi*i/around;
          const r=size+.012*Math.cos(9*a+5*t)+.017*Math.cos(45*t+a*2);
          arm.set(j*around+i,c,width,r*Math.cos(a),height,r*.884*Math.sin(a));
        }
      }
      const ribbing=[[.15,.27],[.149,.384],[.136,.402],[.122,.404],[.085,.4],
        [.048,.385],[.016,.374],[.004,.368],[-.002,.346],[0,.198]];
      for(let j=0;j<ribbing.length;j++) {
        const [t,r]=ribbing[j];point(t);c.y+=lift(t);
        for(let i=0;i<=around;i++) {
          const a=2*pi*i/around;
          band.set(j*(around+1)+i,c,width,r*Math.cos(a),height,r*.846*Math.sin(a));
        }
      }
      arm.commit();band.commit();
    }

    const wristPoint=v(-.16*sign,-.07,-.98), stub=v(.09*sign,.04,-.25).normalize();
    // Disk coordinates use +Z toward the slot, +X toward the left edge.
    // The outer pads oppose one another across the two narrow plastic edges.
    function diskGrip(p) {
      const {anchor,button,reach,grip,push,press,yaw,tilt,roll}=p;
      const point=push+press;
      const diskTurn=new Quaternion().setFromAxisAngle(Y,yaw)
        .multiply(new Quaternion().setFromAxisAngle(X,-tilt))
        .multiply(new Quaternion().setFromAxisAngle(Z,roll));
      const world=(x,y,z)=>v(x,y,z).applyQuaternion(diskTurn).add(anchor);
      const arc=Math.sin(pi*reach);
      // An object may bring its own hold: palm [x,y,z,open lift] and one
      // [contact, outward normal] pair per finger, in the same coordinates.
      const hold=p.hold;
      const palm=hold?world(hold.palm[0],hold.palm[1]+hold.palm[3]*(1-grip),hold.palm[2])
        :world(.23,.65+.14*(1-grip),-.48);
      const pushPoint=world(0,0,-.47).lerp(button,press);
      const turn=diskTurn.clone().multiply(orient(-.04,-.12,.03));
      // An object may bring its own pressing turn, such as a hand on its side.
      const pressing=p.pressing?orient(...p.pressing):orient(-.53,-.08,.29);
      // At the latch the finger is nearly extended, where the pad solver
      // becomes ill-conditioned. Set its curl and seat the actual skin
      // against the back edge, moving the wrist with the fingertip.
      // An object may bring its own finger set, such as a fist behind a
      // pointing index for the power button.
      const angles=p.angles||[[.13,-.10,-.56],[.32,-.05,.39],[.43,-.08,.5],
        [.53,-.19,.68],[.38,.22,-.29]];
      if(point){
        const index=digits[0];
        pose(index,angles[0],.55,0);
        // The press runs along +Z unless the object names its own direction.
        const direction=(p.direction?v(...p.direction):Z.clone()).applyQuaternion(pressing.clone().invert());
        const tip=v();
        let depth=-Infinity;
        for(const i of index.distal){
          probe.fromArray(rest,3*i).sub(index.joint[2]).applyQuaternion(index.turn[2]).add(index.at[2]);
          const z=probe.dot(direction);
          if(z>depth){depth=z;tip.copy(probe)}
        }
        palm.lerp(pushPoint.sub(tip.applyQuaternion(pressing)),point);
        turn.slerp(pressing,point);
      }
      // Counter the seating transition while holding a world-space object.
      const lift=v(0,.62*arc,-.12*arc).addScaledVector(parent.position,-reach);
      const change=4*point*(1-point);
      lift.y+=.16*change;
      lift.z-=(.21+.28*press)*change;
      // Fingers leave the keys together but stagger their closure and release.
      function pad(i) {
        const close=smooth((grip-[.02,.08,.11,.2,0][i])/.8);
        const loose=1-close;
        if(hold){
          const [c,n]=hold.pads[i];
          const normal=v(...n).normalize().applyQuaternion(diskTurn);
          // Open fingers hover off the frame along their contact normal.
          return {contact:world(...c).addScaledVector(normal,.11*loose),normal};
        }
        const side=i===4?-1:i===2?1:0;
        const onDesk=1-smooth((anchor.y-2.376)/.16);
        const above=.139*onDesk;
        const x=[-.114,.183,.434-.012*onDesk,.65,-.429+.006*onDesk][i];
        const y=[.024,.026,above,.095+above,-.045+.06*onDesk][i];
        const z=[-.022,.045,-.133,-.335,-.184][i]-.10;
        const contact=world(x+side*.115*loose,y+loose*(side?.066:.12),z-.068*loose);
        const normal=v(side,side?0:1,0).applyQuaternion(diskTurn);
        return {contact,normal};
      }
      // A tap bends only the index finger after the hand is placed, so the
      // palm holds still while the fingertip snaps down.
      const tapped=p.tap?angles.map((a,f)=>f?a:a.map((x,k)=>x+p.tap*p.bend[k])):angles;
      return {palm,turn,lift,pad,angles:tapped,point};
    }

    function draw(mix,mouse,pads,rolling,cup,frame,disk,cover,idlePose,gift) {
      // Frame 0 is free input, 1–3 reaches around the mug, 3–6 holds it.
      const reach=smooth(frame/3), air=Math.sin(pi*reach);
      const transition=4*mix*(1-mix)*(1-reach);
      const {palm:offset,center:home,tilt}=rig;
      // The baked fingers leave the knuckles turned toward the little finger,
      // so the palm turns the other way to set them over the keys. It rides
      // high enough for the fingers to arch down onto the home row. On the
      // mouse the knuckles rest on the hump and the fingers run down the
      // buttons.
      const rotation=orient(.2,.2,-.34).slerp(
        orient(-sign*.3+offset[0]*.14,-sign*(.13+.058*tilt),-.062),mix);
      const center=mouse.clone().add(v(-.1,.6+rolling*.018,-.24))
        .lerp(v(home+offset[0],3.34+offset[1],4.48+offset[2]),mix);
      center.y+=.44*transition;
      if(idlePose) center.y+=.055*idlePose.stretch;
      center.z-=.162*transition;
      // The wrist never holds perfectly still while the fingers type.
      center.y+=mix*.005*Math.sin(clock*1.1+sign);
      center.x+=mix*.004*Math.sin(clock*.63+2*sign);
      const hold= cup.quaternion.clone().multiply(handleAxis);
      const cupPoint=(x,y,z)=>v(x,y,z).applyQuaternion(hold).add(cup.position);
      if(reach) {
        rotation.slerp(hold.clone().multiply(sideways),reach);
        center.lerp(cupPoint(-.899,.401,-.127),reach);
        center.x-=air*.436;
        center.y+=air*.48;
      }
      const grip=disk&&diskGrip(disk);
      // A hand that brings its own finger set (the power button) carries
      // the typing shape in palm space while it travels and blends the
      // angles over. Aiming the fingers at far pads mid-reach snapped them.
      const carry=grip&&disk.angles?{center:center.clone(),inverse:rotation.clone().invert()}:null;
      if(grip){
        rotation.slerp(grip.turn,disk.reach);
        center.lerp(grip.palm,disk.reach).add(grip.lift);
      }
      // Lift over the keycaps, then settle the index pad on the fabric.
      const touch=gift?smooth(gift.phase):0;
      const arch=.50*Math.sin(pi*touch);
      if(touch){
        center.lerp(gift.point.clone().add(v(.36,.77,-.95)),touch);
        center.y+=arch;
      }
      const forward=Z.clone().applyQuaternion(rotation);
      const inverse=rotation.clone().invert();
      // A thumb that is not pressing belongs to the hand, not to the space
      // bar: its rest point is held in palm space, so it travels and turns
      // with every reach, and it lifts and tucks a little as the hand
      // stretches away from home.
      // It is solved in palm space, so it stays put even when the palm is
      // pulled further toward a far key below.
      const stretch=Math.min(1,Math.hypot(offset[0],offset[2])/.45);
      const carried=v().fromArray(rig.fingers[4].home).sub(v(home,3.34,4.48))
        .applyQuaternion(orient(-sign*.3,-sign*.13,-.062).invert());
      carried.y+=.04*stretch;
      carried.z-=.04*stretch;
      carried.x+=sign*.025*stretch;
      const goals=[];
      for(let i=0;i<5;i++) {
        const thumb=i===4, sidePad=i>=2;
        const resting=rig.fingers[i].rest;
        const key=rig.fingers[i].current;
        const idle=resting*mix*(1-reach);
        const contact=v().fromArray(pads[i]).add(mouse).lerp(v().fromArray(key),mix);
        if(!thumb && idle>0) {
          if(idlePose) {
            contact.y+=idle*idlePose.lift[i];
            contact.x+=idle*idlePose.stretch*(i-1.5)*.032;
          }
          // Fingers that are not pressing hover in a cascade: the little
          // finger lifts and tucks the most. Each drifts on its own rhythm.
          const drift=(1+Math.sin(clock*[1.9,1.4,2.3,1.7][i]+i*2.1+sign))*.0025;
          contact.y+=idle*([.004,.008,.015,.028][i]*shape+drift);
          contact.addScaledVector(forward,-idle*[.008,.015,.026,.045][i]*shape);
        } else if(thumb && idle>0) {
          // A resting thumb hovers just off the space bar edge.
          contact.y+=idle*(.009*shape+(1+Math.sin(clock*1.2+sign*1.7))*.002);
        }
        contact.y+=transition*(.51+.036*i);
        contact.z-=transition*(.052+.033*i);
        const normal=sidePad?v(thumb?1:-1,0,0).lerp(Y,mix).normalize():Y.clone();
        // How far the last joint follows the middle one. A pressing finger
        // flattens it; a resting one, a mouse side grip and the mug curl it.
        let follow;
        if(thumb) follow=.55;
        else {
          const typing=.32+.2*rig.fingers[i].rest;
          follow=sidePad?.62+(typing-.62)*mix:.42+(typing-.42)*mix;
        }
        if(reach) {
          // Index and middle wrap through the handle. The ring and little
          // finger support it from below, opposed by the thumb on its ridge.
          const h=[.682,.467,.231,.081,.984][i];
          const touch=thumb?cupPoint(-.585,.927,.01):cupPoint(-.496,h,-.102);
          const end=thumb?cupPoint(-.585,1.02,.01):cupPoint(-.556,h,-.061);
          const ease=smooth((frame-.16)/2.84);
          contact.lerp(touch,ease);
          normal.lerp(end.sub(touch).normalize(),ease).normalize();
          contact.x-=air*(thumb ? 0.37 : 0.53);
          contact.y+=air*.54;
          follow+=((thumb?.3:.78)-follow)*ease;
        }
        // Carried fingers keep their typing targets in palm space. A target
        // left on the keys, or on far pads, is out of reach mid-trip and
        // snaps the finger. The thumb keeps its resting hold below.
        const local=carry&&contact.clone().sub(carry.center).applyQuaternion(carry.inverse);
        if(carry)normal.applyQuaternion(carry.inverse).applyQuaternion(rotation);
        else if(grip){
          const pad=grip.pad(i);
          contact.lerp(pad.contact,disk.reach).add(grip.lift);
          // Nearly opposite normals would pass through zero and flip the pad.
          const blended=normal.clone().lerp(pad.normal,disk.reach);
          normal.copy(blended.lengthSq()>.09?blended:pad.normal).normalize();
          follow+=(.62-follow)*disk.reach;
        }
        if(touch){
          const offset=[[0,0,0],[.31,.14,-.20],[.57,.15,-.32],[.77,.14,-.45],[-.17,.25,-.68]][i];
          contact.lerp(gift.point.clone().add(v(...offset)),touch);
          contact.y+=arch;
        }
        const free=1-(disk?.reach??0);
        // A finger pressing a key must get there; a hovering one may fall
        // short. On the mouse and the mug the palm already rests where it
        // belongs and must not be pulled into them.
        // On the mouse the thumb lies forward along the flank, its last
        // joint behind the pad, instead of hanging toward the mat.
        const guide=thumb&&mix<1?{world:mouse.clone().add(v(.412,.171,-.214)),
          joint:2,weight:.6*(1-mix)*(1-reach),point:v()}:null;
        goals.push({contact,local,normal:normal.applyQuaternion(inverse),follow,guide,
          carried:thumb?carried:null,hold:thumb?resting*mix*(1-reach)*free:0,
          weight:i===0&&touch?touch:(1-idle)*(thumb?.35:1)*mix*(1-reach)*free});
      }
      // Solve each pad sphere onto its contact, then let the true lowest
      // point of the skin settle exactly on it. If a touching finger still
      // falls short, the palm moves toward it and the digits solve again.
      const miss=v(), target=v();
      for(let round=0;round<3;round++) {
        miss.set(0,0,0);
        let total=0;
        for(let i=0;i<5;i++) {
          const d=digits[i], {contact,local,normal:n,follow,weight,guide,carried,hold}=goals[i];
          if(local)target.copy(local);
          else target.copy(contact).sub(center).applyQuaternion(inverse);
          if(hold)target.lerp(carried,hold);
          if(guide)guide.point.copy(guide.world).sub(center).applyQuaternion(inverse);
          const plane=target.dot(n);
          target.addScaledVector(n,d.radius);
          for(let pass=0;pass<3;pass++) {
            aim(d,target,follow,0,guide);
            const gap=support(d,n)-plane;
            if(Math.abs(gap)<.0005)break;
            target.addScaledVector(n,-gap);
          }
          // Carried fingers travel with the palm and never pull it.
          const pull=local?0:weight;
          miss.addScaledVector(target.sub(padCenter),pull);
          total+=pull;
        }
        if(!total||miss.lengthSq()<total*total*1e-4)break;
        center.add(miss.multiplyScalar(1/total).applyQuaternion(rotation));
      }
      if(grip?.point){
        const amount=grip.point*disk.reach;
        for(const d of digits){
          const a=blend(d.angles,grip.angles[d.f],amount);
          pose(d,a,goals[d.f].follow+(.55-goals[d.f].follow)*amount,0);
        }
      }
      if(cover){
        // Turn the palm inward, thumb uppermost, and cup it over the lip
        // position shared with the coffee animation. Lead with the wrist.
        const {lift,dip}=cover, arc=Math.sin(pi*lift);
        const mouth=v(.21,5.61-.062*dip,3.05+.035*dip);
        center.lerp(mouth,lift);
        center.y+=.31*arc;
        center.x+=.22*arc;
        const turn=orient(-1.31,-1.86,-.30)
          .premultiply(new Quaternion().setFromAxisAngle(Z,-.46+.035*dip));
        rotation.slerp(turn,smooth(lift));
        const curl=[[-.10,.245,-.28],[-.05,.08,-.24],[-.03,-.08,-.22],
          [.01,-.25,-.17],[.10,.13,-.20]];
        for(const d of digits){
          const amount=smooth(lift*(1.32-.055*d.f));
          const a=blend(d.angles,curl[d.f],amount);
          a[2]+=.045*dip*amount;
          pose(d,a,goals[d.f].follow+(.57-goals[d.f].follow)*amount,0);
        }
      }
      deform(rotation,center);
      const wrist=wristPoint.clone().applyQuaternion(rotation).add(center);
      const across=X.clone().applyQuaternion(rotation);
      forearm(wrist,stub.clone().applyQuaternion(rotation),across);
    }

    let travel=1, lastMix=-1, lastFrame=0, clock=side==="L"?0:7.3;
    // The two hands are not mirror copies: one rests a little more open.
    const shape=side==="L"?1:.86;
    for(const f of rig.fingers)f.rest=1;
    const previousPads=new Float64Array(15);
    const result={rig,mesh:body,transfer:1,
      update(active,dt,onMouse,mouse,motion,mug,frame,disk,cover,idlePose,gift) {
        let moving=moveTyping(rig,active,dt);
        clock+=dt;
        const ease=1-Math.exp(-dt*(active.some(Boolean)?26:9));
        // Shared tendons: the ring finger cannot stay up while the middle or
        // little finger presses, and the little finger dips with the ring.
        const follow=[active[1]?.85:1,active[0]?.8:1,
          active[1]||active[3]?.5:1,active[2]?.55:1,1];
        for(let i=0;i<5;i++) {
          const f=rig.fingers[i], goal=active[i]?0:follow[i];
          f.rest+=Math.abs(goal-f.rest)<.001?goal-f.rest:(goal-f.rest)*ease;
        }
        // Resting fingers keep a slow drift, so redraw while typing.
        if(travel>0)moving=true;
        const typing=active.some(Boolean);
        travel=clamp(travel+(onMouse?-dt/.163:dt/(typing ? 0.122 : 0.222)));
        result.transfer=smooth(travel);
        if(side==="R")motion.update(dt,travel===0&&frame===0);
        let gripChanged=false;
        if(travel<1) {
          for(let i=0;i<5;i++)for(let j=0;j<3;j++) {
            const sample=motion.pads[i][j], k=3*i+j;
            if(Math.abs(sample-previousPads[k])>.00001)gripChanged=true;
            previousPads[k]=sample;
          }
        }
        if(moving||gripChanged||lastMix!==travel||frame>0||lastFrame>0) {
          draw(result.transfer,mouse,motion.pads,motion.rolling,mug,frame,disk,cover,idlePose,gift);
        }
        lastMix=travel;
        lastFrame=frame;
      }
    };
    return result;
  }

  return {L:hand("L"),R:hand("R")};
}
