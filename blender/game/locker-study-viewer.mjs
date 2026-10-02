import {createDoodleRenderer,bindDoodleControl} from './campus-doodle.mjs';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeLockerCorridor} from './locker-corridor-study.mjs';
import {disposeObject} from './campus-resources.mjs';
const viewport=document.getElementById('study-viewport'),resetButton=document.getElementById('reset-study');
const scene=new THREE.Scene();scene.background=new THREE.Color('#dce1d9');
const camera=new THREE.PerspectiveCamera(55,1,.1,100),renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;viewport.append(renderer.domElement);
const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Locker corridor study. Arrow keys pan, plus and minus zoom, R resets.');canvas.setAttribute('aria-describedby','study-help');
const root=makeLockerCorridor();scene.add(root,new THREE.HemisphereLight('#e3ebf4','#93856b',2));const light=new THREE.DirectionalLight('#fff0d9',2.2);light.position.set(-5,8,6);scene.add(light);
const controls=new OrbitControls(camera,canvas);controls.maxDistance=24;controls.minDistance=1;controls.maxPolarAngle=Math.PI*.49;controls.listenToKeyEvents(canvas);
const doodle=createDoodleRenderer(renderer);
const render=()=>doodle.render(scene,camera);
const disposeDoodle=bindDoodleControl(doodle,document.getElementById('render-style'),render);
function reset(){const compact=viewport.clientWidth<600;camera.position.set(-9,2.5,5);controls.target.set(compact?-5:-2,1.8,.4);controls.update();render();}
let compact=viewport.clientWidth<600;
function resize(){const width=viewport.clientWidth,height=Math.max(1,viewport.clientHeight);camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);if(compact!==(width<600)){compact=width<600;reset();}render();}
function key(event){if(event.altKey||event.ctrlKey||event.metaKey)return;if(['r','R','Home'].includes(event.key)){event.preventDefault();reset();}else if(['+','=','-','_'].includes(event.key)){event.preventDefault();const offset=camera.position.clone().sub(controls.target),distance=THREE.MathUtils.clamp(offset.length()*(event.key==='-'||event.key==='_'?1.12:.88),1,24);camera.position.copy(controls.target).add(offset.setLength(distance));controls.update();render();}}
controls.addEventListener('change',render);canvas.addEventListener('keydown',key);resetButton.addEventListener('click',reset);const observer=new ResizeObserver(resize);observer.observe(viewport);resize();reset();
function restore(){resize();render();}addEventListener('pageshow',restore);
addEventListener('pagehide',event=>{if(event.persisted)return;observer.disconnect();removeEventListener('pageshow',restore);canvas.removeEventListener('keydown',key);resetButton.removeEventListener('click',reset);controls.removeEventListener('change',render);controls.dispose();disposeDoodle();disposeObject(root);renderer.dispose();});
