import * as THREE from 'three';

// One scene pass and one paper/ink pass; original materials and collision stay intact.
export function createDoodleRenderer(renderer){
 let enabled=false,target=null,disposed=false;
 const size=new THREE.Vector2(),paperScene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const material=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{picture:{value:null},pixel:{value:new THREE.Vector2()},density:{value:1}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D picture;uniform vec2 pixel;uniform float density;varying vec2 vUv;
  float lightAt(vec2 p){return dot(texture2D(picture,p).rgb,vec3(.299,.587,.114));}
  void main(){
   vec2 q=gl_FragCoord.xy/density;
   // Static, subpixel irregularity softens the ruler-straight edge without animation.
   vec2 drift=vec2(sin(q.y*.071)+sin(q.y*.019),sin(q.x*.063))*.32;
   vec2 p=vUv+drift*pixel*density;vec2 d=pixel*max(1.,density*.65);
   float a=lightAt(p+vec2(-d.x,d.y)),b=lightAt(p+vec2(0.,d.y)),c=lightAt(p+d);
   float e=lightAt(p-vec2(d.x,0.)),f=lightAt(p+vec2(d.x,0.));
   float g=lightAt(p-d),h=lightAt(p-vec2(0.,d.y)),i=lightAt(p+vec2(d.x,-d.y));
   float edge=length(vec2(c+2.*f+i-a-2.*e-g,a+2.*b+c-g-2.*h-i));
   // Lift dark furniture into dusty lavender, preserving the scene's original hues.
   vec3 source=texture2D(picture,vUv).rgb;
   vec3 colour=pow(source/(source+vec3(.55)),vec3(.65));
   float lightness=dot(colour,vec3(.299,.587,.114));
   vec3 pastel=mix(vec3(.98,.89,.74),colour,.62);
   pastel=mix(pastel,vec3(.52,.48,.59),(1.-smoothstep(.03,.30,lightness))*.55);
   float tooth=fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453);
   float pencil=smoothstep(.12,.72,edge)*(.53+tooth*.09);
   vec3 ink=vec3(.19,.105,.09);
   vec3 painted=pastel+(tooth-.5)*.018;
   gl_FragColor=vec4(mix(painted,ink,pencil),1.);
   #include <colorspace_fragment>
  }`});
 const geometry=new THREE.PlaneGeometry(2,2);paperScene.add(new THREE.Mesh(geometry,material));
 return {
  setEnabled(value){enabled=Boolean(value);if(!enabled&&target){target.dispose();target=null;}},
  render(scene,view){
   if(disposed)return;
   if(!enabled){renderer.render(scene,view);return;}
   renderer.getDrawingBufferSize(size);
   if(!target)target=new THREE.WebGLRenderTarget(size.x,size.y,{samples:Math.min(4,renderer.capabilities.maxSamples)});
   if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y);
   material.uniforms.picture.value=target.texture;material.uniforms.pixel.value.set(1/size.x,1/size.y);
   material.uniforms.density.value=renderer.getPixelRatio();
   const previous=renderer.getRenderTarget();
   try{renderer.setRenderTarget(target);renderer.render(scene,view);renderer.setRenderTarget(previous);renderer.render(paperScene,camera);}
   finally{renderer.setRenderTarget(previous);}
  },
  dispose(){if(disposed)return;disposed=true;target?.dispose();geometry.dispose();material.dispose();}
 };
}

export function bindDoodleControl(effect,select,invalidate){
 const key='chung-ling-render-style';
 function apply(value){select.value=value==='doodle'?'doodle':'realistic';effect.setEnabled(select.value==='doodle');document.body.classList.toggle('doodle',select.value==='doodle');}
 function restore(){let value='realistic';try{value=localStorage.getItem(key);}catch{}apply(value);invalidate();}
 function change(){apply(select.value);try{localStorage.setItem(key,select.value);}catch{}invalidate();}
 // Read before the first render; pageshow also handles back/forward cache restores.
 let saved='realistic';try{saved=localStorage.getItem(key);}catch{}apply(saved);
 select.addEventListener('change',change);addEventListener('pageshow',restore);
 return ()=>{select.removeEventListener('change',change);removeEventListener('pageshow',restore);effect.dispose();};
}
