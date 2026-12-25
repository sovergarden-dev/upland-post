import * as T from '../vendor/three.module.min.js';
import { terrainHeight, updrafts } from './valley.js';
import { consolidate, form, group, seeded } from './craft.js';

export function revealThermals(scene) {
  const random = seeded(451);
  const wind = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({color:0xf1d98c}), updrafts.length * 8);
  const pose = new T.Object3D();
  const columns = updrafts.map(([x,n]) => ({x,n,h:terrainHeight(x,n)}));
  wind.frustumCulled = false;
  scene.add(wind);
  const banks = [];
  for (const [x,y,n,scale] of [[-202,49,280,1],[205,64,381,.9],[-80,61,405,.75],[280,39,170,.95],[-188,-3,72,.39],[145,-9,178,.3]]) {
    const clouds = group(scene,x,y,-n);
    for (let j=0;j<8;j++) {
      const w=(9+random()*15)*scale;
      form(clouds,'ball',j%3===0?0xccd5c7:0xe6e3cd,(j-3.5)*8*scale,(random()-.5)*3*scale,(random()-.5)*6*scale,w,(2+random()*3)*scale,w*.45);
    }
    const mesh=consolidate(clouds);mesh.castShadow=false;banks.push({clouds,x,scale});
  }
  return time => {
    let index=0;
    for(const air of columns) for(let i=0;i<8;i++) {
      const a=time*.53+i*2.4+air.x, y=(time*(1.65+i*.06)+i*2.2)%17;
      const r=1.6+.15*y;
      pose.position.set(air.x+Math.cos(a)*r,air.h+y+.5,-air.n+Math.sin(a)*r);
      pose.rotation.set(.3+a,a*.71,a*.48);pose.scale.set(.22,.065,.08);pose.updateMatrix();wind.setMatrixAt(index++,pose.matrix);
    }
    wind.instanceMatrix.needsUpdate=true;
    for(const bank of banks)bank.clouds.position.x=bank.x+Math.sin(time*.018)*9*bank.scale;
  };
}
