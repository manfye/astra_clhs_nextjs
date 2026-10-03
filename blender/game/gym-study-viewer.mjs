import {installGymMirror} from './gym-study-mirror.mjs';
import {createDoodleRenderer,bindDoodleControl} from './campus-doodle.mjs';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeGymStudy} from './gym-study-geometry.mjs';
import {disposeObject} from './campus-resources.mjs';
const viewport=document.getElementById('study-viewport'),resetButton=document.getElementById('reset-study');
const scene=new THREE.Scene();scene.background=new THREE.Color('#dce1d9');
const camera=new THREE.PerspectiveCamera(65,1,.1,100),renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;viewport.append(renderer.domElement);
const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Gym equipment study. Arrow keys pan, plus and minus zoom, R resets.');canvas.setAttribute('aria-describedby','study-help');
const root=makeGymStudy();scene.add(root,new THREE.HemisphereLight('#edf0f4','#d8d3c1',1.8),new THREE.AmbientLight('#fff4df',.7));const light=new THREE.DirectionalLight('#fff0d9',2.2);// Low-angle daylight enters through the approximate window wall.
light.position.set(10,5,1);light.target.position.set(0,0,0);scene.add(light.target);
light.castShadow=true;light.shadow.mapSize.set(2048,2048);
Object.assign(light.shadow.camera,{left:-14,right:14,top:9,bottom:-9,near:.5,far:40});
light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.00015;light.shadow.normalBias=.015;
light.shadow.autoUpdate=false;light.shadow.needsUpdate=true;scene.add(light);const readingLight=new THREE.SpotLight('#fff1d3',30,16,Math.PI*.42,.9,2);readingLight.position.set(0,3.2,2);readingLight.target.position.set(0,0,2);scene.add(readingLight.target);readingLight.castShadow=true;readingLight.shadow.mapSize.set(1024,1024);readingLight.shadow.bias=-.0003;readingLight.shadow.normalBias=.015;readingLight.shadow.autoUpdate=false;readingLight.shadow.needsUpdate=true;scene.add(readingLight);
const wallMirror=installGymMirror(scene,root);
const controls=new OrbitControls(camera,canvas);controls.maxDistance=24;controls.minDistance=1;controls.maxPolarAngle=Math.PI*.49;controls.listenToKeyEvents(canvas);
const doodle=createDoodleRenderer(renderer);
const render=()=>doodle.render(scene,camera);
const disposeDoodle=bindDoodleControl(doodle,document.getElementById('render-style'),render);
function reset(){camera.position.set(3.1,2.05,6.5);controls.target.set(-.1,1.1,-1);controls.update();render();}
let compact=viewport.clientWidth<600;
function resize(){const width=Math.max(1,viewport.clientWidth),height=Math.max(1,viewport.clientHeight);camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);if(compact!==(width<600)){compact=width<600;reset();}render();}
function key(event){if(event.altKey||event.ctrlKey||event.metaKey)return;if(['r','R','Home'].includes(event.key)){event.preventDefault();reset();}else if(['+','=','-','_'].includes(event.key)){event.preventDefault();const offset=camera.position.clone().sub(controls.target),distance=THREE.MathUtils.clamp(offset.length()*(event.key==='-'||event.key==='_'?1.12:.88),1,24);camera.position.copy(controls.target).add(offset.setLength(distance));controls.update();render();}}
controls.addEventListener('change',render);canvas.addEventListener('keydown',key);resetButton.addEventListener('click',reset);const observer=new ResizeObserver(resize);observer.observe(viewport);resize();reset();
function restore(){resize();render();}addEventListener('pageshow',restore);
addEventListener('pagehide',event=>{if(event.persisted)return;observer.disconnect();removeEventListener('pageshow',restore);canvas.removeEventListener('keydown',key);resetButton.removeEventListener('click',reset);controls.removeEventListener('change',render);controls.dispose();disposeDoodle();wallMirror.dispose();disposeObject(root);readingLight.shadow.dispose();light.shadow.dispose();renderer.dispose();});
