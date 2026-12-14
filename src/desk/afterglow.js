import {Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget} from "../vendor/three.js";

// Sample 64 directions around the film. Each new row pushes the previous
// colors outward, so a cut or a bright kick travels across the actual room.
// Both passes stay on the GPU and reuse the CRT's decoded video texture.
const capture = `
  uniform sampler2D film, history;
  uniform float reset, response;
  void main(){
    vec2 uv = gl_FragCoord.xy / vec2(64.,32.);
    if (reset < .5 && gl_FragCoord.y > 1.) {
      gl_FragColor = texture2D(history, uv - vec2(0.,1./32.));
      return;
    }
    float angle = (uv.x-.5) * 6.2831853;
    vec2 ray = vec2(cos(angle),sin(angle));
    ray /= max(abs(ray.x),abs(ray.y));
    vec3 sum = vec3(0.);
    float weights = 0.;
    for (int i=0; i<10; ++i) {
      for (int j=-3; j<=3; ++j) {
        vec2 pos = vec2(.5) + ray * (.047*float(i)+.034) + vec2(-ray.y,ray.x)*(.032*float(j));
        vec3 c = textureLod(film,clamp(pos,.02,.98),0.).rgb;
        float chroma = max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);
        float w = (.45 + chroma*chroma*5.) * (1.+float(i)*.18);
        sum += c*w;
        weights += w;
      }
    }
    vec3 color = sum/weights;
    vec3 old = texture2D(history,vec2(uv.x,.015625)).rgb;
    gl_FragColor = vec4(mix(old,color,max(reset,response)),1.);
  }`;

export const roomLight = `
  uniform sampler2D lightTrail;
  uniform vec2 tubeOrigin, tubeRadius;
  uniform float spill, calm;
  vec3 projectFilm(vec3 surface, vec2 uv) {
    // Keep a coarse pixel grid in the light, and the original print grain in shadows.
    vec2 cell = floor(uv*res/(3.*px));
    vec2 p = ((cell+.5)*(3.*px)/res - tubeOrigin) / tubeRadius;
    float edge = max(abs(p.x),abs(p.y));
    float distanceOut = max(0., edge-1.);
    float angle = .5 + atan(p.y,p.x+.00001)/6.2831853;
    float lag = (1.-calm)*min(.97, distanceOut*.51);
    vec3 current = texture2D(lightTrail, vec2(angle, .016)).rgb;
    vec3 wave = texture2D(lightTrail, vec2(angle, lag+.016)).rgb;
    vec3 echo = texture2D(lightTrail, vec2(angle, lag+.097)).rgb;
    float pulse = min(1.,length(wave-echo)*3.);
    vec3 tint = mix(current, wave, .68);
    float peak = max(max(tint.r,tint.g),tint.b);
    vec3 hue = clamp((tint - min(min(tint.r,tint.g),tint.b)*.67)/max(.04,peak)*1.6,0.,1.);
    float glow = smoothstep(.025,.56,peak);
    float rim = exp(-6.*distanceOut);
    float shade = dot(surface,vec3(.299,.587,.114));
    float beam = smoothstep(.1,.94, fract(angle*64.) + .16*(bayer(cell)-.5));
    float flare = (1.-calm)*pulse*(.28+.68*beam);
    float rays = smoothstep(.11,.38,distanceOut)*(.068 + (1.-calm)*beam*pulse*.17);
    vec3 lit = surface*(.12 + .20*glow) + hue*(.11+.89*glow)*
      (.075 + rays + shade*.61 + rim*.34 + flare*(.45+.55*shade));
    return mix(surface,clamp(lit,0.,1.),spill*(1.-calm*.32));
  }`;

export function createAfterglow(film, reduced){
  const targets=[0,1].map(()=>new WebGLRenderTarget(64,32,{depthBuffer:false}));
  const uniforms={
    lightTrail:{value:targets[0].texture}, spill:{value:0}, calm:{value:reduced?1:0},
    tubeOrigin:{value:new Vector2()},tubeRadius:{value:new Vector2()}
  };
  const input={film,history:uniforms.lightTrail,reset:{value:1},response:{value:1}};
  const strip=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    toneMapped:false,depthTest:false,depthWrite:false,uniforms:input,
    vertexShader:"void main(){ gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader:capture
  }));
  strip.frustumCulled=false;
  const center=new Vector3(), corner=new Vector3();
  let row=0, time=-1, light=0, dolly=0, source=null;
  const ease=v=>v*v*(3-2*v);
  // presence (0-1) fades the light out as the view leaves the desk.
  function update(surface,dt,presence=1){
    const watching=surface?.film;
    const live=watching&&surface.live;
    light=Math.min(1,Math.max(0,light+dt*(live?2.1:-1.7)));
    dolly=Math.min(1,Math.max(0,dolly+dt*(watching?1.22:-1.45)));
    uniforms.spill.value=ease(light)*presence;
    if(!watching)source=null;
  }
  function render(renderer,camera,screen,flatCamera,surface){
    if(!light)return;
    if(surface?.film&&surface.live){
      const pos=surface.source.currentTime;
      const delta=pos-time;
      const reset=source!==surface.source||delta<0||delta>.35;
      if(reset||delta>=1/32){
        source=surface.source;
        time=pos;
        input.reset.value=reset?1:0;
        input.response.value=reset?1:1-Math.exp(-delta*(reduced?4:19));
        row=1-row;
        renderer.setRenderTarget(targets[row]);
        renderer.render(strip,flatCamera);
        uniforms.lightTrail.value=targets[row].texture;
      }
    }
    camera.updateMatrixWorld();
    screen.localToWorld(center.set(0,0,.07)).project(camera);
    screen.localToWorld(corner.set(1.36,1.02,.07)).project(camera);
    uniforms.tubeOrigin.value.set(.5+.5*center.x,.5+.5*center.y);
    uniforms.tubeRadius.value.set(Math.max(.07,.5*Math.abs(corner.x-center.x)),
      Math.max(.06,.5*Math.abs(corner.y-center.y)));
  }
  return {uniforms,update,render,
    get active(){return light>0},
    get moving(){return !reduced&&dolly>0&&dolly<1},
    get distance(){return reduced?0:ease(dolly)}
  };
}
