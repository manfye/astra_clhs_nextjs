import {openDisciplineConnections,disciplineThreshold,officeObstacles} from '../../blender/game/campus-discipline-room.mjs';
import {MirrorDwell} from './mirror-dwell';
import {FRONT_BUILDING_ID,frontageMassing} from './site-layout';
import {nearBell} from './bell-proximity';
import {makeBasketball,nearBasketball,basketballSpawn,basketballTarget,type BasketballState} from './basketball';
import {nearPenaltyBall} from './penalty-rules';
import {bellInteraction} from './bell-interaction';
import {makePenalty,type PenaltyState} from './penalty';
import {makeFormSix} from './form-six';
import {FORM6_ID,form6Obstacles,inForm6Landscape,parkingPoint} from './site-layout';
import {MovementInput,directionFor} from './movement-input';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import data from './campus-data.json';
import {makeFrontBoundary} from './front-boundary';
import {makeFrontGate} from './front-gate';
import {makeLandmarks} from './landmarks';
import {COURT_ID,landmarkObstacles,courtPoint} from './site-layout';
import {detailSurfaces} from './surfaces';
import {batchStatic} from './batch-static';
import {makeWalkableCampus} from './walkable-campus';
import {groundValidator,rectBlocks,moveWithCollision,wingSpecs,type Rect} from './navigation';
import {makeBell,makeInterior,type InteriorModel} from './interiors';
import {makeSleepingStudent} from './sleeping-student';
import {makeStudentAvatar} from './student-avatar';
import {makeDewan} from './dewan';
import {hallCuts,inCampusHall,validCampusHall,subtractRect} from './dewan-layout';
import {exitsDewan} from './dewan-layout';
const destinations=[
 {id:'second-gate',name:'Second front gate',subtitle:'Corner entrance',point:[66,0,-215],description:'An open secondary gate at the front corner indicated by you, connected to the driveway. The simple sliding-gate design and dimensions are interpretive.'},
 {id:'gate',name:'Front gate',subtitle:'School entrance',point:[-48,0,-215],description:'Grey fluted pillars, layered lintels and red school lettering follow your gate photo. Located at the front corner of the playing field marked in your screenshot; exact position and dimensions are approximate.'},
 {id:'campus-walk',name:'Walk around school',subtitle:'Your school, at eye level',point:[-50.5,0,-77.6],description:'Walk along the open corridors and through the doors of ten furnished ground-floor classrooms. Hold WASD or the touch arrows to move; drag to look. The clock-tower frontage and covered courts are also walkable. Upper floors and other building interiors remain closed.'},
 {id:'classroom-interior',name:'Inside a classroom',subtitle:'A familiar place to learn',point:[0,0,0],description:'Photo-inspired classroom with dark desks, blue chairs, whiteboards and a central display. Room size and seating arrangement are imagined.'},
 {id:'hall-interior',name:'Inside the school hall',subtitle:'愛吾鍾靈',point:[0,0,0],description:'Enter the mirror foyer, pass left or right, then walk into the dewan. Stage, green flooring, curtains and high ceiling follow your photos; dimensions and foyer details are approximate.'},
 {id:'clock',name:'Clock tower & frontage',subtitle:'The face of Chung Ling',point:[7,0,-103],description:'Three levels of recessed side corridors, open colonnades and parapets flank the detailed clock-tower entrance. Modeled from your front-on photographs; dimensions are approximate. Ground corridors and their 17 furnished classrooms are walkable; upper floors await stairs.'},
 {id:'bell',name:'The iconic bell',subtitle:'The sound of Chung Ling',point:[-30,0,-70],description:'Recreated from your photo: gold open-frame supports, decorative crown rings, a suspended bronze bell and circular steps. Its courtyard placement and dimensions are approximate.'},
 {id:'overview',name:'The whole campus',subtitle:'A place to begin',point:[0,0,-15],description:'Explore the school from above, from the playing field at the front to the grounds behind the school.'},
 {id:'heritage',name:'Central school buildings',subtitle:'At the heart of Chung Ling',point:[4,0,-5],description:'The central group of school buildings and connecting wings. Footprints follow OpenStreetMap; architectural details are an interpretation.'},
 {id:'classrooms',name:'Classroom courtyards',subtitle:'Between the long corridors',point:[5,0,-70],description:'Long academic wings frame the interior courtyards. The east and west wings are mapped as four storeys.'},
 {id:'field',name:'Front playing field',subtitle:'At the front of the school',point:[8,0,-163],description:'The playing field in front of the clock-tower façade, positioned using its mapped outline. Sports markings are illustrative.'},
 {id:'sports',name:'Covered sports court',subtitle:'Beyond the classroom',point:[-23,0,134],description:'Walk beneath the open steel canopy and explore two basketball courts. Footprint follows OSM; trusses, surfaces and hoops are interpreted from a dated 2020 photo, not verified as current.'},
 {id:'form6',name:'Form 6 block & car park',subtitle:'The sixth-form corner',point:[-39,0,79],description:'The T-shaped block identified by you as Form 6, with a covered ground-floor walkway and adjoining marked car park. Building footprint follows OSM; storeys, façade details, parking bays and cars are approximate. The car park and outside walkway are walkable; rooms remain closed.'},
 {id:'south',name:'Southern grounds',subtitle:'Another side of the school',point:[-29,0,188],description:'The tapering southern end of the mapped school boundary, with supporting buildings and landscaped grounds.'}
];
export const places=[destinations.find(p=>p.id==='overview')!,...destinations.filter(p=>p.id!=='overview')];
export type SceneAPI={setJoystick:(x:number,y:number)=>void;exportBlender:()=>Promise<ArrayBuffer>;startBasketball:()=>void;stopBasketball:()=>void;aimBasketball:(aim:number,power:number)=>void;shootBasketball:()=>void;ringBell:()=>void;startPenalty:()=>void;stopPenalty:()=>void;aimPenalty:(x:number,y:number,power:number)=>void;kickPenalty:()=>void;focus:(id:string)=>void;top:()=>void;zoom:(amount:number)=>void;setTour:(v:boolean)=>void;setLight:(v:boolean)=>void;setLabels:(v:boolean)=>void;setInside:(v:boolean)=>void;holdMove:(direction:string,held:boolean,source:string)=>void;spawn:(place:string)=>void;move:(direction:string)=>void;dispose:()=>void};
export function createScene(host:HTMLDivElement,onSelect:(id:string,walkingStart?:string)=>void,onPenalty:(state:PenaltyState)=>void=()=>{},onBell:(message:string)=>void=()=>{},onPenaltyNearby:(nearby:boolean)=>void=()=>{},onBasketball:(state:BasketballState)=>void=()=>{},onBasketballNearby:(nearby:boolean)=>void=()=>{},onBellNearby:(nearby:boolean)=>void=()=>{}):SceneAPI{
 const scene=new THREE.Scene();scene.background=new THREE.Color('#e6e9e1');scene.fog=new THREE.Fog('#e6e9e1',700,1700);
 const camera=new THREE.PerspectiveCamera(42,host.clientWidth/host.clientHeight,1,2400);camera.position.set(260,355,-470);camera.zoom=Math.min(1,camera.aspect);camera.updateProjectionMatrix();
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;host.appendChild(renderer.domElement);renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','Interactive 3D campus. Drag to orbit, right-drag to pan, scroll to zoom. Arrow keys pan.');
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.target.set(0,0,-15);controls.minDistance=28;controls.maxDistance=850;controls.maxPolarAngle=Math.PI*.47;controls.autoRotateSpeed=.5;
 const ambient=new THREE.HemisphereLight('#f1f4e8','#69765a',1.7);scene.add(ambient);
 const sun=new THREE.DirectionalLight('#ffc27f',3.1);sun.position.set(-240,100,160);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-330,right:330,top:330,bottom:-330,near:1,far:900});sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;scene.add(sun,sun.target);let goldenLight=true;
 const mats=new Map<string,THREE.MeshStandardMaterial>();const mat=(c:string)=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.86}));return mats.get(c)!};
 const student=makeStudentAvatar();scene.add(student.root);
 const group=new THREE.Group();scene.add(group);const penalty=makePenalty(onPenalty);scene.add(penalty.root);const basketball=makeBasketball(onBasketball);scene.add(basketball.root);
 const campusHall=makeDewan();batchStatic(campusHall.root,[campusHall.root.getObjectByName('Dewan foyer mirror')!]);campusHall.root.position.set(7,.4,-78);campusHall.root.rotation.y=Math.PI;campusHall.root.visible=true;group.add(campusHall.root);
 const rooms={classroom:makeInterior('classroom'),hall:makeDewan()};scene.add(rooms.classroom.root,rooms.hall.root);
 let room:InteriorModel|null=null,walking=false,campusWalking=false;const input=new MovementInput();
 const detail=makeWalkableCampus();group.add(detail.root);const gate=makeFrontGate();gate.position.set(-48,.4,-215);gate.rotation.y=Math.PI;group.add(gate,makeFrontBoundary());const landmarks=makeLandmarks();group.add(landmarks.root);const sixth=makeFormSix();group.add(sixth);const groundObstacles:Rect[]=[...officeObstacles,...form6Obstacles,...detail.obstacles,...landmarkObstacles,{x:-30,z:-70,w:5,d:5}];
 const solidFootprints=data.features.filter(f=>f.building&&f.id!==COURT_ID&&!wingSpecs.some(w=>w.id===f.id)).map(f=>f.id===FRONT_BUILDING_ID?{...f,points:f.points.map(([x,z])=>[x,Math.max(z,-92.3)])}:f);
 const bell=makeBell();bell.position.set(-30,.3,-70);group.add(bell);const bellAction=bellInteraction(bell.getObjectByName('Bell swing pivot')!,onBell);
 function box(w:number,h:number,d:number,x:number,y:number,z:number,c:string,parent:THREE.Object3D=group){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 function polygon(points:number[][],height:number,color:string,y=0){const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(p[0],-p[1])));const geo=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});geo.rotateX(-Math.PI/2);const m=new THREE.Mesh(geo,mat(color));m.position.y=y;m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 function line(points:number[][],color='#ebe9db'){const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p[0],p[1],p[2])));const l=new THREE.Line(g,new THREE.LineBasicMaterial({color}));group.add(l);}
 box(2200,2,2200,0,-7,0,'#dce0d5');polygon(data.boundary,5,'#bec4a4',-5);polygon(data.boundary,.25,'#b0bc8b');
 // Narrow driveways are interpretive; the campus perimeter and building footprints are georeferenced.
 box(8,.15,365,-62,.3,-28,'#c6c2af');box(6,.15,226,76,.3,-100,'#c6c2af');box(136,.15,8,6,.3,-115,'#c6c2af');box(128,.15,9,5,.3,-25,'#c6c2af');
 function carved(points:number[][],height:number,color:string,y:number,cuts=hallCuts){
  const vertices=points.slice(0,-1);
  const triangles=THREE.ShapeUtils.triangulateShape(vertices.map(p=>new THREE.Vector2(...p as [number,number])),[]);
  for(const tri of triangles){let pieces=[tri.map(i=>vertices[i])];for(const cut of cuts)pieces=pieces.flatMap(p=>subtractRect(p,cut));for(const piece of pieces)polygon(piece,height,color,y);}
 }
 const pickables:THREE.Object3D[]=[];sixth.traverse(o=>{if(o instanceof THREE.Mesh){o.userData.place='form6';}});landmarks.root.traverse(o=>{if(o instanceof THREE.Mesh){o.userData.place='clock';}});landmarks.sports.traverse(o=>{if(o instanceof THREE.Mesh)o.userData.place='sports';});bell.traverse(o=>{if(o instanceof THREE.Mesh){o.userData.place='bell';pickables.push(o);}});
 function roof(x:number,z:number,w:number,d:number,h:number){const g=new THREE.BufferGeometry();const a=[-w/2,0,-d/2,w/2,0,-d/2,0,Math.min(w*.24,3.4),-d/2,-w/2,0,d/2,w/2,0,d/2,0,Math.min(w*.24,3.4),d/2];g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,2,5,4,2,4,1,0,1,4,0,4,3]);const roofGeo=g.toNonIndexed();roofGeo.computeVertexNormals();g.dispose();const m=new THREE.Mesh(roofGeo,mat('#955b42'));m.position.set(x,h,z);m.castShadow=true;group.add(m);}
 for(const original of data.features){const f=original.id===FRONT_BUILDING_ID?{...original,points:frontageMassing(original.points)}:original;
  if(f.pitch&&!f.building){polygon(f.points,.13,f.campus?'#799759':'#b8c2a2',.28);continue;}
  if(!f.building||f.id===COURT_ID)continue;const isWing=wingSpecs.some(w=>w.id===f.id);const levels=f.levels||(f.campus?(f.building==='roof'?2:2):2);const h=levels*3.8;
  const frontBlock=f.id===FRONT_BUILDING_ID;
  if(frontBlock)carved(f.points.map(([x,z])=>[x,Math.max(z,-92.3)]),4.2,'#ece7d3',.4);
  if(frontBlock)carved(f.points,h-4.2,'#ece7d3',4.6,[hallCuts[0]]);
  const body=frontBlock?new THREE.Group():polygon(f.points,(isWing||frontBlock)?h-4.2:h,f.campus?'#ece7d3':'#c8cabe',(isWing||frontBlock)?4.6:.4);body.userData.place=f.id===FORM6_ID?'form6':f.center[1]<-115?'field':f.center[1]<-25?'classrooms':f.center[1]<60?'heritage':f.center[1]<165?'sports':'south';if(f.campus)pickables.push(body);
  polygon(f.points,.5,f.campus?'#995f48':'#b2b5a9',h+.4);
  if(f.campus){
   // Repeated window bays follow each mapped wall, including irregular wings.
   for(let i=0;i<f.points.length-1;i++){const a=f.points[i],b=f.points[i+1];const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<5||(f.id===FRONT_BUILDING_ID&&a[1]===-102.3&&b[1]===-102.3))continue;
    for(let floor=(isWing||frontBlock)?1:0;floor<levels;floor++){const band=box(len,.18,.35,(a[0]+b[0])/2,floor*3.8+3.5,(a[1]+b[1])/2,'#d7d2bd');band.rotation.y=-Math.atan2(dz,dx);
     for(let n=1;n<Math.floor(len/3);n++){const t=n/Math.floor(len/3);if(frontBlock&&inCampusHall(a[0]+dx*t,a[1]+dz*t))continue;const win=box(1.7,1.65,.18,a[0]+dx*t,floor*3.8+2,a[1]+dz*t,'#53645d');win.rotation.y=-Math.atan2(dz,dx);const frame=new THREE.Group();frame.position.copy(win.position);frame.rotation.copy(win.rotation);group.add(frame);box(.07,1.65,.23,0,0,0,'#d9dfcb',frame);box(1.7,.07,.23,0,0,0,'#d9dfcb',frame);}
    }
   }
   if(f.points.length<=16){const xs=f.points.map(p=>p[0]),zs=f.points.map(p=>p[1]);let w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);if(w<25)roof(f.center[0],f.center[1],w+1,d+1,h+.9);else if(d<25){const before=group.children.length;roof(0,0,d+1,w+1,h+.9);const r=group.children[before];r.rotation.y=Math.PI/2;r.position.x=f.center[0];r.position.z=f.center[1];}}
  }
 }
 // Pitched roof sections for the mapped connected northern academic complex.
 for(const [x,z,w,d,h] of [[7,-71,26,47,12.3],[-25,-43,39,11,12.3],[40,-42,44,12,12.3],[3,-15,124,11,8.5],[-37,16,50,9,8.5]]){if(w>d){const idx=group.children.length;roof(0,0,d,w,h);const r=group.children[idx];r.rotation.y=Math.PI/2;r.position.x=x;r.position.z=z;}else roof(x,z,w,d,h);}
 // Turf stripes and sports markings within the northern mapped grass pitch.
 for(let i=0;i<10;i++)box(112,.04,7,7,.46,-199+i*7,i%2?'#819d61':'#8aa56a');
 const fx=7,fz=-164;line([[-45,.54,-197],[59,.54,-197],[59,.54,-131],[-45,.54,-131],[-45,.54,-197]]);line([[fx,.54,-197],[fx,.54,-131]]);line(Array.from({length:65},(_,i)=>[fx+9*Math.cos(i/64*Math.PI*2),.54,fz+9*Math.sin(i/64*Math.PI*2)]));
 for(const x of [-45,59]){line([[x,.55,fz-15],[x+(x<0?16:-16),.55,fz-15],[x+(x<0?16:-16),.55,fz+15],[x,.55,fz+15]]);if(x===59)continue;box(.22,2.5,.22,x,1.7,fz-3.6,'#eee9d9');if(x===59)continue;box(.22,2.5,.22,x,1.7,fz+3.6,'#eee9d9');box(.22,.22,7.4,x,2.9,fz,'#eee9d9');}
 // Deterministic landscape, deliberately excluded from all mapped building footprints.
 function inside(x:number,z:number,p:number[][]){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;}return c;}
 const treeGeo=new THREE.IcosahedronGeometry(1,2);const trunkGeo=new THREE.CylinderGeometry(.35,.55,7,8);const foliage=new THREE.InstancedMesh(treeGeo,mat('#567749'),900);const trunks=new THREE.InstancedMesh(trunkGeo,mat('#807356'),180);const branches=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.2,1,7),mat('#807356'),540);const dummy=new THREE.Object3D();let count=0;let seed=37;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 for(let i=0;i<2400&&count<180;i++){const x=random()*165-82,z=random()*445-220;if((x>-13&&x<27&&z>-112&&z<-43)||(z<-205||((x<-57||x>73)&&z<-112))||!inside(x,z,data.boundary)||inForm6Landscape(x,z))continue;if(Math.hypot(x+30,z+70)<7)continue;if(z>-121&&z<-104)continue;if((Math.abs(z+77.6)<2&&x>-52&&x<-20)||(Math.abs(z+65.6)<2&&x>15&&x<64)||Math.abs(x+30)<2||Math.abs(x-42)<2)continue;if(data.features.some(f=>inside(x,z,f.points)))continue;if(z<-122&&x>-55&&x<70)continue;if(Math.abs(x+62)<7||Math.abs(z+25)<9)continue;const s=2+random()*2.6;for(let crown=0;crown<5;crown++){const a=crown*Math.PI*.4;dummy.position.set(x+Math.cos(a)*s*.5,8.5+(crown%2)*1.1,z+Math.sin(a)*s*.5);dummy.scale.set(s*.72,s*.65,s*.72);dummy.rotation.set(0,a,0);dummy.updateMatrix();foliage.setMatrixAt(count*5+crown,dummy.matrix);foliage.setColorAt(count*5+crown,new THREE.Color().setHSL(.24+(count%3)*.013,.26,.65+(crown%3)*.06));}dummy.position.set(x,3.5,z);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(count,dummy.matrix);for(let fork=0;fork<3;fork++){const a=fork*Math.PI*2/3+count*.7;const start=new THREE.Vector3(x,5.2,z),end=new THREE.Vector3(x+Math.cos(a)*s*.6,8.3,z+Math.sin(a)*s*.6),delta=end.clone().sub(start);dummy.position.copy(start).add(end).multiplyScalar(.5);dummy.scale.set(1,delta.length(),1);dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());dummy.updateMatrix();branches.setMatrixAt(count*3+fork,dummy.matrix);}groundObstacles.push({x,z,w:1.1,d:1.1});count++;}foliage.count=count*5;trunks.count=count;foliage.castShadow=true;trunks.castShadow=true;branches.count=count*3;branches.castShadow=true;group.add(foliage,trunks,branches);
 // A subtle boundary line makes the public-school extent legible.
 line(data.boundary.map(p=>[p[0],.7,p[1]]),'#ece4c8');
 openDisciplineConnections(group);
 group.remove(campusHall.root);const disposeSurfaces=detailSurfaces(group);batchStatic(group,pickables);group.add(campusHall.root);
 const yew=makeSleepingStudent();yew.root.position.set(-58,.4,-80.45);group.add(yew.root);
 const labels=places.slice(1).filter(p=>!p.id.endsWith('-interior')&&p.id!=='campus-walk').map((p,i)=>{const el=document.createElement('button');el.className='scene-label';el.style.display='none';el.textContent=p.name;el.setAttribute('aria-label',`Explore ${p.name}`);el.onclick=()=>onSelect(p.id);host.appendChild(el);return{el,pos:new THREE.Vector3(p.point[0],20,p.point[2])};});
 let labelsVisible=false,flight:{pos:THREE.Vector3;target:THREE.Vector3}|null=null;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function fly(pos:THREE.Vector3,target:THREE.Vector3){if(reduced){camera.position.copy(pos);controls.target.copy(target);}else flight={pos,target};}
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=[0,0],press=[0,0];const onDown=(e:PointerEvent)=>{down=[e.clientX,e.clientY];press=[...down];flight=null;if(walking){renderer.domElement.focus();renderer.domElement.setPointerCapture(e.pointerId);}};const onUp=(e:PointerEvent)=>{if(room||penalty.active||basketball.active)return;if(Math.hypot(e.clientX-press[0],e.clientY-press[1])>5)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(pickables)[0];if(hit?.object.userData.place==='bell'){if(!campusWalking||nearBell(camera.position.x,camera.position.z)){bellAction.ring();if(!campusWalking)onSelect('bell');}}else if(hit&&!campusWalking)onSelect(hit.object.userData.place);};renderer.domElement.addEventListener('pointerdown',onDown);renderer.domElement.addEventListener('pointerup',onUp);
 const onMove=(e:PointerEvent)=>{if(penalty.active||basketball.active||!walking||!renderer.domElement.hasPointerCapture(e.pointerId))return;const dx=e.clientX-down[0],dy=e.clientY-down[1];down=[e.clientX,e.clientY];camera.rotation.order='YXZ';camera.rotation.y-=dx*.004;camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-dy*.004,-1.2,1.2);camera.rotation.z=0;};
 renderer.domElement.addEventListener('pointermove',onMove);
 const outsideGround=groundValidator(data.boundary,solidFootprints.map(f=>f.points),groundObstacles);
 const validGround=(x:number,z:number)=>Boolean(disciplineThreshold(x,z,.22))||(inCampusHall(x,z)?validCampusHall(x,z):outsideGround(x,z));
 function move(direction:string,distance=.38){if(!walking||penalty.active||basketball.active)return;const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));const step=(direction==='forward'?forward:direction==='back'?forward.negate():direction==='right'?right:right.negate()).multiplyScalar(distance);const valid=campusWalking?validGround:(x:number,z:number)=>!!room&&(room!==rooms.hall||(z<17?Math.abs(x)<11.65:Math.abs(x)<5.05))&&Math.abs(x)<room.width/2-.35&&Math.abs(z)<room.depth/2-.35&&!room.obstacles.some(o=>rectBlocks(x,z,o,.12));const next=moveWithCollision({x:camera.position.x,z:camera.position.z},step.x,step.z,valid);if(room===rooms.hall&&exitsDewan(next.x,next.z)){onSelect('campus-walk','hall-door');spawn('hall-door');return;}camera.position.x=next.x;camera.position.z=next.z;}
 function spawn(place:string){if(!campusWalking)return;resetMirror();if(penalty.active)penalty.stop();if(basketball.active)basketball.stop();input.clear();const points:Record<string,number[]>={'second-gate':[66,-219,66,-210],gate:[-48,-218,-48,-200],'hall-door':[7,-111.5,7,-103],discipline:[31,-104.6,31,-97],front:[-31.6,-104.6,-31.6,-97],basketball:[basketballSpawn.x,basketballSpawn.z,basketballTarget.x,basketballTarget.z],penalty:[43.5,-164,59,-164],form6:[parkingPoint(0,13).x,parkingPoint(0,13).z,parkingPoint(0,-13).x,parkingPoint(0,-13).z],corridor:[-50.5,-77.6,-57,-77.6],east:[61.5,-86.4,68,-86.4],bell:[-38,-74,-30,-70],field:[5,-121,5,-160],clock:[7,-145,7,-103],court:[courtPoint(-18,0).x,courtPoint(-18,0).z,courtPoint(12,0).x,courtPoint(12,0).z]};const p=points[place]||points.corridor;let sx=p[0],sz=p[1];if(!validGround(sx,sz)){let found=false;for(let radius=.5;radius<=4&&!found;radius+=.5)for(let i=0;i<16;i++){const x=sx+Math.cos(i*Math.PI/8)*radius,z=sz+Math.sin(i*Math.PI/8)*radius;if(validGround(x,z)){sx=x;sz=z;found=true;break;}}if(!found)return;}camera.position.set(sx,2.08,sz);camera.lookAt(p[2],place==='clock'?9:2.08,p[3]);renderer.domElement.focus();}

 function setInside(v:boolean){resetMirror();input.clear();if(!room)return;renderer.domElement.setAttribute('aria-label',v?'Interior view. Drag to look; WASD or arrow keys to walk.':'Room overview. Drag to orbit; scroll to zoom.');walking=v;flight=null;room.shell.visible=v;controls.enabled=!v;controls.minDistance=.5;controls.maxDistance=100;camera.near=.05;camera.fov=v?(camera.aspect<1?70:58):42;camera.zoom=1;camera.updateProjectionMatrix();if(v){camera.position.set(0,1.68,room===rooms.hall?25.5:room.depth/2-1);camera.lookAt(0,1.68,-room.depth/2);camera.rotation.order='YXZ';}else{camera.position.set(room.width*.9,room.height*1.7,room.depth*1.05);controls.target.set(0,1,0);camera.zoom=Math.min(1,camera.aspect);camera.updateProjectionMatrix();controls.update();}}
 function startPenalty(){if(!campusWalking||penalty.active||basketball.active)return;input.clear();penalty.start();flight=null;camera.position.set(43.5,1.85,-164);camera.lookAt(59,1.65,-164);}
 function startBasketball(){if(!campusWalking||penalty.active)return;input.clear();basketball.start();flight=null;camera.position.set(basketballSpawn.x,2.0,basketballSpawn.z);camera.lookAt(basketballTarget.x,3.05,basketballTarget.z);}
 const key=(e:KeyboardEvent)=>{if(e.code==='KeyE'&&campusWalking&&!penalty.active&&!basketball.active&&nearBell(camera.position.x,camera.position.z)){e.preventDefault();if(!e.repeat)bellAction.ring();return;}if(e.code==='KeyE'&&campusWalking&&!penalty.active&&!basketball.active&&nearBasketball(camera.position.x,camera.position.z)){e.preventDefault();if(!e.repeat)startBasketball();return;}if(e.code==='KeyE'&&campusWalking&&!penalty.active&&!basketball.active&&nearPenaltyBall(camera.position.x,camera.position.z)){e.preventDefault();if(!e.repeat)startPenalty();return;}if(e.key==='Escape'){input.clear();return;}const d=directionFor(e);if(walking)input.keyDown(e);if(!d)return;e.preventDefault();if(walking)return;flight=null;const forward=new THREE.Vector3().subVectors(controls.target,camera.position).setY(0).normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));const step=(d==='forward'?forward:d==='back'?forward.negate():d==='right'?right:right.negate()).multiplyScalar(6);camera.position.add(step);controls.target.add(step);};
 const keyUp=(e:KeyboardEvent)=>{input.keyUp(e);input.release(`key:${e.code}`);};
 const releasePointer=(e:PointerEvent)=>input.release(`pointer:${e.pointerId}`);
 const mirrorDwell=new MirrorDwell(),mirrorRay=new THREE.Raycaster(),mirrorEye=new THREE.Vector3();
 const mirrorMessage=document.createElement('div');mirrorMessage.className='mirror-message';mirrorMessage.lang='zh';mirrorMessage.setAttribute('role','status');mirrorMessage.setAttribute('aria-atomic','true');host.appendChild(mirrorMessage);
 let mirrorShown=false;
 function showMirrorMessage(show:boolean){
  if(show===mirrorShown)return;mirrorShown=show;mirrorMessage.replaceChildren();
  if(show){
   const sentence='当年的你，现在还好吗？';
   const accessible=document.createElement('span');accessible.className='mirror-accessible';accessible.textContent=sentence;mirrorMessage.appendChild(accessible);
   let delay=0;
   for(const character of sentence){
    const span=document.createElement('span');span.className='mirror-character';span.textContent=character;span.setAttribute('aria-hidden','true');span.style.setProperty('--reveal-delay',`${delay}ms`);mirrorMessage.appendChild(span);
    delay+=character==='，'?480:190;
   }
  }
  mirrorMessage.classList.toggle('visible',show);
 }
 function resetMirror(){mirrorDwell.reset();showMirrorMessage(false);}
 function updateMirror(now:number){
  const model=campusWalking?campusHall:room===rooms.hall?rooms.hall:null;
  let looking=false;
  if(model&&walking&&!penalty.active&&!basketball.active&&!document.hidden&&document.hasFocus()&&!host.parentElement?.querySelector('.about-panel')){
   const mirror=model.root.getObjectByName('Dewan foyer mirror')!;
   mirror.updateWorldMatrix(true,false);mirrorEye.copy(camera.position);mirror.worldToLocal(mirrorEye);
   if(mirrorEye.z>.2&&mirrorEye.z<5.5&&Math.abs(mirrorEye.x)<2.25){
    camera.updateMatrixWorld();mirrorRay.setFromCamera(new THREE.Vector2(0,0),camera);
    looking=mirrorRay.intersectObject(mirror,false).some(hit=>hit.distance<6);
   }
  }
  showMirrorMessage(mirrorDwell.update(looking,now));
 }
 const clearHeld=()=>{input.clear();resetMirror();};
 renderer.domElement.addEventListener('keydown',key);window.addEventListener('keyup',keyUp);window.addEventListener('pointerup',releasePointer,true);window.addEventListener('pointercancel',releasePointer,true);window.addEventListener('blur',clearHeld);document.addEventListener('visibilitychange',clearHeld);renderer.domElement.addEventListener('blur',clearHeld);
 const resize=new ResizeObserver(()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.fov=walking?(camera.aspect<1?70:58):42;camera.zoom=walking?1:Math.min(1,camera.aspect);camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);});resize.observe(host);
 let nearbyPenalty=false,nearbyBasketball=false,nearbyBell=false;let raf=0,lastTime=performance.now();function tick(){raf=requestAnimationFrame(tick);const now=performance.now(),dt=Math.min((now-lastTime)/1000,.05);lastTime=now;penalty.update(dt);basketball.update(dt);const nearHoop=campusWalking&&!penalty.active&&!basketball.active&&nearBasketball(camera.position.x,camera.position.z);if(nearHoop!==nearbyBasketball){nearbyBasketball=nearHoop;onBasketballNearby(nearHoop);}bellAction.update(dt);const atBell=campusWalking&&!penalty.active&&!basketball.active&&nearBell(camera.position.x,camera.position.z);if(atBell!==nearbyBell){nearbyBell=atBell;onBellNearby(atBell);}const nearBall=campusWalking&&!penalty.active&&!basketball.active&&nearPenaltyBall(camera.position.x,camera.position.z);if(nearBall!==nearbyPenalty){nearbyPenalty=nearBall;onPenaltyNearby(nearBall);}const vector=input.vector;if(walking){const speed=(input.sprint?6:3)*dt;if(vector.y)move(vector.y<0?"forward":"back",Math.abs(vector.y)*speed);if(vector.x)move(vector.x<0?"left":"right",Math.abs(vector.x)*speed);}if(flight){camera.position.lerp(flight.pos,.065);controls.target.lerp(flight.target,.065);if(camera.position.distanceTo(flight.pos)<.2)flight=null;}if(campusWalking){sun.target.position.set(camera.position.x,0,camera.position.z);sun.position.set(camera.position.x-100,goldenLight?60:180,camera.position.z+100);}if(!walking)controls.update();yew.update(dt);student.update(camera,walking&&!penalty.active&&!basketball.active,dt);updateMirror(now);renderer.render(scene,camera);for(const l of labels){const p=l.pos.clone().project(camera);const visible=!walking&&!room&&labelsVisible&&p.z<1&&p.x>-1&&p.x<1&&p.y>-1&&p.y<1;l.el.style.display=visible?'flex':'none';l.el.style.left=`${(p.x*.5+.5)*host.clientWidth}px`;l.el.style.top=`${(-p.y*.5+.5)*host.clientHeight}px`;}}tick();
 return {async exportBlender(){
 const {exportBlender}=await import('./export-blender');
 const uniform=student.root.clone(true);uniform.name='Student in white uniform and green shorts';uniform.visible=true;uniform.position.set(7,.4,-103);uniform.rotation.y=0;
 const campus=group.clone(true);campus.name='Campus architecture and landscape';
 const football=penalty.root.clone(true);football.name='Penalty football and goalkeeper';
 const hoops=basketball.root.clone(true);hoops.name='Basketball activity';
 return exportBlender([campus,football,hoops,uniform]);
 },setJoystick(x,y){if(walking&&!penalty.active&&!basketball.active)input.setAnalog(x,y);else input.setAnalog(0,0);},startBasketball,stopBasketball(){basketball.stop();spawn('basketball');},aimBasketball:basketball.aim,shootBasketball:basketball.shoot,ringBell(){if(!penalty.active&&!basketball.active&&(!campusWalking||nearBell(camera.position.x,camera.position.z)))bellAction.ring();},startPenalty(){if(penalty.active)penalty.stop();startPenalty();},stopPenalty(){penalty.stop();spawn('field');},aimPenalty:penalty.aim,kickPenalty:penalty.shoot,setInside,move,spawn,holdMove(direction,active,source){if(!active||walking)input.hold(direction,active,source);},focus(id){
 resetMirror(); if(penalty.active)penalty.stop();if(basketball.active)basketball.stop();input.clear();campusWalking=false;sun.target.position.set(0,0,0);
 flight=null;rooms.classroom.root.visible=false;rooms.hall.root.visible=false;
 room=id==='classroom-interior'?rooms.classroom:id==='hall-interior'?rooms.hall:null;group.visible=!room;penalty.root.visible=!room;basketball.root.visible=!room;controls.autoRotate=false;
 if(id==='campus-walk'){Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55});sun.shadow.camera.updateProjectionMatrix();campusWalking=true;walking=true;controls.enabled=false;flight=null;scene.background=new THREE.Color('#cddfdc');scene.fog=new THREE.Fog('#dce6de',220,750);camera.near=.05;camera.fov=camera.aspect<1?70:65;camera.zoom=1;camera.updateProjectionMatrix();renderer.domElement.setAttribute('aria-label','First-person campus. Drag to look, hold WASD or arrows to walk. Shift to move faster.');spawn('corridor');return;}
 scene.background=new THREE.Color('#e6e9e1');

 if(room){room.root.visible=true;scene.fog=null;sun.position.set(-8,25,12);Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30});sun.shadow.camera.updateProjectionMatrix();setInside(true);return;}
 walking=false;renderer.domElement.setAttribute('aria-label','Interactive 3D campus. Drag to orbit, right-drag to pan, scroll to zoom. Arrow keys pan.');controls.enabled=true;controls.minDistance=id==='bell'?2:28;controls.maxDistance=850;camera.near=.2;camera.fov=42;camera.zoom=Math.min(1,camera.aspect);camera.updateProjectionMatrix();scene.fog=new THREE.Fog('#e6e9e1',700,1700);sun.position.set(goldenLight?-240:-180,goldenLight?100:320,160);Object.assign(sun.shadow.camera,{left:-330,right:330,top:330,bottom:-330});sun.shadow.camera.updateProjectionMatrix();
 const p=places.find(p=>p.id===id)||places[0];const t=new THREE.Vector3(...p.point);if(camera.position.length()<40&&id!=='bell'){camera.position.set(260,355,-470);controls.target.set(0,0,-15);}fly(id==='overview'?new THREE.Vector3(260,355,-470):t.clone().add((id==='gate'||id==='second-gate')?new THREE.Vector3(7,10,-24):id==='bell'?new THREE.Vector3(13,9,17):id==='clock'?new THREE.Vector3(8,16,-95):id==='field'?new THREE.Vector3(65,95,-105):id==='form6'?new THREE.Vector3(68,60,65):id==='sports'?new THREE.Vector3(40,30,50):new THREE.Vector3(100,115,135)),id==='bell'?t.clone().setY(4):t);},top(){fly(new THREE.Vector3(0,590,1),new THREE.Vector3(0,0,-15));},zoom(amount){if(walking){move(amount<1?'forward':'back');return;}flight=null;const offset=camera.position.clone().sub(controls.target);offset.multiplyScalar(amount);offset.clampLength(controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(offset);},setTour(v){controls.autoRotate=!walking&&!room&&v;},setLight(v){goldenLight=v;sun.color.set(v?'#ffc27f':'#fff0d6');if(!room)sun.position.set(v?-240:-180,v?100:320,160);ambient.intensity=v?1.7:2.6;renderer.toneMappingExposure=v?1.1:1.25;},setLabels(v){labelsVisible=v;},dispose(){mirrorMessage.remove();yew.dispose();campusHall.dispose?.();rooms.hall.dispose?.();bellAction.dispose();disposeSurfaces();cancelAnimationFrame(raf);resize.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',onDown);renderer.domElement.removeEventListener('pointerup',onUp);renderer.domElement.removeEventListener('keydown',key);renderer.domElement.removeEventListener('pointermove',onMove);input.clear();window.removeEventListener('keyup',keyUp);window.removeEventListener('pointerup',releasePointer,true);window.removeEventListener('pointercancel',releasePointer,true);window.removeEventListener('blur',clearHeld);document.removeEventListener('visibilitychange',clearHeld);renderer.domElement.removeEventListener('blur',clearHeld);scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{if(m instanceof THREE.MeshStandardMaterial)m.map?.dispose();m.dispose();});}});renderer.dispose();labels.forEach(l=>l.el.remove());renderer.domElement.remove();}};
}
