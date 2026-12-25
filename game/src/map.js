import * as T from '../vendor/three.module.min.js';
import { distance, landmarks, looms, trails } from './valley.js';
import { aimedLoom } from './bridge.js';

function mapRibbon(scene, points, width, color, height, dashed=false) {
  const vertices=[];
  for(let i=1;i<points.length;i++){
    if(dashed&&Math.floor(i/2)%2)continue;
    const a=points[i-1],b=points[i],d=distance(a,b)||1,dx=(b[1]-a[1])*width/d,dn=(a[0]-b[0])*width/d;
    const strip=[[a[0]+dx,a[1]+dn],[b[0]+dx,b[1]+dn],[b[0]-dx,b[1]-dn],[a[0]-dx,a[1]-dn]];
    for(const j of [0,1,2,0,2,3])vertices.push(strip[j][0],height,-strip[j][1]);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide}));scene.add(m);return m;
}

function pinTrail(from,to,state) {
  const nodes=new Map(),adj=new Map();
  function node(p){const id=Math.round(p[0]*10)+','+Math.round(p[1]*10);if(!nodes.has(id)){nodes.set(id,p);adj.set(id,[]);}return id;}
  for(const route of Object.values(trails)){
    if(route.span&&state.bridge.active!==route.span||route.stones&&!state.discovered)continue;
    let previous=null;
    route.samples.forEach((p,i)=>{if(i%6&&i<route.samples.length-1)return;const id=node([p.x,p.n]);if(previous){const d=distance(nodes.get(previous),nodes.get(id));adj.get(previous).push([id,d]);adj.get(id).push([previous,d]);}previous=id;});
  }
  const nearest=p=>[...nodes.keys()].reduce((a,b)=>distance(nodes.get(a),p)<distance(nodes.get(b),p)?a:b);
  const src=nearest(from),end=nearest(to),cost=new Map([[src,0]]),prev=new Map(),pending=new Set(nodes.keys());
  while(pending.size){let u=null;for(const n of pending)if(cost.has(n)&&(u===null||cost.get(n)<cost.get(u)))u=n;if(u===null||u===end)break;pending.delete(u);for(const [v,w] of adj.get(u)){const d=cost.get(u)+w;if(d<(cost.get(v)??Infinity)){cost.set(v,d);prev.set(v,u);}}}
  if(!cost.has(end))return [];
  const path=[nodes.get(end)];for(let p=end;prev.has(p);){p=prev.get(p);path.unshift(nodes.get(p));}return path;
}

export function trailAtlas(renderer, terrain, panel) {
  const scene=new T.Scene();scene.background=new T.Color(0x45676b);
  const relief=new T.Mesh(terrain.geometry,new T.MeshBasicMaterial({vertexColors:true}));scene.add(relief);
  const camera=new T.OrthographicCamera(-166,166,183,-183,.1,800);camera.position.set(18,500,-135);camera.up.set(0,0,-1);camera.lookAt(18,0,-135);
  const ribbons={},guides={};
  for(const [key,r] of Object.entries(trails)){
    const pts=r.samples.filter((_,i)=>i%3===0||i===r.samples.length-1).map(p=>[p.x,p.n]);
    ribbons[key]=mapRibbon(scene,pts,r.span?3.1:1.65,r.span?0xbb3326:r.stones?0xe5c259:0xf0dab1,95);
    if(r.span)guides[key]=mapRibbon(scene,pts,2.2,0xffe8a1,97,true);
  }
  const layer=panel.querySelector('.map-labels'), labels=new Map();
  function label(key,cls,caption){const el=document.createElement('span');el.className=cls;el.textContent=caption;layer.append(el);labels.set(key,el);return el;}
  const sites={...landmarks,Mill:[-57,111],Orchard:[65,146]};for(const [name,p] of Object.entries(sites))label(name,'place '+name.toLowerCase(),name);
  for(const name of ['Mill','Orchard','Bell'])label('yak'+name,'map-yak','◆');
  const player=label('player','map-player','▲'),pin=label('pin','map-pin','⚑');
  let routeView=null,last='',lastPin=null;
  function locate(e,x,n){e.style.left=((x+148)/332*100)+'%';e.style.top=((318-n)/366*100)+'%';}
  for(const [name,p] of Object.entries(sites))locate(labels.get(name),...p);
  panel.addEventListener('click',e=>{if(!lastPin||lastPin.mode!=='map')return;const r=panel.getBoundingClientRect();lastPin.pin=[(e.clientX-r.left)/r.width*332-148,318-(e.clientY-r.top)/r.height*366];});
  return function draw(state,w,h){
    lastPin=state;const r=panel.getBoundingClientRect();if(!r.width)return;
    locate(player,state.hero.x,state.hero.n);player.style.transform='translate(-50%, -50%) rotate('+state.hero.yaw+'rad)';
    for(const [name,herd] of Object.entries(state.herds)){const e=labels.get('yak'+name);locate(e,herd.members[0].x,herd.members[0].n);e.dataset.phase=herd.phase;e.title=name+' · '+herd.phase;}
    if(state.pin){locate(pin,...state.pin);pin.hidden=false;}else pin.hidden=true;
    const signature=[state.pin,state.bridge.active,state.discovered,state.mode,Math.floor(state.time/4)].join('|');
    if(signature!==last){if(routeView){scene.remove(routeView);routeView.geometry.dispose();routeView.material.dispose();routeView=null;}if(state.pin)routeView=mapRibbon(scene,pinTrail([state.hero.x,state.hero.n],state.pin,state),2,0x60306e,100);last=signature;}
    const target=state.bridge.move?.to||aimedLoom(state);
    for(const id of Object.keys(looms)){ribbons[id].visible=state.bridge.active===id;guides[id].visible=target?.id===id&&state.bridge.active!==id;}
    ribbons.caveSteps.visible=state.discovered;
    renderer.setScissorTest(true);renderer.setViewport(r.left,h-r.bottom,r.width,r.height);renderer.setScissor(r.left,h-r.bottom,r.width,r.height);renderer.clear();renderer.render(scene,camera);renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
  };
}
