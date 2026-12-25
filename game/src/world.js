import * as T from '../vendor/three.module.min.js';
import { clamp, crofts, landmarks, mechanism, mix, pens, rimDistance, terrainHeight, terraceHeight, trails, updrafts } from './valley.js';
import { consolidate, facet, form, group, paint, pole, seeded } from './craft.js';

export function carveValley(scene) {
  const xyz = [], rgb = [], rand = seeded(1703), color = new T.Color();
  const dx = 2.4, minX = -211, minN = -86, cols = 176, rows = 181;
  const vertices = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => {
    const x = minX + (i + rand() * .45) * dx, n = minN + (j + rand() * .45) * dx;
    return [x, terrainHeight(x, n), -n];
  }));
  function landFace(a, b, c) {
    const x = (a[0] + b[0] + c[0]) / 3, n = -(a[2] + b[2] + c[2]) / 3;
    const d = rimDistance(x, n), h = (a[1] + b[1] + c[1]) / 3;
    const grass = Math.sin(x / 19 + Math.sin(n / 13)) + .72 * Math.sin(n / 25 - x / 31);
    if (d < .6) color.setHex(h < -7 ? 0x345d67 : Math.floor((h + .16 * x) / 4.5) % 3 === 0 ? 0x47656a : 0x5d7777);
    else if (d < 2.6) color.setHex(0xb8a178);
    else if (n > 228) color.setHex(grass > .2 ? 0xa4a67e : 0x88a193);
    else if (x > 35 && n > 69) color.setHex(grass > .2 ? 0x99a35e : 0xb0ad67);
    else color.setHex(grass > .6 ? 0xd4ae5d : grass < -.8 ? 0xa5a366 : 0xbeb16f);
    color.multiplyScalar(.96 + .07 * rand()); xyz.push(...a, ...b, ...c);
    for(const point of [a,b,c]){const depth=terraceHeight(point[0],-point[2])-point[1],shade=new T.Color(0x587883);const rim=new T.Color(0x9b9b7e);if(depth>1){shade.lerp(rim,clamp(1-depth/9,0,1));shade.multiplyScalar(.92+.08*Math.cos(depth*.79+point[0]*.035));rgb.push(shade.r,shade.g,shade.b);}else rgb.push(color.r,color.g,color.b);}
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = vertices[j][i], b = vertices[j][i + 1], c = vertices[j + 1][i + 1], d = vertices[j + 1][i];
    landFace(a, b, d); landFace(b, c, d);
  }
  const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3)); geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3)); geometry.computeVertexNormals();
  const earth=new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true});
  const cloudTime={value:0};earth.userData.cloudTime=cloudTime;
  earth.onBeforeCompile=shader=>{
    shader.uniforms.valleyTime=cloudTime;
    shader.vertexShader='varying vec3 valleyPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvalleyPoint=position;');
    shader.fragmentShader='varying vec3 valleyPoint; uniform float valleyTime;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat cloud=sin(valleyPoint.x*.028+valleyTime*.085)+.72*sin(valleyPoint.z*.036+valleyPoint.x*.011+valleyTime*.038);float grain=sin(valleyPoint.y*3.2+valleyPoint.x*.62+.45*sin(valleyPoint.z*.8));diffuseColor.rgb*=1.-.115*smoothstep(.42,1.44,cloud)-.035*smoothstep(.63,.96,grain);');
  };
  const terrain=new T.Mesh(geometry,earth);terrain.receiveShadow=true;scene.add(terrain);
  return terrain;
}

function clothFlag(parent, x, y, z, color, size = 1) {
  pole(parent, 0x634b39, [x, y, z], [x, y + 5 * size, z], .2 * size);
  const a = y + 4.95 * size;
  facet(parent, color, [[x, a, z], [x + 2.8 * size, a - .47 * size, z + .5], [x + 1.7 * size, a - 1.7 * size, z + .2], [x, a - 1.4 * size, z]], [0, 1, 2, 0, 2, 3]);
}

function croft(parent, x, n, scale, wall, roof) {
  const g = group(parent, x, terrainHeight(x, n), -n); g.scale.setScalar(scale);
  form(g, 'block', 0x72776b, 0, .38, 0, 6.3, .8, 5.2);
  form(g, 'block', wall, 0, 2, 0, 5.7, 3.4, 4.9);
  for (const z of [-1, 1]) { const panel = form(g, 'block', roof, 0, 4.55, z * 1.48, 6.9, .32, 3.75); panel.rotation.x = z * .42; }
  for (const x of [-2.6, 2.6]) pole(g, 0x624934, [x, .6, 2.48], [x, 3.8, 2.48], .3);
  form(g, 'block', 0x405057, -.6, 1.46, 2.51, 1.25, 2.2, .12);
  form(g, 'block', 0xb78847, 1.46, 2.02, 2.55, .98, 1.05, .15);
}

function horn(parent, side) {
  const path = [[side * 5.5, 0, 0], [side * 5.9, 3.1, 0], [side * 5.55, 6, -.3], [side * 4.35, 8.1, -.65], [side * 2.3, 9.25, -.8], [side * 1.28, 10.2, -.9]];
  for (let i = 1; i < path.length; i++) pole(parent, i < 3 ? 0x704d37 : 0xe9d7a7, path[i - 1], path[i], 2.3 - i * .35);
  for (const h of [2, 2.55, 4, 4.4]) form(parent, 'barrel', 0xc57b36, side * 5.7, h, 0, 1.82, .2, 1.82);
}

function revealThermals(scene) {
  const random=seeded(451),pose=new T.Object3D();
  const wind=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xf1d98c}),updrafts.length*8);
  const columns=updrafts.map(([x,n])=>({x,n,h:terrainHeight(x,n)}));
  wind.frustumCulled=false;scene.add(wind);
  const banks=[];
  for(const [x,y,n,scale] of [[-202,49,280,1],[205,64,381,.9],[-80,61,405,.75],[280,39,170,.95],[-188,-3,72,.39],[145,-9,178,.3]]){
    const clouds=group(scene,x,y,-n);
    for(let j=0;j<8;j++){
      const w=(9+random()*15)*scale;
      form(clouds,'ball',j%3===0?0xccd5c7:0xe6e3cd,(j-3.5)*8*scale,(random()-.5)*3*scale,(random()-.5)*6*scale,w,(2+random()*3)*scale,w*.45);
    }
    const mesh=consolidate(clouds);mesh.castShadow=false;banks.push({clouds,x,scale});
  }
  return time=>{
    let index=0;
    for(const air of columns)for(let i=0;i<8;i++){
      const a=time*.53+i*2.4+air.x,y=(time*(1.65+i*.06)+i*2.2)%17,r=1.6+.15*y;
      pose.position.set(air.x+Math.cos(a)*r,air.h+y+.5,-air.n+Math.sin(a)*r);
      pose.rotation.set(.3+a,a*.71,a*.48);pose.scale.set(.22,.065,.08);pose.updateMatrix();wind.setMatrixAt(index++,pose.matrix);
    }
    wind.instanceMatrix.needsUpdate=true;
    for(const bank of banks)bank.clouds.position.x=bank.x+Math.sin(time*.018)*9*bank.scale;
  };
}

export function populateWorld(scene) {
  const staticLand = group(scene), rand = seeded(8112), flags = [], steps = [], rotors = [], streams = [], lanterns = [], markets = [], birds=[];
  const terrain = carveValley(scene);
  const loomCourt=group(staticLand);
  for(let j=0;j<4;j++)for(let i=0;i<11;i++){
    const x=(i-5)*1.52+(j%2)*.6,n=22.9+j*1.51+.21*Math.sin(i);
    const tile=form(loomCourt,'rock',[0xada58b,0xb7a887,0xa89e84,0xbbaa88][(i+3*j)%4],x,terrainHeight(x,n)+.012,-n,.96,.12,.93);tile.rotation.y=i*.41+j;
  }
  for(const side of [-1,1]){
    const start=[.55+side*.67,terrainHeight(.55,25.7)+.92,-25.7],end=[side*4,terrainHeight(side*4,30)+.32,-30];
    pole(loomCourt,0xa95a38,start,end,.11);pole(loomCourt,0xd4ac60,[start[0],start[1]+.12,start[2]],[end[0]+side*.16,end[1]+.10,end[2]],.055);
  }
  for(let i=0;i<430;i++){
    const x=rand()*120-60,n=rand()*116-27;
    if(rimDistance(x,n)<1.3||Math.abs(x)<10&&n>19&&n<34)continue;
    const y=terrainHeight(x,n),s=.2+rand()*.6;
    for(let k=0;k<3;k++){const bx=x+k*.16,bz=-n+.13*k;facet(staticLand,k%2?0x8e914e:0xb5a04f,[[bx-.09,y,bz],[bx+.12,y,bz],[bx+.20+k*.12,y+s*(.7+k*.2),bz+.16]]);}
  }
  for (const [key, route] of Object.entries(trails)) {
    if (route.span || route.stones) continue;
    const points = route.samples.filter((_, i) => i % 3 === 0 || i === route.samples.length - 1);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], len = Math.hypot(b.x - a.x, b.n - a.n) || 1;
      const w = key.includes('Pen') ? 1.9 : 2.3, ox = (b.n - a.n) / len * w, on = -(b.x - a.x) / len * w;
      const coords = [[a.x + ox, a.n + on], [b.x + ox, b.n + on], [b.x - ox, b.n - on], [a.x - ox, a.n - on]];
      facet(staticLand, i % 9 < 6 ? 0xd8bd84 : 0xd5b87b, coords.map(([x, n]) => [x, terrainHeight(x, n) + .13, -n]), [0, 1, 2, 0, 2, 3]);
      if (i % 7 === 0) form(staticLand, 'rock', 0xa49774, a.x + ox, a.h + .14, -a.n - on, .55, .18, .4);
    }
  }
  const gate = group(staticLand, 0, terrainHeight(0, 1), -1); horn(gate, -1); horn(gate, 1);
  pole(gate, 0x71452d, [-5.5, 6.5, 0], [5.5, 6.5, 0], .5);
  for (let i = -4; i <= 4; i++) facet(gate, i % 2 ? 0xd7a138 : 0xb94032, [[i, 6.45, 0], [i + .77, 6.45, 0], [i + .55, 5.41, .1]]);
  crofts.forEach(([x,n,s],i)=>croft(staticLand,x,n,s,i<8?0xe4cc9b:0xcfba92,i%2?0x965039:0x626f68));
  const mill = group(staticLand, -50, terrainHeight(-50, 112), -112);
  form(mill, 'post', 0xe3ca9a, 0, 7.1, 0, 7.8, 14.2, 7.8); form(mill, 'cone', 0x784236, 0, 16, 0, 9.2, 5.3, 9.2);
  form(mill, 'post', 0xa64a37, 0, 10, 0, 8, .8, 8);
  const rotor = group(scene, -50, terrainHeight(-50, 112) + 12.1, -107.5); rotors.push(rotor);
  for (let i = 0; i < 4; i++) {
    const sail = group(rotor); sail.rotation.z = i * Math.PI / 2;
    pole(sail, 0x634430, [0, 0, 0], [0, 11.2, 0], .4);
    facet(sail, 0xffecc5, [[0, 2, 0], [2.25, 4.6, .3], [2.78, 10.6, .3], [0, 11, 0]], [0, 1, 2, 0, 2, 3]);
    form(sail, 'block', 0xbe4737, 1.32, 9.2, .35, 2.64, .9, .11);
  }
  form(rotor, 'ball', 0xbb8648, 0, 0, .25, 1.05); consolidate(rotor);
  for (let t = 0; t < 6; t++) {
    const x = -43 - t * 5.2, n = 99 + t * .8;
    const wall = form(staticLand, 'block', 0x967953, x, terrainHeight(x, n) + .55, -n, 2.8, 1.05, 25); wall.rotation.y = -.29;
    for (let j = 0; j < 8; j++) form(staticLand, 'rock', 0xe3b24f, x + 1, terrainHeight(x, n - 11 + 3 * j) + 1, -n + 11 - 3 * j, 1.85, 1.2, 2.3);
  }
  for (let i = 0; i < 39; i++) {
    const x = 38 + (i % 7) * 6.4 + rand() * 2, n = 82 + Math.floor(i / 7) * 8 + rand() * 4;
    if (Math.hypot(x - 48, n - 86) < 6) continue;
    const h = terrainHeight(x, n), s = .85 + rand() * .6;
    pole(staticLand, 0x715341, [x, h, -n], [x + .7, h + 4 * s, -n], .7 * s);
    for (let j = 0; j < 3; j++) form(staticLand, 'ball', [0xcf8580, 0xe5a798, 0xe0b0a3][(j + i) % 3], x + Math.cos(j * 2) * s, h + (3.9 + j * .5) * s, -n + Math.sin(j * 2) * s, 2.55 * s, 1.6 * s, 2.3 * s);
  }
  for (let i = 0; i < 9; i++) { const x = 39 + i * 5, n = 102 + i * .2, h = terrainHeight(x, n); form(staticLand, 'block', 0xb3a180, x, h + 4.2, -n, 5.25, 1.1, 1.45); if (!(i % 2)) form(staticLand, 'block', 0x958976, x, h + 2, -n, 1.55, 4.15, 1.6); }
  for(let rack=0;rack<3;rack++){
    const x=56+rack*5.1,n=127+rack*1.6,h=terrainHeight(x,n),dry=group(staticLand,x,h,-n);
    for(const end of [-1,1])pole(dry,0x78533d,[end*2,0,0],[end*2.25,3.5,0],.22);
    pole(dry,0xa7804c,[-2.4,3.3,0],[2.4,3.3,0],.16);
    for(let k=0;k<5;k++)facet(dry,k%2?0xe5c7a5:0xc27364,[[k*.77-1.9,3.25,0],[k*.77-1.25,3.22,0],[k*.77-1.13,1.35,.32],[k*.77-1.84,1.2,.29]],[0,1,2,0,2,3]);
  }
  const bell = group(staticLand, -8, terrainHeight(...landmarks.Bell), -landmarks.Bell[1]);
  for (let i = 0; i < 13; i++) {
    const a = i / 12 * Math.PI; const rock = form(bell, 'rock', i % 2 ? 0x6f7770 : 0x888c7e, Math.cos(a) * 12, 4 + Math.sin(a) * 19, 0, 4.4, 5.3, 5.1); rock.rotation.z = a;
  }
  pole(bell, 0x513d32, [-9, 17, 0], [9, 17, 0], .9); pole(bell, 0x625447, [0, 17, 0], [0, 14, 0], .65);
  form(bell, 'ball', 0xb98345, 0, 11.7, 0, 3.5, 3.3, 3.5); form(bell, 'post', 0xbd8c49, 0, 9.4, 0, 7.45, 3.3, 7.45); form(bell, 'barrel', 0xe1af5d, 0, 7.6, 0, 8.4, .75, 8.4);
  for (const [name, p] of Object.entries(pens)) {
    for (let j = 0; j < 7; j++) { const x = p[0] - 9 + j * 3, n = p[1] + 6; form(staticLand, 'post', 0x805f3e, x, terrainHeight(x, n) + .95, -n, .42, 2.25, .42); if (j < 6) pole(staticLand, 0x997849, [x, terrainHeight(x, n) + 1.5, -n], [x + 3, terrainHeight(x + 3, n) + 1.5, -n], .28); }
    clothFlag(staticLand, p[0] - 4, terrainHeight(...p), -p[1], name === 'Bell' ? 0x805c8d : 0xc57840);
  }
  for (const [x, n] of updrafts) { const fx=x===0?-12:x+4; clothFlag(staticLand,fx,terrainHeight(fx,n),-n,0xf7d779,.64); }
  for (const [x, n] of [[-26,69],[29,77],[-54,204],[48,204]]) clothFlag(staticLand, x - 3, terrainHeight(x - 3,n), -n, 0xeee3bc);
  const cave = group(staticLand, 112, terraceHeight(112, 76), -76);
  for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; const voussoir=form(cave, 'rock', i % 2 ? 0x466c73 : 0x668589, Math.cos(a) * 11.8, -2.5 + Math.sin(a) * 11.8, -1.4, 3.1, 3.15, 3.25);voussoir.rotation.z=a; }
  const lever = group(staticLand, mechanism[0], terrainHeight(...mechanism), -mechanism[1]);
  form(lever, 'rock', 0x525d56, 0, 1, 0, 2.15, 1.65, 1.6); pole(lever, 0xb28443, [0, 1, 0], [1.7, 3.6, 0], .35); form(lever, 'ball', 0xe6bb62, 1.7, 3.6, 0, .55);
  pole(lever,0x6e5035,[-2.5,0,1.5],[-2.5,4.7,1.5],.25);pole(lever,0x977349,[-2.5,4.7,1.5],[-.6,4.7,1.5],.16);
  for(let j=0;j<4;j++){pole(lever,0xad915a,[-2.2+j*.41,4.7,1.5],[-2.2+j*.41,3.9,1.5],.035);form(lever,'barrel',0xc79a55,-2.2+j*.41,3.51-j*.09,1.5,.14,.79+j*.18,.14);}
  for(let j=0;j<17;j++){const x=91+j*.93,n=94-j*.36+(j%2?.39:-.39);form(staticLand,'ball',0x737e70,x,terrainHeight(x,n)+.09,-n,.17,.06,.34);}
  for (let i = 0; i < 15; i++) {
    const t = i / 14, x = mix(104,122,t), n = mix(92,56,t);
    const g = group(scene, x, terraceHeight(x,n), -n); const slab = form(g,'rock',i % 2 ? 0x93aaa1 : 0xa8b3a0,0,-1.5,0,4.9,1.6,3.7); slab.rotation.y = t;
    if (i % 4 === 1) { form(g,'post',0xe7c16a,3,.65,0,.42,2,.42); form(g,'ball',0xf8dfa1,3,1.75,0,.34); } consolidate(g); steps.push(g);
  }
  for (let i = 0; i < 27; i++) {
    const x = 105 + i * .61, n = 76 - i * .10;
    const g = group(scene,x,0,-n),lip=terraceHeight(x,86)+.48, width=.69;
    const curve=[[-10,lip+.05],[-6,lip],[-2.8,lip-.15],[-.9,lip-.75],[.25,lip-2.5],[.85,lip-7],[1.1,-8],[1.55,-16.5]];
    for(let j=1;j<curve.length;j++){const [za,ya]=curve[j-1],[zb,yb]=curve[j];facet(g,j<3?0x7fb7b3:i%4===0?0xf3f1db:0xa2d9d3,[[-width/2,ya,za],[width/2,ya+.06,za],[width/2,yb,zb],[-width/2,yb,zb]],[0,1,2,0,2,3]);}
    consolidate(g);streams.push(g);
    if(i%3===0)form(staticLand,'ball',0xd2e7d7,x,-16.28,-n+.8,2.4,.52,2.2);
  }
  for (let i = 0; i < 265; i++) {
    const x = rand() * 354 - 160, n = rand() * 371 - 54, d = rimDistance(x,n), h = terrainHeight(x,n);
    if (d < -6 || Math.abs(x) < 12 && n < 42) continue;
    if (d < .7) form(staticLand,'rock',i % 2 ? 0x567476 : 0x76847c,x,h-3,-n,1.5 + rand()*3,4.5+rand()*4,2.8);
    else if (rand() > .58) form(staticLand,'rock',0x92927b,x,h+.16,-n,1.1+rand(),.6+rand(),1.3);
    else for (let j = 0; j < 4; j++) form(staticLand,'cone',j%2?0xb59549:0xd0aa50,x+j*.29,h+.55,-n+Math.sin(j),.42,1.4+rand(),.45);
  }
  for (let i = 0; i < 78; i++) {
    const a = i / 78 * Math.PI * 2, r = 380 + rand() * 220, h = 52 + rand() * 117;
    const mountain = form(staticLand,'rock',i % 3 ? 0x698b96 : 0x7f9ca2, Math.cos(a)*r, -25, -137+Math.sin(a)*r, 54+rand()*60,h,58+rand()*44); mountain.rotation.y = a + rand();
    if (h > 120) form(staticLand,'rock',0xd8d9c5,mountain.position.x,h*.70-25,mountain.position.z,22,h*.27,24);
  }
  for(let i=0;i<9;i++){
    const x=35+i*.45,n=48+5.8*Math.sin(x/28)+.00175*x*x+10.8,h=terraceHeight(x,n);
    facet(staticLand,i%3?0x9ed0cb:0xe5e6cd,[[x,h+.12,-n],[x+.49,h+.12,-n],[x+.68,-16.3,-n+4.3],[x+.13,-16.3,-n+4.25]],[0,1,2,0,2,3]);
  }
  for(const [x,n] of [[-31,70],[47,195],[123,69],[-9,251],[3,31]]){
    const flock=group(scene,x,terraceHeight(x,n)+14,-n);birds.push(flock);
    for(let i=0;i<3;i++){const bird=group(flock,5+i*2,i*.62,2*i);facet(bird,0x565b50,[[-1.35,.16,.3],[-.52,.34,-.06],[0,0,.15],[.63,.34,-.06],[1.37,.16,.3],[0,.06,-.19]],[0,1,2,1,5,2,5,3,2,3,4,2]);}consolidate(flock);
  }
  for(let i=0;i<130;i++){
    const x=rand()*238-82,n=48+5.8*Math.sin(x/28)+.00175*x*x+(rand()-.5)*8;
    if(terrainHeight(x,n)<-18)form(staticLand,'ball',i%4===0?0xb1d4c9:0x6eb3b3,x,-16.43,-n,1+rand()*3,.06,.19+rand()*.55);
  }
  const river = form(staticLand,'block',0x388e9b,0,-16.8,-115,1200,.4,1150);
  river.receiveShadow = true;
  for (let lane = 0; lane < 3; lane++) {
    const g = group(scene,0,terrainHeight(0,1),-1);
    for (let j = 0; j < 12; j++) {
      const x = -9+j*1.65, n = -4-lane*4, y=6.8+lane*.95+Math.abs(x)*.12;
      if (j < 11) pole(g,0x8d7454,[x,y,-n],[x+1.65,6.8+lane*.95+Math.abs(x+1.65)*.12,-n],.085);
      form(g,'ball',0xffbf54,x,y-.45,-n,.40,.63,.40); form(g,'post',0x9b5832,x,y+.10,-n,.51,.16,.51);form(g,'barrel',0xa96733,x,y-.86,-n,.41,.12,.41);pole(g,0xc5753e,[x,y-.9,-n],[x+.06,y-1.21,-n+.04],.055);
    }
    const lamps=consolidate(g);lamps.material.emissive.setHex(0xd78329);lamps.material.emissiveIntensity=.42; lanterns.push(g);
    const mx=[-19,23,16][lane],mn=[-10,-16,-23][lane];const market = group(scene,mx,terrainHeight(mx,mn),-mn);
    for (const x of [-2,2]) pole(market,0x67513c,[x,0,0],[x,4,0],.25);
    facet(market,[0xb44b3c,0x317773,0x775c83][lane],[[-2.7,4.3,-2],[2.7,4.3,-2],[2.7,3.9,2],[-2.7,3.9,2]],[0,1,2,0,2,3]); form(market,'block',0xa78351,0,1.4,0,4,1,1.5); form(market,'ball',0x966742,1,2,1.5,.45,.55,.43); form(market,'cone',0x395966,1,1,1.5,1.2,1.7,1.2); consolidate(market); markets.push(market);
    const banner=group(scene,(lane-1)*2.3,terrainHeight(0,1)+6.2,-.8); facet(banner,[0xb44b3c,0x317773,0x775c83][lane],[[-.7,0,0],[.7,0,0],[.65,-2.5,0],[0,-2.9,0],[-.65,-2.5,0]],[0,1,2,0,2,3,0,3,4]); flags.push(banner);
  }
  consolidate(staticLand);
  const wind=revealThermals(scene);
  return { terrain, update(state) {
    wind(state.time);
    terrain.material.userData.cloudTime.value=state.time;
    rotors[0].rotation.z = state.time * .38 + .32;
    steps.forEach((g,i) => { g.position.y = terraceHeight(g.position.x,-g.position.z) - 38 * (1 - state.stones); });
    streams.forEach((g,i) => { g.position.y = Math.sin(state.time * 3 + i) * .12; g.position.x = 105+i*.61 + (i<14?-1:1)*state.stones*5.3; });
    birds.forEach((g,i)=>{g.rotation.y=state.time*.23+i;g.rotation.z=.07*Math.sin(state.time*.77+i);});
    ['Mill','Orchard','Bell'].forEach((name,i) => { flags[i].visible=markets[i].visible=lanterns[i].visible=state.home.includes(name); });
  } };
}
