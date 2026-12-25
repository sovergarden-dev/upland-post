import * as T from '../vendor/three.module.min.js';
import { beginRound, notify } from './state.js';
import { advanceShepherd, handleKey, turnLook } from './shepherd.js';
import { updateWeave, aimedLoom } from './bridge.js';
import { advanceHerds } from './herds.js';
import { populateWorld } from './world.js';
import { dressCrossings } from './loom-view.js';
import { dressShepherdAndHerds } from './figures.js';
import { shoulderCamera, uplandSky } from './cameras.js';
import { trailAtlas } from './map.js';
import { trailHUD } from './ui.js';
import { valleySounds } from './audio.js';
import { revealThermals } from './wind.js';
import { replayTrail } from './replay.js';

const field=document.getElementById('field'), renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.autoClear=false;
field.append(renderer.domElement);
const scene=new T.Scene(),world=populateWorld(scene),updateCrossings=dressCrossings(scene),updateFigures=dressShepherdAndHerds(scene);
const view=shoulderCamera(),light=uplandSky(scene),map=trailAtlas(renderer,world.terrain,document.getElementById('atlas')),hud=trailHUD(),sound=valleySounds();
const wind=revealThermals(scene);
let state=beginRound(),drag=null,confirmRestart=false;
const dt=1/60, inputClock=new URLSearchParams(location.search).get('clock')==='input';

function tick(){
  if(!state.running)return;
  state.tick++;state.time=state.tick*dt;
  if(state.discovered)state.stones=Math.min(1,state.stones+dt*.63);
  advanceShepherd(state,dt);updateWeave(state,dt);advanceHerds(state,dt);view.update(state.hero,dt);
}
function render(){
  world.update(state);updateCrossings(state);updateFigures(state);light(state);wind(state.time);hud(state);sound.update(state);
  renderer.setViewport(0,0,innerWidth,innerHeight);renderer.clear();renderer.render(scene,view.camera);map(state,innerWidth,innerHeight);
}
function resize(){renderer.setSize(innerWidth,innerHeight,false);view.camera.aspect=innerWidth/innerHeight;view.camera.updateProjectionMatrix();}
function modeKey(code){handleKey(state,code,true);handleKey(state,code,false);if(state.mode!=='field'&&document.pointerLockElement)document.exitPointerLock();confirmRestart=false;document.getElementById('restart').textContent='Start a new run';}
function press(e,down){
  if(e.target.closest('button')&&e.code==='Space')return;
  const controls=['Space','ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD','KeyE','KeyF','KeyM','Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  if(!controls.includes(e.code))return;e.preventDefault();if(down&&e.repeat)return;
  if(down){sound.unlock();if(e.code==='Escape'||e.code==='KeyM'){modeKey(e.code);return;}}
  handleKey(state,e.code,down);
}
window.addEventListener('keydown',e=>press(e,true));window.addEventListener('keyup',e=>press(e,false));
field.addEventListener('pointerdown',e=>{sound.unlock();field.focus({preventScroll:true});drag=[e.clientX,e.clientY];field.setPointerCapture(e.pointerId);});
field.addEventListener('dblclick',()=>{if(!document.pointerLockElement)field.requestPointerLock()?.catch(()=>{});});
window.addEventListener('pointermove',e=>{if(document.pointerLockElement)turnLook(state,e.movementX,e.movementY);else if(drag){turnLook(state,e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY];}});
window.addEventListener('pointerup',()=>{drag=null;});
function releaseInput(){state.keys.clear();drag=null;state.bridge.held=0;state.bridge.hold=null;}
window.addEventListener('blur',releaseInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseInput();});document.addEventListener('pointerlockchange',releaseInput);
document.getElementById('mapToggle').onclick=e=>{e.stopPropagation();modeKey('KeyM');};document.getElementById('guide').onclick=()=>modeKey('Escape');
document.getElementById('resume').onclick=()=>{modeKey('Escape');field.focus();};
document.getElementById('restart').onclick=e=>{if(!confirmRestart){e.currentTarget.textContent='Confirm new run';confirmRestart=true;return;}state=beginRound();confirmRestart=false;e.currentTarget.textContent='Start a new run';field.focus();};
document.getElementById('mute').onclick=e=>{e.currentTarget.textContent=sound.toggle()?'Sound off':'Sound on';};
window.addEventListener('resize',resize);resize();view.update(state.hero,dt);render();

const take=new URLSearchParams(location.hash.slice(1)).get('take');
let still=false;
if(take){
  try{
    const {inputs,stop}=JSON.parse(atob(take.replace(/-/g,'+').replace(/_/g,'/')));
    replayTrail(inputs,stop,(code,down)=>handleKey(state,code,down),(x,y)=>turnLook(state,x,y),tick);
    state.soundEvents.length=0;render();still=true;
    const resume=()=>{still=false;};
    window.addEventListener('pointerdown',resume,{once:true});window.addEventListener('keydown',resume,{once:true});
  }catch{notify(state,'The input replay could not be read');}
}

if(inputClock){
  window.kiteway=Object.freeze({
    step(count=1){if(!Number.isInteger(count)||count<0||count>1800)throw new RangeError('Expected 0–1800 fixed ticks');for(let i=0;i<count;i++)tick();render();},
    read(){return structuredClone({tick:state.tick,time:state.time,hero:state.hero,bridge:state.bridge,herds:state.herds,home:state.home,finished:state.finished,discovered:state.discovered,stones:state.stones,mode:state.mode,pin:state.pin,aim:aimedLoom(state),notice:state.notice});}
  });
}else{
  let prior=performance.now(),acc=0;
  function frame(now){if(!still)acc+=Math.min(.18,(now-prior)/1000);prior=now;while(acc>=dt){tick();acc-=dt;}render();requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
}
