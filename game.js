// game.js — PIXEL KOMBAT: Elise vs Luca
(function(){
'use strict';

// ====== configuração fácil de mudar ======
const CONFIG={
  names:{elise:'ELISE',luca:'LUCA'},
  roundTime:60,     // segundos por round
  winsNeeded:2,     // melhor de 3
  // Teclas (KeyboardEvent.code) — edite a vontade; a legenda embaixo da tela
  // se atualiza sozinha. Cada acao aceita uma lista de teclas alternativas.
  // 'Semicolon' = tecla Ç no teclado brasileiro (a direita do L; em teclado
  // americano e a tecla ';').
  keys:{
    p1:{left:['KeyA'],right:['KeyD'],up:['KeyW'],down:['KeyS'],
        punch:['KeyF'],kick:['KeyG'],sp:['KeyH']},
    p2:{left:['ArrowLeft'],right:['ArrowRight'],up:['ArrowUp'],down:['ArrowDown'],
        punch:['KeyK','KeyJ'],kick:['KeyL'],sp:['Semicolon']}
  }
};

const W=960,H=540,SCALE=5,GROUND=482,GRAV=2400;
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
ctx.imageSmoothingEnabled=false;
const Font=window.PFont,Spr=window.Sprites,Au=window.AudioSys;
Spr.init();

// ====== entrada (pensada para teclado Mac ABNT brasileiro) ======
const keys={},just={};
const P1KEYS=CONFIG.keys.p1,P2KEYS=CONFIG.keys.p2;
const ENTER=['Enter','NumpadEnter'];
const GAMEKEYS=new Set([...ENTER,'KeyP','KeyM','Escape']);
for(const side of [P1KEYS,P2KEYS])
  for(const a in side)for(const c of side[a])GAMEKEYS.add(c);

// normaliza por e.key quando o layout coloca o Ç em outro code fisico
function normCode(e){
  if(e.key==='ç'||e.key==='Ç')return 'Semicolon';
  return e.code;
}
addEventListener('keydown',e=>{
  // nao intercepta atalhos do sistema/navegador (Cmd+R, Cmd+Q, Ctrl+..., Alt+...)
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const c=normCode(e);
  if(GAMEKEYS.has(c))e.preventDefault();
  if(e.repeat)return; // auto-repeat do macOS nao vira golpe novo
  if(!keys[c])just[c]=true;
  keys[c]=true;
  Au.unlock();
});
addEventListener('keyup',e=>{keys[normCode(e)]=false;});
// Cmd+Tab / troca de janela / aba oculta: solta todas as teclas
function clearKeys(){for(const k in keys)keys[k]=false;}
addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys();});

const anyDown=list=>list.some(c=>keys[c]);
const anyJust=list=>list.some(c=>just[c]);

// legenda de controles gerada a partir do CONFIG (sempre em dia com o mapeamento)
function keyLabel(c){
  const map={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',
    Semicolon:'Ç',Enter:'ENTER',NumpadEnter:'ENTER',Space:'ESPAÇO'};
  if(map[c])return map[c];
  if(c.startsWith('Key'))return c.slice(3);
  if(c.startsWith('Digit'))return c.slice(5);
  return c;
}
const lbl=list=>list.map(keyLabel).join('/');
(function buildHint(){
  const el=document.getElementById('hint');if(!el)return;
  const j=(p)=>lbl(p.left)+'/'+lbl(p.right)+' mover &nbsp;·&nbsp; '+lbl(p.up)+' pular &nbsp;·&nbsp; '+
    lbl(p.down)+' defender &nbsp;·&nbsp; '+lbl(p.punch)+' soco &nbsp;·&nbsp; '+
    lbl(p.kick)+' chute &nbsp;·&nbsp; '+lbl(p.sp)+' especial';
  el.innerHTML='<b>P1:</b> '+j(P1KEYS)+'<br><b>P2:</b> '+j(P2KEYS)+
    '<br><b>ENTER</b> confirma &nbsp;·&nbsp; <b>M</b> som &nbsp;·&nbsp; <b>P</b> pausa &nbsp;·&nbsp; <b>ESC</b> volta ao título';
})();

// ====== personagens ======
const CHARS={
  elise:{
    id:'elise',w:60,h:165,speed:235,jumpV:-930,
    punch:{dmg:7,startup:.10,active:.12,rec:.16,rx:58,ry:-112,rw:50,rh:32,kb:170,heavy:false},
    kick:{dmg:11,startup:.16,active:.12,rec:.26,rx:66,ry:-66,rw:62,rh:36,kb:330,heavy:true},
    special:'wave',spCd:2.8
  },
  luca:{
    id:'luca',w:54,h:122,speed:278,jumpV:-880,
    punch:{dmg:6,startup:.08,active:.10,rec:.14,rx:46,ry:-84,rw:42,rh:28,kb:150,heavy:false},
    kick:{dmg:9,startup:.13,active:.11,rec:.22,rx:54,ry:-46,rw:54,rh:30,kb:300,heavy:true},
    special:'dash',spCd:2.8
  }
};

// ====== estado global ======
const GS={
  screen:'title', t:0,
  mode:'1p',           // '1p' | '2p' | 'demo'
  modeIdx:0, selIdx:0,
  p1Char:'elise',p2Char:'luca',
  fade:0,fadeDir:0,fadeCb:null,
  flash:0, shake:0, shakeT:0, hitstop:0,
  round:1, wins:[0,0], timer:CONFIG.roundTime,
  phase:'intro', phaseT:0, roundWinner:-1, matchWinner:-1,
  paused:false, stageIdx:0,
  announces:[], particles:[], projectiles:[], ghosts:[],
  vsT:0, demoHint:0
};
let F1=null,F2=null;

function announce(text,dur,size,color){
  GS.announces.push({text,dur,t:0,size:size||7,color:color||'#ffd23a'});
}
function startFade(cb){GS.fadeDir=1;GS.fadeCb=cb;}

// ====== partículas ======
function spark(x,y,heavy){
  const n=heavy?10:6;
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,sp=120+Math.random()*220;
    GS.particles.push({type:'px',x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-60,
      life:.3+Math.random()*.2,t:0,size:heavy?8:6,
      color:['#fff','#ffd23a','#ff9c2a'][i%3]});
  }
  GS.particles.push({type:'star',x,y,vx:0,vy:-30,life:.25,t:0,size:heavy?22:16,color:'#fff'});
}
function blockSpark(x,y){
  for(let i=0;i<5;i++){
    const a=-Math.PI/2+(Math.random()-.5)*2;
    GS.particles.push({type:'px',x,y,vx:Math.cos(a)*160,vy:Math.sin(a)*160,
      life:.25,t:0,size:5,color:['#62ecff','#fff'][i%2]});
  }
}
function dust(x,y){
  for(let i=0;i<4;i++)
    GS.particles.push({type:'px',x:x+(Math.random()-.5)*30,y:y-4,
      vx:(Math.random()-.5)*60,vy:-40-Math.random()*40,life:.4,t:0,size:6,color:'#55556a'});
}
function confettiBurst(){
  for(let i=0;i<70;i++)
    GS.particles.push({type:'conf',x:Math.random()*W,y:-20-Math.random()*200,
      vx:(Math.random()-.5)*40,vy:90+Math.random()*120,life:4,t:0,size:6,
      color:['#ff5ad6','#62ecff','#ffd23a','#7dff5a','#ff7a4a'][i%5]});
}
function koStars(f){
  for(let i=0;i<3;i++)
    GS.particles.push({type:'orbit',x:f.x,y:f.y,owner:f,phase:i*2.1,life:3,t:0,size:10,color:'#ffd23a'});
}
function updateParticles(dt){
  for(const p of GS.particles){
    p.t+=dt;
    if(p.type==='orbit'){
      const yy=p.owner.y-(p.owner.char.id==='elise'?150:110);
      p.x=p.owner.x+Math.cos(p.t*5+p.phase)*34;
      p.y=yy+Math.sin(p.t*5+p.phase)*10-20;
    }else{
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      if(p.type==='px')p.vy+=600*dt;
      if(p.type==='conf'){p.vy+=30*dt;p.x+=Math.sin(p.t*6+p.y*.02)*30*dt;}
    }
  }
  GS.particles=GS.particles.filter(p=>p.t<p.life);
  for(const g of GS.ghosts)g.t+=dt;
  GS.ghosts=GS.ghosts.filter(g=>g.t<.25);
}
function drawStarShape(g,x,y,s,color){
  g.fillStyle=color;
  const u=Math.max(2,Math.floor(s/5));
  g.fillRect(x-u/2,y-s/2,u,s);
  g.fillRect(x-s/2,y-u/2,s,u);
  g.fillRect(x-s/3,y-s/3,u,u);g.fillRect(x+s/3-u,y-s/3,u,u);
  g.fillRect(x-s/3,y+s/3-u,u,u);g.fillRect(x+s/3-u,y+s/3-u,u,u);
}
function drawParticles(g){
  for(const p of GS.particles){
    const a=1-p.t/p.life;
    g.globalAlpha=Math.max(0,a);
    if(p.type==='star'||p.type==='orbit')drawStarShape(g,p.x,p.y,p.size,p.color);
    else{g.fillStyle=p.color;g.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size);}
  }
  g.globalAlpha=1;
}

// ====== projétil ======
class Wave{
  constructor(owner){
    this.owner=owner;
    this.x=owner.x+owner.dir*60;
    this.y=owner.y-118;
    this.vx=owner.dir*430;
    this.t=0;this.dead=false;
  }
  update(dt,opp){
    this.t+=dt;this.x+=this.vx*dt;
    if(this.x<-40||this.x>W+40)this.dead=true;
    if(!this.dead&&!opp.gone()){
      const hb=opp.hurtbox();
      if(this.x>hb.x&&this.x<hb.x+hb.w&&this.y>hb.y&&this.y<hb.y+hb.h){
        this.dead=true;
        applyHit(this.owner,opp,12,200,true,this.x,this.y);
      }
    }
  }
  draw(g){
    const f=Spr.proj[Math.floor(this.t*14)%3];
    const s=4;
    g.drawImage(f,Math.round(this.x-f.width*s/2),Math.round(this.y-f.height*s/2),f.width*s,f.height*s);
  }
}

// ====== lutador ======
class Fighter{
  constructor(charId,x,dir,ctrl){
    this.char=CHARS[charId];
    this.x=x;this.y=GROUND;this.vx=0;this.vy=0;
    this.dir=dir;this.ctrl=ctrl; // 'p1' | 'p2' | 'cpu'
    this.hp=100;this.shownHp=100;this.trailHp=100;
    this.state='idle';this.t=0;this.walkT=0;
    this.attack=null;this.hasHit=false;
    this.stun=0;this.cd=0;this.flashT=0;
    this.spSpawned=false;this.onGround=true;
    this.ai={t:0,move:0,want:null};
  }
  gone(){return this.state==='ko';}
  hurtbox(){
    const c=this.char;
    return {x:this.x-c.w/2,y:this.y-c.h,w:c.w,h:this.state==='ko'?c.h*.5:c.h};
  }
  intents(){
    const out={left:false,right:false,up:false,down:false,punch:false,kick:false,sp:false};
    if(this.ctrl==='cpu')return aiThink(this,out);
    const m=this.ctrl==='p1'?P1KEYS:P2KEYS;
    out.left=anyDown(m.left);out.right=anyDown(m.right);
    out.up=anyJust(m.up);out.down=anyDown(m.down);
    out.punch=anyJust(m.punch);out.kick=anyJust(m.kick);out.sp=anyJust(m.sp);
    return out;
  }
  startAttack(kind){
    this.state=kind;this.t=0;this.hasHit=false;
    this.attack=this.char[kind];
    Au.play('swing');
  }
  startSpecial(){
    if(this.cd>0)return;
    this.cd=this.char.spCd;
    this.state='special';this.t=0;this.hasHit=false;this.spSpawned=false;
    GS.flash=.1;
    if(this.char.special==='wave')Au.play('wave');
    else{Au.play('dash');dust(this.x,this.y);}
  }
  update(dt,opp,active){
    this.t+=dt;this.cd=Math.max(0,this.cd-dt);this.flashT=Math.max(0,this.flashT-dt);
    // barras suaves
    this.shownHp+=(this.hp-this.shownHp)*Math.min(1,dt*12);
    this.trailHp+=(this.hp-this.trailHp)*Math.min(1,dt*2.5);

    const c=this.char;
    const inAir=this.y<GROUND-1;

    // física vertical
    if(this.state!=='ko'||inAir){
      if(inAir){this.vy+=GRAV*dt;this.y+=this.vy*dt;}
      if(this.y>=GROUND){
        if(inAir&&this.state!=='ko'){Au.play('land');dust(this.x,GROUND);}
        this.y=GROUND;this.vy=0;
        if(this.state==='jump')this.state='idle';
      }
    }
    this.onGround=this.y>=GROUND-1;

    // atrito do empurrão
    if(this.state==='hit'||this.state==='ko'||this.state==='block'){
      this.x+=this.vx*dt;
      this.vx*=Math.pow(.0008,dt);
    }

    switch(this.state){
      case 'idle': case 'walk':{
        if(!active){this.state='idle';break;}
        const it=this.intents();
        // virar para o oponente
        this.dir=opp.x>=this.x?1:-1;
        if(it.sp&&this.cd<=0){this.startSpecial();break;}
        if(it.punch){this.startAttack('punch');break;}
        if(it.kick){this.startAttack('kick');break;}
        if(it.up&&this.onGround){this.vy=c.jumpV;this.y-=2;this.state='jump';Au.play('jump');dust(this.x,GROUND);break;}
        if(it.down&&this.onGround){this.state='block';this.vx=0;break;}
        let mv=0;
        if(it.left)mv-=1;if(it.right)mv+=1;
        if(mv!==0){this.x+=mv*c.speed*dt;this.walkT+=dt;this.state='walk';}
        else this.state='idle';
        break;
      }
      case 'jump':{
        if(!active)break;
        const it=this.intents();
        let mv=0;if(it.left)mv-=1;if(it.right)mv+=1;
        this.x+=mv*c.speed*.85*dt;
        break;
      }
      case 'block':{
        if(!active){this.state='idle';break;}
        const it=this.intents();
        if(!it.down)this.state='idle';
        break;
      }
      case 'punch': case 'kick':{
        const a=this.attack;
        if(this.t>=a.startup&&this.t<a.startup+a.active&&!this.hasHit){
          const bx=this.x+this.dir*a.rx,by=this.y+a.ry;
          const box={x:bx-a.rw/2,y:by-a.rh/2,w:a.rw,h:a.rh};
          const hb=opp.hurtbox();
          if(rectsOverlap(box,hb)&&!opp.gone()){
            this.hasHit=true;
            applyHit(this,opp,a.dmg,a.kb,a.heavy,bx,by);
          }
        }
        if(this.t>=a.startup+a.active+a.rec)this.state='idle';
        break;
      }
      case 'special':{
        if(c.special==='wave'){
          if(this.t>=.18&&!this.spSpawned){
            this.spSpawned=true;
            GS.projectiles.push(new Wave(this));
          }
          if(this.t>=.5)this.state='idle';
        }else{ // dash do Luca
          this.x+=this.dir*560*dt;
          if(Math.floor(this.t*30)!==Math.floor((this.t-dt)*30))
            GS.ghosts.push({ch:c.id,frame:'special0',x:this.x,y:this.y,dir:this.dir,t:0});
          if(this.t>=.06&&this.t<=.38&&!this.hasHit&&!opp.gone()){
            const hb=opp.hurtbox(),mb=this.hurtbox();
            if(rectsOverlap(mb,hb)){
              this.hasHit=true;
              applyHit(this,opp,12,380,true,opp.x,opp.y-80);
            }
          }
          if(this.t>=.42){this.state='idle';}
        }
        break;
      }
      case 'hit':{
        this.stun-=dt;
        if(this.stun<=0&&this.onGround)this.state='idle';
        break;
      }
      case 'ko': case 'win': break;
    }
    this.x=Math.max(40,Math.min(W-40,this.x));
  }
  frameName(){
    const c=this.char;
    switch(this.state){
      case 'ko':return 'ko';
      case 'win':return 'win';
      case 'hit':return 'hit';
      case 'block':return 'block';
      case 'jump':return 'jump';
      case 'punch':{const a=c.punch;return this.t<a.startup?'punch0':this.t<a.startup+a.active?'punch1':'punch0';}
      case 'kick':{const a=c.kick;return this.t<a.startup?'kick0':this.t<a.startup+a.active?'kick1':'kick0';}
      case 'special':
        if(c.special==='wave')return this.t<.18?'special0':this.t<.34?'special1':'special0';
        return 'special0';
      case 'walk':return ['walk0','idle','walk1','idle'][Math.floor(this.walkT*7)%4];
      default:return 'idle';
    }
  }
  draw(g){
    // sombra
    const air=GROUND-this.y;
    const sw=this.char.w*(1-Math.min(.5,air/400));
    g.fillStyle='rgba(0,0,0,.35)';
    g.fillRect(this.x-sw/2,GROUND+4,sw,8);

    const fr=Spr.get(this.char.id,this.frameName());
    let dy=0;
    if(this.state==='idle')dy=Math.sin(this.t*5)>0?0:2;
    if(this.state==='win')dy=-Math.abs(Math.sin(this.t*6))*16;
    g.save();
    g.translate(Math.round(this.x),Math.round(this.y+dy));
    g.scale(this.dir,1);
    if(this.flashT>0&&Math.floor(this.flashT*30)%2===0)g.globalAlpha=.45;
    g.drawImage(fr,-30*SCALE,-48*SCALE,60*SCALE,48*SCALE);
    g.restore();
    g.globalAlpha=1;
  }
}
function rectsOverlap(a,b){
  return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
}
function applyHit(att,def,dmg,kb,heavy,hx,hy){
  if(def.state==='block'&&def.onGround){
    const chip=Math.max(1,Math.round(dmg*.15));
    def.hp=Math.max(0,def.hp-chip);
    def.vx=att.dir*kb*.6;
    blockSpark(hx,hy);
    Au.play('block');
  }else{
    def.hp=Math.max(0,def.hp-dmg);
    def.state='hit';def.stun=heavy?.42:.3;def.t=0;
    def.vx=att.dir*kb;
    if(heavy)def.vy=-160,def.y-=2;
    def.flashT=.3;
    spark(hx,hy,heavy);
    Au.play(heavy?'hitHeavy':'hit');
    GS.hitstop=heavy?.10:.06;
    GS.shake=heavy?10:5;GS.shakeT=.18;
  }
  if(def.hp<=0&&GS.phase==='play')koSequence(def===F1?0:1);
}

// ====== IA da CPU ======
function aiThink(f,out){
  const opp=f===F1?F2:F1;
  f.ai.t-=1/60;
  const dist=Math.abs(opp.x-f.x);
  // reagir a projétil chegando
  let danger=null;
  for(const pr of GS.projectiles)
    if(pr.owner!==f&&Math.abs(pr.x-f.x)<170&&Math.sign(pr.vx)===Math.sign(f.x-pr.x))danger=pr;
  if(f.ai.t<=0){
    f.ai.t=.16+Math.random()*.12;
    f.ai.want=null;f.ai.move=0;
    if(danger){
      const r=Math.random();
      if(r<.45)f.ai.want='up';
      else if(r<.75)f.ai.want='down';
    }else if(dist>270){
      const r=Math.random();
      if(r<.30&&f.cd<=0)f.ai.want='sp';
      else if(r<.45)f.ai.want='up',f.ai.move=Math.sign(opp.x-f.x);
      else f.ai.move=Math.sign(opp.x-f.x);
    }else if(dist>110){
      const r=Math.random();
      if(r<.55)f.ai.move=Math.sign(opp.x-f.x);
      else if(r<.70)f.ai.want='kick';
      else if(r<.80&&f.cd<=0)f.ai.want='sp';
      else if(r<.90)f.ai.move=-Math.sign(opp.x-f.x);
    }else{
      const r=Math.random();
      if(r<.40)f.ai.want='punch';
      else if(r<.62)f.ai.want='kick';
      else if(r<.78)f.ai.want='down';
      else if(r<.88)f.ai.move=-Math.sign(opp.x-f.x);
      else f.ai.want='up';
    }
  }
  if(f.ai.move<0)out.left=true;
  if(f.ai.move>0)out.right=true;
  if(f.ai.want==='down')out.down=true;
  else if(f.ai.want){out[f.ai.want]=true;f.ai.want=null;}
  return out;
}

// ====== cenários ======
const stars=[];for(let i=0;i<70;i++)stars.push({x:Math.random()*W,y:Math.random()*260,s:Math.random()<.3?4:2,p:Math.random()*6});
const crowd=[];for(let i=0;i<26;i++)crowd.push({x:30+i*36+Math.random()*10,p:Math.random()*6,h:18+Math.random()*14});
function pxCircleRows(g,cx,cy,r,color,full){
  g.fillStyle=color;
  for(let y=-r;y<=(full?r:0);y+=4){
    const dx=Math.floor(Math.sqrt(Math.max(0,r*r-y*y)));
    g.fillRect(cx-dx,cy+y,dx*2,4);
  }
}
function drawFestival(g,t){
  // céu noturno
  const bands=['#0a0a1e','#10102e','#181043','#221457'];
  bands.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*70,W,70);});
  g.fillStyle='#221457';g.fillRect(0,280,W,GROUND-280);
  // estrelas
  for(const s of stars){
    g.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.5+s.p));
    g.fillStyle='#fff';g.fillRect(s.x,s.y,s.s,s.s);
  }
  g.globalAlpha=1;
  // lua
  pxCircleRows(g,840,80,34,'#f4eed8',true);pxCircleRows(g,826,70,28,'#10102e',true);
  // muro do festival com grafites
  g.fillStyle='#2c2350';g.fillRect(40,250,880,170);
  g.fillStyle='#382a66';g.fillRect(40,250,880,12);
  // rampa amarela (como no mural da foto)
  g.fillStyle='#e8c43a';g.fillRect(90,330,130,80);
  g.fillStyle='#c49a20';g.fillRect(90,330,130,12);
  // formas coloridas de grafite
  pxCircleRows(g,330,370,34,'#ff5ad6',true);
  g.fillStyle='#62ecff';g.fillRect(420,300,90,56);
  pxCircleRows(g,600,380,26,'#7dff5a',true);
  g.fillStyle='#ff7a4a';g.fillRect(680,310,110,40);
  Font.draw(g,'RADICAL!',430,316,4,'#10102e');
  Font.draw(g,'ZUM!',560,360,4,'#ffd23a');
  Font.draw(g,'POW!',700,320,4,'#2c2350');
  drawStarShape(g,260,300,26,'#ffd23a');
  drawStarShape(g,830,350,20,'#62ecff');
  // varal de luzinhas
  for(let i=0;i<22;i++){
    const lx=60+i*40,ly=262+Math.sin(i*.8)*6;
    const on=Math.floor(t*2+i)%3!==0;
    g.fillStyle=on?['#ff5ad6','#ffd23a','#62ecff','#7dff5a'][i%4]:'#444';
    g.fillRect(lx,ly,6,6);
  }
  // plateia (silhuetas balançando)
  for(const c of crowd){
    const b=Math.sin(t*2.4+c.p)*4;
    g.fillStyle='#15102e';
    g.fillRect(c.x-12,420-c.h+b,24,c.h-b+2);
    pxCircleRows(g,c.x,422-c.h+b,10,'#15102e');
  }
  // fachos de luz azulada (clima da foto noturna)
  g.globalAlpha=.10;
  g.fillStyle='#4a7aff';
  g.beginPath();g.moveTo(120,0);g.lineTo(420,GROUND);g.lineTo(620,GROUND);g.closePath();g.fill();
  g.fillStyle='#b44aff';
  g.beginPath();g.moveTo(860,0);g.lineTo(420,GROUND);g.lineTo(680,GROUND);g.closePath();g.fill();
  g.globalAlpha=1;
  // chão
  g.fillStyle='#1c1722';g.fillRect(0,GROUND,W,H-GROUND);
  g.fillStyle='#262130';g.fillRect(0,GROUND,W,6);
  g.fillStyle='#ff5ad6';g.fillRect(0,GROUND+18,W,5); // faixa rosa pintada
  g.fillStyle='#141018';
  for(let i=0;i<12;i++)g.fillRect(60+i*80,GROUND+30+(i%3)*8,30,4);
}
const clouds=[{x:100,y:60},{x:420,y:100},{x:760,y:50}];
function drawEsplanada(g,t){
  // céu de fim de tarde
  const bands=['#2a2160','#4a2a78','#8a3a78','#d86a52','#f0a04a'];
  bands.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*56,W,56);});
  g.fillStyle='#f0a04a';g.fillRect(0,280,W,GROUND-280);
  // sol baixo
  pxCircleRows(g,480,290,46,'#ffd76a');
  // nuvens
  for(const c of clouds){
    const cx=(c.x+t*10)%(W+200)-100;
    g.fillStyle='rgba(255,230,200,.7)';
    g.fillRect(cx,c.y,90,14);g.fillRect(cx+16,c.y-10,56,12);
  }
  // Congresso Nacional (silhueta)
  g.fillStyle='#e8e6ee';
  g.fillRect(430,210,16,120); g.fillRect(452,210,16,120); // torres gêmeas
  g.fillStyle='#cfccda';
  for(let i=0;i<10;i++){g.fillRect(432,220+i*11,12,3);g.fillRect(454,220+i*11,12,3);}
  // cúpula (Senado) e prato invertido (Câmara)
  pxCircleRows(g,340,330,52,'#e8e6ee');
  g.fillStyle='#e8e6ee';g.fillRect(540,300,120,14);
  pxCircleRows(g,600,300,56,'#f0a04a');g.fillStyle='#e8e6ee';g.fillRect(540,300,120,8);
  g.fillStyle='#dcdae6';g.fillRect(180,326,640,12); // plataforma
  // prédios dos ministérios ao fundo
  g.fillStyle='#b8b2c8';
  for(let i=0;i<6;i++)g.fillRect(40+i*150,268,90,60);
  g.fillStyle='#9a92b0';
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)g.fillRect(48+i*150,274+j*14,74,4);
  // bandeira
  g.fillStyle='#777';g.fillRect(810,200,6,140);
  const wv=Math.sin(t*4)*4;
  g.fillStyle='#2a9a3a';g.fillRect(816,204,70,44);
  g.fillStyle='#ffd23a';g.fillRect(830+wv/2,214,42,24);
  g.fillStyle='#2a4a9a';g.fillRect(842+wv/2,220,18,12);
  // gramado
  g.fillStyle='#3a7a34';g.fillRect(0,338,W,30);
  g.fillStyle='#2f6429';g.fillRect(0,360,W,8);
  // grades e cones (clima de corrida de rua)
  g.fillStyle='#c8c8d2';
  for(let i=0;i<16;i++){g.fillRect(20+i*60,388,44,4);g.fillRect(20+i*60,400,44,4);g.fillRect(24+i*60,388,4,18);g.fillRect(56+i*60,388,4,18);}
  for(let i=0;i<5;i++){
    const cx2=120+i*180;
    g.fillStyle='#e85a2a';g.fillRect(cx2,430,18,8);g.fillRect(cx2+3,418,12,12);g.fillRect(cx2+6,410,6,8);
    g.fillStyle='#fff';g.fillRect(cx2+4,424,10,4);
  }
  // asfalto
  g.fillStyle='#2c2c34';g.fillRect(0,GROUND,W,H-GROUND);
  g.fillStyle='#3a3a44';g.fillRect(0,GROUND,W,6);
  g.fillStyle='#e8e8e8';
  for(let i=0;i<8;i++)g.fillRect(30+i*130,GROUND+22,60,6); // faixa
}
const STAGES=[
  {draw:drawFestival,name:'FESTIVAL DA CIDADE'},
  {draw:drawEsplanada,name:'ESPLANADA'}
];

// ====== HUD ======
function drawBar(g,x,y,w,f,side){
  // f: lutador
  g.fillStyle='#11111c';g.fillRect(x-4,y-4,w+8,30);
  g.fillStyle='#fff';g.fillRect(x-2,y-2,w+4,2);g.fillRect(x-2,y+22,w+4,2);
  g.fillRect(x-2,y,2,22);g.fillRect(x+w,y,2,22);
  g.fillStyle='#5a1020';g.fillRect(x,y,w,22);
  const trail=Math.max(0,f.trailHp/100),hpw=Math.max(0,f.shownHp/100);
  g.fillStyle='#ffd23a';
  if(side===0)g.fillRect(x+w-trail*w,y,trail*w,22);else g.fillRect(x,y,trail*w,22);
  const low=f.hp<30&&Math.floor(GS.t*6)%2===0;
  g.fillStyle=low?'#ff5a3a':'#4ad44a';
  if(side===0)g.fillRect(x+w-hpw*w,y,hpw*w,22);else g.fillRect(x,y,hpw*w,22);
  g.fillStyle='rgba(255,255,255,.25)';
  if(side===0)g.fillRect(x+w-hpw*w,y,hpw*w,5);else g.fillRect(x,y,hpw*w,5);
  // especial
  const cdf=1-f.cd/f.char.spCd;
  g.fillStyle='#11111c';g.fillRect(x+(side===0?w-124:0)-2,y+30,128,10);
  g.fillStyle=cdf>=1?(Math.floor(GS.t*5)%2?'#ff5ad6':'#fff'):'#7a4aa0';
  g.fillRect(x+(side===0?w-124:0),y+32,124*cdf,6);
}
function drawHUD(g){
  const names=[CONFIG.names[F1.char.id],CONFIG.names[F2.char.id]];
  drawBar(g,120,28,330,F1,0);
  drawBar(g,510,28,330,F2,1);
  // retratos
  for(const [i,f] of [[0,F1],[1,F2]]){
    const px=i===0?34:cv.width-34-72;
    g.fillStyle='#11111c';g.fillRect(px-4,16,80,62);
    g.fillStyle=i===0?'#ff5ad6':'#62ecff';g.fillRect(px-2,18,76,58);
    g.fillStyle='#1c1430';g.fillRect(px,20,72,54);
    const po=Spr.portraits[f.char.id];
    g.drawImage(po,px+(72-po.width*4)/2,22,po.width*4,po.height*4);
  }
  Font.shadow(g,names[0],124,62,3,'#fff','#000');
  Font.shadow(g,names[1],836,62,3,'#fff','#000','right');
  if(F1.ctrl==='cpu')Font.draw(g,'CPU',124,76,2,'#ffd23a');
  if(F2.ctrl==='cpu')Font.draw(g,'CPU',836,76,2,'#ffd23a','right');
  // vitórias (estrelas)
  for(let i=0;i<CONFIG.winsNeeded;i++){
    drawStarShape(g,468-22-i*24,70,14,GS.wins[0]>i?'#ffd23a':'#333348');
    drawStarShape(g,492+22+i*24,70,14,GS.wins[1]>i?'#ffd23a':'#333348');
  }
  // cronômetro
  g.fillStyle='#11111c';g.fillRect(442,10,76,48);
  g.fillStyle='#fff';g.fillRect(444,12,72,2);g.fillRect(444,54,72,2);
  const tt=Math.max(0,Math.ceil(GS.timer));
  Font.shadow(g,String(tt).padStart(2,'0'),480,20,6,tt<=10?'#ff5a3a':'#fff','#000','center');
}

// ====== fluxo de round ======
function startMatch(){
  GS.round=1;GS.wins=[0,0];GS.matchWinner=-1;
  startRound();
}
function startRound(){
  GS.stageIdx=(GS.round-1)%STAGES.length;
  const c1=GS.p1Char,c2=GS.p2Char;
  F1=new Fighter(c1,300,1,GS.mode==='demo'?'cpu':'p1');
  F2=new Fighter(c2,660,-1,GS.mode==='2p'?'p2':'cpu');
  GS.projectiles=[];GS.particles=[];GS.ghosts=[];
  GS.timer=CONFIG.roundTime;
  GS.phase='intro';GS.phaseT=0;GS.roundWinner=-1;
  GS.announces=[];
  announce('ROUND '+GS.round,1.0,7,'#fff');
  Au.play('round');
}
function koSequence(loserIdx){
  GS.phase='ko';GS.phaseT=0;
  GS.roundWinner=loserIdx===0?1:0;
  const winner=GS.roundWinner===0?F1:F2,loser=loserIdx===0?F1:F2;
  loser.state='ko';loser.t=0;
  winner.state='win';winner.t=0;
  announce('K.O.!',1.6,11,'#ff3a3a');
  Au.play('ko');Au.duckMusic(2.5);
  GS.shake=18;GS.shakeT=.5;GS.hitstop=.25;
  koStars(loser);
  setTimeout(()=>Au.play('win'),700);
}
function timeUpSequence(){
  GS.phase='ko';GS.phaseT=0;
  announce('TEMPO!',1.4,8,'#ffd23a');
  if(F1.hp===F2.hp){GS.roundWinner=-1;}
  else GS.roundWinner=F1.hp>F2.hp?0:1;
  if(GS.roundWinner>=0){
    const w=GS.roundWinner===0?F1:F2,l=GS.roundWinner===0?F2:F1;
    w.state='win';w.t=0;l.state='ko';l.t=0;koStars(l);
  }
  Au.play('ko');
}
function endRound(){
  GS.phase='between'; // garante que endRound rode uma unica vez
  if(GS.roundWinner>=0){
    GS.wins[GS.roundWinner]++;
    if((GS.roundWinner===0?F1:F2).hp>=100)announce('VITORIA PERFEITA!',1.4,5,'#62ecff');
  }
  if(GS.wins[0]>=CONFIG.winsNeeded||GS.wins[1]>=CONFIG.winsNeeded){
    GS.matchWinner=GS.wins[0]>=CONFIG.winsNeeded?0:1;
    startFade(()=>{GS.screen='result';GS.t=0;confettiBurst();Au.play('win');});
  }else if(GS.round>=5){
    GS.matchWinner=-1;
    startFade(()=>{GS.screen='result';GS.t=0;});
  }else{
    GS.round++;
    startFade(()=>startRound());
  }
}

// ====== atualização ======
let lastTick=-1;
function update(dt){
  GS.t+=dt;
  // fade
  if(GS.fadeDir===1){GS.fade+=dt*3;if(GS.fade>=1){GS.fade=1;GS.fadeDir=-1;if(GS.fadeCb){GS.fadeCb();GS.fadeCb=null;}}}
  else if(GS.fadeDir===-1){GS.fade-=dt*3;if(GS.fade<=0){GS.fade=0;GS.fadeDir=0;}}
  GS.flash=Math.max(0,GS.flash-dt);
  if(GS.shakeT>0)GS.shakeT-=dt;else GS.shake=0;
  for(const a of GS.announces)a.t+=dt;
  GS.announces=GS.announces.filter(a=>a.t<a.dur);

  if(just['KeyM']){const m=Au.toggleMute();announce(m?'SOM: OFF':'SOM: ON',.8,3,'#fff');}

  switch(GS.screen){
    case 'title':{
      if(anyJust(ENTER)){Au.play('confirm');Au.startMusic();startFade(()=>{GS.screen='mode';GS.t=0;});}
      break;
    }
    case 'mode':{
      if(anyJust(P1KEYS.up)||anyJust(P2KEYS.up)){GS.modeIdx=(GS.modeIdx+2)%3;Au.play('select');}
      if(anyJust(P1KEYS.down)||anyJust(P2KEYS.down)){GS.modeIdx=(GS.modeIdx+1)%3;Au.play('select');}
      if(anyJust(ENTER)||anyJust(P1KEYS.punch)){
        Au.play('confirm');
        GS.mode=['1p','2p','demo'][GS.modeIdx];
        if(GS.mode==='demo'){GS.p1Char='elise';GS.p2Char='luca';startFade(()=>{GS.screen='vs';GS.vsT=0;});}
        else startFade(()=>{GS.screen='select';GS.t=0;});
      }
      if(just['Escape'])startFade(()=>{GS.screen='title';});
      break;
    }
    case 'select':{
      if(anyJust(P1KEYS.left)||anyJust(P2KEYS.left)||anyJust(P1KEYS.right)||anyJust(P2KEYS.right)){GS.selIdx=1-GS.selIdx;Au.play('select');}
      if(anyJust(ENTER)||anyJust(P1KEYS.punch)||anyJust(P2KEYS.punch)){
        Au.play('confirm');
        GS.p1Char=GS.selIdx===0?'elise':'luca';
        GS.p2Char=GS.selIdx===0?'luca':'elise';
        startFade(()=>{GS.screen='vs';GS.vsT=0;});
      }
      if(just['Escape'])startFade(()=>{GS.screen='mode';});
      break;
    }
    case 'vs':{
      GS.vsT+=dt;
      if(GS.vsT>1.8||anyJust(ENTER))startFade(()=>{GS.screen='fight';startMatch();});
      break;
    }
    case 'fight':{
      if(just['KeyP']){GS.paused=!GS.paused;Au.play('select');}
      if(just['Escape']){GS.paused=false;startFade(()=>{GS.screen='title';Au.duckMusic(1);});break;}
      if(GS.paused)break;
      if(GS.mode==='demo'&&anyJust(ENTER)){startFade(()=>{GS.screen='title';});break;}
      if(GS.hitstop>0){GS.hitstop-=dt;break;}
      GS.phaseT+=dt;
      const active=GS.phase==='play';
      if(GS.phase==='intro'){
        if(GS.phaseT>=1.1&&GS.phaseT-dt<1.1){announce('LUTEM!',.7,8,'#ffd23a');Au.play('fight');}
        if(GS.phaseT>=1.45)GS.phase='play';
      }else if(GS.phase==='play'){
        GS.timer-=dt;
        const tt=Math.ceil(GS.timer);
        if(GS.timer<=10&&tt!==lastTick){lastTick=tt;Au.play('tick');}
        if(GS.timer<=0)timeUpSequence();
      }else if(GS.phase==='ko'){
        if(GS.phaseT>=2.4)endRound();
      }
      F1.update(dt,F2,active);
      F2.update(dt,F1,active);
      // separar corpos
      if(F1.state!=='ko'&&F2.state!=='ko'){
        const a=F1.hurtbox(),b=F2.hurtbox();
        if(rectsOverlap(a,b)){
          const push=(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))/2;
          if(F1.x<F2.x){F1.x-=push;F2.x+=push;}else{F1.x+=push;F2.x-=push;}
        }
      }
      for(const pr of GS.projectiles)pr.update(dt,pr.owner===F1?F2:F1);
      GS.projectiles=GS.projectiles.filter(p=>!p.dead);
      updateParticles(dt);
      break;
    }
    case 'result':{
      updateParticles(dt);
      if(anyJust(ENTER)||just['Escape'])startFade(()=>{GS.screen='title';GS.t=0;});
      break;
    }
  }
}

// ====== telas ======
function drawTitle(g){
  drawFestival(g,GS.t);
  g.fillStyle='rgba(5,5,15,.55)';g.fillRect(0,0,W,H);
  // lutadores decorativos
  const e=Spr.get('elise','idle'),l=Spr.get('luca','idle');
  g.save();g.translate(170,470);g.drawImage(e,-30*SCALE,-48*SCALE,60*SCALE,48*SCALE);g.restore();
  g.save();g.translate(790,470);g.scale(-1,1);g.drawImage(l,-30*SCALE,-48*SCALE,60*SCALE,48*SCALE);g.restore();
  const bob=Math.sin(GS.t*2)*6;
  Font.shadow(g,'PIXEL',480,90+bob,12,'#ffd23a','#7a2a10','center');
  Font.shadow(g,'KOMBAT',480,170+bob,12,'#ff5a3a','#5a1020','center');
  Font.shadow(g,CONFIG.names.elise+' VS '+CONFIG.names.luca,480,268,5,'#62ecff','#0a2a40','center');
  if(Math.floor(GS.t*2)%2===0)Font.shadow(g,'PRESSIONE ENTER',480,360,4,'#fff','#000','center');
  Font.draw(g,'UM JOGO FEITO COM CARINHO',480,500,2,'#8f8fb0','center');
}
function drawMode(g){
  drawFestival(g,GS.t);
  g.fillStyle='rgba(5,5,15,.7)';g.fillRect(0,0,W,H);
  Font.shadow(g,'ESCOLHA O MODO',480,90,6,'#ffd23a','#7a2a10','center');
  const opts=['1 JOGADOR VS CPU','2 JOGADORES','DEMO: CPU VS CPU'];
  opts.forEach((o,i)=>{
    const sel=GS.modeIdx===i;
    const y=200+i*70;
    if(sel){g.fillStyle='rgba(255,90,214,.18)';g.fillRect(230,y-18,500,52);}
    Font.shadow(g,(sel?'> ':'')+o+(sel?' <':''),480,y,4,sel?'#fff':'#8f8fb0','#000','center');
  });
  Font.draw(g,'W/S OU SETAS PARA MOVER . ENTER PARA CONFIRMAR',480,470,2,'#8f8fb0','center');
}
function drawSelect(g){
  drawFestival(g,GS.t);
  g.fillStyle='rgba(5,5,15,.7)';g.fillRect(0,0,W,H);
  Font.shadow(g,'ESCOLHA SEU LUTADOR',480,70,6,'#ffd23a','#7a2a10','center');
  if(GS.mode==='2p')Font.draw(g,'JOGADOR 1 ESCOLHE . O OUTRO FICA COM O JOGADOR 2',480,120,2,'#8f8fb0','center');
  else Font.draw(g,'A CPU FICA COM O OUTRO LUTADOR',480,120,2,'#8f8fb0','center');
  const chars=['elise','luca'];
  chars.forEach((ch,i)=>{
    const x=i===0?300:660,sel=GS.selIdx===i;
    g.fillStyle=sel?'#ffd23a':'#333348';
    g.fillRect(x-110,150,220,260);
    g.fillStyle='#1c1430';g.fillRect(x-104,156,208,248);
    const fr=Spr.get(ch,sel?'win':'idle');
    g.save();g.translate(x,390);if(i===1)g.scale(-1,1);
    g.drawImage(fr,-30*SCALE,-48*SCALE,60*SCALE,48*SCALE);g.restore();
    Font.shadow(g,CONFIG.names[ch],x,440,5,sel?'#fff':'#8f8fb0','#000','center');
    Font.draw(g,ch==='elise'?'ONDA SONORA . FORTE':'TURBO DASH . VELOZ',x,478,2,sel?'#62ecff':'#555570','center');
    if(sel&&Math.floor(GS.t*3)%2===0){
      drawStarShape(g,x-130,280,18,'#ffd23a');drawStarShape(g,x+130,280,18,'#ffd23a');
    }
  });
  Font.draw(g,'A/D OU SETAS . ENTER CONFIRMA',480,510,2,'#8f8fb0','center');
}
function drawVS(g){
  g.fillStyle='#0a0a14';g.fillRect(0,0,W,H);
  const t=Math.min(1,GS.vsT*2.2);
  const ease=1-Math.pow(1-t,3);
  const x1=-200+ease*420,x2=W+200-ease*420;
  g.fillStyle='#ff5ad6';g.fillRect(0,140,x1+80,260);
  g.fillStyle='#62ecff';g.fillRect(x2-80,140,W,260);
  const p1=Spr.portraits[GS.p1Char],p2=Spr.portraits[GS.p2Char];
  g.drawImage(p1,x1-p1.width*7,160,p1.width*14,p1.height*14);
  g.save();g.translate(x2+p2.width*7,160);g.scale(-1,1);
  g.drawImage(p2,0,0,p2.width*14,p2.height*14);g.restore();
  if(GS.vsT>.5){
    const s=GS.vsT<.65?22:14;
    Font.shadow(g,'VS',480,230,s,'#ffd23a','#7a2a10','center');
  }
  Font.shadow(g,CONFIG.names[GS.p1Char],190,420,5,'#fff','#000','center');
  Font.shadow(g,CONFIG.names[GS.p2Char],770,420,5,'#fff','#000','center');
}
function drawFight(g){
  STAGES[GS.stageIdx].draw(g,GS.t);
  Font.draw(g,STAGES[GS.stageIdx].name,480,520,2,'#666688','center');
  // fantasmas do dash
  for(const gh of GS.ghosts){
    g.globalAlpha=.35*(1-gh.t/.25);
    const fr=Spr.get(gh.ch,gh.frame);
    g.save();g.translate(Math.round(gh.x),Math.round(gh.y));g.scale(gh.dir,1);
    g.drawImage(fr,-30*SCALE,-48*SCALE,60*SCALE,48*SCALE);g.restore();
  }
  g.globalAlpha=1;
  const order=F1.state==='ko'?[F1,F2]:F2.state==='ko'?[F2,F1]:[F1,F2];
  order[0].draw(g);order[1].draw(g);
  for(const pr of GS.projectiles)pr.draw(g);
  drawParticles(g);
  drawHUD(g);
  if(GS.paused){
    g.fillStyle='rgba(5,5,15,.7)';g.fillRect(0,0,W,H);
    Font.shadow(g,'PAUSADO',480,230,8,'#fff','#000','center');
    Font.draw(g,'P CONTINUA . ESC SAI',480,310,3,'#8f8fb0','center');
  }
  if(GS.mode==='demo'){
    if(Math.floor(GS.t*2)%2===0)Font.draw(g,'DEMO . ENTER PARA VOLTAR',480,100,2,'#aaaacc','center');
  }
}
function drawResult(g){
  STAGES[GS.stageIdx].draw(g,GS.t);
  g.fillStyle='rgba(5,5,15,.75)';g.fillRect(0,0,W,H);
  if(GS.matchWinner>=0){
    const ch=GS.matchWinner===0?GS.p1Char:GS.p2Char;
    const fr=Spr.get(ch,'win');
    const bounce=-Math.abs(Math.sin(GS.t*5))*18;
    g.save();g.translate(480,400+bounce);
    g.drawImage(fr,-30*SCALE,-48*SCALE,60*SCALE,48*SCALE);g.restore();
    Font.shadow(g,CONFIG.names[ch]+' VENCEU!',480,110,8,'#ffd23a','#7a2a10','center');
    Font.shadow(g,(ch==='elise'?'CAMPEA':'CAMPEAO')+' DO PIXEL KOMBAT',480,190,4,'#62ecff','#0a2a40','center');
  }else{
    Font.shadow(g,'EMPATE!',480,180,9,'#ffd23a','#7a2a10','center');
  }
  drawParticles(g);
  if(Math.floor(GS.t*2)%2===0)Font.draw(g,'ENTER PARA VOLTAR AO TITULO',480,480,3,'#fff','center');
}
function drawAnnounces(g){
  for(const a of GS.announces){
    const k=a.t/a.dur;
    let sc=a.size;
    if(k<.15)sc=a.size*(0.4+4*k);
    g.globalAlpha=k>.8?(1-k)*5:1;
    Font.shadow(g,a.text,480,230-sc*2.5,Math.round(sc),a.color,'#000','center');
    g.globalAlpha=1;
  }
}

// ====== laço principal ======
let last=performance.now();
function frame(dt){
  try{
  update(dt);
  ctx.save();
  if(GS.shake>0&&GS.shakeT>0)
    ctx.translate((Math.random()-.5)*GS.shake,(Math.random()-.5)*GS.shake);
  switch(GS.screen){
    case 'title':drawTitle(ctx);break;
    case 'mode':drawMode(ctx);break;
    case 'select':drawSelect(ctx);break;
    case 'vs':drawVS(ctx);break;
    case 'fight':drawFight(ctx);break;
    case 'result':drawResult(ctx);break;
  }
  drawAnnounces(ctx);
  ctx.restore();
  if(GS.flash>0){ctx.fillStyle=`rgba(255,255,255,${GS.flash*6})`;ctx.fillRect(0,0,W,H);}
  if(GS.fade>0){ctx.fillStyle=`rgba(0,0,0,${GS.fade})`;ctx.fillRect(0,0,W,H);}
  for(const k in just)delete just[k];
  }catch(e){
    window.__gameErr=String(e.stack||e);
    console.error('PIXEL KOMBAT ERRO:',e);
  }
}
function loop(now){
  const dt=Math.min(.033,(now-last)/1000);last=now;
  if(!window.__freezeRAF)frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// ganchos de depuração (inofensivos no jogo real)
window.GS=GS;
window.__step=(n,dt)=>{for(let i=0;i<(n||1);i++)frame(dt||1/60);};
window.__press=c=>{just[c]=true;};
window.__hold=(c,v)=>{keys[c]=!!v;};
window.__fighters=()=>({F1,F2});
})();
