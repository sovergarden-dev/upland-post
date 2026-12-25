export function valleySounds() {
  let ctx=null,master=null,wind=null,muted=false;
  function unlock(){if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.gain.value=muted?0:.22;master.connect(ctx.destination);const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),values=buf.getChannelData(0);for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;const source=ctx.createBufferSource(),air=ctx.createBiquadFilter();source.buffer=buf;source.loop=true;air.type='lowpass';air.frequency.value=880;wind=ctx.createGain();wind.gain.value=0;source.connect(air).connect(wind).connect(master);source.start();}if(ctx.state==='suspended')ctx.resume().catch(()=>{});}
  function friction(seconds,cutoff,level,delay=0){
    const n=Math.ceil(seconds*ctx.sampleRate),buf=ctx.createBuffer(1,n,ctx.sampleRate),samples=buf.getChannelData(0);
    for(let i=0;i<n;i++)samples[i]=(Math.random()*2-1)*(1-i/n);
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=buf;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.value=level;
    src.connect(filter).connect(gain).connect(master);src.start(ctx.currentTime+delay);
  }
  function bell(){[492,1284,2027].forEach((hz,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.frequency.value=hz;g.gain.setValueAtTime(.31/(i+1),t);g.gain.exponentialRampToValueAtTime(.0003,t+.65/(i+1));o.connect(g).connect(master);o.start(t);o.stop(t+.72);});}
  return {unlock,toggle(){unlock();muted=!muted;master.gain.value=muted?0:.22;return muted;},update(state){
    const events=state.soundEvents.splice(0);if(!ctx||muted)return;
    const falls=Math.max(0,1-Math.hypot(state.hero.x-114,state.hero.n-73)/32);wind.gain.setTargetAtTime(state.running?(state.hero.flying?.15:0)+falls*.12:0,ctx.currentTime,.25);
    for(const e of events){if(e==='bell')bell();if(e==='weave')friction(1.7,1500,.52);if(e==='wing')friction(.68,920,.56);if(e==='stone')friction(1.4,310,.95);if(e==='land'||e==='latch')friction(.14,680,.8);if(e==='home')for(const t of [0,.17,.4])friction(.085,1300,.65,t);}
  }};
}
