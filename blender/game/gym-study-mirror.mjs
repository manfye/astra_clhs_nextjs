import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
/** One reflection pass when the demand-rendered study draws; no animation loop. */
export function installGymMirror(scene,root){
 const panels=root.getObjectByName('Gym / box / b9c9c8');
 const priorVisibility=panels?.visible;
 const geometry=new THREE.PlaneGeometry(7.92,2.4);
 const mirror=new Reflector(geometry,{color:0x888888,textureWidth:1024,textureHeight:512,clipBias:.003,multisample:0});
 mirror.name='Gym / live wall mirror';mirror.position.set(-3.885,1.65,0);mirror.rotation.y=Math.PI/2;
 if(panels)panels.visible=false;scene.add(mirror);
 let disposed=false;
 return {mirror,dispose(){if(disposed)return;disposed=true;scene.remove(mirror);mirror.dispose();geometry.dispose();if(panels)panels.visible=priorVisibility;}};
}
