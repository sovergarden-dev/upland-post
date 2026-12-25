import * as T from '../vendor/three.module.min.js';
import { looms, spanPosition, terrainHeight } from './valley.js';
import { aimedLoom, wovenExtent } from './bridge.js';
import { consolidate, facet, form, group, pole } from './craft.js';

export function dressCrossings(scene) {
  const spans = {}, pegs = group(scene);
  const spindle = group(scene,.55,terrainHeight(.55,25.7)+1.19,-25.7);
  const housing = group(pegs,.55,terrainHeight(.55,25.7),-25.7);
  for(const x of [-.79,.79]){form(housing,'post',0x674c36,x,.62,0,.33,1.35,.36);form(housing,'rock',0x88826b,x,.17,0,.57,.28,.5);}
  const axle=form(spindle,'barrel',0xb98045,0,0,0,1.06,1.63,1.06);axle.rotation.z=Math.PI/2;
  for(let i=-4;i<=4;i++){const thread=form(spindle,'barrel',i%2?0xae402c:0xd26237,i*.14,0,0,1.12,.14,1.12);thread.rotation.z=Math.PI/2;}
  for(const x of [-.88,.88]){const rim=form(spindle,'barrel',0xd4a05a,x,0,0,1.49,.14,1.49);rim.rotation.z=Math.PI/2;}
  pole(spindle,0xc69b57,[.99,0,0],[.99,.61,.2],.14);pole(spindle,0x654b36,[.99,.61,.2],[1.38,.61,.2],.18);consolidate(spindle);
  for (const [id, span] of Object.entries(looms)) {
    const [a,b] = span.ends, len = Math.hypot(b[0]-a[0],b[1]-a[1]);
    const right = [(b[1]-a[1])/len,(a[0]-b[0])/len];
    const yaw = -Math.atan2(b[0]-a[0], b[1]-a[1]);
    for (let side=0;side<2;side++) {
      const end = span.ends[side], h=terrainHeight(...end), peg=group(pegs,end[0],h,-end[1]); peg.rotation.y=yaw;
      for (const s of [-1,1]) {
        const p = group(peg,s*3.25,0,0);p.scale.set(.84,.68,.84);
        form(p,'rock',0x727a6a,0,.3,0,.95,.75,.86); form(p,'post',0x76462e,0,2.05,0,.73,3.55,.76);
        form(p,'barrel',0xb77e42,0,2.4,0,.89,.65,.9); form(p,'ball',0xedc46a,0,3.85,0,.47,.42,.47);
        pole(p,0xc5a25a,[0,2.9,0],[s*.85,2.9,0],.20); pole(p,0x7d512d,[s*.85,2.9,0],[s*.85,2.3,.43],.2);
      }
      form(peg,'block',0xa67843,0,.15,0,6.9,.3,1.35);
    }
    const strips=[];
    for(let i=0;i<40;i++) {
      const t=(i+.5)/40, [x,n,h]=spanPosition(id,t), g=group(scene,x,h,-n); g.rotation.y=yaw;
      const dz=len/40; const slope=(spanPosition(id,Math.min(1,t+.01))[2]-spanPosition(id,Math.max(0,t-.01))[2])/(len*.02);
      const deck=group(g); deck.rotation.x=Math.atan(slope);
      form(deck,'block',i%6<3?0xad3027:0xc9472c,0,.03,0,5.6,.23,dz*1.04);
      for(const s of [-1,1]) { form(deck,'block',0xe9ca8e,2.65*s,.19,0,.24,.09,dz*1.03); form(deck,'block',0xe4a445,2.23*s,.19,0,.12,.065,dz); if(i%3===0) pole(deck,0xecb45b,[2.7*s,.1,0],[2.93*s,-.55,.12],.13); }
      const progression=(i%10+.5)/10, w=1-Math.abs(progression*2-1);
      for(const s of [-1,1]) form(deck,'block',0xf4c682,s*(.22+1.13*w),.175,0,.45,.07,dz*1.03);
        if(i%4===0) {form(deck,'block',0x815238,0,-.13,0,5.88,.22,.19);for(const s of [-1,1])pole(deck,0xb88b58,[s*2.67,.16,0],[s*3.15,1.03,0],.065);}
        for(const s of [-1,1])form(deck,'block',0xe1c08c,s*3.15,1.03,0,.09,.10,dz*1.02);
      consolidate(g); strips.push(g);
    }
    const yarn = group(scene), roll = group(scene);
    for(let i=-7;i<=7;i++) pole(yarn,i%2?0xf5c572:0xdc6545,[i*.36,0,0],[i*.365,.16+Math.cos(i)*.16,-1+Math.abs(i%3)*.12],.09);
    const drum=form(roll,'barrel',0xc64a2f,0,0,0,1.45,5.7,1.45); drum.rotation.z=Math.PI/2;
    for(const s of [-1,1]) {const rim=form(roll,'barrel',0xf0ca83,s*2.65,0,0,1.58,.25,1.58);rim.rotation.z=Math.PI/2;}
    consolidate(roll); consolidate(yarn);
    spans[id]={ strips,yarn,roll,yaw,len };
  }
  consolidate(pegs);
  const guide = new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({ color:0xf6d995,dashSize:1.1,gapSize:.7,transparent:true,opacity:.85 })); scene.add(guide);
  return state => {
    spindle.rotation.x=(state.bridge.move?.t??(state.bridge.caption?1:0))*Math.PI*9;
    for(const [id,s] of Object.entries(spans)) {
      const {amount,side} = wovenExtent(state,id);
      s.strips.forEach((mesh,i)=> { const t=(i+.5)/40; mesh.visible=(side?1-t:t)<=amount; });
      s.yarn.visible=amount>0&&amount<1;s.roll.visible=s.yarn.visible&&state.bridge.move.from===id;
      if(s.yarn.visible){const t=side?1-amount:amount, [x,n,y]=spanPosition(id,t); s.roll.position.set(x,y+.62,-n);s.roll.rotation.y=s.yaw;s.roll.scale.set(1,1.3,1.3); s.yarn.position.set(x,y+.19,-n);s.yarn.rotation.y=s.yaw+(side?Math.PI:0);s.yarn.scale.z=s.roll.visible?2:7.5;}
    }
    const target=aimedLoom(state); guide.visible=!!target && !state.bridge.move && target.id!==state.bridge.active;
    if(guide.visible){const pts=Array.from({length:19},(_,i)=>{const [x,n,y]=spanPosition(target.id,i/18);return new T.Vector3(x,y+2,-n);});guide.geometry.setFromPoints(pts);guide.computeLineDistances();}
  };
}
