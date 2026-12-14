import { stampAvatar } from "../mark.js?v=1216w";

// All props are built in desk units (10 cm). Keep the CRT, drive and mug
// in their original local coordinates so the input rig can use the same anchors.
export function createDeskAssets({
  Mesh, Geometry, Attribute, Material, Basic, Cylinder, RoundedBox, Box, Plane,
  Instances, Matrix, Vector, Point, Lathe, Torus, Circle, Tube, Curve, Sphere,
  DoubleSide, texture
}) {
  const pi = Math.PI, tau = pi * 2;
  const v = (x,y,z) => new Vector(x,y,z);
  const finish = (color, roughness=.55, metalness=0, extra={}) =>
    new Material({color, roughness, metalness, ...extra});
  const ivory = finish(0xe4ddc8), putty = finish(0xb6ae98);
  const graphite = finish(0x373734,.46), rubber = finish(0x171917,.86);
  const steel = finish(0xb8b8ae,.31,.54), enamel = finish(0xcf180e,.32,.1);
  const black = new Basic({color:0x080a09}), vermilion = new Basic({color:0xdc281b});

  function mount(parent, geo, mat, x=0, y=0, z=0, casts=false) {
    const part = new Mesh(geo,mat);
    part.position.set(x,y,z);
    part.castShadow = casts;
    part.receiveShadow = !mat.isMeshBasicMaterial;
    parent.add(part);
    return part;
  }
  function block(parent, mat, w,h,d, x,y,z, radius=0, shadow=false) {
    const geo = radius ? new RoundedBox(w,h,d,radius>.075?3:radius>.03?2:1,radius) : new Box(w,h,d);
    return mount(parent,geo,mat,x,y,z,shadow);
  }
  function turn(parent, mat, profile, x=0,y=0,z=0, shadow=false) {
    return mount(parent, new Lathe(profile.map(([r,h])=>new Point(r,h)),64), mat, x,y,z, shadow);
  }
  function tube(parent, mat, path, radius, segments=32, shadow=false) {
    return mount(parent,new Tube(new Curve(path),segments,radius,10),mat,0,0,0,shadow);
  }
  function strut(parent, mat, a,b, r, shadow=false) {
    const length = b.distanceTo(a), center = a.clone().lerp(b,.5);
    const part = mount(parent,new Cylinder(r,r,length,20),mat,...center.toArray(),shadow);
    part.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());
    return part;
  }
  function repeat(parent, mat, geo, count, place) {
    const parts = new Instances(geo,mat,count);
    const transform = new Matrix();
    for(let i=0;i<count;i++) parts.setMatrixAt(i,place(transform.identity(),i));
    parts.receiveShadow = true;
    parent.add(parts);
    return parts;
  }
  function decal(parent, map, w,h,x,y,z) {
    return mount(parent,new Plane(w,h),new Basic({map,alphaTest:.48}),x,y,z);
  }

  // Bake rigid, untextured fittings into one draw per finish. Keep animated
  // parts and the three surfaces sampled by the opening morph independent.
  function batch(parent, independent=[]) {
    const groups=new Map();
    for(const part of parent.children) {
      if(!part.isMesh || part.isInstancedMesh || part.material.map || independent.includes(part))continue;
      const key=part.material.id+":"+part.castShadow;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(part);
    }
    for(const parts of groups.values()) {
      if(parts.length<2)continue;
      const positions=[],normals=[],indices=[];
      for(const part of parts) {
        part.updateMatrix();
        const geo=part.geometry.applyMatrix4(part.matrix);
        const offset=positions.length/3;
        for(const p of geo.attributes.position.array)positions.push(p);
        for(const n of geo.attributes.normal.array)normals.push(n);
        if(geo.index) {
          for(const i of geo.index.array)indices.push(offset+i);
        } else {
          for(let i=0;i<geo.attributes.position.count;i++)indices.push(offset+i);
        }
        parent.remove(part);
        geo.dispose();
      }
      const geo=new Geometry();
      geo.setAttribute("position",new Attribute(new Float32Array(positions),3));
      geo.setAttribute("normal",new Attribute(new Float32Array(normals),3));
      geo.setIndex(indices);
      mount(parent,geo,parts[0].material,0,0,0,parts[0].castShadow);
    }
  }

  // Each cross section is a rounded rectangle. Successive sections define
  // the step, chamfer and shadow line around the convex screen.
  function moulding(parent, mat, cx,cy, sections) {
    const pos=[], idx=[], steps=10, stride=4*(steps+1);
    for(const [w,h,r,z] of sections) {
      for(let q=0;q<4;q++) {
        const x=cx+(q===0||q===3?1:-1)*(w*.5-r), y=cy+(q<2?1:-1)*(h*.5-r);
        for(let i=0;i<=steps;i++) {
          const a=(q+i/steps)*pi*.5;
          pos.push(x+r*Math.cos(a),y+r*Math.sin(a),z);
        }
      }
    }
    for(let s=0;s<sections.length-1;s++) {
      for(let k=0;k<stride;k++) {
        const a=s*stride+k, b=s*stride+(k+1)%stride;
        idx.push(a,b,b+stride,a,b+stride,a+stride);
      }
    }
    const geo = new Geometry();
    geo.setAttribute('position',new Attribute(new Float32Array(pos),3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return mount(parent,geo,mat);
  }

  // The same little avatar is stamped on the chassis, cup, disk and mat.
  function mark(ctx,x,y,u) {
    const unit=Math.max(1,Math.floor(Math.min(9*u/30,7*u/25)));
    stampAvatar(ctx,x+Math.round((9*u-30*unit)/2),y+Math.round((7*u-25*unit)/2),unit);
  }

  function computer(pc) {
    // Split case, rubber feet, faceplate, drive bay and louvres.
    const base=block(pc,putty,4.58,.88,3.93,0,.525,-.035,.075,true);
    block(pc,graphite,4.37,.11,3.68,0,.095,0,.045);
    block(pc,ivory,4.62,.094,3.98,0,.953,-.01,.046);
    block(pc,rubber,4.55,.81,.07,0,.52,1.945,.032);
    block(pc,ivory,4.56,.775,.12,0,.52,2,.058);
    block(pc,graphite,1.8,.56,.038,1,.52,2.06,.018);
    block(pc,putty,1.747,.51,.055,1,.52,2.068,.025);
    block(pc,rubber,1.27,.124,.025,1,.58,2.096,.012);
    block(pc,black,1.21,.081,.016,1,.58,2.109);
    block(pc,graphite,.34,.067,.03,1.51,.369,2.099,.014);
    const ejectButton=block(pc,ivory,.283,.055,.042,1.513,.372,2.115,.02);
    const driveLight=block(pc,finish(0x481406,.33,0,{emissive:0xff2805,emissiveIntensity:0}),
      .085,.035,.01,.392,.375,2.099);
    repeat(pc,black,new RoundedBox(.04,.46,.018,1,.009),19,
      (m,i)=>m.makeTranslation(-1.193+i*.061,.518,2.061));
    repeat(pc,rubber,new Box(.06,.006,1.27),20,(m,i)=>
      m.makeTranslation((i<10?-1:1)*(1.47+.079*(i%10)),1.001,-1.05));
    // Mechanically separate rocker and power indicator.
    block(pc,graphite,.468,.452,.032,-1.758,.515,2.06,.016);
    block(pc,black,.389,.384,.036,-1.758,.515,2.076,.016);
    const power=block(pc,enamel,.326,.33,.11,-1.758,.519,2.12,.041);
    power.rotation.x=-.12;
    const icon=texture(96,96,c=>{
      c.lineWidth=10;c.strokeStyle='#fff';c.lineCap='round';
      c.beginPath();c.arc(48,52,29,-1.03,pi+1.03);c.stroke();
      c.beginPath();c.moveTo(48,11);c.lineTo(48,46);c.stroke();
    });
    decal(pc,icon,.205,.205,-1.758,.52,2.179).rotation.x=power.rotation.x;
    block(pc,graphite,.092,.178,.019,-1.406,.523,2.066,.008);
    const led=block(pc,finish(0x43100b,.28,0,{emissive:0xff1405,emissiveIntensity:0}),
      .056,.14,.024,-1.406,.523,2.076,.011);

    // Monitor pedestal, tapered rear electronics housing and front shell.
    block(pc,rubber,3.05,.083,2.5,0,1.038,.12,.04);
    const rear=block(pc,putty,2.99,2.55,2.53,0,2.57,-.675,.34,true);
    const caseFront=block(pc,ivory,3.74,3.11,1.65,0,2.61,.523,.172,true);
    block(pc,graphite,3.72,3.08,.056,0,2.61,.088,.027);
    repeat(pc,rubber,new Box(.046,.014,.66),30,(m,i)=>m.makeTranslation(-1.305+.09*i,4.163,.626));
    repeat(pc,graphite,new Box(.01,.036,.78),32,(m,i)=>
      m.makeTranslation((i<16?1:-1)*1.87,2.66+(i%16)*.078,.608));

    moulding(pc,ivory,0,2.6,[
      [3.62,2.995,.18,1.318],[3.59,2.96,.175,1.401],[3.54,2.91,.162,1.436],
      [3.46,2.84,.16,1.446],[3.11,2.427,.154,1.446],[3.06,2.392,.14,1.434]
    ]);
    moulding(pc,putty,0,2.6,[[3.06,2.392,.14,1.434],[2.915,2.26,.104,1.372]]);
    moulding(pc,graphite,0,2.6,[[2.915,2.26,.104,1.372],[2.87,2.212,.096,1.408],
      [2.822,2.165,.09,1.416],[2.776,2.119,.084,1.416]]);
    const glass=mount(pc,new RoundedBox(2.818,2.16,.05,3,.025),black,0,2.6,1.386);
    const wordmark=texture(768,112,c=>{
      mark(c,8,14,12);
      c.fillStyle='#191b18';c.font="750 94px 'Readex Pro Variable', sans-serif";
      c.fillText('marotherwise',139,86,620);
    });
    decal(pc,wordmark,1.18,.172,-.92,1.246,1.451);
    repeat(pc,graphite,new Box(.022,.094,.01),12,(m,i)=>m.makeTranslation(.316+i*.046,1.245,1.45));
    for(const x of [1.003,1.214]) {
      strut(pc,graphite,v(x,1.245,1.446),v(x,1.245,1.466),.084);
      strut(pc,putty,v(x,1.245,1.463),v(x,1.245,1.494),.063);
      block(pc,black,.012,.052,.006,x,1.276,1.494);
    }
    batch(pc,[base,caseFront,rear,glass,power,led,driveLight,ejectButton]);
    return {base,caseFront,rear,glass,power,led,driveLight,ejectButton};
  }

  function lamp(arm) {
    // Articulated counterbalanced arm. All fittings share the real hinge axes.
    const alloy=finish(0x858682,.4,.25);
    const foot=v(0,.4,0), elbow=v(1.12,1.88,.09), neck=v(-.54,3.37,-.39);
    const axis=v(-.52,-.65,-.55).normalize(), down=v(0,-1,0);
    const hinge = (point,r)=>{
      const at=z=>point.clone().add(v(0,0,z));
      strut(arm,rubber,at(-.195),at(.195),r);
      strut(arm,ivory,at(-.214),at(-.196),r*.8);
      strut(arm,graphite,at(-.239),at(-.212),r*.53);
      strut(arm,ivory,at(-.247),at(-.24),r*.22);
    };
    turn(arm,alloy,[[0,0],[.61,0],[.664,.038],[.665,.08],[.645,.118],[.59,.154],[.4,.2],[.23,.218],[0,.22]],0,0,0,true);
    turn(arm,steel,[[.666,.05],[.666,.072]]);
    turn(arm,rubber,[[.234,.2],[.22,.232],[.12,.255],[.121,.41]]);
    const button=strut(arm,enamel,v(-.28,.172,-.38),v(-.28,.236,-.38),.073);
    for(const [a,b] of [[foot,elbow],[elbow,neck]]) {
      const normal=v(a.y-b.y,b.x-a.x,0).normalize();
      for(const sign of [-1,1]) {
        const offset=normal.clone().multiplyScalar(.091*sign);
        const p=a.clone().add(offset), q=b.clone().add(offset);
        strut(arm,alloy,p,q,.055,true);
        strut(arm,steel,p.clone().add(v(.03,0,-.04)),q.clone().add(v(.03,0,-.04)),.012);
      }
      // Tension coil wound around a line parallel to the links.
      const from=a.clone().lerp(b,.13), to=a.clone().lerp(b,.56);
      const path=Array.from({length:109},(_,i)=>{
        const a=i*tau/9;
        return from.clone().lerp(to,i/108).addScaledVector(normal,.055*Math.cos(a))
          .add(v(0,0,.055*Math.sin(a)-.081));
      });
      tube(arm,ivory,path,.017,144);
    }
    hinge(foot,.164);hinge(elbow,.174);hinge(neck,.147);
    tube(arm,rubber,[v(-1.5,.022,3.6),v(.28,.023,2.1),v(.52,.026,.97),v(.08,.28,.14),
      v(.46,.7,.13),v(1.32,1.8,.15),v(1.11,2.19,.13),v(.16,2.78,-.21),neck],.024,68);
    const along=d=>neck.clone().addScaledVector(axis,d);
    strut(arm,steel,along(.04),along(.31),.091);
    strut(arm,graphite,along(.21),along(.54),.193);
    strut(arm,steel,along(.284),along(.316),.201);
    // Spun enamel shell with a rolled lip and a separate ceramic reflector.
    const center=along(.82);
    const tilt=part=>{
      part.position.copy(center);
      part.quaternion.setFromUnitVectors(down,axis);
      return part;
    };
    const shade=tilt(turn(arm,finish(0xb61108,.36,.06,{emissive:0x2c0602}),[[.66,-.563],[.665,-.533],[.623,-.49],[.51,-.28],
      [.429,-.058],[.381,.16],[.342,.29],[.286,.368],[.185,.396],[0,.396]]));
    const liner=finish(0xb3aa9b,.82,0,{emissive:0xf7dfb6});
    tilt(turn(arm,liner,[[0,.34],[.22,.33],[.31,.216],[.36,.08],[.43,-.19],[.609,-.522],[.635,-.564]]));
    const rim=tilt(mount(arm,new Torus(.648,.026,10,64),graphite));
    rim.rotateX(pi/2);rim.position.copy(along(1.383));
    const bulb=mount(arm,new Sphere(.231,32,20),new Basic({color:0xffeed4}),...along(1.184).toArray());
    arm.userData.head=shade;
    batch(arm,[bulb,shade]);
    arm.children.forEach(o=>o.userData.kind='lamp');
    return {bulb,liner,button,source:arm.position.clone().add(along(1.424))};
  }

  function cup(mug) {
    const porcelain=finish(0xf6f3e5,.2);
    // An inset foot, thick rolled lip and glazed inner bowl.
    turn(mug,porcelain,[[0,.035],[.285,.034],[.302,.006],[.345,.006],[.355,.028],
      [.386,.049],[.404,.09],[.41,.14],[.428,.924],[.43,.983],[.423,1.001],
      [.408,1.007],[.391,1.001],[.385,.985],[.368,.172],[.342,.125],[.29,.103],[0,.103]],0,0,0,true);
    const handle=[[.368,.836],[.475,.88],[.656,.866],[.735,.76],[.728,.578],[.68,.45],
      [.592,.33],[.467,.285],[.355,.298]].map(([x,y])=>v(-x,y,-x*.3));
    tube(mug,porcelain,handle,.067,44,true);
    for(const [y,r,t] of [[.147,.412,.023],[.188,.413,.009],[.931,.43,.014]]) {
      turn(mug,vermilion,[[r,y],[r,y+t]]);
    }
    const stamp=texture(256,192,c=>stampAvatar(c,23,8,7));
    // Wrap the stamp onto the curve instead of floating a flat decal in front.
    const logo=mount(mug,new Cylinder(.424,.417,.282,28,1,true,pi-.75,.92),
      new Basic({map:stamp,alphaTest:.45}),0,.566,0);
    logo.rotation.y=.16;
    const espresso=texture(256,256,(c,w,h)=>{
      const roast=c.createRadialGradient(130,132,27,128,128,128);
      for(const [t,color] of [[0,'#271309'],[.76,'#41210f'],[.94,'#663619'],[1,'#b6753a']])
        roast.addColorStop(t,color);
      c.fillStyle=roast;c.fillRect(0,0,w,h);
      for(let i=0;i<124;i++) {
        const a=i*2.4,r=116+Math.sin(i*21)*5-Math.sin(3*a)*4;
        c.beginPath();c.arc(128+Math.cos(a)*r,128+Math.sin(a)*r,1.9+1.55*Math.sin(i*13),0,tau);
        c.strokeStyle='#e3bc82';c.stroke();
      }
      c.strokeStyle='#f4d9ac';c.lineWidth=3;
      c.beginPath();c.arc(128,128,105,3.42,4.18);c.stroke();
    });
    const surface=mount(mug,new Circle(.384,64),finish(0xffffff,.17,0,{map:espresso}));
    const rim=mount(mug,new Plane(1,1,1,64),finish(0x8c4920,.14,0,{side:DoubleSide}));
    // The liquid moves through nearly the full height of the cup.
    surface.frustumCulled=rim.frustumCulled=false;

    batch(mug,[rim,surface]);
    mug.children.forEach(o=>o.userData.kind='mug');
    return {surface,rim};
  }

  // Folded reading glasses on a cleaning cloth. Clicking either one puts the
  // glasses on (sharp screen text). The cloth stays behind as the way back.
  function glasses(rig) {
    const cloth=new Mesh(new Box(.96,.012,.78),finish(0xc8352a,.9));
    cloth.position.y=.006;cloth.rotation.y=.12;cloth.receiveShadow=true;
    rig.add(cloth);
    const frame=new rig.constructor();
    // Lenses up, resting on the folded temples underneath.
    frame.position.y=.135;
    rig.add(frame);
    // Only the glasses fade as they reach the camera.
    const rim=graphite.clone();
    rim.transparent=true;
    const lens=finish(0xeef3ee,.08,0,{transparent:true,opacity:.22,side:DoubleSide});
    for(const x of [-.29,.29]) {
      mount(frame,new Torus(.215,.026,8,40),rim,x,0,0,true).rotation.x=pi/2;
      mount(frame,new Circle(.2,32),lens,x,.002,0).rotation.x=-pi/2;
      block(frame,rim,.06,.05,.07,x*1.72,0,.03,.01);
    }
    tube(frame,rim,[v(-.08,0,.02),v(0,.035,.07),v(.08,0,.02)],.02,12);
    // Each temple turns on its hinge: open it runs along -Y (behind the
    // lenses, toward the wearer), folded it lies across the back of the
    // lenses. The two fold at different depths so they stack.
    const temples=[-1,1].map((side,i)=>{
      const hinge=new rig.constructor();
      hinge.position.set(side*.5,-.03-.032*i,.03);
      frame.add(hinge);
      block(hinge,rim,.03,.95,.026,0,-.475,0,.012,true);
      const hook=block(hinge,rim,.03,.16,.026,0,-1,-.055,.012);
      hook.rotation.x=.9;
      hinge.userData.fold=-side*pi/2;
      // Start folded on the cloth; open they would point down into the desk.
      hinge.rotation.z=hinge.userData.fold;
      return hinge;
    });
    batch(frame);
    const parts=[cloth,...frame.children.filter(o=>o.isMesh)];
    parts.forEach(o=>o.userData.kind='glasses');
    function opacity(amount) {
      rim.opacity=amount;
      lens.opacity=.22*amount;
    }
    return {frame,cloth,parts,temples,opacity};
  }

  function disk(floppy, print) {
    const plastic=finish(0x555956,.47);
    block(floppy,plastic,.9,.04,.94,0,0,0,.018,true);
    block(floppy,graphite,.78,.01,.568,0,.02,.162,.004);
    // Brushed steel shutter with a black media window and raised guide rail.
    block(floppy,steel,.543,.018,.3,.039,.024,-.315,.008);
    block(floppy,rubber,.095,.004,.231,.195,.035,-.316);
    block(floppy,putty,.032,.006,.255,-.166,.034,-.316);
    block(floppy,rubber,.103,.006,.04,-.347,.022,.399);
    block(floppy,putty,.056,.008,.044,-.36,.023,.397);
    block(floppy,black,.067,.006,.064,.37,.021,.397);
    for(const x of [-.383,.383]) {
      strut(floppy,putty,v(x,.019,-.392),v(x,.024,-.392),.018);
    }
    const paper=texture(384,280,(c,w,h)=>{
      c.fillStyle='#fff';c.fillRect(0,0,w,h);
      c.fillStyle='#e1180c';c.fillRect(0,0,w,27);
      c.fillStyle='#111';c.fillRect(0,159,w,4);
        c.font="800 81px 'Readex Pro Variable',sans-serif";c.fillText('MY FILES',12,126,356);
      c.font="600 34px 'Readex Pro Variable',sans-serif";
        c.fillText('marotherwise',14,205);c.fillText('A:   120 MB',14,251);
      mark(c,300,185,8);
    },{pixel:1});
    const label=mount(floppy,new Plane(.694,.513),print(paper),0,.027,.166);
    label.rotation.x=-pi/2;
    batch(floppy);
    floppy.children.forEach(o=>o.userData.kind='floppy');
    return label.material;
  }

  // Draw the grain once in tabletop coordinates. The long fibres bend
  // around the knots. Only fixed props contribute to this occlusion pass.
  function timber(c,w,h) {
    c.fillStyle='#b4845d';c.fillRect(0,0,w,h);
    let seed=731;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let k=0;k<1150;k++) {
      const y=random()*h,start=-w*.35+random()*w*1.28;
      const length=w*(.12+random()*.6);
      c.strokeStyle=random()>.37?'rgba(60,23,10,.22)':'rgba(255,243,199,.24)';
      c.lineWidth=.4+random()**3*2;
      c.beginPath();
      for(let x=start;x<start+length;x+=9) {
        const warp=(px,py)=> (y-py)*1.1*Math.exp(-(((x-px)/124)**2+((y-py)/30)**2));
        const rise=5*Math.sin(x*.009+y*.017)+3*Math.cos(x*.02+y*.049)
          +warp(1230,676)+warp(351,440)+warp(647,836)+warp(1619,800);
        c.lineTo(x,y+rise);
      }
      c.stroke();
    }
    for(let i=1;i<8;i++) {
      const y=Math.round(h*i/8);
      c.fillStyle='rgba(38,20,10,.44)';c.fillRect(0,y,w,1.8);
      c.fillStyle='rgba(255,240,210,.34)';c.fillRect(0,y+2,w,1);
    }
    const vignette=c.createRadialGradient(w*.53,h*.6,120,w*.53,h*.6,w*.5);
    vignette.addColorStop(0,'#160d0500');vignette.addColorStop(1,'#160d05af');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    c.save();c.scale(w/18,h/10);c.translate(9,-2.2);
    function shade(x,z,width,depth,alpha,radius=0) {
      c.fillStyle='rgba(14,9,6,'+alpha+')';
      c.beginPath();c.roundRect(x-width/2,z-depth/2,width,depth,radius);c.fill();
    }
    function contact(x,z,width,depth,round=0) {
      for(let i=12;i>=0;i--) {
        const d=i*.062;
        shade(x,z,width+d,depth+d,.012+.194*Math.exp(-i*.4),round+d*.5);
      }
    }
    contact(.3,9.6,4.51,3.94,.1);
    contact(.5,4.88,4.63,1.58,.09);
    contact(-3.3,4.9,2.1,1.95,.04);
    contact(-3.45,6.4,1.065,1.065,.53);
    contact(4.47,8.3,1.29,1.29,.64);
    contact(-4.11,9.56,1.92,1.55,.14);
    c.restore();
  }

  function studioLight(c,w,h) {
    // Low raking bands of light break up the silhouette behind the lamp.
    c.fillStyle='#141616';c.fillRect(0,0,w,h);
    c.save();c.translate(w*.5,h*.69);c.transform(1,-.235,.32,1,0,0);
    for(let j=-6;j<3;j++) {
      const band=c.createLinearGradient(-360,0,350,0);
      band.addColorStop(0,'#10141300');band.addColorStop(.19,'#a0a292');
      band.addColorStop(.49,'#696f67');band.addColorStop(.78,'#4a5351');band.addColorStop(1,'#292f3100');
      c.fillStyle=band;c.fillRect(-390,j*29,775,18);
    }
    c.restore();
    const fade=c.createRadialGradient(w*.45,h*.7,70,w*.45,h*.7,394);
    fade.addColorStop(0,'#13141270');fade.addColorStop(1,'#131412ff');
    c.fillStyle=fade;c.fillRect(0,0,w,h);
  }

  function portrait(frame, print) {
    // A slim bevel around a landscape print, with a folding easel at the back.
    block(frame,rubber,1.84,1.46,.11,0,0,0,.04,true);
    block(frame,ivory,1.79,1.41,.052,0,0,.054,.023);
    for(const side of [-1,1]){
      block(frame,graphite,.05,1.37,.04,side*.85,0,.086,.009,true);
      block(frame,graphite,1.65,.05,.04,0,side*.66,.086,.009,true);
    }
    block(frame,graphite,.4,.94,.055,0,-.21,-.29,.018,true).rotation.x=.51;
    batch(frame);
    const photo=mount(frame,new Plane(1.65,1.27),print,0,0,.083);
    for(const part of frame.children)part.userData.kind="portrait";
    return photo;
  }

  function desk(scene, mat) {
    const top=finish(0xffffff,.58,0,{map:texture(2048,1152,timber)});
    block(scene,top,18,.4,10,0,2.15,7.2);
    block(scene,graphite,17.96,.08,.056,0,2.038,2.199,.027);
    const wall=mount(scene,new Plane(60,30),new Basic({map:texture(2048,1024,studioLight)}),0,10,13.5);
    wall.rotation.y=pi;

    // Cable comes out of the keyboard's rear edge. The spiral and the
    // connector share an axis, leaving the floppy's path to the drive clear.
    const cord=[v(1.9,2.549,5.68),v(1.9,2.518,5.92),v(1.78,2.461,6.16),v(1.58,2.455,6.24)];
    for(let i=0;i<=144;i++) {
      const a=i*pi/6;
      cord.push(v(1.486-i*.005,2.46+.076*Math.sin(a),6.31-.076*Math.cos(a)));
    }
    cord.push(v(.6,2.424,6.29),v(.481,2.4,6.58),v(.62,2.395,7.04),v(.93,2.395,7.74));
    tube(scene,graphite,cord,.028,248,true);
    strut(scene,steel,v(1.9,2.55,5.69),v(1.9,2.524,5.856),.064);
    strut(scene,rubber,v(1.9,2.532,5.796),v(1.9,2.51,5.903),.05);

    // Woven pad with two rows of binding and a corner insignia.
    const fabric=texture(512,512,(c,w,h)=>{
      c.fillStyle='#434444';c.fillRect(0,0,w,h);
      c.strokeStyle='#ccc8b8';c.lineWidth=2;
      for(const edge of [6,12]) {
        c.setLineDash([6,4]);c.beginPath();c.roundRect(edge,edge,w-2*edge,h-2*edge,8);c.stroke();
      }
      mark(c,29,442,6);
    });
    mat.material=finish(0xffffff,.89,0,{map:fabric});
    // Shallow saucer stays on the desk throughout the sip animation.
    turn(scene,rubber,[[.37,.003],[.525,.003],[.545,.015],[.529,.03],[.454,.03],[.412,.004],[.37,.003]],
      -3.45,2.35,6.4);
    turn(scene,putty,[[.519,.029],[.49,.031]],-3.45,2.35,6.4);
    return wall.material;
  }


  function bookshelf(scene) {
    // Two cloth-bound books beneath a small fluted ceramic planter.
    const x=-4.11, z=9.56;
    const spines=[
      [2.455,2.08,1.6,.035,enamel,'FORM  /  01'],
      [2.673,1.93,1.49,-.072,graphite,'THE SHAPE OF TYPE']
    ];
    for(const [height,width,depth,yaw,cloth,title] of spines) {
      const bind=(part,offset)=>{
        part.rotation.y=yaw;
        part.position.set(x+Math.sin(yaw)*offset,part.position.y,z+Math.cos(yaw)*offset);
      };
      for(const side of [-1,1]) bind(block(scene,cloth,width,.033,depth,0,height+side*.09,0,.015),0);
      bind(block(scene,ivory,width-.079,.152,depth-.06,0,height,0,.018),0);
      bind(block(scene,cloth,width,.21,.113,0,height,0,.05,true),-.5*depth+.034);
      const foil=texture(640,60,(c,w,h)=>{
        c.fillStyle='#fffbed';c.font="700 40px 'Readex Pro Variable', sans-serif";
        c.textAlign='center';c.fillText(title,w/2,46);
        for(const px of [16,29,605,618])c.fillRect(px,0,6,h);
      });
      const label=decal(scene,foil,width-.06,.147,0,height,0);
      bind(label,-depth*.5-.024);label.rotateY(pi);
    }
    const base=2.78;
    turn(scene,ivory,[[0,0],[.449,0],[.486,.044],[.556,.716],[.574,.79],
      [.574,.846],[.559,.87],[.495,.867],[.478,.842],[.48,.74]],x,base,z,true);
    turn(scene,graphite,[[.491,.795],[0,.795]],x,base,z);
    repeat(scene,putty,new Cylinder(.017,.014,.672,8),44,(m,i)=>{
      const a=i*tau/44;
      return m.makeRotationY(a).multiply(new Matrix().makeRotationX(.094))
        .setPosition(x+.518*Math.sin(a),base+.386,z+.518*Math.cos(a));
    });
    const leafMap=texture(256,256,(c,w,h)=>{
      c.fillStyle='#587053';c.fillRect(0,0,w,h);
      c.fillStyle='#a1b388';c.fillRect(w/2,0,w/2,h);
      c.strokeStyle='#dbe1c1';c.lineWidth=4;
      c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.stroke();
      c.lineWidth=1.7;
      for(let i=1;i<8;i++)for(const s of [-1,1]){
        c.beginPath();c.moveTo(w/2,i*32);
        c.quadraticCurveTo(128+68*s,i*32-14,128+128*s,i*32-70);c.stroke();
      }
    });
    const points=[],uv=[],indices=[];
    const stem=finish(0xa2ac80,.68);
    const leaves=[
      // Azimuth, rise, reach, width, droop and axial twist.
      [-.32,1.46,.98,.235,.38,.42],[1.29,.93,1.12,.31,.67,-.45],
      [2.63,1.42,1.22,.347,.84,-.68],[3.6,1.54,.942,.26,.47,.74],
      [4.36,1.55,.799,.26,.32,-.57],[5.67,.848,1.176,.31,.91,-.42],
      [.58,1.31,1.27,.25,.46,-.28],[2.38,2.23,.946,.276,.14,.33],
      [3.19,.774,1.32,.277,.94,-.33],[4.12,.862,1.04,.28,1.065,.48],
      [5.23,1.12,1.09,.27,.86,-.24],[1.21,1.91,.92,.278,.27,.61]
    ];
    for(const [a,height,reach,width,drop,twist] of leaves) {
      const origin=v(x,base+.78,z), radial=v(Math.cos(a),0,Math.sin(a)), across=v(-radial.z,0,radial.x);
      const root=origin.clone().addScaledVector(radial,reach*.311);
      root.y+=height*.482;
      tube(scene,stem,[origin,origin.clone().lerp(root,.52).addScaledVector(radial,-.083),root],.019,10);
      const start=points.length/3;
      for(let k=0;k<=16;k++) {
        const t=k/16, w=width*Math.pow(Math.sin(t*pi),.72)*(1.31-t*.72);
        const center=root.clone().addScaledVector(radial,reach*.74*t);
        center.y+=height*.54*Math.sin(t*1.67)-drop*t**3;
        for(let j=-2;j<=2;j++) {
          const q=j*.5, p=center.clone().addScaledVector(across,w*q);
          p.y+=w*(twist*q-.47*Math.abs(q)+q*q*.18);
          points.push(...p.toArray());uv.push((q+1)/2,t);
          if(k>0&&j>-2) {
            const i=start+k*5+j+2;
            indices.push(i-6,i-5,i,i-6,i,i-1);
          }
        }
      }
    }
    const leavesGeo=new Geometry();
    leavesGeo.setAttribute('position',new Attribute(new Float32Array(points),3));
    leavesGeo.setAttribute('uv',new Attribute(new Float32Array(uv),2));
    leavesGeo.setIndex(indices);leavesGeo.computeVertexNormals();
    mount(scene,leavesGeo,finish(0xffffff,.43,0,{map:leafMap,side:DoubleSide}),0,0,0,true);
    batch(scene);
  }


  // Knit cuffs share the same ribbing on both arms.
  const knit=texture(512,128,(c,w,h)=>{
    c.fillStyle='#444845';c.fillRect(0,0,w,h);
    c.fillStyle='#e3dfce';c.fillRect(0,35,w,7);c.fillRect(0,51,w,3);
    for(let i=0;i<w;i+=8) {
      c.fillStyle='#14161980';c.fillRect(i,0,3,h);
      c.fillStyle='#e4ddc82b';c.fillRect(i+3,0,2,h);
    }
  });
  const cuffMaterial=finish(0xffffff,.96,0,{map:knit});
  // Two translucent ribbons use a different phase and taper as the steam cools.
  function steam(scene) {
    const haze=texture(128,256,(c,w,h)=>{
      const fade=c.createLinearGradient(0,0,w,0);
      fade.addColorStop(0,'#ffffed00');fade.addColorStop(.34,'#ffffedd0');
      fade.addColorStop(.51,'#ffffedff');fade.addColorStop(1,'#ffffed00');
      c.fillStyle=fade;
      for(let j=0;j<h;j++) {
        c.globalAlpha=Math.sin(pi*j/h)**1.48;
        c.fillRect(0,j,w,1);
      }
      c.globalAlpha=1;
    });
    const bands=[-1,1].map(side=>{
      const part=mount(scene,new Plane(1,1,1,28),
        new Basic({map:haze,transparent:true,depthWrite:false,side:DoubleSide}));
      part.frustumCulled=false;
      return {side,part};
    });
    return (origin,time,amount)=>{
      for(const {part,side} of bands) {
        part.visible=amount>.02;
        if(!part.visible) continue;
        part.position.copy(origin);
        part.material.opacity=amount*(.16+side*.04);
        const pos=part.geometry.attributes.position;
        for(let i=0;i<29;i++) {
          const f=1-i/28;
          const wave=f*7.7-time*.00168+side*1.59;
          const center=side*.099+Math.sin(wave)*(.046+f*.084)+f*f*.121;
          const width=(.013+.075*f)*(1.28+.39*Math.cos(wave*1.59));
          const y=f*(1.174+side*.13)-.077, z=.08*Math.cos(wave);
          pos.setXYZ(i*2,center-width,y,z);pos.setXYZ(i*2+1,center+width,y,z);
        }
        pos.needsUpdate=true;
      }
    };
  }

  function keyCase(board,white) {
    block(board,graphite,4.698,.024,1.621,0,.098,0,.011);
    block(board,white,4.714,.089,1.627,0,.07,0,.043);
    block(board,white,4.704,.108,1.628,0,.181,0,.043);
    // The left edge faces positive X. Fold the tape down from the slot
    // and compensate for the keyboard tilt where the loop rests on the desk.
    const strapZ=.54;
    block(board,rubber,.14,.095,.36,2.36,.145,strapZ,.022);
    const tape=texture(640,160,(ctx,w,h)=>{
      ctx.fillStyle="#ffcc12";
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle="rgba(0,0,0,.15)";
      for(let x=0;x<w;x+=5)ctx.fillRect(x,0,2,h);
      ctx.fillStyle="#101210";
      ctx.font="900 112px Arial, sans-serif";
      ctx.textAlign="center";
      ctx.fillText("TAKE CONTROL",286,120,524);
      ctx.lineWidth=5;
      ctx.strokeRect(561,15,52,130);
      ctx.beginPath();
      ctx.moveTo(561,15);ctx.lineTo(613,145);
      ctx.moveTo(561,145);ctx.lineTo(613,15);
      ctx.stroke();
    });
    const strip=new Plane(1,1,32,1);
    const {position,uv}=strip.attributes;
    for(let i=0;i<position.count;i++){
      const t=1-uv.getX(i),z=strapZ-.20*t+(uv.getY(i)-.5)*.32;
      const y=.035-.05*z+.13*(1-t)**4+.042*Math.sin(pi*t);
      position.setXYZ(i,1.22*t,y,z);
    }
    strip.computeVertexNormals();
    const strap=mount(board,strip,new Basic({map:tape}),2.395,0,0,true);
    strap.userData.kind="strap";
    mount(board,strip,rubber,2.395,-.013,0);
    for(const x of [-2.269,2.269]) {
      repeat(board,graphite,new Box(.038,.012,.014),12,
        (m,i)=>m.makeTranslation(x,.234,-.61+i*.051));
    }
    block(board,graphite,.056,.012,.21,-2.27,.235,.421,.005);
    block(board,vermilion,.029,.012,.072,-2.27,.241,.472,.005);
    return strap;
  }

  return {computer, lamp, cup, disk, glasses, desk, portrait, bookshelf, cuffMaterial, steam, keyCase};
}
