import fs from 'node:fs';
const raw=JSON.parse(fs.readFileSync('data/osm-campus.json','utf8'));
const origin={lat:5.4032,lon:100.2952};
const project=p=>[+( (p.lon-origin.lon)*111320*Math.cos(origin.lat*Math.PI/180)).toFixed(2),+((origin.lat-p.lat)*111320).toFixed(2)];
const boundary=raw.elements.find(e=>e.id===165209027).geometry.map(project);
function inside([x,y],p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;}return c;}
const features=raw.elements.filter(e=>e.tags.building||e.tags.leisure==='pitch').map(e=>{const points=e.geometry.map(project);const center=project({lat:(e.bounds.minlat+e.bounds.maxlat)/2,lon:(e.bounds.minlon+e.bounds.maxlon)/2});return {id:e.id,points,center,campus:inside(center,boundary),building:e.tags.building||null,pitch:e.tags.leisure==='pitch',levels:Number(e.tags['building:levels'])||null};}).filter(e=>e.center[0]>-170&&e.center[0]<170&&e.center[1]>-245&&e.center[1]<245);
fs.writeFileSync('src/components/campus-data.json',JSON.stringify({origin,boundary,features},null,2));
console.log(features.filter(e=>e.campus&&e.building).length,'campus building footprints');
