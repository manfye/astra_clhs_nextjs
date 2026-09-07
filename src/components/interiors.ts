import * as THREE from 'three';

/** Photo-inspired studies, not surveyed rooms or verified campus placements. */
export function workshop(root: THREE.Group) {
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const material = (color: string) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .78 }));
    return materials.get(color)!;
  };
  const mesh = (geometry: THREE.BufferGeometry, color: string, x=0, y=0, z=0, parent: THREE.Object3D=root) => {
    const object = new THREE.Mesh(geometry, material(color));
    object.position.set(x,y,z); object.castShadow=true; object.receiveShadow=true; parent.add(object); return object;
  };
  const box = (w:number,h:number,d:number,x:number,y:number,z:number,color:string,parent:THREE.Object3D=root) => {
    const object=mesh(cube,color,x,y,z,parent);object.scale.set(w,h,d);return object;
  };
  const tube = (points:THREE.Vector3[],radius:number,color:string,parent:THREE.Object3D=root) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,radius,8,false),color,0,0,0,parent);
  const text = (label:string,w:number,h:number,x:number,y:number,z:number,color='#2a352f',background='#e5dfcc') => {
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.max(128,Math.min(1024,Math.round(1024*h/w)));
    const ctx=canvas.getContext('2d')!;ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle=color;const fontSize=Math.floor(Math.min(canvas.height*.65,canvas.width/Math.max(label.length,1)*1.1));ctx.font=`${fontSize}px Georgia, serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,canvas.width/2,canvas.height/2,canvas.width*.93);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const object=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:texture,roughness:.9}));object.position.set(x,y,z);root.add(object);return object;
  };
  return {box,mesh,tube,text};
}

export function makeBell() {
  const root=new THREE.Group();root.name='Photo-inspired iconic bell';
  const {mesh,tube,box}=workshop(root);const gold='#d2bc70';
  // Two broad circular masonry steps, with small concrete feet beneath the three legs.
  for(const [r,h,y] of [[3.7,.16,.08],[3.15,.32,.32]])mesh(new THREE.CylinderGeometry(r,r,h,96),'#c5c2af',0,y,0);
  for(let i=0;i<64;i++){const a=i*Math.PI/32;const seam=box(.012,.008,.48,Math.cos(a)*3.4,.163,Math.sin(a)*3.4,'#9e9d8e');seam.rotation.y=Math.PI/2-a;}
  const ring=(r:number,y:number,t=.055)=>{const m=mesh(new THREE.TorusGeometry(r,t,12,96),gold,0,y,0);m.rotation.x=Math.PI/2;};
  const radial=(a:number,r:number,y:number)=>new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
  // The tall tripod narrows at the bell and opens slightly beneath the crown.
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3+Math.PI/6;
    const foot=radial(a,1.92,.65);box(.5,.34,.5,foot.x,.65,foot.z,'#acae9c');
    tube([radial(a,1.92,.8),radial(a,1.4,3.2),radial(a,1.03,5.7),radial(a,1.2,8.8)],.105,gold);
    // Lower inverted arch connecting adjacent legs, leaving a clear open centre.
    const next=a+Math.PI*2/3;
    tube([radial(a,1.75,1.1),radial(a,1.03,3.7),radial(a+Math.PI/3,.64,4.65),radial(next,1.03,3.7),radial(next,1.75,1.1)],.055,gold);
  }
  ring(1.08,5.05);ring(1.03,5.65);ring(1.02,6.9);ring(1.18,7.55);
  // Wide crown: oval loops sit radially around a gently flared circular band.
  ring(1.48,8.83);ring(1.78,9.8);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;const points:THREE.Vector3[]=[];
    for(let j=0;j<=48;j++){
      const t=j*Math.PI/24,y=9.315+.46*Math.sin(t),r=1.48+(y-8.83)/.97*.3;
      const tangent=.39*Math.cos(t);
      points.push(new THREE.Vector3(Math.cos(a)*r-Math.sin(a)*tangent,y,Math.sin(a)*r+Math.cos(a)*tangent));
    }
    tube(points,.035,gold);
  }
  // Hanging support, small bronze bell and its flared lip.
  tube([new THREE.Vector3(-1,6.9,0),new THREE.Vector3(0,6.9,0),new THREE.Vector3(1,6.9,0)],.045,gold);
  tube([new THREE.Vector3(0,6.9,0),new THREE.Vector3(0,6.37,0)],.035,'#776d52');
  const profile=[[.08,.78],[.15,.73],[.2,.62],[.23,.38],[.32,.14],[.43,.055],[.46,.04],[.46,0],[.38,.02],[.27,.13],[.18,.4],[.14,.65]].map(p=>new THREE.Vector2(p[0],p[1]));
  const bell=mesh(new THREE.LatheGeometry(profile,64),'#80735a',0,5.59,0);
  (bell.material as THREE.MeshStandardMaterial).metalness=.65;(bell.material as THREE.MeshStandardMaterial).roughness=.38;
  const clapper=mesh(new THREE.SphereGeometry(.08,20,12),'#594e39',0,5.64,0);
  const stem=tube([new THREE.Vector3(0,6.25,0),new THREE.Vector3(0,5.65,0)],.025,'#594e39');
  const pivot=new THREE.Group();pivot.name='Bell swing pivot';pivot.position.y=6.37;root.add(pivot);root.updateMatrixWorld(true);
  for(const part of [bell,clapper,stem])pivot.attach(part);
  root.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial&&o.material.color.getHexString()===new THREE.Color(gold).getHexString()){o.material.metalness=.42;o.material.roughness=.36;}});
  return root;
}

export type InteriorModel={dispose?:()=>void;root:THREE.Group;shell:THREE.Group;width:number;depth:number;height:number;obstacles:{x:number;z:number;w:number;d:number}[]};
export function makeInterior(kind:'classroom'|'hall', connected=false):InteriorModel {
  const hall=kind==='hall';const width=hall?24:10,depth=hall?36:12,height=hall?9:4.2;
  const root=new THREE.Group();root.name=kind;const shell=new THREE.Group();root.add(shell);
  const {box,mesh,tube,text}=workshop(root);const obstacles:InteriorModel['obstacles']=[];
  box(width+.5,.18,depth+.5,0,-.09,0,hall?'#497d6c':'#b9b6a5');
  // Ceiling and near wall are removable for the dollhouse view.
  box(width,.16,depth,0,height,0,'#e1dfd0',shell);
  box(width,height,.2,0,height/2,depth/2,'#e7e2d0',shell);
  box(width,height,.2,0,height/2,-depth/2,'#e6e0cd');
  for(const side of [-1,1]){
    if(connected&&side===1){box(.2,1,9.6,5,.5,-1.2,'#dedbc9');box(.2,1,.8,5,.5,5.6,'#dedbc9');}else box(.2,1,depth,side*width/2,.5,0,'#dedbc9');box(.2,height-3.1,depth,side*width/2,(height+3.1)/2,0,'#eee8d7');
    const bays=hall?10:4,step=depth/bays;
    for(let i=0;i<bays;i++){const z=-depth/2+step*(i+.5);
      if(connected&&side===1&&i===bays-1){
        box(.22,2.1,.6,5,2.05,3.3,'#eee8d7');box(.22,2.1,.8,5,2.05,5.6,'#eee8d7');
        box(.22,.55,1.6,5,2.825,4.4,'#eee8d7');
        for(const dz of [3.56,5.24])box(.28,2.65,.07,5,1.325,dz,'#76644c');
        box(.28,.08,1.75,5,2.64,4.4,'#76644c');
        box(1.6,2.5,.07,4.2,1.25,3.6,'#856747');box(.07,.08,.12,3.52,1.05,3.66,'#b5aa76');continue;
      }
      box(.24,2.2,.2,side*width/2,2.1,z-step/2,'#d5d4c4');
      box(.08,2.05,step-.28,side*width/2,2.05,z,'#b9d3c5');
      for(const y of [1.05,1.65,2.25,3.05])box(.15,.055,step-.2,side*(width/2-.07),y,z,'#f0eddf');
      for(const offset of [-.3,.3])box(.16,2.1,.05,side*(width/2-.08),2.07,z+offset*step,'#eeecdf');
      // Folded forest-green curtains; narrow folds leave the window visible.
      for(const end of [-1,1])for(let fold=0;fold<4;fold++)box(.12+(fold%2)*.1,2.38,.09,side*(width/2-.19),2.1,z+end*(step/2-.28)+fold*.06,'#295d51');
      if(hall){box(.4,height,.35,side*(width/2-.25),height/2,z-step/2,'#f0eddf');box(.3,.15,1.4,side*(width/2-.4),3.55,z,'#fff5db');}
    }
  }
  const chairShape=new THREE.Shape();chairShape.moveTo(-.22,0);chairShape.lineTo(.22,0);chairShape.lineTo(.22,.22);chairShape.quadraticCurveTo(.22,.38,0,.38);chairShape.quadraticCurveTo(-.22,.38,-.22,.22);chairShape.closePath();const handhold=new THREE.Path();handhold.absellipse(0,.255,.085,.038,0,Math.PI*2,true);chairShape.holes.push(handhold);const chairBack=new THREE.ExtrudeGeometry(chairShape,{depth:.045,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:2,steps:1});
  const desk=(x:number,z:number,blue:boolean)=>{
    const w=hall?.72:1.05,d=hall?.5:.58;
    box(w,.055,d,x,.78,z,hall?'#ad8050':'#53564e');
    for(const dx of [-w*.4,w*.4])for(const dz of [-d*.37,d*.37])box(.035,.75,.035,x+dx,.375,z+dz,'#3a443f');
    box(w*.88,.025,d*.7,x,.52,z,'#444b45');
    const seatColor=blue?'#238399':'#a5ada4';const cz=z+.65;
    box(.43,.055,.43,x,.44,cz,seatColor);mesh(chairBack,seatColor,x,.51,cz+.19);
    for(const dx of [-.17,.17])for(const dz of [-.17,.17])box(.032,.43,.032,x+dx,.215,cz+dz,'#4c5752');
    obstacles.push({x,z:z+.26,w:w+.12,d:1.16});
  };
  if(!hall){
    // Five rows with a clear central aisle and room around the teacher's table.
    for(let r=0;r<5;r++)for(const x of [-3.7,-2.35,-1,1,2.35,3.7])desk(x,-2.8+r*1.45,true);
    box(2.2,.075,.85,0,.85,-4.7,'#686657');for(const x of [-.9,.9])box(.08,.83,.6,x,.42,-4.7,'#444b43');obstacles.push({x:0,z:-4.7,w:2.4,d:1});
    box(7.7,1.6,.12,0,2.05,-5.83,'#716c58');box(7.48,1.4,.05,0,2.05,-5.74,'#e7ebe0');
    box(2.8,1.75,.16,0,2.12,-5.6,'#2a3330');
    text('CHUNG LING  /  鍾靈',2.57,.44,0,2.52,-5.5,'#294b5c','#c2dce0');
    text('A place to learn, together.',2.57,.75,0,1.96,-5.5,'#3e6372','#c2dce0');
    text('WELCOME BACK',2.1,.42,-2.45,2.5,-5.69,'#5b6d65','#e7ebe0');
    for(let i=0;i<4;i++)box(1.2-i*.1,.013,.01,-2.45,2.15-i*.18,-5.68,'#879789');
    box(.9,1.25,.05,4.2,2.15,-5.8,'#d9dbcc');
    for(const x of [-2.8,2.8])for(const z of [-3,2.5]){
      box(.7,.055,.14,x,3.93,z,'#fff5da');
      tube([new THREE.Vector3(x,4,z),new THREE.Vector3(x,3.55,z)],.025,'#756f60');
      mesh(new THREE.CylinderGeometry(.13,.13,.14,12),'#dddacc',x,3.5,z);
      for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const blade=box(.7,.025,.15,x+Math.cos(a)*.35,3.45,z+Math.sin(a)*.35,'#d2d0bf');blade.rotation.y=-a;}
    }
    for(let x=-5;x<=5;x++)box(.008,.004,12,x,.006,0,'#969c8e');for(let z=-6;z<=6;z++)box(10,.004,.008,0,.006,z,'#969c8e');
  }else{
    // Exam seating and court markings follow the supplied hall photo, counts are illustrative.
    for(let r=0;r<11;r++)for(const x of [-9,-7,-5,-3,3,5,7,9])desk(x,-12+r*2.4,false);
    for(const x of [-8,-.03,8])box(.045,.008,29,x,.012,0,'#e2dfc9');
    for(const z of [-14,-7,0,7,14])box(16,.008,.045,0,.012,z,'#e2dfc9');
    for(const z of [-7,7])for(const x of [-4,4]){box(6.1,.009,.04,x,.013,z-3.35,'#e2dfc9');box(6.1,.009,.04,x,.013,z+3.35,'#e2dfc9');}
    box(width-.4,5.2,.15,0,6.3,-17.83,'#a28b66');
    for(let y=3.8;y<9;y+=.48)box(width-.4,.025,.04,0,y,-17.73,'#897354');
    box(width-.1,.5,1.1,0,4,-17.2,'#e7e4d5');
    box(18,1.15,.12,0,5.6,-17.62,'#345b49');for(let x=-9;x<=9;x+=3)box(.075,1.22,.1,x,5.6,-17.5,'#e6e3cd');
    text('愛  吾  鍾  靈',10,1,0,4.55,-17.48,'#332f26','#ad9671');
    box(3,2.8,.12,0,1.4,-17.7,'#768879');box(.08,2.7,.16,0,1.35,-17.55,'#d7d8c4');
    for(const x of [-8,-7.3,-6.6])for(let i=0;i<12;i++){box(.53,.055,.5,x,.2+i*.17,-16,'#874c42');box(.5,.35,.05,x,.4+i*.17,-16.22,'#874c42');}
    for(let z=-14;z<=14;z+=5.6){box(width,.3,.25,0,7.8,z,'#ece9d8',shell);for(const x of [-7,7])box(1.8,.06,.3,x,7.58,z,'#fff3d0',shell);}
  }
  const light=new THREE.HemisphereLight('#fff6df','#78897a',2);root.add(light);
  const fill=new THREE.PointLight('#fff0d3',hall?450:65,hall?60:22,2);fill.position.set(0,height-.7,0);root.add(fill);
  root.visible=false;
  return {root,shell,width,depth,height,obstacles};
}
