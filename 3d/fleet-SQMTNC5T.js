import{K as X,Q as _,U as H,Y as N,aa as O,ca as D,da as U,f as E,fa as A,g as G,ga as F,ha as W,ia as y,l as M,ma as j,o as v,oa as q,s as I,y as V}from"./chunk-OTVHMS6H.js";var b=[{name:"fleet-pair-front",frame:[.34,.075,1,1],feather:[.2,.07,0,.16],keep:[.6,.5],push:[.62,.55],dolly:[0,.085],rest:.62},{name:"fleet-pair-drive",frame:[0,.075,.67,1],feather:[0,.07,.2,.16],keep:[.5,.54],push:[.62,.55],dolly:[.01,.1],rest:.62},{name:"fleet-yard",frame:[0,.36,1,1],feather:[.03,.3,.03,.08],keep:[.52,.55],push:[.64,.5],dolly:[0,.075],rest:.5,lift:.9},{name:"van-loaded",frame:[.45,.075,.97,1],feather:[.18,.07,.16,.12],keep:[.5,.5],push:[.47,.47],dolly:[0,.2],rest:.72,lift:.82}],te=[{frame:[0,.07,1,.6],feather:[0,.05,0,.15],keep:[.5,.5],keep2:[.68,.52]},{frame:[0,.07,1,.66],feather:[0,.05,0,.17],keep:[.34,.54],keep2:[.64,.54]},{frame:[0,.1,1,.64],feather:[0,.14,0,.16],keep:[.26,.55],keep2:[.76,.55]},{frame:[0,.07,1,.7],feather:[0,.05,0,.17],keep:[.5,.42],keep2:[.5,.56]}],ae=[[.13,.21],[.37,.45],[.58,.69]],P=[[0,.21],[.13,.45],[.37,.69],[.58,1]],oe="varying vec2 vQ; void main(){ vQ = vec2(uv.x, 1.0 - uv.y); gl_Position = vec4(position.xy, 0.0, 1.0); }",re=`
precision highp float;
varying vec2 vQ;
uniform sampler2D uPhotoA, uDepthA, uPhotoB, uDepthB;
uniform vec4 uRectA, uRectB, uFeatherA, uFeatherB;      // picture on the stage (x, y, width, height); softness of the frame
uniform vec4 uFrameA, uFrameB;                          // frame (left, top, right, bottom)
uniform vec4 uMoveA, uMoveB;                            // push point (x, y), dolly, depth that stays still
uniform vec2 uLean, uCursor, uTexel;
uniform float uMix, uTime, uShade, uAspect;
uniform float uLiftA, uLiftB;                          // brightens a picture taken under a dull sky

vec3 look(sampler2D photo, vec2 uv, float lod) { return textureLod(photo, vec2(uv.x, 1.0 - uv.y), lod).rgb; }
float far(sampler2D depth, vec2 uv) { return textureLod(depth, vec2(uv.x, 1.0 - uv.y), 0.0).r; }

vec4 shot(sampler2D photo, sampler2D depth, vec4 rect, vec4 frame, vec4 feather, vec4 move, float lift) {
  vec2 p = (vQ - rect.xy) / rect.zw;
  // find the point of the picture that, seen from the moved camera, lands on this pixel
  vec2 uv = p; float d = 0.0;
  for (int i = 0; i < 6; i++) {
    d = far(depth, uv);
    vec2 next = move.xy + (p - move.xy) / (1.0 + move.z * (0.45 + d)) - uLean * (d - move.w);
    uv = mix(uv, next, 0.8);
  }
  d = far(depth, uv);
  vec2 safe = clamp(uv, vec2(0.002), vec2(0.998));
  vec2 texel = vec2(dFdx(vQ.x), dFdy(vQ.y)); texel = abs(texel) / rect.zw;
  vec3 c = textureGrad(photo, vec2(safe.x, 1.0 - safe.y), vec2(texel.x, 0.0), vec2(0.0, texel.y)).rgb;
  // a light sharpening, because the pictures are shown a little larger than they were taken
  vec3 around = (look(photo, safe + vec2(uTexel.x, 0.0), 0.0) + look(photo, safe - vec2(uTexel.x, 0.0), 0.0) + look(photo, safe + vec2(0.0, uTexel.y), 0.0) + look(photo, safe - vec2(0.0, uTexel.y), 0.0)) * 0.25;
  c += clamp(c - around, -0.08, 0.08) * 0.35;
  c = pow(max(c, 0.0), vec3(lift));
  // a soft lamp that follows the pointer and falls on whatever is near
  vec2 off = (vQ - uCursor) * vec2(uAspect, 1.0);
  c *= 1.0 + exp(-dot(off, off) * 9.0) * smoothstep(0.35, 0.85, d) * 0.2;
  // how much of the frame this pixel belongs to
  float m = smoothstep(frame.x - 0.001, frame.x + max(feather.x, 0.002), vQ.x) * (1.0 - smoothstep(frame.z - max(feather.z, 0.002), frame.z + 0.001, vQ.x))
          * smoothstep(frame.y - 0.001, frame.y + max(feather.y, 0.002), vQ.y) * (1.0 - smoothstep(frame.w - max(feather.w, 0.002), frame.w + 0.001, vQ.y));
  // around the frame, the same picture far out of focus, so the dark belongs to it
  vec2 wide = clamp(vQ * 0.8 + 0.1, 0.0, 1.0);
  vec3 air = look(photo, wide, 7.5) * 0.085 * vec3(1.06, 0.98, 0.86);
  return vec4(mix(air, c, m), d * m);
}

void main() {
  vec4 a = shot(uPhotoA, uDepthA, uRectA, uFrameA, uFeatherA, uMoveA, uLiftA);
  vec3 c = a.rgb;
  if (uMix > 0.0) {
    vec4 b = shot(uPhotoB, uDepthB, uRectB, uFrameB, uFeatherB, uMoveB, uLiftB);
    // one picture sinks into the dark before the next comes out of it, back to front, so two vans are never seen at once
    float gone = smoothstep(0.0, 0.7, uMix + (a.a - 0.5) * 0.2);
    float come = smoothstep(0.3, 1.0, uMix - (b.a - 0.5) * 0.2);
    c = c * (1.0 - gone) + b.rgb * come + vec3(0.022, 0.019, 0.015) * min(gone, 1.0 - come);
  }
  // grade: a little contrast, warmth in the shadows, darker corners
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.28);
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  c += vec3(0.016, 0.01, 0.0) * (1.0 - luma);
  c *= 1.0 - 0.34 * smoothstep(0.45, 0.98, length((vQ - 0.5) * vec2(1.0, 0.9)) * 1.35);
  c *= 1.0 - uShade * smoothstep(0.78, 1.0, vQ.y) * 0.65;
  // dither, so the long dark gradients do not band
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;async function ue({canvas:Q,area:u,mode:p="story",progress:J=()=>0,stats:d,light:K=!1}){let m=new O({canvas:Q,antialias:!1,alpha:!1,powerPreference:"high-performance"});m.userData={ratio:U(1.5,1.75)},m.setPixelRatio(m.userData.ratio);let S=new H,R=async t=>{let o=K||D?"-s":"",[l,a]=await Promise.all([S.loadAsync(`assets/img/walk-${t.name}${o}.webp`),S.loadAsync(`assets/img/walk-${t.name}-d.webp`)]);return l.minFilter=G,a.minFilter=a.magFilter=E,a.generateMipmaps=!1,m.initTexture(l),m.initTexture(a),{...t,photo:l,depth:a,w:l.image.width,h:l.image.height}},i=[await R(b[0])];d.loaded=1;let n={uPhotoA:{value:null},uDepthA:{value:null},uPhotoB:{value:null},uDepthB:{value:null},uRectA:{value:new v},uRectB:{value:new v},uFrameA:{value:new v},uFrameB:{value:new v},uFeatherA:{value:new v},uFeatherB:{value:new v},uMoveA:{value:new v},uMoveB:{value:new v},uLean:{value:new M},uCursor:{value:new M(.7,.4)},uTexel:{value:new M},uLiftA:{value:1},uLiftB:{value:1},uMix:{value:0},uTime:{value:0},uShade:{value:p==="story"?1:0},uAspect:{value:1}},T=new I,$=new N(-1,1,1,-1,0,1);T.add(new V(new X(2,2),new _({vertexShader:oe,fragmentShader:re,uniforms:n,depthTest:!1})));let c={w:1,h:1};function C(t,o,l){let a=p==="story"&&c.w/c.h<.9?te[b.findIndex(ee=>ee.name===o.name)]:null,r=p==="view"?[0,0,1,1]:a?a.frame:o.frame;p!=="view"&&!a&&c.w<1220&&o.name==="fleet-pair-front"&&(r=[.43,r[1],1,1]);let s=p==="view"?[0,0,0,0]:a?a.feather:o.feather,h=F(A(l)),g=a?[a.keep[0]+(a.keep2[0]-a.keep[0])*h,a.keep[1]+(a.keep2[1]-a.keep[1])*h]:o.keep,x=(r[2]-r[0])*c.w,B=(r[3]-r[1])*c.h,f=Math.max(x/o.w,B/o.h)*1.07,k=o.w*f/c.w,w=o.h*f/c.h,z=[(r[0]+r[2])/2,(r[1]+r[3])/2],Y=A(z[0]-g[0]*k,r[2]-k,r[0]),Z=A(z[1]-g[1]*w,r[3]-w,r[1]);n[`uRect${t}`].value.set(Y,Z,k,w),n[`uFrame${t}`].value.set(...r),n[`uFeather${t}`].value.set(...s),n[`uMove${t}`].value.set(o.push[0],o.push[1],o.dolly[0]+(o.dolly[1]-o.dolly[0])*F(A(l)),o.rest),n[`uPhoto${t}`].value=o.photo,n[`uDepth${t}`].value=o.depth,n[`uLift${t}`].value=o.lift||1}let L=q(u),e={x:0,y:0,cx:.7,cy:.4,drag:0,held:!1,last:0,p:0,view:0,from:0,to:0,mix:0,age:0,intro:0};u.style.touchAction="pan-y",u.addEventListener("pointerdown",t=>{t.target.closest("a,button")||(e.held=!0,e.last=t.clientX,u.setPointerCapture(t.pointerId),u.classList.add("dragging"))}),u.addEventListener("pointermove",t=>{e.held&&(e.drag=A(e.drag+(t.clientX-e.last)/(D?120:260),-1.4,1.4),e.last=t.clientX)});for(let t of["pointerup","pointercancel"])u.addEventListener(t,()=>{e.held=!1,u.classList.remove("dragging")});return j({element:u,canvas:Q,renderer:m,camera:null,stats:d,resize:(t,o)=>{c.w=t,c.h=o,n.uAspect.value=t/o},draw(t,o){e.intro=Math.min(1,e.intro+t/2.4),e.x=y(e.x,L.x,3.2,t),e.y=y(e.y,L.y,3.2,t),e.held||(e.drag=y(e.drag,0,1.2,t));let l=Math.sin(o*.31)*.35;n.uLean.value.set((e.x*.85+e.drag+l)*.017,(e.y*.6+Math.cos(o*.23)*.15)*.011),e.cx=y(e.cx,(L.x+1)/2||.7,4,t),e.cy=y(e.cy,(L.y+1)/2||.4,4,t),n.uCursor.value.set(e.cx,e.cy);let a=0,r=0,s=0,h=0,g=0;if(p==="story"){e.p=y(e.p,J(),9,t);let x=e.p;ae.forEach(([f,k],w)=>{x>=k?a=w+1:x>f&&(a=w,r=w+1,s=W(x,f,k))}),s||(r=a);let B=f=>(x-P[f][0])/(P[f][1]-P[f][0]);h=B(a),g=B(r),a===0&&(h=Math.max(h,F(e.intro)*.3)),d.progress=+x.toFixed(3)}else e.age+=t,(e.mix>0||e.to!==e.from)&&(e.mix=Math.min(1,e.mix+t/.9),e.mix>=1&&(e.from=e.to,e.mix=0,e.age=0)),a=e.from,r=e.to,s=F(e.mix),h=.25+Math.min(1,e.age/9)*.6,g=.25;i[a]||(a=i.findLastIndex(Boolean),r=a,s=0),i[r]||(r=a,s=0),C("A",i[a],h),C("B",i[r],g),n.uTexel.value.set(1/i[a].w,1/i[a].h),n.uMix.value=a===r?0:s,d.shot=s>.5?r:a,d.lean=+n.uLean.value.x.toFixed(4),m.render(T,$)}}),await m.compileAsync(T,$),(async()=>{for(let t=1;t<b.length;t++)i[t]=await R(b[t]),d.loaded=t+1})().catch(t=>{d.partial=String(t?.message||t)}),{go(t){return p!=="view"||!i[t]||e.mix>0?!1:(t===e.from||(e.to=t),!0)}}}export{b as SHOTS,ue as createFleet};
