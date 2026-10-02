import {courtyardCanopy as layout} from '../../data/comprehensive-building-study.mjs';
import * as THREE from 'three';
/** Aerial-informed roof cover; material, span and shallow pitch are inferred. */
export function addCourtyardCanopy(root){
 const group=new THREE.Group();group.name='Comprehensive courtyard / approximate roof cover';
 const metal=new THREE.MeshStandardMaterial({color:'#bac5c1',roughness:.66,metalness:.25});
 const sheet=new THREE.MeshStandardMaterial({color:'#b9cfca',roughness:.48,metalness:.12,transparent:true,opacity:.64,side:THREE.DoubleSide,depthWrite:false});
 const {roofY,rise,minX,maxX}=layout;
 const north=x=>new THREE.Vector3(x,roofY,layout.northZ),south=x=>new THREE.Vector3(x,roofY,layout.southIntercept+layout.southSlope*x);
 const ridge=x=>north(x).add(south(x)).multiplyScalar(.5).add(new THREE.Vector3(0,rise,0));
 function panel(points){const positions=[];for(const i of [0,1,2,0,2,3])positions.push(...points[i].toArray());const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,sheet);mesh.name='light-transmitting canopy sheet';mesh.receiveShadow=true;group.add(mesh);}
 panel([north(minX),north(maxX),ridge(maxX),ridge(minX)]);
 panel([ridge(minX),ridge(maxX),south(maxX),south(minX)]);
 const beams=[];
 function beam(a,b,width){const mid=a.clone().add(b).multiplyScalar(.5),delta=b.clone().sub(a);beams.push(new THREE.Matrix4().compose(mid,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize()),new THREE.Vector3(width,delta.length(),width)));}
 for(let x=minX;x<=maxX;x+=3){beam(north(x),ridge(x),.075);beam(ridge(x),south(x),.075);for(const point of [north(x),south(x)])beam(point.clone().setY(layout.supportY),point,.10);}
 for(const edge of [north,south,ridge])beam(edge(minX),edge(maxX),.11);
 const frame=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),metal,beams.length);beams.forEach((m,i)=>frame.setMatrixAt(i,m));frame.name='canopy ribs and edge beams';frame.castShadow=frame.receiveShadow=true;group.add(frame);
 root.add(group);return group;
}
