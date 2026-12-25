import { aimedLoom } from './bridge.js';
import { nearbyRestingHerd } from './herds.js';
import { distance, fallsPenalty, landmarks, mechanism, terrainHeight } from './valley.js';
import { formatTime } from './state.js';

export function trailHUD() {
  const el=id=>document.getElementById(id);
  let prev='';
  return state=>{
    document.body.dataset.mode=state.mode;el('atlasDetails').hidden=state.mode!=='map';el('pause').hidden=state.mode!=='pause';
    const h=state.hero,b=state.bridge,p=[h.x,h.n],target=aimedLoom(state),herd=nearbyRestingHerd(state);
    let title='',detail='';
    if(b.move||b.captionUntil>state.time){title=b.caption;detail=b.consequence;}
    else if(state.noticeUntil>state.time){title=state.notice;}
    else if(!state.discovered&&distance(p,mechanism)<11){title='F · Pull counterweight';detail='Wet tracks lead under the falls';}
    else if(herd){title='F · Call the '+herd+' herd';detail='Ring once to lead them home';}
    else if(target&&state.mode==='field'&&!h.flying){
      if(b.reservation){title=b.reservation+' crossing';detail='Wait for the last calf to leave the weave';}
      else if(target.id===b.active){title='Bridge to '+target.label;detail=state.tick<900?'Aim at the other brass loom · hold E':'';}
      else{title='Hold E · Move bridge to '+target.label;if(b.active==='east'&&state.herds.Orchard.phase!=='home')detail='Orchard via Falls +'+Math.round(fallsPenalty(state.discovered))+'s';}
    }else if(h.flying){const dest=state.pin||Object.values(landmarks).reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);const name=state.pin?'Pinned landing':Object.keys(landmarks).find(k=>landmarks[k]===dest);title=name+' · '+Math.round(distance(p,dest))+' m';detail=Math.max(0,Math.round(h.y-terrainHeight(...p)))+' m above ground';}
    else if(state.pin){title='Pinned landing · '+Math.round(distance(p,state.pin))+' m';}
    else if(state.tick<540){title='Space · Jump, then open your kite';detail='WASD to walk · follow the wind flags';}
    el('action').hidden=!title||state.mode!=='field';el('actionTitle').textContent=title;el('effect').textContent=detail;
    el('hold').style.width=Math.min(100,b.held/.48*100)+'%';el('count').textContent=state.home.length+'/3 home';el('time').textContent=state.finished===null?'':formatTime(state.finished)+' · Valley reunited';
    const signature=Object.values(state.herds).map(h=>h.phase).join()+'|'+state.discovered+'|'+!!state.pin;
    if(prev!==signature){el('herdList').replaceChildren(...Object.values(state.herds).map(h=>{const row=document.createElement('div');row.textContent=h.name+' · '+({resting:'at the pen',walking:'on the trail',waiting:'waiting at the loom',home:'home'}[h.phase]);return row;}));el('pinInfo').textContent=(state.discovered?'Falls steps open. ':'')+(state.pin?'Flag pinned. The purple trail follows open paths.':'Click the map to pin a destination.');prev=signature;}
  };
}
