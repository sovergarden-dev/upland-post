import * as T from '../vendor/three.module.min.js';
import { roofOrGround } from './valley.js';

export function shoulderCamera() {
  const camera=new T.PerspectiveCamera(59,1,.12,1050), target=new T.Vector3(), goal=new T.Vector3();
  let ready=false;
  return {camera, update(hero,dt) {
    const reach=hero.flying?11.7:7.9, s=Math.sin(hero.yaw), c=Math.cos(hero.yaw);
    const side=hero.flying?.55:1.15, cx=hero.x-s*reach+c*side, cn=hero.n-c*reach-s*side;
    let cy=hero.y+(hero.flying?5.8:5.15)+Math.sin(hero.pitch)*reach;
    for(let i=1;i<=8;i++){
      const t=i/8, floor=roofOrGround(hero.x+(cx-hero.x)*t,hero.n+(cn-hero.n)*t);
      cy=Math.max(cy,hero.y+1.7+(floor+.55-hero.y-1.7)/t);
    }
    goal.set(cx,cy,-cn);
    if(!ready||goal.distanceTo(camera.position)>28)camera.position.copy(goal);else camera.position.lerp(goal,1-Math.exp(-dt*(hero.flying?8:14)));
    ready=true;target.set(hero.x+s*16+c*.78,hero.y+3.3-Math.sin(hero.pitch)*15,-hero.n-c*16+s*.78);
    camera.lookAt(target); const fov=hero.flying?69:59;
    if(Math.abs(camera.fov-fov)>.02){camera.fov+=(fov-camera.fov)*(1-Math.exp(-dt*4));camera.updateProjectionMatrix();}
  }};
}

export function uplandSky(scene) {
  scene.background=new T.Color(0xb6d4d6);scene.fog=new T.FogExp2(0xb7cfcb,.0029);
  const sky=new T.HemisphereLight(0xffefcf,0x849ca0,1.72);scene.add(sky);
  const sun=new T.DirectionalLight(0xffdeac,2.25);sun.position.set(-65,110,47);scene.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-39,right:39,top:39,bottom:-39,near:1,far:240});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.12;sun.shadow.bias=-.00035;
  const skyBall=new T.Mesh(new T.SphereGeometry(820,30,15),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{evening:{value:0}},vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v; uniform float evening; void main(){float y=normalize(v).y;vec3 horizon=mix(vec3(.82,.85,.74),vec3(.97,.77,.59),evening);vec3 top=mix(vec3(.28,.58,.70),vec3(.39,.46,.64),evening);gl_FragColor=vec4(mix(horizon,top,smoothstep(-.05,.70,y)),1.);}'}));scene.add(skyBall);
  return state=>{const h=state.hero;sun.target.position.set(h.x,h.y,-h.n);sun.position.set(h.x-56,h.y+83,-h.n+45);skyBall.position.set(h.x,0,-h.n);skyBall.material.uniforms.evening.value=state.home.length/3*.82;};
}
