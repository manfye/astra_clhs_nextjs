import * as THREE from 'three';
import {memorialStudy as layout} from '../../data/memorial-study.mjs';

// Traced silhouette and relief regions in source-photo pixels. Projection mapping
// retains the actual inscription rather than generating invented memorial text.
const outline=[[170,1280],[170,1220],[182,1190],[182,1035],[195,1010],[207,515],[214,497],[213,430],[187,398],[181,371],[230,364],[250,303],[283,242],[331,190],[382,154],[423,139],[409,88],[428,83],[455,104],[468,70],[494,46],[498,17],[513,8],[529,8],[543,18],[548,47],[574,66],[593,99],[617,78],[632,75],[623,127],[669,147],[715,181],[754,224],[786,274],[809,326],[819,357],[870,357],[858,381],[828,401],[814,430],[812,487],[829,500],[842,1010],[858,1024],[851,1042],[858,1190],[873,1233],[873,1280]];
const leftPier=[[205,508],[328,508],[333,1004],[194,1004]];
const rightPier=[[713,500],[831,500],[842,1007],[716,1007]];
const crest=[[429,153],[412,88],[428,83],[455,104],[469,70],[497,44],[498,17],[513,8],[529,8],[543,18],[548,47],[574,66],[593,99],[617,78],[632,75],[612,151],[617,175],[605,207],[575,226],[504,235],[455,223],[429,204],[420,178]];

export function addMemorialStudy(root,texture){
 const group=new THREE.Group();group.name='Memorial / photo-projected foyer relief study';group.position.set(layout.x,layout.y,layout.z);
 texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
 // The photo contains its own illumination: restrained physical reflectance
 // keeps the original lettering legible without treating it as a glowing screen.
 const face=new THREE.MeshStandardMaterial({map:texture,roughness:.9,metalness:0});
 const edge=new THREE.MeshStandardMaterial({color:'#61523a',roughness:.88,metalness:.12});
 const plaster=new THREE.MeshStandardMaterial({color:'#c5c1ac',roughness:.9});
 function shape(points){const s=new THREE.Shape();points.forEach(([x,y],i)=>s[i?'lineTo':'moveTo']((x-layout.centreX)*layout.scale,(layout.height-y)*layout.scale));s.closePath();return s;}
 function relief(points,depth){
  const s=shape(points),front=new THREE.ShapeGeometry(s);
  const p=front.getAttribute('position'),uv=front.getAttribute('uv');
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)/layout.scale+layout.centreX)/layout.width,p.getY(i)/layout.scale/layout.height);
  const plate=new THREE.Mesh(front,face);plate.position.z=depth+.001;plate.receiveShadow=true;group.add(plate);
  const sides=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,steps:1,curveSegments:12}),edge);sides.castShadow=true;sides.receiveShadow=true;group.add(sides);
 }
 // Neutral backing covers only the rear of the existing partition. Its front
 // mirror and side paths are untouched; the relief uses the existing solid area.
 const backing=new THREE.Mesh(new THREE.BoxGeometry(4.58,3.3,.015),plaster);backing.position.set(0,1.65,-.012);backing.receiveShadow=true;group.add(backing);
 relief(outline,.025);relief(leftPier,.065);relief(rightPier,.065);relief(crest,.12);
 root.add(group);return group;
}
