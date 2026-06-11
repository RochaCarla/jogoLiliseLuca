// audio.js — efeitos sonoros e música chiptune gerados com WebAudio (sem arquivos)
(function(){
'use strict';
let ctx=null,master=null,musicGain=null,sfxGain=null;
let muted=false,musicTimer=null,step=0,nextTime=0;
const BPM=138,STEP=60/BPM/2; // colcheias

function ensure(){
  if(!ctx){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    ctx=new AC();
    master=ctx.createGain();master.gain.value=muted?0:1;master.connect(ctx.destination);
    sfxGain=ctx.createGain();sfxGain.gain.value=.55;sfxGain.connect(master);
    musicGain=ctx.createGain();musicGain.gain.value=.32;musicGain.connect(master);
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return true;
}
function osc(type,f0,f1,t0,dur,vol,dest){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t0);
  if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t0+dur);
  g.gain.setValueAtTime(vol,t0);
  g.gain.exponentialRampToValueAtTime(.001,t0+dur);
  o.connect(g);g.connect(dest||sfxGain);
  o.start(t0);o.stop(t0+dur+.02);
}
function noise(t0,dur,vol,fType,freq,dest){
  const n=ctx.createBufferSource();
  const buf=ctx.createBuffer(1,ctx.sampleRate*dur,ctx.sampleRate);
  const d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  n.buffer=buf;
  const fl=ctx.createBiquadFilter();fl.type=fType||'lowpass';fl.frequency.value=freq||800;
  const g=ctx.createGain();g.gain.setValueAtTime(vol,t0);
  g.gain.exponentialRampToValueAtTime(.001,t0+dur);
  n.connect(fl);fl.connect(g);g.connect(dest||sfxGain);
  n.start(t0);
}
const N=m=>440*Math.pow(2,(m-69)/12); // midi -> Hz

const SFX={
  select(t){osc('square',660,880,t,.07,.25);},
  confirm(t){osc('square',440,880,t,.12,.3);osc('square',880,1320,t+.08,.1,.2);},
  swing(t){noise(t,.09,.18,'bandpass',500);},
  hit(t){osc('square',160,70,t,.08,.5);noise(t,.06,.4,'lowpass',1200);},
  hitHeavy(t){osc('square',110,40,t,.13,.6);noise(t,.1,.5,'lowpass',900);},
  block(t){osc('triangle',900,500,t,.05,.35);noise(t,.03,.2,'highpass',2000);},
  jump(t){osc('sine',220,520,t,.13,.3);},
  land(t){noise(t,.06,.25,'lowpass',300);},
  wave(t){ // acorde de guitarra da Elise
    osc('sawtooth',N(52),N(52),t,.35,.22);
    osc('sawtooth',N(59),N(59),t,.35,.18);
    osc('sawtooth',N(64),N(64)*1.01,t,.4,.18);
    noise(t,.08,.15,'highpass',3000);
  },
  dash(t){osc('sawtooth',120,420,t,.28,.3);noise(t,.25,.2,'highpass',1500);},
  ko(t){ // gongo dramático
    osc('sine',75,40,t,1.4,.8);
    osc('sine',150,60,t,.9,.3);
    osc('square',300,50,t,.5,.25);
    noise(t,.5,.5,'lowpass',2500);
  },
  round(t){osc('triangle',196,196,t,.15,.4);osc('triangle',262,262,t+.18,.25,.4);},
  fight(t){osc('square',392,523,t,.18,.4);noise(t,.12,.25,'bandpass',1000);},
  tick(t){osc('square',1000,1000,t,.04,.2);},
  win(t){ // fanfarra curtinha
    [60,64,67,72].forEach((m,i)=>osc('square',N(m),N(m),t+i*.12,.14,.3));
  }
};

// música: grave sombrio estilo arcade + bateria
const BASS=[40,40,null,40,null,40,43,null,45,null,43,null,41,41,35,null];
const LEAD=[64,null,62,null,60,null,59,null,60,null,62,null,59,null,57,null];
let bar=0;
function schedule(){
  if(!ctx)return;
  while(nextTime<ctx.currentTime+.12){
    const s=step%16,t=nextTime;
    const b=BASS[s];
    if(b!==null)osc('square',N(b),N(b),t,STEP*.9,.22,musicGain);
    if(s%4===0)osc('sine',120,40,t,.1,.5,musicGain); // bumbo
    if(s===4||s===12)noise(t,.1,.25,'bandpass',1500,musicGain); // caixa
    noise(t,.03,s%2?.035:.05,'highpass',6500,musicGain); // chimbal
    if(bar%4===3){const l=LEAD[s];if(l!==null)osc('square',N(l+12),N(l+12),t,STEP*.8,.07,musicGain);}
    step++;if(step%16===0)bar++;
    nextTime+=STEP;
  }
}
const AudioSys={
  unlock(){if(!ensure())return;},
  play(name){if(!ensure()||muted)return;const f=SFX[name];if(f)f(ctx.currentTime);},
  startMusic(){
    if(!ensure())return;
    if(musicTimer)return;
    step=0;bar=0;nextTime=ctx.currentTime+.05;
    musicTimer=setInterval(schedule,50);
  },
  stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}},
  duckMusic(sec){
    if(!ctx||!musicGain)return;
    const t=ctx.currentTime;
    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setValueAtTime(.06,t);
    musicGain.gain.linearRampToValueAtTime(.32,t+(sec||2));
  },
  toggleMute(){
    muted=!muted;
    if(master)master.gain.value=muted?0:1;
    return muted;
  },
  get muted(){return muted;}
};
window.AudioSys=AudioSys;
})();
