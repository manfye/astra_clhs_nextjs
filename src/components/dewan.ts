import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {workshop,type InteriorModel} from './interiors';
import {dewanObstacles} from './dewan-layout';
/** Photo-inspired hall; foyer arrangement follows the user's recollection. */
export function makeDewan():InteriorModel{
 const root=new THREE.Group();root.name='Dewan and mirror foyer';const shell=new THREE.Group();root.add(shell);const {box,mesh,tube,text}=workshop(root);
 const cream='#ece9dc',wood='#a18c68',green='#285d51';
 box(24,.18,44,0,-.09,-5,'#497c68');box(10.6,.18,10,0,-.09,22,'#c3bba8');
 for(let x=-5;x<=5;x++)box(.015,.007,10,x,.006,22,'#aaa38f');for(let z=17;z<=27;z++)box(10.6,.007,.015,0,.006,z,'#aaa38f');
 // Entrance foyer, with a full-height mirror on the central freestanding partition.
 for(const x of [-5.3,5.3])box(.25,4.2,10,x,2.1,22,cream);
 box(10.6,.18,10,0,4.25,22,cream,shell);
 box(4.6,3.3,.35,0,1.65,22,'#816b4d');
 const mirror=new Reflector(new THREE.PlaneGeometry(4.2,2.65),{color:0xd3ddd8,textureWidth:512,textureHeight:512,clipBias:.003});mirror.camera.layers.enable(1);mirror.name='Dewan foyer mirror';mirror.position.set(0,1.75,22.19);root.add(mirror);
 for(const x of [-2.2,2.2])box(.09,2.85,.07,x,1.75,22.23,'#ae9564');for(const y of [.33,3.17])box(4.5,.09,.07,0,y,22.23,'#ae9564');
 text('DEWAN  ←     →  HALL',4.3,.45,0,3.67,22.22,'#3e5145',cream);
 for(const x of [-8.6,0,8.6])box(x===0?4.6:6.8,4.2,.25,x,2.1,17,cream);
 for(const x of [-3.75,3.75]){box(2.9,.7,.3,x,3.85,17,cream);for(const side of [-1,1]){const door=box(.09,3.4,1.25,x+side*1.45,1.7,16.4,'#5a6758');door.rotation.y=side*.12;}}
 // Rear hall gallery faces the stage. Lettering and window band follow the supplied photograph.
 box(24,5.5,.3,0,6.8,17,wood);for(let y=4.3;y<9.5;y+=.47)box(23.7,.025,.05,0,y,16.82,'#806e50');
 box(24,.45,1.1,0,4.2,16.6,cream);box(18,1.15,.12,0,6.1,16.65,'#8eada0');
 for(let x=-9;x<=9;x+=2.25)box(.07,1.25,.18,x,6.1,16.68,cream);
 const lettering=text('愛  吾  鍾  靈',10,1,0,4.95,16.57,'#34352c',wood);lettering.rotation.y=Math.PI;
 // Long side elevations, curtains, high acoustic panels, fans and light strips.
 for(const side of [-1,1]){
  box(.2,9.2,44,side*12,4.6,-5,cream);
  for(let z=-22;z<16;z+=4){
   box(.15,4,2.6,side*11.86,2.5,z,'#bad1c2');
   for(const y of [.6,2,3.3,4.5])box(.23,.06,2.7,side*11.75,y,z,cream);
   for(const dz of [-1.3,0,1.3])box(.23,4,.06,side*11.75,2.5,z+dz,cream);
   for(const dz of [-1.45,1.45])for(let fold=0;fold<5;fold++)box(.22+(fold%2)*.12,4.4,.09,side*11.6,2.4,z+dz+fold*.055,green);
   box(.45,9.2,.3,side*11.65,4.6,z-2,cream);
   box(.13,3.5,3.5,side*11.78,7,z,wood);for(let y=5.4;y<8.8;y+=.48)box(.16,.025,3.5,side*11.68,y,z,'#827455');
   box(.35,.36,.6,side*11.42,4.9,z,'#7c8175');box(.4,.65,.4,side*11.4,3.8,z,'#333e38');
   const fan=mesh(new THREE.TorusGeometry(.25,.025,8,32),'#7c8276',side*11.25,5.85,z);fan.rotation.y=Math.PI/2;
   for(let blade=0;blade<3;blade++){const b=box(.05,.36,.1,side*11.2,5.85,z,'#899184');b.rotation.x=blade*Math.PI*2/3;}
  }
  box(.65,.32,44,side*11.6,4.75,-5,cream);box(.12,.055,42,side*11.2,4.55,-5,'#fff3ce');
 }
 // Shallow vaulted ceiling and longitudinal ribs, removable in room overview.
 for(const side of [-1,1]){const roof=box(12.2,.17,44,side*6,9.55,-5,cream,shell);roof.rotation.z=-side*.085;}
 for(const x of [-9,-4.5,0,4.5,9])box(.15,.25,44,x,10.05-Math.abs(x)*.085,-5,cream,shell);
 for(let z=-23;z<17;z+=4){box(24,.06,.06,0,9.05,z,'#cfcdc0',shell);mesh(new THREE.SphereGeometry(.12,12,8),'#fff6d9',0,9.8,z,shell);}
 // Green assembly floor with understated court markings and an unobstructed main space.
 for(const x of [-8,0,8])box(.04,.012,33,x,.012,-2,'#d8dcc7');for(const z of [-18,-10,-2,6,14])box(16,.012,.04,0,.012,z,'#d8dcc7');
 // Timber stage and proscenium, inspired by the stage-facing photograph.
 box(23.5,.85,6,0,.425,-23,'#986f43');for(let x=-11;x<=11;x+=.55)box(.015,.01,6,x,.86,-23,'#775437');
 box(24,9.5,.25,0,4.75,-26.2,wood);box(17,5,.16,0,3.65,-25.98,'#252f31');
 for(const x of [-9.6,9.6])box(2.8,7.2,.7,x,4.4,-23.9,'#765140');
 box(22,1.4,.8,0,7.4,-23.9,'#765140');text('懷  澤  堂',10,1,0,7.45,-23.43,'#dbc080','#765140');
 for(const side of [-1,1])for(let i=0;i<9;i++)box(.15,4.8,.26,side*(7.3+i*.12),3.35,-25.72,'#774e37');
 box(7,3.6,.09,0,3.65,-25.8,'#172124');text('鍾 靈',3.4,.9,0,3.7,-25.7,'#e7ddba','#172124');
 for(const x of [-10.5,10.5]){box(2.2,1.6,.2,x,5.7,-23.44,'#1e292b');box(.8,1.6,.6,x,7.5,-23.3,'#2a3331');}
 for(let x=-7;x<=7;x+=2)mesh(new THREE.SphereGeometry(.09,12,8),'#fff0c1',x,6.5,-23.3);
 box(1.3,1.1,.7,0,1.4,-22.7,'#815f3f');tube([new THREE.Vector3(.2,1.95,-22.7),new THREE.Vector3(.2,2.3,-22.8)],.025,'#303a34');
 for(const x of [-10.4,10.4])for(let i=0;i<3;i++)box(2,.22*(i+1),.6,x,.11*(i+1),-19.5-i*.5,'#ad936d');
 // Stacked spare chairs at the back leave both entry routes open.
 for(const side of [-1,1])for(let col=0;col<3;col++)for(let level=0;level<9;level++){const x=side*(8.9+col*.6);box(.5,.045,.5,x,.25+level*.18,13.5,'#a9b0a5');box(.5,.35,.055,x,.45+level*.18,13.72,'#a9b0a5');}
 root.add(new THREE.HemisphereLight('#fff6df','#78897a',1.5));for(const z of [-17,-3,11,23]){const light=new THREE.PointLight('#fff1da',110,30,2);light.position.set(0,z===23?3.7:8,z);root.add(light);}
 root.visible=false;return {dispose:()=>mirror.getRenderTarget().dispose(),root,shell,width:24,depth:56,height:10.2,obstacles:dewanObstacles};
}
