/**
 * Sculpts the undead's body parts and writes blender/game/zombie/zombie-parts.glb.
 * Each part sits in the frame of its own joint, exactly like the simple shapes in outbreak-horde.mjs
 * that stand in until this file arrives. Every part has a lighter copy for phones.
 * Usage: node scripts/build-zombie.mjs [output.glb]
 */
import fs from 'node:fs';
import * as THREE from 'three';
import {hypot,min,max,abs,sin,cos,exp,clamp,mix,step,join,cutOut,ball,egg,rod,along,studio} from './sculpt.mjs';
const output=process.argv[2]??new URL('../blender/game/zombie/zombie-parts.glb',import.meta.url);
const rgb=h=>new THREE.Color(h).toArray(),blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const grain=(x,y,z,k)=>sin(x*k+1.7)*sin(y*k*1.13+.4)*sin(z*k*.93+2.2),rough=(x,y,z,k)=>.6*grain(x,y,z,k)+.4*grain(z+1,x,y,k*2.3);
const SKIN=rgb('#94a47f'),PALE=rgb('#b3b893'),BRUISE=rgb('#55604f'),VEIN=rgb('#4b5a4c'),FLESH=rgb('#6d2a25'),RAW=rgb('#8d3a30'),BONE=rgb('#cfc6a3'),BLOOD=rgb('#35100d'),DARK=rgb('#0f0b0a'),CLOTH=rgb('#77736a'),GRIME=rgb('#474238'),TROUSER=rgb('#4b5058'),MUD=rgb('#37332b'),HAIR=rgb('#1d1916'),LEATHER=rgb('#231e1a');

// --- head
const EYE=[.043,.137,.090];
function skull(X,y,z){
 const x=abs(X);
 let d=egg(x,y,z,[0,.168,-.004],[.098,.112,.118]);
 d=join(d,egg(x,y,z,[0,.092,.030],[.076,.088,.082]),.032);
 d=join(d,rod(x,y,z,[.010,.166,.102],[.066,.163,.076],.0125,.0105),.016);
 d=join(d,egg(x,y,z,[.060,.098,.066],[.023,.0115,.027]),.013);
 d=cutOut(d,egg(x,y,z,[.064,.052,.064],[.021,.028,.034]),.018);
 d=cutOut(d,egg(x,y,z,[.092,.165,.050],[.018,.030,.036]),.020);
 d=join(d,egg(x,y,z,[0,.004,.050],[.054,.026,.052]),.020);d=join(d,egg(x,y,z,[0,-.004,.088],[.026,.017,.017]),.016);
 d=join(d,rod(x,y,z,[.060,.058,.020],[.040,.002,.052],.012,.010),.018);
 d=cutOut(d,egg(x,y,z,[EYE[0],EYE[1],.108],[.0235,.0195,.030]),.010);
 // The nose has rotted away to its bridge.
 d=join(d,rod(x,y,z,[0,.150,.098],[0,.112,.117],.0070,.0085),.012);
 d=cutOut(d,egg(X,y,z,[.0085,.094,.112],[.0068,.0145,.020]),.004);d=cutOut(d,egg(X,y,z,[-.0075,.096,.112],[.0060,.0115,.020]),.004);
 d=cutOut(d,egg(X,y,z,[.004,.0385,.108],[.037,.0235,.052]),.008);
 const ear=egg(x-.100+(-z)*.3,y-.120,z+.012+(y-.12)*.25,[0,0,0],[.008,X>0?.030:.019,.018]);d=join(d,cutOut(ear,egg(x-.1+(-z)*.3,y-.122,z+.01,[.009,0,.002],[.007,.017,.010]),.004),.008);
 let neck=rod(x,y,z,[0,.075,-.022],[0,-.075,-.022],.045,.050);neck=join(neck,rod(x,y,z,[.050,.06,-.018],[.014,-.07,.024],.0075,.007),.014);neck=join(neck,rod(x,y,z,[0,.02,.018],[0,-.06,.026],.011,.012),.014);
 d=join(d,max(neck,-.062-y),.022);
 // Part of the scalp is gone.
 d=cutOut(d,egg(X,y,z,[-.066,.262,.030],[.040,.032,.048]),.007);
 return d+.0016*rough(X,y,z,58)+.0008*rough(X,y,z,140);
}
const wound=(X,y,z)=>exp(-(((X+.062)/.044)**2+((y-.250)/.034)**2+((z-.030)/.050)**2)*1.1);
function headSkin(X,y,z){
 const x=abs(X);let c=blend(SKIN,PALE,.45*step(-.2,.7,rough(X,y,z,31)));c=blend(c,BRUISE,.55*step(.25,.8,rough(X+2,y,z,23)));
 const vein=abs(sin(X*74+3.1*sin(y*39)+1.8*sin(z*51)));c=blend(c,VEIN,.55*step(.10,.0,vein)*step(.02,.09,y));
 c=blend(c,rgb('#2c2a26'),.82*exp(-(((x-EYE[0])/.027)**2+((y-EYE[1])/.023)**2)*1.1)*step(.05,.085,z));
 const mouth=exp(-(((X-.004)/.043)**2+((y-.0385)/.027)**2))*step(.045,.08,z);c=blend(c,RAW,.8*step(.22,.50,mouth));c=blend(c,DARK,step(.55,.8,mouth)*step(.112,.094,z));
 c=blend(c,BLOOD,.75*step(.45,.8,sin(X*170+1)*.5+.5)*step(.028,.012,y)*step(-.05,0,y)*step(.04,.09,z));
 c=blend(c,DARK,.9*exp(-(((x-.008)/.0085)**2+((y-.095)/.015)**2))*step(.09,.11,z));
 const w=wound(X,y,z);c=blend(c,FLESH,step(.30,.46,w));c=blend(c,BONE,step(.72,.84,w));return c;
}
const teeth=(X,y,z)=>{let d=1;for(let i=-3;i<=3;i++){if(i===2)continue;const a=i*.27,px=.004+sin(a)*.036,pz=.056+cos(a)*.043;d=min(d,egg(X,y,z,[px,.0560,pz],[.0044,i%3?.0095:.0120,.0036]));if(i!==-1)d=min(d,egg(X,y,z,[px+.002,.0195,pz-.003],[.0042,.0088,.0036]));}return d;};
const strand=[];{let seed=5;const r=()=>(seed=seed*16807%2147483647)/2147483647;for(let i=0;i<34;i++){const a=.9+r()*4.5,h=.21+r()*.055,out=.100+r()*.006;const p=[sin(a)*out*.86,h,cos(a)*out-.004],l=.05+r()*.085;if(p[2]>.055||p[0]<-.02&&p[2]>-.03&&p[1]>.22)continue;strand.push([p,[p[0]*1.16,p[1]-l*.5,p[2]*1.12-.006],[p[0]*1.12+(r()-.5)*.03,p[1]-l,p[2]*1.12-.004],.0085+r()*.006]);}}
const hair=(X,y,z)=>{let d=1;for(const [a,b,c,r] of strand)d=join(d,min(rod(X,y,z,a,b,r,r*.7),rod(X,y,z,b,c,r*.7,.0014)),.005);return d+.0009*sin(X*330+y*70)*sin(z*300);};
const eyes=(X,y,z)=>ball(abs(X),y,z,EYE,.0148);

// --- trunk, from the hips up
const rows=[[-.06,.150,.110],[.08,.146,.104],[.24,.158,.110],[.40,.190,.122],[.52,.196,.116],[.585,.150,.092],[.64,.080,.068],[.70,.058,.058]];
const girth=y=>{if(y<=rows[0][0])return rows[0];for(let i=1;i<rows.length;i++)if(y<rows[i][0]){const t=step(rows[i-1][0],rows[i][0],y);return rows[i-1].map((v,k)=>mix(v,rows[i][k],t));}return rows.at(-1);};
const oval=(x,y,z,grow=0)=>{const [,w,t]=girth(y),a=w+grow,b=t+grow;return ((abs(x/a)**2.25+abs(z/b)**2.25)**(1/2.25)-1)*min(a,b);};
const HOLE=[.078,.350,.115],hole=(x,y,z)=>egg(x,y,z,HOLE,[.080,.098,.09])+.012*sin(Math.atan2(y-HOLE[1],x-HOLE[0])*7)+.006*sin(Math.atan2(y-HOLE[1],x-HOLE[0])*13+1);
function flesh(X,y,z){
 const x=abs(X);let d=max(oval(X,y,z),.02-y,y-.70);d=join(d,rod(x,y,z,[.10,.575,.0],[.225,.565,0],.052,.056),.03);
 d=join(d,rod(x,y,z,[.02,.600,.082],[.17,.606,.040],.0095,.009),.012);d=join(d,rod(x,y,z,[.05,.68,.0],[.13,.60,-.01],.022,.03),.03);
 d=cutOut(d,egg(X,y,z,[.078,.350,.126],[.060,.076,.046]),.010);
 return d+.002*rough(X,y,z,37);
}
const ribs=(X,y,z)=>{let d=1;for(let i=0;i<4;i++){const h=.292+i*.041;for(let k=0;k<4;k++){const a=.02+k*.05,b=a+.05,f=v=>[v,h-(v-.02)*.12,.112*(1-(v/.215)**2)**.5-.004];d=min(d,rod(X,y,z,f(a),f(b),.0078,.0078));}}return max(d,egg(X,y,z,HOLE,[.078,.095,.09]));};
function shirt(X,y,z){
 const x=abs(X),turn=Math.atan2(z,X);let d=max(oval(X,y,z,.014),y-.612-.10*step(.05,.12,x)*0);d=join(d,rod(x,y,z,[.13,.565,0],[.238,.552,0],.062,.070),.035);
 d+=.0042*sin(turn*9+3*sin(y*21))*step(.30,.05,y)+.0030*sin(y*62+X*30+2*sin(z*26))+.0026*sin(X*58-y*66)*step(.06,.18,x);
 d-=.0025*step(.016,.013,abs(X+.006))*step(.03,.06,z);                               // button strip
 const inner=oval(X,y,z,.0035);d=max(d,-max(inner,y-.70)*1);                            // a shell of cloth
 const hem=-.045+.030*sin(turn*5)+.020*sin(turn*11+1)+.010*sin(turn*23);d=max(d,(hem-y)*.7);
 const vee=max(abs(X)-.052*step(.45,.62,y)-.006,.465-y,.02-z);d=max(d,-vee*.8);              // torn open collar
 d=max(d,y-.625+.10*max(0,.10-x)*0);
 d=max(d,-hole(X,y,z)*.8);d=max(d,-(egg(X,y,z,[-.135,.17,.085],[.034,.046,.06])+.006*sin(turn*31)));d=max(d,-(egg(X,y,z,[-.06,.42,-.12],[.045,.028,.05])+.006*sin(X*160)));
 return d;
}
const collar=(X,y,z)=>{const x=abs(X),r=hypot(x,(z+.004)*1.02);let d=max(abs(r-.0790-.30*max(0,.655-y))-.0035,abs(y-.640+.32*max(0,z))-.021);return max(d,.024-x+(z<0?1:0))+.001*sin(X*90+z*70);};
const hips=(X,y,z)=>{const x=abs(X);let d=max(egg(X,y,z,[0,-.005,0],[.166,.115,.122]),y-.085);d=join(d,rod(x,y,z,[.09,-.02,0],[.095,-.06,0],.083,.082),.03);return d+.0025*sin(y*70+X*24)+.002*rough(X,y,z,30);};
const belt=(X,y,z)=>min(max(abs(oval(X,y,z,.016))-.005,abs(y-.058)-.014),max(abs(X)-.022,abs(y-.058)-.018,abs(z-.126)-.005));
function shirtColour(X,y,z){let c=blend(CLOTH,GRIME,.65*step(.05,.75,rough(X,y,z,15)*.6+rough(X,y,z,47)*.4));c=blend(c,GRIME,.55*step(.10,-.06,y));const h=hole(X,y,z);c=blend(c,BLOOD,.92*step(.040,.004,h));
 c=blend(c,BLOOD,.75*step(.35,.8,sin(X*88+2)*.5+.5)*step(.055,0,abs(X-.075)-.03)*step(.27,.22,y)*step(.05,.18,y)*step(.02,.06,z));c=blend(c,BLOOD,.8*exp(-(((X-.01)/.05)**2+((y-.57)/.06)**2))*step(.02,.06,z));return c;}
function fleshColour(X,y,z){let c=blend(SKIN,BRUISE,.6*step(.1,.8,rough(X,y,z,19)));const h=egg(X,y,z,[.078,.350,.120],[.064,.080,.055]);c=blend(c,FLESH,step(.014,-.002,h));return blend(c,DARK,.6*step(-.004,-.016,h));}

// Swollen growths that push out through the shirt: angle round the trunk, height, size.
const lumps=[[0,.21,.062],[.42,.15,.040],[-.46,.17,.046],[-.24,.31,.050],[.52,.27,.030],[-.62,.27,.026],[-.12,.41,.034],[.28,.47,.040],[-.40,.50,.030],[.10,.10,.034],[3.0,.42,.058],[2.6,.33,.034],[3.5,.30,.044],[.10,.33,.020],[-.02,.52,.022]].map(([a,h,r])=>{const [,w,t]=girth(h),p=2/2.25,s=sin(a),c=cos(a);return [[Math.sign(s)*abs(s)**p*(w+.004),h,Math.sign(c)*abs(c)**p*(t+.004)],r];});
const growth=(x,y,z)=>{let d=1;for(const [c,r] of lumps)d=join(d,egg(x,y,z,c,[r,r*1.08,r*.74]),.020);return max(d,-oval(x,y,z,.002))+.0022*rough(x,y,z,70);};
const growthColour=(x,y,z)=>{const high=step(.012,.050,oval(x,y,z,.010)),vein=step(.16,0,abs(sin(x*95+2.4*sin(y*60)+z*40)));return blend(blend(rgb('#5b6a24'),rgb('#d8ff7a'),high),rgb('#46521c'),.55*vein);};

// --- arm, from the shoulder down
function armSkin(x,y,z){
 let d=rod(x,y,z,[0,-.10,0],[0,-.275,.004],.041,.034);d=join(d,rod(x,y,z,[0,-.275,.004],[0,-.36,.022],.035,.034),.012);d=join(d,rod(x,y,z,[0,-.35,.020],[0,-.505,.050],.034,.020),.014);
 d=join(d,egg(x,y,z,[0,-.283,-.022],[.016,.022,.016]),.012);d=join(d,rod(x,y,z,[.010,-.36,.040],[.006,-.51,.060],.006,.004),.010);
 d=cutOut(d,egg(x,y,z,[.026,-.385,.044],[.017,.040,.020]),.008);
 d=join(d,egg(x,y+.560-(z-.064)*.0,z,[0,0,.066],[.036,.046,.0155]),.016);
 for(let i=0;i<4;i++){const px=(i-1.5)*.0195,len=[.055,.066,.063,.050][i],a=[px,-.592,.074],b=[px*1.2,-.592-len*.55,.092+.004*i],c=[px*1.25,-.592-len*.95,.082+.004*i];let f=join(rod(x,y,z,a,b,.0088,.0072),rod(x,y,z,b,c,.0076,.0060),.003);f=join(f,ball(x,y,z,b,.0082),.003);d=join(d,f,.006);}
 const t=[[-.030,-.545,.072],[-.055,-.575,.090],[-.058,-.605,.100]];d=join(d,join(rod(x,y,z,t[0],t[1],.0105,.0085),rod(x,y,z,t[1],t[2],.0085,.0062),.003),.008);
 return d+.0014*rough(x,y,z,64);
}
const claws=(x,y,z)=>{let d=1;for(let i=0;i<4;i++){const px=(i-1.5)*.0195,len=[.055,.066,.063,.050][i];d=min(d,rod(x,y,z,[px*1.25,-.590-len*.95,.085+.004*i],[px*1.3,-.612-len*.95,.076+.004*i],.0055,.0014));}return min(d,rod(x,y,z,[-.058,-.605,.101],[-.060,-.626,.100],.0056,.0014));};
const sleeve=(x,y,z)=>{const turn=Math.atan2(z,x);let d=rod(x,y,z,[0,-.012,0],[0,-.30,.002],.066,.063);d+=.0034*sin(y*58+turn*2+1.5*sin(turn*3))+.0022*sin(turn*6+y*30);d=max(d,-rod(x,y,z,[0,-.05,0],[0,-.40,.002],.052,.055));const hem=-.238+.022*sin(turn*4+1)+.014*sin(turn*9)+.008*sin(turn*17);return max(d,(hem-y)*.75);};
function armColour(x,y,z){let c=blend(SKIN,BRUISE,.6*step(.05,.8,rough(x,y,z,29)));c=blend(c,VEIN,.5*step(.10,0,abs(sin(x*120+2.5*sin(y*33)+z*60))));c=blend(c,FLESH,step(.9,.35,((x-.026)/.022)**2+((y+.385)/.044)**2+((z-.05)/.03)**2));return blend(c,BLOOD,.7*step(-.555,-.625,y));}
const clothTone=(x,y,z)=>blend(blend(CLOTH,GRIME,.65*step(.05,.75,rough(x,y,z,21))),BLOOD,.55*step(-.17,-.24,y)*step(.1,.6,rough(x+4,y,z,33)));

// --- leg, thigh from the hip and shin from the knee
const thigh=(x,y,z)=>{const turn=Math.atan2(z,x);let d=rod(x,y,z,[0,-.03,0],[0,-.435,0],.088,.068);d=join(d,egg(x,y,z,[0,-.16,-.012],[.082,.15,.084]),.03);return d+.0034*sin(y*46+1.8*sin(turn*2))*step(.0,-.12,y)+.0022*sin(turn*5+y*24)+.0028*sin(y*95+turn)*step(-.34,-.42,y);};
const leg=(x,y,z)=>{let d=rod(x,y,z,[0,-.10,0],[0,-.385,-.004],.044,.027);d=join(d,egg(x,y,z,[0,-.15,-.022],[.036,.085,.030]),.02);d=join(d,rod(x,y,z,[0,-.37,0],[0,-.44,.03],.028,.026),.015);return d+.0015*rough(x,y,z,50);};
const trouser=(x,y,z)=>{const turn=Math.atan2(z,x);let d=rod(x,y,z,[0,.0,0],[0,-.42,-.002],.071,.066);d+=.0036*sin(y*50+2*sin(turn*2+1))+.0022*sin(turn*6);d=max(d,-rod(x,y,z,[0,-.09,0],[0,-.6,-.002],.056,.058));const hem=-.315+.030*sin(turn*3+.6)+.018*sin(turn*7)+.010*sin(turn*15);d=max(d,(hem-y)*.7);return max(d,-(egg(x,y,z,[.018,-.105,.066],[.026,.034,.03])+.005*sin(turn*40)));};
const shoe=(x,y,z)=>{const w=.040+.008*step(-.02,.10,z)-.014*step(.10,.165,z);let d=join(egg(x,y,z,[0,-.452,.082],[w,.036,.090]),rod(x,y,z,[0,-.415,.004],[0,-.455,-.004],.037,.040),.022);d=max(d,-.482-y,-rod(x,y,z,[0,-.36,0],[0,-.44,0],.026,.030));for(let i=0;i<3;i++)d=min(d,rod(x,y,z,[-.018,-.424-i*.006,.052+i*.018],[.018,-.421-i*.006,.056+i*.018],.0032));return d+.0012*rough(x,y,z,70);};
const sole=(x,y,z)=>{const w=.045+.006*step(-.02,.10,z);return max(hypot(x/w,max(0,abs(z-.055)-.075)/.045)*w-w,-.492-y,y+.474);};
const trouserTone=(x,y,z)=>blend(TROUSER,MUD,.75*step(0,.8,rough(x,y,z,17)*.7+rough(x+2,y,z,49)*.4));

// --- the guard's armour
const SHELL=rgb('#2b3a43'),WEAVE=rgb('#222b31'),STRAP=rgb('#14191c');
const dome=(x,y,z,g)=>egg(x,y,z,[0,.158,-.008],[.121+g,.139+g,.144+g]),brim=(x,z)=>.150-.050*step(.055,-.02,z)-.030*step(.05,.09,abs(x))*step(.09,.03,z);
const helmet=(X,y,z)=>{const x=abs(X);let d=dome(x,y,z,.012);d-=.005*step(.020,.013,x)*step(.2,.24,y);const low=brim(x,z)-y;d=max(d,low,-dome(x,y,z,.001));
 const lip=max(abs(dome(x,y,z,.010))-.0065,abs(low+.006)-.0075);d=join(d,lip,.004);d=min(d,egg(x,y,z,[.133,.150,.020],[.010,.019,.019]));
 return d+.0025*exp(-(((X-.07)/.03)**2+((y-.26)/.03)**2+((z-.05)/.04)**2));};
const visor=(X,y,z)=>{const x=abs(X),d=abs(dome(x,y-.004,z,.026))-.0028;return max(d,.196+.10*step(.06,-.01,z)-y,y-.262,.018-z,-(rod(X,y,z,[.045,.20,.14],[.02,.25,.13],.005,.002)));};
const chin=(X,y,z)=>{const x=abs(X);return min(rod(x,y,z,[.119,.125,.015],[.082,.030,.040],.0055),rod(x,y,z,[.082,.030,.040],[.030,-.024,.074],.0055),rod(x,y,z,[.030,-.024,.074],[0,-.027,.080],.0085));};
const wrap=(x,y,z,g)=>join(oval(x,y,z,g),rod(x,y,z,[.08,.575,0],[.17,.560,0],.062+g*.7),.03);
const vest=(X,y,z)=>{const x=abs(X);let d=wrap(x,y,z,.034);d-=.007*step(.006,-.006,max(x-.105,abs(y-.33)-.125))*step(.04,.07,abs(z));d+=.0016*sin(y*150)*step(.16,.12,x)*step(.44,.40,y)*step(.20,.24,y);
 d=max(d,-wrap(x,y,z,.016),.065-y,x-.178+.02*step(.5,.6,y));d=cutOut(d,egg(x,y,z,[.232,.475,0],[.075,.115,.20]),.008);d=cutOut(d,rod(x,y,z,[0,.53,.03],[0,.75,.0],.088,.105),.008);d=cutOut(d,egg(x,y,z,[0,.60,.13],[.075,.085,.08]),.01);
 return d+.0012*rough(X,y,z,40);};
const chest=(y,g)=>girth(y)[2]+g;
const pouches=(X,y,z)=>{let d=1;for(const px of [-.088,0,.088]){const zc=chest(.17,.052)-.13*px*px*8,q=[abs(X-px)-.028,abs(y-.165)-.044,abs(z-zc)-.016];d=min(d,hypot(max(q[0],0),max(q[1],0),max(q[2],0))+min(max(...q),0)-.007);const f=[abs(X-px)-.031,abs(y-.196)-.014,abs(z-zc-.007)-.015];d=min(d,hypot(max(f[0],0),max(f[1],0),max(f[2],0))+min(max(...f),0)-.006);}
 const b=[abs(X+.108)-.017,abs(y-.455)-.036,abs(z-chest(.455,.026))-.012];d=min(d,hypot(max(b[0],0),max(b[1],0),max(b[2],0))+min(max(...b),0)-.006);return min(d,rod(X,y,z,[-.120,.49,chest(.455,.026)],[-.120,.565,chest(.455,.020)],.0045,.0035));};
const armourTone=base=>(x,y,z)=>{let c=blend(base,GRIME,.55*step(.1,.8,rough(x,y,z,24)));c=blend(c,rgb('#8d979b'),.55*step(.62,.86,rough(x*3,y,z*2,38)));return blend(c,BLOOD,.85*step(.35,.7,rough(x+5,y*.6,z+1,16)));};

// --- parts
const {parts,add,pack}=studio();
add('head',skull,[[-.13,-.08,-.14],[.13,.30,.14]],.0030,headSkin,{full:2300,light:900,error:.0016});
add('head',teeth,[[-.05,0,.06],[.055,.075,.115]],.0016,(x,y,z)=>blend(BONE,RAW,.5*step(.052,.064,y)+.5*step(.022,.012,y)),{full:260,light:120,error:.002,occluders:[skull],ao:.6});
add('head',hair,[[-.14,.06,-.15],[.14,.30,.09]],.0030,()=>HAIR,{full:620,light:240,error:.004,occluders:[skull]});
add('eyes',eyes,[[-.065,.115,.070],[.065,.16,.110]],.0035,()=>[1,1,1],{full:120,light:60,error:.002,ao:0});
const trunk=[flesh,shirt,hips];
add('torso',flesh,[[-.31,0,-.15],[.31,.72,.17]],.0062,fleshColour,{full:800,light:320,error:.004,occluders:trunk});
add('torso',ribs,[[0,.25,.03],[.19,.46,.13]],.0032,(x,y,z)=>blend(BONE,RAW,.45*step(-.2,.6,rough(x,y,z,60))),{full:320,light:130,error:.003,occluders:[flesh]});
add('torso',shirt,[[-.33,-.11,-.17],[.33,.66,.19]],.0056,shirtColour,{dye:0,full:1900,light:760,error:.004,occluders:trunk});
add('torso',collar,[[-.13,.58,-.11],[.13,.69,.12]],.0036,shirtColour,{dye:0,full:240,light:90,error:.004,occluders:trunk});
add('torso',hips,[[-.20,-.16,-.15],[.20,.10,.15]],.0066,trouserTone,{dye:.5,full:340,light:140,error:.004,occluders:[hips]});
add('torso',belt,[[-.19,.03,-.15],[.19,.085,.15]],.0044,(x,y,z)=>z>.12&&abs(x)<.024?rgb('#8a8570'):LEATHER,{full:180,light:80,error:.004,occluders:[hips]});
add('sac',growth,[[-.24,.04,-.20],[.24,.60,.20]],.0050,growthColour,{full:900,light:360,error:.003,ao:.5});
add('helmet',helmet,[[-.16,.05,-.18],[.16,.32,.17]],.0042,armourTone(SHELL),{full:900,light:340,error:.003});
add('helmet',visor,[[-.16,.18,.0],[.16,.28,.19]],.0030,(x,y,z)=>blend(rgb('#7f9aa2'),BLOOD,.8*step(.2,.6,rough(x+5,y,z,26))),{full:260,light:110,error:.004,ao:.5});
add('helmet',chin,[[-.14,-.045,0],[.14,.14,.10]],.0034,()=>STRAP,{full:160,light:70,error:.004,occluders:[skull],ao:.5});
add('vest',vest,[[-.22,.04,-.21],[.22,.68,.21]],.0058,armourTone(WEAVE),{full:1300,light:480,error:.004,occluders:[vest,pouches]});
add('vest',pouches,[[-.14,.10,.09],[.14,.58,.22]],.0040,armourTone(STRAP),{full:560,light:220,error:.003,occluders:[vest,pouches]});
add('arm',armSkin,[[-.08,-.69,-.05],[.08,-.05,.12]],.0036,armColour,{full:820,light:330,error:.003,occluders:[armSkin,sleeve]});
add('arm',claws,[[-.08,-.70,.06],[.05,-.59,.12]],.0024,()=>rgb('#4a4030'),{full:80,light:40,error:.004,occluders:[armSkin],ao:.3});
add('arm',sleeve,[[-.09,-.30,-.09],[.09,.08,.09]],.0050,clothTone,{dye:0,full:440,light:170,error:.004,occluders:[armSkin,sleeve]});
add('thigh',thigh,[[-.11,-.52,-.12],[.11,.07,.11]],.0062,trouserTone,{dye:.5,full:380,light:150,error:.004});
add('shin',leg,[[-.06,-.48,-.08],[.06,-.05,.07]],.0050,armColour,{full:220,light:90,error:.004,occluders:[leg,trouser]});
add('shin',trouser,[[-.09,-.39,-.09],[.09,.08,.09]],.0050,trouserTone,{dye:.5,full:440,light:170,error:.004,occluders:[leg,trouser]});
add('shin',shoe,[[-.06,-.49,-.05],[.06,-.36,.18]],.0040,(x,y,z)=>blend(LEATHER,MUD,.6*step(0,.7,rough(x,y,z,36))),{full:300,light:120,error:.003});
add('shin',sole,[[-.06,-.50,-.07],[.06,-.47,.18]],.0046,()=>DARK,{full:80,light:40,error:.004,ao:0});

// --- file
const file=pack('Undead parts','Undead','scripts/build-zombie.mjs');
fs.mkdirSync(new URL('../blender/game/zombie/',import.meta.url),{recursive:true});fs.writeFileSync(output,file);
const whole=end=>['head','eyes','torso','arm','arm','thigh','thigh','shin','shin'].reduce((n,k)=>n+parts[k+end].index.length/3,0);
console.log('One zombie: '+whole('')+' triangles, '+whole('-light')+' on phones. File '+(file.length>>10)+' kB');
