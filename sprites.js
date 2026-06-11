// sprites.js — fonte pixel, paletas e fábrica de sprites (tudo desenhado em código)
(function(){
'use strict';

// ---------------- micro fonte pixel (3x5, largura variável) ----------------
const GL={
A:['010','101','111','101','101'],B:['110','101','110','101','110'],
C:['011','100','100','100','011'],D:['110','101','101','101','110'],
E:['111','100','110','100','111'],F:['111','100','110','100','100'],
G:['011','100','101','101','011'],H:['101','101','111','101','101'],
I:['111','010','010','010','111'],J:['001','001','001','101','010'],
K:['101','101','110','101','101'],L:['100','100','100','100','111'],
M:['10001','11011','10101','10001','10001'],N:['1001','1101','1011','1001','1001'],
O:['010','101','101','101','010'],P:['110','101','110','100','100'],
Q:['010','101','101','110','001'],R:['110','101','110','101','101'],
S:['011','100','010','001','110'],T:['111','010','010','010','010'],
U:['101','101','101','101','111'],V:['101','101','101','101','010'],
W:['10001','10001','10101','11011','10001'],X:['101','101','010','101','101'],
Y:['101','101','010','010','010'],Z:['111','001','010','100','111'],
'0':['010','101','101','101','010'],'1':['010','110','010','010','111'],
'2':['110','001','010','100','111'],'3':['110','001','010','001','110'],
'4':['101','101','111','001','001'],'5':['111','100','110','001','110'],
'6':['011','100','110','101','010'],'7':['111','001','010','010','010'],
'8':['010','101','010','101','010'],'9':['010','101','011','001','110'],
'!':['1','1','1','0','1'],'?':['110','001','010','000','010'],
'.':['0','0','0','0','1'],':':['0','1','0','1','0'],'-':['000','000','111','000','000'],
',':['00','00','00','01','10'],"'":['1','1','0','0','0'],
'>':['100','010','001','010','100'],'<':['001','010','100','010','001'],
'+':['000','010','111','010','000'],'/':['001','001','010','100','100']
};
function textWidth(t,sc){let w=0;for(const c of String(t).toUpperCase()){if(c===' '){w+=3*sc;continue;}const g=GL[c];w+=((g?g[0].length:3)+1)*sc;}return w-sc;}
function drawText(g,t,x,y,sc,col,align){
  t=String(t).toUpperCase();
  if(align==='center')x-=Math.floor(textWidth(t,sc)/2);
  else if(align==='right')x-=textWidth(t,sc);
  g.fillStyle=col;
  for(const c of t){
    if(c===' '){x+=3*sc;continue;}
    const gl=GL[c];if(!gl){x+=4*sc;continue;}
    for(let r=0;r<5;r++)for(let i=0;i<gl[r].length;i++)
      if(gl[r][i]==='1')g.fillRect(x+i*sc,y+r*sc,sc,sc);
    x+=(gl[0].length+1)*sc;
  }
}
function drawTextShadow(g,t,x,y,sc,col,shadow,align){
  drawText(g,t,x+sc,y+sc,sc,shadow,align);
  drawText(g,t,x,y,sc,col,align);
}

// ---------------- paletas ----------------
// Elise: cabelo cacheado caramelo, jaqueta de couro cinza, jeans largo, tênis azul
const PAL_E={
  k:'#241a12', h:'#a06a32', H:'#c9904e', d:'#7a4e22',
  s:'#f6cfa6', S:'#dcab7e', e:'#2e4632', w:'#ffffff', m:'#b85a66', c:'#e9a08e',
  j:'#585864', J:'#71717f', x:'#3c3c46', z:'#c8ccd8', t:'#26262c',
  p:'#4c5160', P:'#5d6375', q:'#383d4a', b:'#3fa8e8', B:'#2a7ab0',
  R:'#d84050', n:'#8a5a2b'
};
// Luca: franja castanha, sorriso banguela, camiseta verde-neon, meias neon, tênis preto
const PAL_L={
  k:'#20160e', h:'#6e4a26', H:'#8a6134', d:'#54381c',
  s:'#f6cfa6', S:'#dcaa7c', e:'#3f6b5e', w:'#ffffff', m:'#b85a66', c:'#eda28f',
  g:'#b3ef3c', G:'#7fc01e', x:'#5d9114',
  n:'#2e3a66', N:'#3d4c80', q:'#232c4e', o:'#c5f53f', b:'#26262a', B:'#3a3a40'
};
const PAL_FX={A:'#ff5ad6',B:'#62ecff',w:'#ffffff'};

// ---------------- partes: ELISE ----------------
const E={};
E.backhair=[
'..hhhhhhhhhhhh....',
'.dhhhhhhhhhhhhhd..',
'.dhhhhhhhhhhhhhd..',
'.dhdhhhhhhhhhhdhd.',
'.dhhhhhhhhhhhhhhd.',
'..dhhhhhhhhhhhhd..',
'..dhhhhhhhhhhhhd..',
'...dhhhhhhhhhhd...',
'...dhd......dhd...',
'....dh......hd....',
'....dd......dd....',
'.....d......d.....'
];
E.head=[
'.....kkkkkk.....',
'...kkhhhhhkk....',
'..khhHHHHhhhk...',
'..khHHhhhhhhk...',
'.khhHsssssshk...',
'.khhssssssshk...',
'.khhsewsewshk...',
'.khdssssssshk...',
'.khhsmwwwmshk...',
'..khssssssShk...',
'...kssssssk.....',
'....kkkkkk......'
];
E.headHit=[
'.....kkkkkk.....',
'...kkhhhhhkk....',
'..khhHHHHhhhk...',
'..khHHhhhhhhk...',
'.khhHsssssshk...',
'.khhssssssshk...',
'.khheesseeshk...',
'.khdsssssssShk..',
'.khhssmmsshk....',
'..khssssssShk...',
'...kssssssk.....',
'....kkkkkk......'
];
E.headWin=[
'.....kkkkkk.....',
'...kkhhhhhkk....',
'..khhHHHHhhhk...',
'..khHHhhhhhhk...',
'.khhHsssssshk...',
'.khhssssssshk...',
'.khhsewsewshk...',
'.khdcssssscShk..',
'.khsmwwwwmshk...',
'..khssssssShk...',
'...kssssssk.....',
'....kkkkkk......'
];
E.torso=[
'.....kssk.....',
'..kkjjssjjkk..',
'.kjJjzttjJjk..',
'.kjJjjzttjJk..',
'.kjjjjzwtjjjk.',
'.kjjjjjzttjjk.',
'.kjjjjjztjjjk.',
'..kjjjjzjjjk..',
'..kjjjjjjjjk..',
'..kqppppppqk..',
'..kppppppppk..'
];
E.legsStance=[
'..kppppppppk....',
'..kpPppppppk....',
'..kppk..kppk....',
'..kppk..kppk....',
'..kppk..kppk....',
'..kPpk..kpPk....',
'.kpppk..kpppk...',
'.kpppk..kpppk...',
'..kqqk..kqqk....',
'..kbbk..kbbk....',
'.kbbbk..kbbbk...',
'.kwwwk..kwwwk...'
];
E.legsWalk0=[
'..kppppppppk....',
'..kpPppppppk....',
'.kppk....kppk...',
'.kppk....kppk...',
'kppk......kppk..',
'kPpk......kpPk..',
'kppk......kppk..',
'kppk......kppk..',
'kqqk......kqqk..',
'kbbk......kbbk..',
'kbbbk....kbbbk..',
'kwwwk....kwwwk..'
];
E.legsWalk1=[
'..kppppppppk....',
'..kpPppppppk....',
'....kppkppk.....',
'....kppkppk.....',
'....kppkppk.....',
'....kPpkpPk.....',
'....kppkppk.....',
'....kppkppk.....',
'....kqqkqqk.....',
'....kbbkbbk.....',
'...kbbbkbbbk....',
'...kwwwkwwwk....'
];
E.legsKneeUp=[
'..kppppppppk....',
'..kppppppppk....',
'..kppk.kppppk...',
'..kppk.kppppk...',
'..kppk..kbbk....',
'..kPpk..kwwk....',
'..kppk..........',
'.kpppk..........',
'..kqqk..........',
'..kbbk..........',
'.kbbbk..........',
'.kwwwk..........'
];
E.legsKick=[
'....kpppppppk.........',
'...kpppppppppppppbbk..',
'...kpppppppppppppbwk..',
'....kppk..............',
'....kppk..............',
'....kPpk..............',
'...kpppk..............',
'...kpppk..............',
'....kqqk..............',
'....kbbk..............',
'...kbbbk..............',
'...kwwwk..............'
];
E.legsJump=[
'..kppppppppk....',
'..kpPppppppk....',
'.kppppkkppppk...',
'..kbbk..kbbk....',
'..kwwk..kwwk....'
];
E.legsSit=[
'..kppppppppppk....',
'..kpppppppppbbwk..'
];
E.armF=[
'.kssk',
'.kssk',
'.kjjk',
'.kjjk',
'kjjk.',
'kjjk.',
'.kk..'
];
E.armB=[
'.kSSk',
'.kSSk',
'.kxxk',
'.kxxk',
'kxxk.',
'kxxk.',
'.kk..'
];
E.armPunch=[
'kkkkkkkkkkkk.',
'kjjjjjjjjsssk',
'kjjjjjjjjsssk',
'kkkkkkkkkkkk.'
];
E.armRock=[
'.s.s..',
'.s.s..',
'kssssk',
'kssssk',
'.kjjk.',
'.kjjk.',
'.kjjk.',
'.kjjk.',
'.kjjk.'
];
E.armBlock=[
'.kssk...',
'.kssk...',
'kjjjjk..',
'kjjjjk..',
'kjjjjk..',
'.kjjk...'
];
E.guitar=[
'......kk.',
'.....knk.',
'....knk..',
'...knk...',
'..kRRk...',
'.kRRRRk..',
'kRRRRRRk.',
'kRRwRRRk.',
'.kRRRRk..',
'..kRRk...'
];

// ---------------- partes: LUCA ----------------
const L={};
L.head=[
'....kkkkkk....',
'..kkhhhhhhkk..',
'..khHHHHHhhk..',
'.khhhhhhhhhhk.',
'.khshshshshsk.',
'.khsewsewsssk.',
'.khsssssssssk.',
'..ksmwwkwwmsk.',
'..khsssssssk..',
'...kssssssk...',
'....kkkkkk....'
];
L.headHit=[
'....kkkkkk....',
'..kkhhhhhhkk..',
'..khHHHHHhhk..',
'.khhhhhhhhhhk.',
'.khshshshshsk.',
'.khseesseessk.',
'.khsssssssssk.',
'...ksmmmmsk...',
'..khsssssssk..',
'...kssssssk...',
'....kkkkkk....'
];
L.headWin=[
'....kkkkkk....',
'..kkhhhhhhkk..',
'..khHHHHHhhk..',
'.khhhhhhhhhhk.',
'.khshshshshsk.',
'.khsewsewsssk.',
'.khscsssssck..',
'.ksmwwkwwwmsk.',
'..khsssssssk..',
'...kssssssk...',
'....kkkkkk....'
];
L.torso=[
'.....kssk...',
'.kgggssgggk.',
'.kggggggggk.',
'.kggGwwGggk.',
'.kggGGGGggk.',
'.kgggggggGk.',
'..kGGGGGGk..',
'..knnnnnnk..'
];
L.legsStance=[
'..knnnnnnnk...',
'..knnk.knnk...',
'..kssk.kssk...',
'..kssk.kssk...',
'..kook.kook...',
'..kook.kook...',
'..kbbk.kbbk...',
'.kbbbk.kbbbk..'
];
L.legsWalk0=[
'..knnnnnnnk...',
'.knnk...knnk..',
'.kssk...kssk..',
'kssk.....kssk.',
'kook.....kook.',
'kook.....kook.',
'kbbk.....kbbk.',
'kbbbk...kbbbk.'
];
L.legsWalk1=[
'..knnnnnnnk...',
'....knnnnk....',
'....kssssk....',
'....kssssk....',
'....kooook....',
'....kooook....',
'....kbbbbk....',
'...kbbbbbbk...'
];
L.legsKneeUp=[
'..knnnnnnnk...',
'..knnk.knnk...',
'..kssk.kssssk.',
'..kook...kbbk.',
'..kook........',
'..kbbk........',
'.kbbbk........',
'.kbbbk........'
];
L.legsKick=[
'...knnnnnnk.......',
'..knnssssssoobbbk.',
'..knnssssssoobbbk.',
'...knnk...........',
'...kssk...........',
'...kook...........',
'...kbbk...........',
'..kbbbk...........'
];
L.legsJump=[
'..knnnnnnnk...',
'.knnnnnnnnnk..',
'..kbbk.kbbk...',
'..kbbk.kbbk...'
];
L.legsDash=[
'....knnnnnnk......',
'kbboossssssknnnk..',
'kbboossssssknnnk..',
'.........kssk.....',
'.........kook.....',
'.........kbbk.....',
'........kbbbk.....'
];
L.legsSit=[
'..knnssssoobbk..',
'..knnssssoobbk..'
];
L.armF=[
'kssk',
'kssk',
'kssk',
'kggk',
'kggk',
'.kk.'
];
L.armB=[
'kSSk',
'kSSk',
'kSSk',
'kGGk',
'kGGk',
'.kk.'
];
L.armPunch=[
'kkkkkkkkkk.',
'kggssssssk.',
'kggssssssk.',
'kkkkkkkkkk.'
];
L.armUp=[
'kssk',
'kssk',
'kssk',
'kssk',
'kssk',
'kggk',
'kggk',
'.kk.'
];
L.armBlock=[
'.kssk..',
'.kssk..',
'kssssk.',
'kggggk.',
'kggggk.',
'.kggk..'
];

// ---------------- montagem dos quadros ----------------
// cada quadro: lista de carimbos [parte, dx, dy, flip?] em ordem de desenho
// quadro de 60x48 px, âncora nos pés em (30,48), personagem olhando p/ direita
const FRAMES_E={
  idle:[['backhair',21,16],['armB',20,23],['legsStance',22,36],['torso',23,26],['head',23,15],['armF',33,22]],
  walk0:[['backhair',21,16],['armB',20,23],['legsWalk0',22,36],['torso',23,26],['head',23,15],['armF',33,22]],
  walk1:[['backhair',21,16],['armB',20,23],['legsWalk1',22,36],['torso',23,26],['head',23,15],['armF',33,22]],
  jump:[['backhair',21,15],['armB',20,22],['legsJump',22,39],['torso',23,25],['head',23,14],['armF',33,20]],
  punch0:[['backhair',22,16],['armB',20,23],['legsStance',22,36],['torso',24,26],['head',24,15],['armF',30,23]],
  punch1:[['backhair',23,16],['armB',21,23],['legsStance',22,36],['torso',25,26],['head',25,15],['armPunch',34,27]],
  kick0:[['backhair',21,16],['armB',20,23],['legsKneeUp',22,36],['torso',23,26],['head',23,15],['armF',32,22]],
  kick1:[['backhair',20,16],['armB',19,23],['legsKick',20,36],['torso',22,26],['head',22,15],['armF',31,22]],
  block:[['backhair',21,16],['armB',20,23],['legsStance',22,36],['torso',23,26],['head',23,15],['armBlock',31,21]],
  hit:[['backhair',19,17],['armB',18,24],['legsStance',22,36],['torso',21,26],['headHit',20,16],['armF',28,25]],
  special0:[['backhair',21,16],['armB',20,23],['legsStance',22,36],['torso',23,26],['head',23,15],['armRock',33,11]],
  special1:[['backhair',22,16],['armB',20,23],['legsStance',22,36],['torso',24,26],['head',24,15],['guitar',36,18],['armF',34,21]],
  win:[['backhair',21,16],['armB',20,23],['legsStance',22,36],['torso',23,26],['headWin',23,15],['armRock',33,11]],
  ko:[['backhair',21,29],['legsSit',21,44],['armB',20,32],['armB',35,32],['torso',23,34],['headHit',23,23]]
};
const FRAMES_L={
  idle:[['armB',21,30],['legsStance',23,40],['torso',24,33],['head',23,23],['armF',32,29]],
  walk0:[['armB',21,30],['legsWalk0',23,40],['torso',24,33],['head',23,23],['armF',32,29]],
  walk1:[['armB',21,30],['legsWalk1',23,40],['torso',24,33],['head',23,23],['armF',32,29]],
  jump:[['armB',21,29],['legsJump',23,42],['torso',24,32],['head',23,22],['armF',32,27]],
  punch0:[['armB',21,30],['legsStance',23,40],['torso',25,33],['head',24,23],['armF',29,30]],
  punch1:[['armB',22,30],['legsStance',23,40],['torso',26,33],['head',25,23],['armPunch',33,34]],
  kick0:[['armB',21,30],['legsKneeUp',23,40],['torso',24,33],['head',23,23],['armF',31,29]],
  kick1:[['armB',20,30],['legsKick',21,39],['torso',23,33],['head',22,23],['armF',30,29]],
  block:[['armB',21,30],['legsStance',23,40],['torso',24,33],['head',23,23],['armBlock',31,28]],
  hit:[['armB',19,31],['legsStance',23,40],['torso',22,33],['headHit',20,24],['armF',27,31]],
  special0:[['legsDash',20,41],['armPunch',15,34,true],['torso',26,34],['head',27,25]],
  special1:[['legsDash',20,41],['armPunch',15,34,true],['torso',26,34],['head',27,25]],
  win:[['legsStance',23,40],['torso',24,33],['headWin',23,22],['armUp',19,24],['armUp',35,24]],
  ko:[['legsSit',22,45],['armB',21,37],['armB',34,37],['torso',24,38],['headHit',23,28]]
};

// ---------------- projétil (onda sonora da Elise) ----------------
const PROJ=[
[
'............',
'....AAAA....',
'...A....A...',
'..A..ww..A..',
'..A..ww..A..',
'...A....A...',
'....AAAA....',
'............'
],[
'....BBBB....',
'..BB....BB..',
'.B...AA...B.',
'.B..A..A..B.',
'.B..A..A..B.',
'.B...AA...B.',
'..BB....BB..',
'....BBBB....'
],[
'..A..BB..A..',
'.A.B....B.A.',
'B....ww....B',
'....w..w....',
'B....ww....B',
'.A.B....B.A.',
'..A..BB..A..',
'............'
]];

// ---------------- forno de sprites ----------------
function stamp(g,grid,pal,dx,dy,flip){
  const wmax=Math.max(...grid.map(r=>r.length));
  for(let y=0;y<grid.length;y++){
    const row=grid[y];
    for(let x=0;x<row.length;x++){
      const col=pal[row[x]];
      if(!col)continue;
      const px=flip?(wmax-1-x):x;
      g.fillStyle=col;
      g.fillRect(dx+px,dy+y,1,1);
    }
  }
}
function bakeFrame(parts,pal,stamps){
  const c=document.createElement('canvas');c.width=60;c.height=48;
  const g=c.getContext('2d');
  for(const [name,dx,dy,flip] of stamps){
    const grid=parts[name];
    if(grid)stamp(g,grid,pal,dx,dy,flip);
  }
  return c;
}
function bakeGrid(grid,pal){
  const w=Math.max(...grid.map(r=>r.length)),h=grid.length;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  stamp(c.getContext('2d'),grid,pal,0,0,false);
  return c;
}

const Sprites={
  frames:{elise:{},luca:{}},
  portraits:{},
  proj:[],
  init(){
    for(const k in FRAMES_E)this.frames.elise[k]=bakeFrame(E,PAL_E,FRAMES_E[k]);
    for(const k in FRAMES_L)this.frames.luca[k]=bakeFrame(L,PAL_L,FRAMES_L[k]);
    this.portraits.elise=bakeGrid(E.head,PAL_E);
    this.portraits.luca=bakeGrid(L.head,PAL_L);
    this.portraits.eliseWin=bakeGrid(E.headWin,PAL_E);
    this.portraits.lucaWin=bakeGrid(L.headWin,PAL_L);
    this.proj=PROJ.map(g=>bakeGrid(g,PAL_FX));
  },
  get(ch,name){return this.frames[ch][name]||this.frames[ch].idle;}
};

window.PFont={draw:drawText,shadow:drawTextShadow,width:textWidth};
window.Sprites=Sprites;
})();
