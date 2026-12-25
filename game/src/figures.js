import * as T from '../vendor/three.module.min.js';
import { clamp, floorAt, hide } from './valley.js';
import { consolidate, facet, form, group, pole } from './craft.js';

function hingedLeg(parent,x,y,z,length,color,hoof,bend) {
  const hip=group(parent,x,y,z), knee=group(hip,0,-length,0);
  form(hip,'ball',color,0,-length*.48,0,.15,length*.63,.17);
  form(knee,'ball',color,0,-length*.45,0,.105,length*.58,.115);
  form(knee,'ball',hoof,0,-length+.015,-.05,.15,.13,.21);
  return (step,ground) => {
    const target=clamp(Math.hypot(step,ground),.16,length*1.992);
    const half=Math.acos(target/(2*length))*bend;
    hip.rotation.x=-Math.atan2(step,ground)+half; knee.rotation.x=-2*half;
  };
}

function makeYak(parent,name,age,index) {
  const rig=group(parent), s=age===0?1.28:.84;
  rig.scale.setScalar(s);
  const torso=group(rig), coat=name==='Bell'?0x483b3c:name==='Mill'?0x614235:0x665043;
  form(torso,'ball',coat,0,1.23,.1,.78,.81,1.34);
  form(torso,'ball',coat,0,1.59,-.49,.83,.78,.85);
  form(torso,'ball',0x9f8160,0,1.98,-.44,.58,.34,.67);
  for(let i=0;i<9;i++) for(const side of [-1,1]) {
    const z=-.9+i*.24, tuft=form(torso,'cone',i%3===0?0x755744:coat,side*(.60+.06*Math.cos(i)),1.03,z,.37,.91+.18*Math.sin(i*2),.5);tuft.rotation.z=Math.PI+side*.09;
  }
  form(torso,'ball',coat,0,1.67,-1.31,.51,.52,.63);
  form(torso,'ball',0xb1987d,0,1.5,-1.77,.37,.28,.31);
  for(const side of [-1,1]) {
    const horn=[[side*.34,1.95,-1.31],[side*.72,2.04,-1.35],[side*.9,2.31,-1.28],[side*.87,2.64,-1.21],[side*.73,2.75,-1.2]];
    for(let j=1;j<horn.length;j++)pole(torso,j<2?0xb19871:0xf2deae,horn[j-1],horn[j],.32-.056*j);
    form(torso,'ball',0x251f24,side*.42,1.82,-1.58,.085,.092,.094); form(torso,'ball',coat,side*.51,1.79,-1.06,.26,.16,.18);
  }
  form(torso,'ball',hide[name],0,1.57,-.94,.71,.56,.36);
  for(const side of [-1,1]){
    const x=side*.76,piece=(y,z)=>[x,y,z];
    facet(torso,hide[name],[piece(1.92,-.37),piece(1.86,.45),piece(1.14,.36),piece(1.02,-.25)],[0,1,2,0,2,3]);
    const xx=side*.771;
    if(name==='Mill')for(const sign of [-1,1])pole(torso,0xf6d69b,[xx,1.27,sign*.23],[xx,1.72,-sign*.23],.065);
    if(name==='Orchard')facet(torso,0xf5d291,[[xx,1.25,.02],[xx,1.58,-.21],[xx,1.75,-.02],[xx,1.51,.2]],[0,1,2,0,2,3]);
    if(name==='Bell')for(let j=0;j<3;j++)pole(torso,0xf1d2a1,[xx,1.29,-.2+j*.18],[xx,1.59+Math.sin(j*1.55)*.13,-.2+j*.18],.07);
  }
  const bib=facet(torso,hide[name],[[-.44,1.55,-1.19],[.44,1.55,-1.19],[0,.68,-1.2]]);
  facet(torso,0xf4cf8e,[[-.17,1.3,-1.22],[0,1.46,-1.22],[.17,1.3,-1.22],[0,1.07,-1.22]],[0,1,2,0,2,3]);
  pole(torso,coat,[0,1.55,1.26],[.18,.91,1.54],.19); form(torso,'ball',0x493c34,.19,.75,1.56,.18,.34,.19);
  consolidate(torso);
  const bell=group(rig,0,1.2,-1.22);form(bell,'barrel',0xe3b56b,0,-.21,0,.24,.34,.24);
  const legs=[];for(const side of [-1,1])for(const end of [-1,1])legs.push({x:side*.45,z:end*.73,phase:side*end>0?0:.5,bend:end>0?-1:1,solve:hingedLeg(rig,side*.45,1.07,end*.73,.58,coat,0x292b2b,end>0?-1:1)});
  return (state,yak)=>{
    rig.position.set(yak.x,yak.h,-yak.n);rig.rotation.y=-yak.yaw;
    const phase=yak.d/(1.54*s)+index*.18;
    const fore=floorAt(yak.x+Math.sin(yak.yaw)*.75,yak.n+Math.cos(yak.yaw)*.75,state),aft=floorAt(yak.x-Math.sin(yak.yaw)*.75,yak.n-Math.cos(yak.yaw)*.75,state);
    torso.rotation.x=clamp(Math.atan2(fore-aft,1.5),-.19,.19);
    torso.rotation.z=yak.moving?Math.sin(phase*Math.PI*2)*.024:Math.sin(state.time*1.25+index)*.014;
    bell.rotation.x=Math.sin((yak.moving?phase*5:state.time)+index)*(yak.moving?.38:.053);
    for(const leg of legs){const t=(phase+leg.phase)%1,step=yak.moving?(t<.6?(t/.6-.5)*.924:(.5-(t-.6)/.4)*.924):0;
      const wx=yak.x+s*(Math.cos(yak.yaw)*leg.x-Math.sin(yak.yaw)*(leg.z+step)), wn=yak.n-s*(Math.sin(yak.yaw)*leg.x+Math.cos(yak.yaw)*(leg.z+step));
      const rise=yak.moving&&t>.6?Math.sin((t-.6)/.4*Math.PI)*.34:0;
      leg.solve(step,clamp(1.02+(yak.h-floorAt(wx,wn,state))/s-rise,.61,1.14));
    }
  };
}

function swallowKite(parent) {
  const g=group(parent,0,2.1,.18), wings=[];
  for(const side of [-1,1]) {
    const w=group(g); wings.push(w);
    const p=[[0,.7,-1.5],[side*2.8,.83,-.9],[side*5.1,.14,.58],[side*2.1,.31,1.12],[side*1.42,.08,3.02],[side*.43,.21,1.33],[0,.48,.39]];
    facet(w,0xe7ac45,p,[0,1,6,1,3,6,1,2,3,3,4,5,3,5,6]);
    facet(w,0xc55b36,[p[1],p[2],[side*2.82,.52,.69]], [0,1,2]);
    for(const i of [1,2,3,4])pole(w,0x815d3a,p[6],p[i],.065);
    pole(w,0xead6a0,[side*.72,-.47,-.45],p[1],.026);pole(w,0xead6a0,[side*.72,-.47,-.45],p[3],.026);
    consolidate(w);
  }
  return {g,wings};
}

export function dressShepherdAndHerds(scene) {
  const rig=group(scene),body=group(rig), torso=group(body);
  form(torso,'cone',0x263f50,0,1.05,.04,1.04,1.08,.77);form(torso,'ball',0x304d5b,0,1.55,0,.49,.57,.32);
  form(torso,'barrel',0xa0653a,0,1.25,0,.94,.15,.72);form(torso,'ball',0xb67f57,0,2.19,-.04,.295,.35,.29);
  form(torso,'ball',0x3f3430,0,2.39,.01,.33,.19,.32);
  for(const x of [-.11,.11])form(torso,'ball',0x392f2a,x,2.22,-.265,.04,.034,.026);
  form(torso,'rock',0xc08c61,0,2.14,-.30,.072,.09,.073);
  form(torso,'barrel',0xb98a4e,0,2.48,0,.79,.13,.75);form(torso,'cone',0xcf9d59,0,2.62,0,.65,.37,.65);
  form(torso,'ball',0xe5ad47,0,1.94,0,.39,.17,.35);
  for(const side of [-1,1]){pole(torso,0xc49963,[side*.27,1.65,.22],[side*.35,1.39,.215],.046);for(let i=0;i<3;i++)form(torso,'rock',0x92a199,side*(.23+i*.055),1.07-i*.025,.26,.038,.06,.035);}
  pole(torso,0xa0784c,[-.33,1.81,.23],[.33,1.19,.28],.13);
  const spool=form(torso,'barrel',0xad733b,.27,1.28,.39,.43,.68,.43);spool.rotation.z=-.53;
  for(let i=0;i<5;i++)form(torso,'ball',0xebcc86,.14+i*.055,1.08+i*.103,.41,.23,.045,.23);
  consolidate(torso);const scarf=group(body,.21,1.92,.14);facet(scarf,0xe8ad43,[[0,0,0],[.35,.025,.22],[.79,-.12,.64],[1.04,-.29,.94],[.66,-.30,.69],[.08,-.12,.18]],[0,1,5,1,2,5,2,4,5,2,3,4]);
  const arms=[];for(const s of [-1,1]){const arm=group(body,s*.40,1.75,0);pole(arm,0x365463,[0,0,0],[s*.13,-.48,-.04],.25);pole(arm,0xb78355,[s*.13,-.48,-.04],[s*.11,-.73,-.24],.17);form(arm,'ball',0xbf8a5a,s*.11,-.73,-.24,.115);consolidate(arm);arms.push(arm);}
  const legs=[hingedLeg(rig,-.21,.98,0,.53,0x39464c,0x65442f,1),hingedLeg(rig,.21,.98,0,.53,0x39464c,0x65442f,1)];
  const wing=swallowKite(body),fold=group(body); for(const s of [-1,1]){pole(fold,0x9d6c37,[s*.23,.92,.28],[s*.38,2.32,.39],.10);facet(fold,0xc9944a,[[s*.15,1.1,.36],[s*.36,2.21,.38],[s*.05,1.89,.48]]);};consolidate(fold);
  const herdLooks={};for(const name of Object.keys(hide))herdLooks[name]=[0,1,2].map(i=>makeYak(scene,name,i,i));
  return state=>{
    const h=state.hero,phase=h.stride/1.85,walk=Math.min(1,Math.hypot(h.vx,h.vn)/2);
    const bank=Math.atan2(Math.sin(h.yaw-h.facing),Math.cos(h.yaw-h.facing));
    rig.position.set(h.x,h.y,-h.n);rig.rotation.y=-h.facing;body.rotation.x=h.flying?-.34:0;
    body.rotation.z=h.flying?clamp(-bank*.43,-.46,.46):0;
    wing.g.visible=h.flying;fold.visible=!h.flying;
    scarf.rotation.x=Math.sin(state.time*5)*.13;scarf.rotation.y=Math.sin(state.time*4)*.19;
    legs.forEach((solve,i)=>{const t=(h.stride/1.45+i*.5)%1;const step=t<.58?(t-.29)*1.45:(.5-(t-.58)/.42)*.841;const lift=t<.58?0:Math.sin((t-.58)/.42*Math.PI)*.25;solve(h.grounded?step*walk:.28,.93-(h.grounded?lift*walk:.25));});
    arms.forEach((arm,i)=>{arm.rotation.x=h.flying?1.68:state.bridge.move||state.bridge.held>.05?1.28+Math.sin(state.time*7+i)*.21:Math.sin(phase*6.28+i*Math.PI)*.38*walk;arm.rotation.z=h.flying?(i?1:-1)*.82:0;});
    wing.wings.forEach((w,i)=>{w.rotation.z=(i?1:-1)*(.075*Math.sin(state.time*2)+.035);});
    for(const name of Object.keys(herdLooks))herdLooks[name].forEach((update,i)=>update(state,state.herds[name].members[i]));
  };
}
