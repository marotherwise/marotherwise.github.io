// Mouse-local coordinates, in decimetres. Positive Z points toward the cable.
// Each cross-section specifies its lengthwise position, half-width and crown.
const sections = [
  [-.63,.003,.075],[-.61,.116,.155],[-.55,.227,.255],[-.44,.295,.337],
  [-.29,.322,.393],[-.15,.319,.402],[0,.306,.385],[.15,.301,.35],
  [.30,.308,.314],[.44,.313,.268],[.53,.301,.235],[.59,.257,.212],
  [.614,.194,.19],[.625,.08,.163],[.63,.002,.135],
];
const hingeZ = .042;
const hingeY = .375;
const wheelZ = .354;
const wheelY = .261;
const wheelRadius = .13;
const travel = .059;

function profile(z, column) {
  let i = 0;
  while (i < sections.length - 2 && sections[i+1][0] < z) i++;
  const a = sections[Math.max(0,i-1)], b = sections[i];
  const c = sections[i+1], d = sections[Math.min(i+2,sections.length-1)];
  const length = c[0] - b[0], t = (z-b[0])/length;
  const startSlope = (c[column]-a[column]) * length / (c[0]-a[0]);
  const endSlope = (d[column]-b[column]) * length / (d[0]-b[0]);
  return b[column] + t*(1-t)*((1-t)*startSlope-t*endSlope) +
    t*t*(3-2*t)*(c[column]-b[column]);
}

function surface(x,z) {
  const edge = Math.min(1,Math.abs(x)/profile(z,1));
  return profile(z,2) - .045*edge*edge - .052*edge**10;
}

function slot(z) {
  const end = Math.max(0, Math.abs(z-wheelZ)-.105);
  return .009 + .055*Math.sqrt(Math.max(0,1-(end/.065)**2));
}

export function buildMouse(root, three) {
  const {Mesh, Group, Geometry, Attribute, Material, Cylinder, RoundedBox, Instances, Matrix} = three;
  const ivory = new Material({color:0xeceae3,roughness:.57});
  const charcoal = new Material({color:0x18191b,roughness:.76});
  const rubber = new Material({color:0x595954,roughness:.95});
  const sidewall = new Material({color:0xc7c5bf,roughness:.63});
  const targets = [];
  function part(parent,geo,material) {
    const mesh = new Mesh(geo,material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.kind = "mouse";
    parent.add(mesh);
    targets.push(mesh);
    return mesh;
  }
  function strip(parent, material, start, end, columns, point) {
    const positions = [], indices = [];
    const steps = Math.ceil((end-start)*100);
    for (let row=0; row<=steps; row++) {
      const z = start + (end-start)*row/steps;
      for (let col=0; col<=columns; col++) {
        positions.push(...point(z,col/columns));
        if (row && col) {
          const i = row*(columns+1)+col;
          indices.push(i-columns-2,i-1,i,i-columns-2,i,i-columns-1);
        }
      }
    }
    const geometry = new Geometry();
    geometry.setAttribute("position",new Attribute(new Float32Array(positions),3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return part(parent,geometry,material);
  }
  // Continuous lower housing, rubber base and dark reveal under the switches.
  for (const side of [-1,1]) {
    strip(root,sidewall,-.63,.63,12,(z,t)=>{
      const u = side===1 ? 1-t : t;
      const width = profile(z,1);
      const x = side * width * (.94 + .058*Math.sin(u*Math.PI*.78));
      return [x,.029 + u*(Math.max(.05,surface(width,z) - .036*Math.max(0,z-hingeZ)/.58)-.029),z];
    });
    strip(root,charcoal,-.63,.63,2,(z,t)=>{
      const u = side===1 ? 1-t : t;
      return [side*profile(z,1)*(.91+.04*u),.005+.029*u,z];
    });
  }
  strip(root,charcoal,-.625,.628,28,(z,t)=>{
    const x=(t*2-1)*profile(z,1)*.99;
    return [x,Math.max(.035,surface(x,z)-.085),z];
  });
  strip(root,ivory,-.63,hingeZ-.006,40,(z,t)=>{
    const x=(t*2-1)*profile(z,1);
    return [x,Math.max(.05,surface(x,z)),z];
  });
  // A small pad-printed eye follows the crown, including the rear slope.
  const stamp=new Material({color:0x534f47,roughness:.68});
  const rows=["001111100","011111110","111000111","111010111","111000111","011111110","001111100"];
  const pixels=[], triangles=[];
  rows.forEach((line,row)=>{
    for(let col=0;col<line.length;col++) {
      if(line[col]!=="1")continue;
      const i=pixels.length/3;
      for(const [dx,dz] of [[0,0],[0,1],[1,1],[1,0]]) {
        const x=(col+dx-4.5)*.018, z=-.296+(row+dz-3.5)*.018;
        pixels.push(x,surface(x,z)+.001,z);
      }
      triangles.push(i,i+1,i+2,i,i+2,i+3);
    }
  });
  const mark=new Geometry();
  mark.setAttribute("position",new Attribute(new Float32Array(pixels),3));
  mark.setIndex(triangles);
  mark.computeVertexNormals();
  part(root,mark,stamp);
  const buttons = [1,-1].map(side=>{
    const button = new Group();
    root.add(button);
    button.position.set(0,hingeY,hingeZ);
    const start=hingeZ+.006, end=.626;
    strip(button,ivory,start,end,22,(z,t)=>{
      const u = side===1 ? t : 1-t;
      const x=side*(slot(z)+(profile(z,1)-slot(z))*u);
      return [x,surface(x,z)-hingeY,z-hingeZ];
    });
    for(const inner of [true,false]){
      strip(button,sidewall,start,end,1,(z,t)=>{
        const x=side*(inner?slot(z):profile(z,1));
        const depth=(inner===(side===1)?1-t:t)*.035;
        return [x,surface(x,z)-hingeY-depth,z-hingeZ];
      });
    }
    return button;
  });
  const wheel=new Group();
  root.add(wheel);
  wheel.position.set(0,wheelY,wheelZ);
  const tire=part(wheel,new Cylinder(.123,.123,.087,40),charcoal);
  tire.rotation.z=Math.PI/2;
  const tread=new Instances(new RoundedBox(.084,.013,.016,1,.003),rubber,24);
  for(let n=0;n<24;n++){
    const angle=n*Math.PI/12;
    const transform=new Matrix().makeRotationX(angle);
    transform.setPosition(0,.123*Math.cos(angle),.123*Math.sin(angle));
    tread.setMatrixAt(n,transform);
  }
  wheel.add(tread);
  const marker=part(wheel,new RoundedBox(.068,.007,.017,1,.002),new Material({color:0xd7311c}));
  marker.position.y=.131;
  for(const z of [.015,.165]){
    const button=part(root,new RoundedBox(.038,.059,.134,3,.016),charcoal);
    button.position.set(.303,.208,z);
  }
  const lead=part(root,new Cylinder(.025,.044,.117,16),rubber);
  lead.rotation.x=Math.PI/2;
  lead.position.set(0,.089,.661);
  return {targets,buttons,wheel};
}

export function createMouseMotion(model, audio) {
  const switches = model.buttons.map(()=>({down:false, pulse:0, depth:0}));
  let pending = 0, rollTime = 0, wheelGrip = 0, phase = 0;
  const pads = [[0,0,0],[0,0,0],[-profile(.238,1),.158,.238],[-profile(-.025,1),.115,-.025],[profile(-.056,1),.14,-.056]];
  return {
    pads,
    switches,
    get rolling(){return wheelGrip},
    button(index,down) {
      const state=switches[index];
      if (state.down===down) return;
      if (down) state.pulse=.09;
      state.down=down;
      audio?.()?.button(index,down);
    },
    scroll(delta) {
      if (!delta) return;
      if (pending*delta>0) pending=0;
      pending=Math.max(-4,Math.min(4,pending-delta*Math.PI/820));
      rollTime=.28;
    },
    reset(){
      for (const state of switches) {
        state.down=false;
        state.pulse=0;
      }
      rollTime=pending=0;
    },
    get busy(){return switches.some(button=>button.down || button.pulse>0) || rollTime>0 || Math.abs(pending)>.01},
    update(dt,atMouse){
      const indexFree=!switches[0].down && switches[0].pulse<=0;
      const rolling=atMouse && indexFree && (rollTime>0 || Math.abs(pending)>.01);
      if (rolling) rollTime=Math.max(0,rollTime-dt);
      wheelGrip+=((rolling?1:0)-wheelGrip)*-Math.expm1(-35*dt);
      if (wheelGrip<.001) wheelGrip=0;
      const turn=wheelGrip>.88 ? pending * -Math.expm1(-16*dt) : 0;
      pending-=turn;
      const wheel=model.wheel.rotation;
      const detent=Math.PI/12;
      const before=Math.round(wheel.x/detent);
      wheel.x+=turn;
      const steps=Math.round(wheel.x/detent)-before;
      if(steps)audio?.()?.roll(steps);
      phase+=turn*3;
      for (let i=0;i<2;i++) {
        const state=switches[i];
        const engaged=atMouse && (i===1 || wheelGrip<.1);
        const down=engaged && (state.down || state.pulse>0);
        if(engaged) state.pulse=Math.max(0,state.pulse-dt);
        state.depth+=((down?1:0)-state.depth)*-Math.expm1(-54*dt);
        const angle=travel*state.depth;
        model.buttons[i].rotation.x=angle;
        const x = i === 0 ? .162 : -.185 - .038 * wheelGrip;
        const z = i === 0 ? .386 : .49 - .15 * wheelGrip;
        const y=surface(x,z)-hingeY;
        const pad=pads[i];
        pad[0]=x;
        pad[1]=hingeY+y*Math.cos(angle)-(z-hingeZ)*Math.sin(angle)+.004;
        pad[2]=hingeZ+y*Math.sin(angle)+(z-hingeZ)*Math.cos(angle);
        if(i===0 && wheelGrip){
          const stroke=.26*Math.sin(phase);
          pad[0]*=1-wheelGrip;
          pad[1]+=(wheelY+wheelRadius*Math.cos(stroke)+.004-pad[1])*wheelGrip + .34*wheelGrip*(1-wheelGrip);
          pad[2]+=(wheelZ+wheelRadius*Math.sin(stroke)-pad[2])*wheelGrip;
        }
      }
    },
  };
}
