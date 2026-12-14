(()=>{
'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),mini=$('minimap'),mctx=mini.getContext('2d');
const buildingSprites={};
const buildingSpriteFiles={'Taverna':'taverna','Casa do Ferreiro':'ferreiro','Casa':'casa','Mercado':'mercado','Salão da Vila':'salao_vila','Botica':'botica','Armazém':'armazem','Alfaiataria':'alfaiataria','Laboratório de Anatomia':'laboratorio_anatomia','Cofre da Vila':'cofre_vila','Soulmix':'soulmix'};
for(const [name,file] of Object.entries(buildingSpriteFiles)){const img=new Image();img.src='/assets/predios/'+file+'.png';buildingSprites[name]=img;}
const enemyVillageSprite=new Image();enemyVillageSprite.src='/assets/predios/vila_inimiga.png';
const blueSprites={};
for(const file of ['parado','andar_baixo','andar_cima','andar_esquerda','andar_direita','ataque','dano']){
 const img=new Image();
 img.src='/assets/characters/'+file+'.png';
 blueSprites[file]=img;
}
const W=4800,H=3600,VIEW={w:canvas.width,h:canvas.height},SAVE='reinos-eter-solo-v2';
let player=null,mobs=[],keys=new Set(),camera={x:0,y:0},last=0,attackUntil=0,hurtUntil=0,toastTimer=0,running=false,movingNow=false;let deathAt=0,joyX=0,joyY=0,joyPointer=null,nearHouse=null,inventory=[];
let seed=8421;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const trees=Array.from({length:1050},()=>({x:35+rand()*(W-70),y:35+rand()*(H-70),s:13+rand()*15}));
const rocks=Array.from({length:300},()=>({x:35+rand()*(W-70),y:35+rand()*(H-70),s:5+rand()*9}));
const houses=[
{x:1250,y:980,w:150,h:110,name:'Taverna',color:'#9c6743',shop:'TAVERNA',sign:'#6f392b'},
{x:1900,y:980,w:145,h:125,name:'Casa do Ferreiro',color:'#7e5542',shop:'FERREIRO',sign:'#514b43'},
{x:1250,y:1370,w:135,h:105,name:'Casa',color:'#936847'},
{x:1900,y:1370,w:155,h:110,name:'Mercado',color:'#a17a4c',shop:'MERCADO',sign:'#547744'},
{x:1570,y:1770,w:170,h:105,name:'Salão da Vila',color:'#76513f'},
{x:1120,y:1770,w:145,h:112,name:'Botica',color:'#8b6848',shop:'BOTICA',sign:'#4b8060'},
{x:2070,y:1770,w:155,h:115,name:'Armazém',color:'#987044',shop:'ARMAZÉM',sign:'#80613c'},
{x:1570,y:2110,w:150,h:108,name:'Alfaiataria',color:'#956a68',shop:'ROUPAS',sign:'#80505a'}
];


const villageFence={x:900,y:800,w:1800,h:1550,gateWidth:200};
const gateGuards=[
 {x:1745,y:845,name:'Guarda Norte 1',dir:'down',talk:'O portão norte está protegido.'},
 {x:1855,y:845,name:'Guarda Norte 2',dir:'down',talk:'Fique atento aos Raiders que vêm da floresta.'},
 {x:1745,y:2305,name:'Guarda Sul 1',dir:'up',talk:'Estamos vigiando a estrada sul.'},
 {x:1855,y:2305,name:'Guarda Sul 2',dir:'up',talk:'Nenhum invasor passará por aqui.'},
 {x:915,y:1480,name:'Guarda Oeste 1',dir:'right',talk:'O portão oeste está sob vigilância.'},
 {x:915,y:1590,name:'Guarda Oeste 2',dir:'right',talk:'Avise se avistar Raiders.'},
 {x:2685,y:1480,name:'Guarda Leste 1',dir:'left',talk:'Estamos protegendo a entrada leste.'},
 {x:2685,y:1590,name:'Guarda Leste 2',dir:'left',talk:'A vila está segura enquanto estivermos aqui.'}
];
function drawFence(){
 const f=villageFence,L=f.x-camera.x,T=f.y-camera.y,R=L+f.w,B=T+f.h,cx=f.x+f.w/2,cy=f.y+f.h/2,g=f.gateWidth/2;
 const horizontal=(x1,x2,y)=>{if(x2<=x1)return;ctx.fillStyle='#493321';ctx.fillRect(x1,y-5,x2-x1,10);ctx.fillStyle='#9a7045';ctx.fillRect(x1,y-12,x2-x1,7);ctx.fillStyle='#bd9360';ctx.fillRect(x1,y-18,x2-x1,5);for(let x=x1;x<=x2;x+=42){ctx.fillStyle='#6e4a2d';ctx.fillRect(x-4,y-31,8,38);ctx.fillStyle='#c49a64';ctx.fillRect(x-3,y-31,6,3)}};
 const vertical=(x,y1,y2)=>{if(y2<=y1)return;ctx.fillStyle='#493321';ctx.fillRect(x-5,y1,10,y2-y1);ctx.fillStyle='#9a7045';ctx.fillRect(x-12,y1,7,y2-y1);ctx.fillStyle='#bd9360';ctx.fillRect(x+5,y1,7,y2-y1);for(let y=y1;y<=y2;y+=42){ctx.fillStyle='#6e4a2d';ctx.fillRect(x-17,y-4,34,8);ctx.fillStyle='#c49a64';ctx.fillRect(x-17,y-3,3,6)}};
 const gateX1=cx-g,gateX2=cx+g,gateY1=cy-g,gateY2=cy+g;
 horizontal(L,gateX1-camera.x,T);horizontal(gateX2-camera.x,R,T);
 horizontal(L,gateX1-camera.x,B);horizontal(gateX2-camera.x,R,B);
 vertical(L,T,gateY1-camera.y);vertical(L,gateY2-camera.y,B);
 vertical(R,T,gateY1-camera.y);vertical(R,gateY2-camera.y,B);
 // Postes e folhas abertas em cada um dos quatro portões
 const post=(x,y)=>{ctx.fillStyle='#4a3020';ctx.fillRect(x-8,y-24,16,48);ctx.fillStyle='#b98a53';ctx.fillRect(x-5,y-22,10,44);ctx.fillStyle='#e0b875';ctx.fillRect(x-4,y-21,3,42)};
 post(gateX1-camera.x,T);post(gateX2-camera.x,T);post(gateX1-camera.x,B);post(gateX2-camera.x,B);
 post(L,gateY1-camera.y);post(L,gateY2-camera.y);post(R,gateY1-camera.y);post(R,gateY2-camera.y);
 const door=(x,y,dx,dy)=>{ctx.save();ctx.translate(x,y);ctx.strokeStyle='#553820';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx,dy);ctx.stroke();ctx.strokeStyle='#b48750';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx,dy);ctx.stroke();ctx.restore()};
 door(gateX1-camera.x,T+3,35,25);door(gateX2-camera.x,T+3,-35,25);
 door(gateX1-camera.x,B-3,35,-25);door(gateX2-camera.x,B-3,-35,-25);
 door(L+3,gateY1-camera.y,25,35);door(L+3,gateY2-camera.y,25,-35);
 door(R-3,gateY1-camera.y,-25,35);door(R-3,gateY2-camera.y,-25,-35);
 const sign=(x,y,txt)=>{ctx.fillStyle='#4b3423';ctx.fillRect(x-48,y-11,96,20);ctx.strokeStyle='#c39a62';ctx.lineWidth=2;ctx.strokeRect(x-48,y-11,96,20);ctx.fillStyle='#f0d6a5';ctx.font='bold 10px Georgia';ctx.textAlign='center';ctx.fillText(txt,x,y+3)};
 sign(cx-camera.x,T+48,'VILA DE ÉTER');sign(cx-camera.x,B-48,'VILA DE ÉTER');sign(L+48,cy-camera.y,'ENTRADA');sign(R-48,cy-camera.y,'ENTRADA');
}
function fenceBlocked(x,y){
 const f=villageFence,th=17,cx=f.x+f.w/2,cy=f.y+f.h/2,g=f.gateWidth/2;
 if(Math.abs(y-f.y)<th&&x>=f.x-th&&x<=f.x+f.w+th&&Math.abs(x-cx)>g)return true;
 if(Math.abs(y-(f.y+f.h))<th&&x>=f.x-th&&x<=f.x+f.w+th&&Math.abs(x-cx)>g)return true;
 if(Math.abs(x-f.x)<th&&y>=f.y-th&&y<=f.y+f.h+th&&Math.abs(y-cy)>g)return true;
 if(Math.abs(x-(f.x+f.w))<th&&y>=f.y-th&&y<=f.y+f.h+th&&Math.abs(y-cy)>g)return true;
 return false;
}


const lakes=[{x:540,y:600,rx:180,ry:120},{x:2580,y:1660,rx:230,ry:145},{x:850,y:1960,rx:150,ry:95},{x:3650,y:620,rx:250,ry:165},{x:4050,y:2680,rx:210,ry:145},{x:720,y:3020,rx:230,ry:150},{x:3300,y:3200,rx:190,ry:125}];
const guards=[{x:1390,y:1190,name:'Guarda Arven',dir:'right',talk:'A estrada ao norte leva às florestas. Tome cuidado com os slimes!'},{x:1850,y:1190,name:'Guarda Lysa',dir:'left',talk:'A vila é um lugar seguro. Use poções quando sua vida estiver baixa.'},{x:1600,y:940,name:'Sentinela',dir:'down',talk:'Bem-vindo a Vila de Éter, aventureiro!'}];

let raiders=[],raidSpawnAt=0;

const GUARD_SKILLS=[
 {id:'runa',name:'Lâmina Rúnica',desc:'+3 de dano permanente',apply:g=>{g.damage+=3}},
 {id:'vento',name:'Passo do Vento',desc:'Patrulha e perseguição 25% mais rápidas',apply:g=>{g.patrolSpeed*=1.25}},
 {id:'mira',name:'Mira de Caçador',desc:'Detecta monstros a maior distância',apply:g=>{g.sight+=90}},
 {id:'ferro',name:'Pele de Ferro',desc:'+35 de vida máxima',apply:g=>{g.maxHp+=35;g.hp+=35}},
 {id:'arco',name:'Golpe em Arco',desc:'Acerta também inimigos próximos',apply:g=>{}},
 {id:'fôlego',name:'Fôlego de Batalha',desc:'Recupera vida lentamente durante a patrulha',apply:g=>{}},
 {id:'selo',name:'Selo Atordoante',desc:'Pode atordoar o alvo por um instante',apply:g=>{}},
 {id:'veterano',name:'Instinto Veterano',desc:'Recebe 25% mais experiência de combate',apply:g=>{}},
 {id:'guarda',name:'Postura Guardiã',desc:'Reduz o dano recebido em 20%',apply:g=>{g.armor=.2}}
];
const GUARD_XP_STEPS=[36,90,165,260,380];
function awardGuardXp(g,amount){
 const bonus=g.skills.some(s=>s.id==='veterano')?1.25:1;
 g.xp+=Math.round(amount*bonus);g.totalXp=(g.totalXp||0)+Math.round(amount*bonus);
 while(g.skills.length<5&&g.skills.length<GUARD_XP_STEPS.length&&g.totalXp>=GUARD_XP_STEPS[g.skills.length]){
  const available=GUARD_SKILLS.filter(s=>!g.skills.some(owned=>owned.id===s.id));
  if(!available.length)break;
  const chosen=available[Math.floor(rand()*available.length)];
  g.skills.push({id:chosen.id,name:chosen.name,desc:chosen.desc});
  chosen.apply(g);
  showToast(g.name+' aprendeu '+chosen.name+'!');
  saveDefenders();
 }
}
function saveDefenders(){
 try{localStorage.setItem('reinos-eter-guards-v2',JSON.stringify(gateGuards.map(g=>({name:g.name,xp:g.xp,totalXp:g.totalXp||0,level:g.level,skills:g.skills||[],order:g.order||'patrol'}))))}catch{}
}
function restoreDefenders(){
 try{const saved=JSON.parse(localStorage.getItem('reinos-eter-guards-v2')||'[]');
  for(const g of gateGuards){const old=saved.find(s=>s.name===g.name);if(!old)continue;g.xp=old.xp||0;g.totalXp=old.totalXp||old.xp||0;g.level=old.level||1;g.skills=Array.isArray(old.skills)?old.skills.slice(0,5):[];g.order=old.order||'patrol';
   for(const s of g.skills){const def=GUARD_SKILLS.find(x=>x.id===s.id);if(def)def.apply(g)}
  }
 }catch{}
}
const patrolRoute=[
 {x:850,y:740},{x:1740,y:740},{x:2760,y:740},{x:2760,y:1550},
 {x:2760,y:2420},{x:1740,y:2420},{x:850,y:2420},{x:850,y:1550}
];
function guardPatrolTarget(g){
 if(!g.patrolIndex&&g.patrolIndex!==0)g.patrolIndex=gateGuards.indexOf(g);
 return patrolRoute[g.patrolIndex%patrolRoute.length];
}
function resetDefenders(){
 for(let i=0;i<gateGuards.length;i++){const g=gateGuards[i];g.level=1;g.xp=0;g.maxHp=100;g.hp=100;g.damage=9;g.attackAt=0;g.respawnAt=0;g.baseX=g.x;g.baseY=g.y;g.skills=[];g.totalXp=0;g.sight=250;g.patrolSpeed=48;g.armor=0;g.order='patrol';g.patrolIndex=i;g.routeWait=0;g.skillCooldown=0}
 raiders=[];raidSpawnAt=0;restoreDefenders();
}
function spawnRaiders(now){
 const gates=[
 {x:1745,y:680,tx:1745,ty:845},{x:1855,y:680,tx:1855,ty:845},
 {x:1745,y:2500,tx:1745,ty:2305},{x:1855,y:2500,tx:1855,ty:2305},
 {x:720,y:1480,tx:915,ty:1480},{x:720,y:1590,tx:915,ty:1590},
 {x:2880,y:1480,tx:2685,ty:1480},{x:2880,y:1590,tx:2685,ty:1590}
 ];
 const wave=(window.raidWave=(window.raidWave||0)+1),count= Math.min(3+wave,8);gates.slice(0,count).forEach((p,i)=>raiders.push({id:now+i,x:monsterCamp.x+monsterCamp.w/2+(rand()-.5)*80,y:monsterCamp.y+monsterCamp.h+(rand()-.5)*35,hp:65+wave*12,maxHp:65+wave*12,damage:6+Math.floor(wave/2),level:wave,speed:24+Math.min(10,wave),attackAt:0,alive:true,targetX:p.tx,targetY:p.ty,gate:i}));
 showToast('Raiders estão atacando os portões!');
}
function guardLevelUp(g){
 while(g.xp>=g.level*25){g.xp-=g.level*25;g.level++;g.maxHp+=12;g.hp=Math.min(g.maxHp,g.hp+30);g.damage+=1;showToast(g.name+' alcançou o nível '+g.level+'!');saveDefenders()}
}
function updateRaidBattle(now,dt){
 if(now>=raidSpawnAt){spawnRaiders(now);raidSpawnAt=now+55000+rand()*30000}
 const enemies=[];
 for(const r of raiders)if(r.alive)enemies.push({kind:'raider',ref:r,x:r.x,y:r.y,hp:r.hp,alive:true});
 for(const m of mobs)if(m.alive)enemies.push({kind:'slime',ref:m,x:m.x,y:m.y,hp:m.hp,alive:true});
 for(const m of wildlife)if(m.alive)enemies.push({kind:m.type,ref:m,x:m.x,y:m.y,hp:m.hp,alive:true});
 for(const g of gateGuards){
  if(g.respawnAt&&now>=g.respawnAt){g.hp=g.maxHp;g.respawnAt=0;g.x=g.baseX;g.y=g.baseY;showToast(g.name+' voltou à patrulha!')}
  if(g.hp<=0)continue;
  if(g.skills.some(s=>s.id==='fôlego'))g.hp=Math.min(g.maxHp,g.hp+1.2*dt);
  let target=null,best=g.sight||250;
  for(const e of enemies){if(!e.alive||e.ref.hp<=0)continue;const d=Math.hypot(e.x-g.x,e.y-g.y);if(d<best){best=d;target=e}}
  if(target){
   if(g.order==='hold')continue;
   if(best>34){const d=best||1,step=Math.min(best-30,(g.patrolSpeed||48)*1.35*dt);g.x+=(target.x-g.x)/d*step;g.y+=(target.y-g.y)/d*step}
   else if(now>=g.attackAt){
    g.attackAt=now-(g.skills.some(s=>s.id==='vento')?180:0)+850;
    const damage=g.damage+(g.skills.some(s=>s.id==='runa')?0:0);
    target.ref.hp-=damage;target.ref.hit=now+180;
    if(g.skills.some(s=>s.id==='selo')&&rand()<.22)target.ref.stunnedUntil=now+1000;
    if(g.skills.some(s=>s.id==='arco'))for(const e of enemies){if(e!==target&&e.alive&&Math.hypot(e.x-target.x,e.y-target.y)<58){e.ref.hp-=Math.ceil(damage*.45);if(e.ref.hp<=0)e.ref.alive=false}}
    if(target.ref.hp<=0&&target.ref.alive){
     target.ref.alive=false;
     const typ=target.kind;
     carcasses.push({id:'guard-'+typ+'-'+Date.now()+'-'+Math.floor(rand()*9999),type:typ,label:typ==='slime'?'Slime':typ==='raider'?'Raider':wildTypes[typ]?.label||typ,x:target.x,y:target.y,created:now});
     awardGuardXp(g,typ==='bear'?22:typ==='boar'?16:typ==='wolf'?13:typ==='raider'?12:8);
     g.gold=(g.gold||0)+1;guardLevelUp(g);
    }
   }
  }else{
   if(g.order==='hold')continue;
   let p=guardPatrolTarget(g);
   if(g.order==='follow'){p={x:player.x+(selectedGuardIndex%2?55:-55),y:player.y+70};}
   else if(g.order==='defend'){p={x:g.baseX,y:g.baseY};}
   const d=Math.hypot(p.x-g.x,p.y-g.y);
   if(g.order==='patrol'&&d<20){g.patrolIndex=(g.patrolIndex+1)%patrolRoute.length;g.routeWait=now+350}
   else if(d>18&&now>=(g.routeWait||0)){g.x+=(p.x-g.x)/d*(g.patrolSpeed||48)*dt;g.y+=(p.y-g.y)/d*(g.patrolSpeed||48)*dt}
  }
 }
 for(const r of raiders){
  if(!r.alive)continue;
  let target=null,best=170;
  for(const g of gateGuards){if(g.hp<=0)continue;const d=Math.hypot(g.x-r.x,g.y-r.y);if(d<best){best=d;target=g}}
  if(target){if(now<(target.stunnedUntil||0)){}else if(best>31){const d=best||1;r.x+=(target.x-r.x)/d*r.speed*dt;r.y+=(target.y-r.y)/d*r.speed*dt}
   else if(now>=r.attackAt){r.attackAt=now+1100;const armor=target.armor||0;target.hp=Math.max(0,target.hp-r.damage*(1-armor));if(target.hp<=0&&!target.respawnAt){target.respawnAt=now+9000;showToast(target.name+' caiu em combate!')}}
  }else{const d=Math.hypot(r.targetX-r.x,r.targetY-r.y);if(d>12){r.x+=(r.targetX-r.x)/d*r.speed*dt;r.y+=(r.targetY-r.y)/d*r.speed*dt}}
 }
 raiders=raiders.filter(r=>r.alive||now-(r.hit||0)<4000);
}
function drawRaiders(now){
 for(const r of raiders){if(!r.alive)continue;const x=r.x-camera.x,y=r.y-camera.y;if(x<-35||y<-35||x>VIEW.w+35||y>VIEW.h+35)continue;
  ctx.fillStyle='#30251e';ctx.fillRect(x-11,y+9,22,5);ctx.fillStyle=now<(r.hit||0)?'#fff0a0':'#7b4935';ctx.fillRect(x-9,y-13,18,23);ctx.fillStyle='#d3ad83';ctx.fillRect(x-7,y-23,14,11);ctx.fillStyle='#49332a';ctx.fillRect(x-10,y-26,20,6);ctx.fillStyle='#b7b0a0';ctx.fillRect(x+8,y-14,4,22);
  ctx.fillStyle='#17130f';ctx.fillRect(x-13,y-34,26,4);ctx.fillStyle='#c84d42';ctx.fillRect(x-13,y-34,26*Math.max(0,r.hp/r.maxHp),4);ctx.fillStyle='#f0d5bd';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText('Raider Nv. '+r.level,x,y-39);
 }
}

/* Fauna, aldeia dos monstros, laboratório e transporte de carcaças */
const lab={x:1240,y:1480,w:180,h:125,name:'Laboratório de Anatomia',color:'#74634b',shop:'LABORATÓRIO',sign:'#526b58'};
const vault={x:1985,y:1510,w:150,h:108,name:'Cofre da Vila',color:'#8b7650',shop:'COFRE',sign:'#80613c'};
const soulmix={x:1815,y:1125,w:165,h:118,name:'Soulmix',color:'#51466f',shop:'SOULMIX',sign:'#554b82'};
houses.push(lab,vault,soulmix);
const wildTypes={
 slime:{label:'Slime',hp:34,damage:5,speed:25,xp:12,gold:2,loot:[['Gel',2],['Essência',1]],color:'#70c96b'},raider:{label:'Raider',hp:65,damage:6,speed:24,xp:18,gold:4,loot:[['Couro',1],['Ossos',2],['Fragmento de equipamento',1]],color:'#80513b'},wolf:{label:'Lobo',hp:48,damage:8,speed:48,xp:16,gold:3,loot:[['Pele de lobo',2],['Presa',1],['Couro',1]],color:'#92969a'},
 boar:{label:'Javali',hp:72,damage:12,speed:34,xp:22,gold:5,loot:[['Presa de javali',2],['Carne',2],['Couro grosso',1]],color:'#936044'},
 bear:{label:'Urso',hp:125,damage:18,speed:27,xp:38,gold:9,loot:[['Pele grossa',2],['Garra de urso',2],['Carne',3]],color:'#76513d'}
};
let wildlife=[],carcasses=[],labLog=[],vaultStock={},capturedCreatures=[],soulmixResult=null,cart={x:1460,y:1545,w:66,h:42,bodies:[],moving:false},labWorkers=[
 {x:1280,y:1440,name:'Pesquisador',role:'researcher',phase:'idle',t:0,workX:1280,workY:1440},
 {x:1360,y:1440,name:'Anatomista',role:'anatomist',phase:'idle',t:0,workX:1360,workY:1440}
],collectors=[{name:'Coletor 1',x:lab.x+lab.w+45,y:lab.y+lab.h+5,homeX:lab.x+lab.w+45,homeY:lab.y+lab.h+5,phase:'idle',bodyId:null},{name:'Coletor 2',x:lab.x+lab.w+78,y:lab.y+lab.h+5,homeX:lab.x+lab.w+78,homeY:lab.y+lab.h+5,phase:'idle',bodyId:null}],labStock={},labProcessed=0,labUpgrade=1,labActionAt=0,monsterCamp={x:260,y:260,w:470,h:390};
try{const savedLab=JSON.parse(localStorage.getItem(SAVE+'-lab')||'null');if(savedLab){labLog=savedLab.labLog||[];vaultStock=savedLab.vaultStock||{};labStock=savedLab.labStock||{};labProcessed=savedLab.labProcessed||0;labUpgrade=savedLab.labUpgrade||1}}catch{}
function makeWildlife(){
 wildlife=[];
 const spots=[
  ['wolf',900,420],['wolf',1040,560],['wolf',650,930],['wolf',2500,650],
  ['wolf',3050,500],['wolf',3500,1050],['wolf',4200,900],['wolf',3900,1850],['wolf',3000,2450],['wolf',1600,2900],
  ['boar',780,1750],['boar',2600,1950],['boar',2450,950],['boar',3300,1650],['boar',4400,2200],['boar',3650,3000],['boar',900,2850],
  ['bear',450,2050],['bear',2850,450],['bear',2750,2100],['bear',4200,500],['bear',4500,3100],['bear',2100,3250]
 ];
 spots.forEach((s,i)=>{const t=wildTypes[s[0]];wildlife.push({id:'wild-'+i,type:s[0],x:s[1],y:s[2],hp:t.hp,maxHp:t.hp,alive:true,dir:rand()*6.28,nextHit:0,hit:0,aggro:false,attackAt:0})});
}
function spawnWildCarcass(m){
 const t=wildTypes[m.type];carcasses.push({id:'body-'+Date.now()+'-'+Math.floor(rand()*99999),type:m.type,label:t.label,x:m.x,y:m.y,created:performance.now(),loaded:false});
}
function dropCreatureLoot(type){
 const t=wildTypes[type];for(const [name,count] of t.loot){const amount=count+(rand()<Math.min(.75,.28+(labUpgrade-1)*.1)?1:0);const old=labStock[name]||0;labStock[name]=old+amount}
}
function updateWildlife(now,dt){for(const m of wildlife){if(!m.alive)continue;const dx=player.x-m.x,dy=player.y-m.y,d=Math.hypot(dx,dy);if(d<210)m.aggro=true;if(d>280)m.aggro=false;if(m.aggro&&d>31){m.x+=dx/(d||1)*wildTypes[m.type].speed*dt;m.y+=dy/(d||1)*wildTypes[m.type].speed*dt}else if(m.aggro&&now>=m.attackAt){m.attackAt=now+1150;player.hp=Math.max(0,player.hp-wildTypes[m.type].damage);hurtUntil=now+280;updateHud();if(player.hp<=0&&!deathAt){deathAt=now;keys.clear();showToast('Você foi atacado por '+wildTypes[m.type].label+'!')}}else if(!m.aggro&&rand()<.012){m.dir=rand()*Math.PI*2;m.x+=Math.cos(m.dir)*18*dt;m.y+=Math.sin(m.dir)*18*dt}}}
function drawWildlife(){
 for(const m of wildlife){if(!m.alive)continue;const x=m.x-camera.x,y=m.y-camera.y;if(x<-55||y<-55||x>VIEW.w+55||y>VIEW.h+55)continue;
  ctx.fillStyle='#1d211b';ctx.beginPath();ctx.ellipse(x,y+11,m.type==='bear'?22:17,6,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=m.hit>performance.now()?'#fff1b4':wildTypes[m.type].color;
  if(m.type==='wolf'){ctx.beginPath();ctx.ellipse(x,y,19,11,-.12,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(x+10,y-5);ctx.lineTo(x+22,y-12);ctx.lineTo(x+18,y+2);ctx.fill();ctx.fillRect(x-13,y+8,5,10);ctx.fillRect(x+5,y+8,5,10)}
  else if(m.type==='boar'){ctx.beginPath();ctx.ellipse(x,y,20,14,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e8d2ae';ctx.fillRect(x+12,y+1,7,3);ctx.fillRect(x+12,y+6,7,3);ctx.fillStyle='#50382c';ctx.fillRect(x-13,y+10,6,9);ctx.fillRect(x+7,y+10,6,9)}
  else{ctx.beginPath();ctx.ellipse(x,y,23,19,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(x+13,y-12,11,0,Math.PI*2);ctx.fill();ctx.fillRect(x-17,y+8,9,13);ctx.fillRect(x+8,y+8,9,13)}
  ctx.fillStyle='#f1e6cf';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(wildTypes[m.type].label,x,y-27);
  ctx.fillStyle='#17130f';ctx.fillRect(x-17,y-34,34,4);ctx.fillStyle='#c94f45';ctx.fillRect(x-17,y-34,34*Math.max(0,m.hp/m.maxHp),4);
 }
}
function drawCarcass(b){
 const x=b.x-camera.x,y=b.y-camera.y;if(x<-40||y<-40||x>VIEW.w+40||y>VIEW.h+40)return;
 ctx.save();ctx.globalAlpha=.86;ctx.fillStyle='#211b16';ctx.beginPath();ctx.ellipse(x,y+5,18,7,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=b.type==='wolf'?'#85898b':b.type==='boar'?'#86583f':'#694936';ctx.fillRect(x-14,y-9,28,15);ctx.fillStyle='#c8b79b';ctx.fillRect(x+8,y-7,8,8);ctx.restore();
 ctx.fillStyle='#f4e6c9';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(b.loaded?'Na carroça':'Corpo: '+b.label,x,y-15);
}
function drawCart(){
 const x=cart.x-camera.x,y=cart.y-camera.y;ctx.fillStyle='#33251b';ctx.fillRect(x-31,y+17,62,5);ctx.fillStyle='#80552e';ctx.fillRect(x-31,y-9,62,27);ctx.strokeStyle='#d0a36a';ctx.lineWidth=3;ctx.strokeRect(x-31,y-9,62,27);ctx.fillStyle='#32251b';ctx.beginPath();ctx.arc(x-22,y+22,7,0,Math.PI*2);ctx.arc(x+22,y+22,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#b78b56';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+25,y-5);ctx.lineTo(x+48,y+9);ctx.stroke();
 cart.bodies.forEach((b,i)=>{ctx.fillStyle=b.type==='wolf'?'#92969a':b.type==='boar'?'#936044':'#76513d';ctx.fillRect(x-23+(i%3)*15,y-7-Math.floor(i/3)*8,13,9)});
 ctx.fillStyle='#fff0cf';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText('Carroça '+cart.bodies.length+'/2',x,y-18);
}
function drawMonsterCamp(){
 const c=monsterCamp,x=c.x-camera.x,y=c.y-camera.y;
 if(enemyVillageSprite.complete&&enemyVillageSprite.naturalWidth>0){ctx.imageSmoothingEnabled=false;ctx.drawImage(enemyVillageSprite,x-20,y-65,c.w+40,c.h+100);ctx.fillStyle='#f0c68b';ctx.font='bold 14px Georgia';ctx.textAlign='center';ctx.fillText('VILA INIMIGA',x+c.w/2,y-42);return;}ctx.fillStyle='#443027';ctx.fillRect(x,y,c.w,c.h);ctx.strokeStyle='#76523a';ctx.lineWidth=10;ctx.strokeRect(x,y,c.w,c.h);
 for(let px=0;px<c.w;px+=35){ctx.fillStyle='#9a7048';ctx.fillRect(x+px,y-5,8,15);ctx.fillRect(x+px,y+c.h-10,8,15)}
 for(let py=0;py<c.h;py+=35){ctx.fillRect(x-5,y+py,15,8);ctx.fillRect(x+c.w-10,y+py,15,8)}
 const hut=(hx,hy,w,h,color)=>{ctx.fillStyle='#241b17';ctx.fillRect(x+hx,y+hy+10,w,h);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x+hx-8,y+hy+12);ctx.lineTo(x+hx+w/2,y+hy-20);ctx.lineTo(x+hx+w+8,y+hy+12);ctx.fill();ctx.fillStyle='#b49a70';ctx.fillRect(x+hx+w/2-8,y+hy+h-15,16,25)};
 hut(65,70,105,75,'#594334');hut(260,85,120,85,'#674334');hut(160,235,130,85,'#4f3c32');
 ctx.fillStyle='#f0c68b';ctx.font='bold 14px Georgia';ctx.textAlign='center';ctx.fillText('ACAMPAMENTO DOS MONSTROS',x+c.w/2,y+28);
}
function drawCollectors(now){
 for(const c of collectors){const x=c.x-camera.x,y=c.y-camera.y;if(x<-35||y<-35||x>VIEW.w+35||y>VIEW.h+35)continue;
  ctx.fillStyle='#354333';ctx.fillRect(x-9,y+8,18,5);ctx.fillStyle='#9a7547';ctx.fillRect(x-8,y-12,16,21);ctx.fillStyle='#d8b58d';ctx.fillRect(x-6,y-22,12,10);ctx.fillStyle='#57402b';ctx.fillRect(x-7,y-25,14,5);ctx.fillStyle='#fff0d0';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(c.name,x,y-30);
  if(c.phase==='back'){ctx.fillStyle='#74513a';ctx.fillRect(x-13,y-23,26,11);ctx.fillStyle='#d2c09d';ctx.fillRect(x+7,y-21,7,7)}
  if(c.phase==='out'||c.phase==='back'){ctx.fillStyle='#f4d18a';ctx.font='9px system-ui';ctx.fillText(c.phase==='out'?'BUSCANDO':'LEVANDO',x,y+23)}
 }
}
function drawLabWorkers(now){
 for(const w of labWorkers){const x=w.x-camera.x,y=w.y-camera.y;ctx.fillStyle='#26352a';ctx.fillRect(x-8,y+8,16,5);ctx.fillStyle=w.role==='researcher'?'#6b91a0':'#b1b6a0';ctx.fillRect(x-8,y-12,16,21);ctx.fillStyle='#d7b38c';ctx.fillRect(x-6,y-21,12,10);ctx.fillStyle='#47372b';ctx.fillRect(x-7,y-24,14,5);ctx.fillStyle='#fff0d0';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(w.name,x,y-29);
  if(w.phase==='work'){const body=carcasses.find(c=>c.id===w.bodyId);ctx.fillStyle='#5a4735';ctx.fillRect(x-25,y+3,50,12);ctx.fillStyle=body?(wildTypes[body.type]?.color||'#80513b'):'#80513b';ctx.fillRect(x-18,y-2,36,8);const pulse=Math.sin(now/90);ctx.strokeStyle='#e6d4a6';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+9,y-4);ctx.lineTo(x+17+pulse*5,y+8);ctx.moveTo(x-9,y-4);ctx.lineTo(x-17-pulse*5,y+8);ctx.stroke();ctx.fillStyle='#f4d18a';ctx.font='9px system-ui';ctx.fillText('DISSECANDO',x,y+29)}
 }
}
function nearestCarcass(){let b=null,d=82;for(const c of carcasses){if(c.loaded)continue;const n=Math.hypot(c.x-player.x,c.y-player.y);if(n<d){d=n;b=c}}return b}
function carryBody(){
 const b=nearestCarcass();if(!b){showToast('Aproxime-se de um corpo para recolhê-lo.');return}
 if(player.carrying){showToast('Você já está carregando um corpo.');return}
 player.carrying=b.id;b.carried=true;showToast('Você colocou '+b.label+' nas costas. Leve ao laboratório ou à carroça.');
}
function unloadAtLab(){
 if(!player.carrying)return false;
 const body=carcasses.find(c=>c.id===player.carrying);if(!body){player.carrying=null;return false}
 body.x=lab.x+lab.w/2;body.y=lab.y+lab.h+24;body.carried=false;body.atLab=true;body.inside=false;body.claimed=false;player.carrying=null;
 addLabLog('Você entregou '+body.label+' no laboratório. Aguardando a bancada de dissecação.');
 showToast('Corpo entregue! Os ajudantes vão dissecar na bancada.');return true;
}
function loadBodyToCart(){
 const b=nearestCarcass();if(!b){showToast('Não há corpo perto da carroça.');return}
 if(cart.bodies.length>=2){showToast('A carroça está cheia.');return}
 b.loaded=true;b.carried=false;cart.bodies.push(b);if(player.carrying===b.id)player.carrying=null;showToast('Corpo colocado na carroça ('+cart.bodies.length+'/4).');
}
function startCartDelivery(){
 if(!cart.bodies.length){showToast('A carroça está vazia.');return}
 cart.moving=true;cart.targetX=lab.x+lab.w+35;cart.targetY=lab.y+lab.h+20;showToast('Levando a carroça até o laboratório...');
}
function addLabLog(message){labLog.unshift({time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),message});if(labLog.length>60)labLog.length=60;try{localStorage.setItem(SAVE+'-lab',JSON.stringify({labLog,vaultStock,labStock,labProcessed,labUpgrade}))}catch{}}
function updateCollectors(now,dt){
 for(const c of collectors){
  if(c.phase==='idle'){
   const body=carcasses.filter(b=>!b.loaded&&!b.carried&&!b.inside&&!b.atLab&&!b.claimed&&Math.hypot(b.x-lab.x,b.y-lab.y)<1050).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
   if(body){body.claimed=true;c.bodyId=body.id;c.phase='out';addLabLog(c.name+' saiu para recolher '+body.label+'.')}
  }
  const body=carcasses.find(b=>b.id===c.bodyId);
  if(c.phase==='out'&&body){const d=Math.hypot(body.x-c.x,body.y-c.y);if(d>20){c.x+=(body.x-c.x)/d*Math.min(d,100*dt);c.y+=(body.y-c.y)/d*Math.min(d,100*dt)}else{body.carried=true;c.phase='back';c.t=now;addLabLog(c.name+' recolheu '+body.label+' e está retornando ao laboratório.')}}
  else if(c.phase==='back'&&body){const tx=lab.x+lab.w/2+12,ty=lab.y+lab.h+22,d=Math.hypot(tx-c.x,ty-c.y);if(d>12){c.x+=(tx-c.x)/d*Math.min(d,100*dt);c.y+=(ty-c.y)/d*Math.min(d,100*dt);body.x=c.x;body.y=c.y-18}else{body.carried=false;body.atLab=true;body.inside=false;body.claimed=false;body.x=tx;body.y=ty;c.phase='idle';c.bodyId=null;addLabLog(c.name+' entregou '+body.label+' no laboratório.');showToast(c.name+' entregou um corpo para dissecação.')}} 
  else if(!body&&c.phase!=='idle'){c.phase='idle';c.bodyId=null}
  if(c.phase==='idle'){c.x+=(c.homeX-c.x)*Math.min(1,dt*4);c.y+=(c.homeY-c.y)*Math.min(1,dt*4)}
 }
}
function processLabBodies(now,dt){
 // Pesquisador e anatomista permanecem nas bancadas; coletores trazem os corpos.
 for(const w of labWorkers){
  w.x=w.workX;w.y=w.workY;
  if(w.phase==='idle'){
   const body=carcasses.find(b=>b.atLab&&!b.loaded&&!b.carried&&!b.inside&&!b.claimed);
   if(body){body.claimed=true;body.inside=true;w.bodyId=body.id;w.phase='work';w.t=now;w.anim=0;addLabLog(w.name+' recebeu '+body.label+' para dissecação.')}
  }else if(w.phase==='work'){
   w.anim=(w.anim||0)+dt;
   if(now-w.t>Math.max(4200,8500/labUpgrade)){
    const b=carcasses.find(c=>c.id===w.bodyId);
    if(b){
     const before={...labStock};dropCreatureLoot(b.type);
     const gained=Object.entries(labStock).map(([name,count])=>[name,count-(before[name]||0)]).filter(x=>x[1]>0);
     for(const [name,count] of gained)vaultStock[name]=(vaultStock[name]||0)+count;
     carcasses=carcasses.filter(c=>c.id!==b.id);labProcessed++;
     addLabLog(w.name+' dissecou '+b.label+'. Materiais: '+(gained.map(x=>x[1]+'x '+x[0]).join(', ')||'nenhum')+'. Enviados ao Cofre da Vila.');
     showToast('Dissecação concluída! Materiais enviados ao cofre.');
    }
    w.phase='idle';w.bodyId=null;w.t=0;
   }
  }
 }
 if(cart.moving){const dx=cart.targetX-cart.x,dy=cart.targetY-cart.y,d=Math.hypot(dx,dy);if(d>5){cart.x+=dx/d*105*dt;cart.y+=dy/d*105*dt}else{cart.moving=false;const delivered=cart.bodies.splice(0);delivered.forEach((b)=>{b.loaded=false;b.carried=false;b.inside=false;b.atLab=true;b.claimed=false;b.x=lab.x+lab.w/2;b.y=lab.y+lab.h+24;addLabLog('Chegou à barraca: '+b.label+' entregue para análise.')});showToast('Corpos entregues! Os ajudantes vão dissecar na bancada.')}}
}
function nearestCaptureTarget(){let best=null,dist=125;const targets=[...wildlife.filter(m=>m.alive),...mobs.filter(m=>m.alive).map(m=>{m.type='slime';m.label='Slime';return m}),...raiders.filter(m=>m.alive).map(m=>{m.type='raider';m.label='Raider';return m})];for(const m of targets){const d=Math.hypot(m.x-player.x,m.y-player.y);if(d<dist){dist=d;best=m}}return best}
function captureWeapon(){if(!player)return;const m=nearestCaptureTarget();if(!m){showToast('Nenhuma criatura ao alcance da arma de contenção.');return}const type=m.type||'slime';m.hp=Math.max(1,m.hp-Math.max(1,Math.floor((m.maxHp||65)*.18)));m.stunnedUntil=performance.now()+6500;m.hit=performance.now()+250;showToast(wildTypes[type].label+' enfraquecido e paralisado! Aproxime-se e pressione E para capturar.')}
function tryCapture(){const m=nearestCaptureTarget();if(!m||!m.stunnedUntil||m.stunnedUntil<performance.now())return false;const type=m.type||'slime',chance=Math.max(.12,Math.min(.82,.38+(1-m.hp/(m.maxHp||65))*.55));if(rand()<chance){capturedCreatures.push({id:'creature-'+Date.now()+'-'+Math.floor(rand()*9999),type,label:wildTypes[type].label,level:m.level||1});m.alive=false;showToast('Captura realizada! '+wildTypes[type].label+' entrou no inventário.');save()}else{m.stunnedUntil=0;m.aggro=false;m.x+=Math.sign(m.x-player.x)*125;m.y+=Math.sign(m.y-player.y)*125;showToast(wildTypes[type].label+' resistiu e escapou!')}return true}
function openSoulmix(){nearHouse=soulmix;const modal=$('building-modal');modal.classList.remove('hidden');$('building-title').textContent='Soulmix';$('building-description').textContent='Combine duas criaturas capturadas. Confira as probabilidades e confirme para descobrir o resultado.';modal.dataset.tab='buy';renderSoulmix()}
function fusionTable(a,b){const pair=[a,b].sort().join('+');if(pair==='slime+slime')return [['Slime Gigante',50],['Slime Cristalino',30],['Slime Abissal',15],['Slime Ancestral',5]];if(pair==='raider+slime')return [['Guerreiro Mutante',50],['Raider Corrompido',30],['Golem de Gel',15],['Devorador de Almas',5]];if(pair.includes('wolf'))return [['Lobo Corrompido',50],['Slime Lupino',30],['Lobo Abissal',15],['Lobo Espectral',5]];return [['Híbrido Selvagem',50],['Quimera Menor',30],['Quimera Rara',15],['Quimera Lendária',5]]}
function renderSoulmix(){const box=$('building-items'),opts=capturedCreatures.map((c,i)=>'<option value="'+i+'">'+c.label+' · Nv. '+c.level+'</option>').join('');const valid=capturedCreatures.length>=2;const chosen=valid?fusionTable(capturedCreatures[0].type,capturedCreatures[1].type):[];box.innerHTML='<div class="shop-item"><div><b>Criaturas capturadas: '+capturedCreatures.length+'</b><small>Escolha duas criaturas. Ambas serão consumidas na combinação.</small></div></div><div class="shop-item"><div><b>Primeira criatura</b><select id="soulmix-one">'+opts+'</select></div></div><div class="shop-item"><div><b>Segunda criatura</b><select id="soulmix-two">'+opts+'</select></div></div>'+(valid?'<div class="shop-item"><div><b>Resultados possíveis</b><small>'+chosen.map(r=>r[0]+': '+r[1]+'%').join('<br>')+'</small></div></div>':'<p class="shop-empty">Capture pelo menos duas criaturas para usar o Soulmix.</p>')+(soulmixResult?'<div class="shop-item"><div><b>Última descoberta</b><small>'+soulmixResult+'</small></div></div>':'')+'<button data-soulmix-combine '+(valid?'':'disabled')+'>INICIAR SOULMIX</button>';$('building-footer').textContent='Coleção · '+capturedCreatures.length+' criaturas'}
function combineSoulmix(){const a=Number($('soulmix-one')?.value),b=Number($('soulmix-two')?.value);if(!capturedCreatures[a]||!capturedCreatures[b]||a===b){showToast('Escolha duas criaturas diferentes.');return}const rows=fusionTable(capturedCreatures[a].type,capturedCreatures[b].type);let roll=rand()*100,total=0,result=rows[0][0];for(const row of rows){total+=row[1];if(roll<total){result=row[0];break}}capturedCreatures.splice(Math.max(a,b),1);capturedCreatures.splice(Math.min(a,b),1);capturedCreatures.push({id:'fusion-'+Date.now(),type:'fusion',label:result,level:1});soulmixResult='Você descobriu: '+result+'!';showToast(soulmixResult);save();renderSoulmix()}
function interactLabSystems(){
 if(tryCapture())return true;const dSoul=Math.hypot(player.x-(soulmix.x+soulmix.w/2),player.y-(soulmix.y+soulmix.h+25));if(dSoul<145){openSoulmix();return true}const dLab=Math.hypot(player.x-(lab.x+lab.w/2),player.y-(lab.y+lab.h+25));
 const dCart=Math.hypot(player.x-cart.x,player.y-cart.y);
 if(player.carrying&&dLab<115){unloadAtLab();return true}
 const dVault=Math.hypot(player.x-(vault.x+vault.w/2),player.y-(vault.y+vault.h+25));if(dVault<145){openVaultPanel();return true}
 if(dCart<95){if(nearestCarcass()){loadBodyToCart();return true}if(cart.bodies.length){startCartDelivery();return true}}
 if(nearestCarcass()){carryBody();return true}
 if(dLab<145){openLabPanel();return true}
 return false;
}
function openVaultPanel(){const modal=$('building-modal');modal.classList.remove('hidden');$('building-title').textContent='Cofre da Vila';$('building-description').textContent='Materiais enviados automaticamente pelo Laboratório de Anatomia. Aqui você consulta tudo que foi armazenado.';modal.dataset.tab='buy';renderVaultPanel();}
function renderVaultPanel(){const box=$('building-items');$('building-footer').textContent='Armazenamento central da cidade · '+Object.values(vaultStock).reduce((a,b)=>a+b,0)+' materiais';box.innerHTML='<div class="shop-item"><div><b>Materiais armazenados</b><small>'+(Object.entries(vaultStock).filter(x=>x[1]>0).map(([k,v])=>k+': '+v).join(' · ')||'O cofre ainda está vazio.')+'</small></div></div><div class="shop-item"><div><b>Últimas movimentações</b><small>'+(labLog.slice(0,12).map(x=>x.time+' — '+x.message).join('<br>')||'Nenhuma movimentação registrada.')+'</small></div></div>';}
function openLabPanel(){
 nearHouse=lab;const modal=$('building-modal');modal.classList.remove('hidden');$('building-title').textContent='Laboratório de Anatomia';$('building-description').textContent='Pesquisador e anatomista recebem carcaças, fazem a dissecação e armazenam recursos para fabricação.';modal.dataset.tab='buy';renderLabPanel();
}
function renderLabPanel(){
 const box=$('building-items');$('building-footer').textContent='Corpos processados: '+labProcessed+' · Nível do laboratório: '+labUpgrade;
 box.innerHTML='<div class="shop-item"><div><b>Equipe e bancadas</b><small>Pesquisador e anatomista permanecem na bancada. Coletores em serviço: '+collectors.filter(c=>c.phase!=='idle').length+' · Corpos entregues: '+carcasses.filter(b=>b.atLab).length+' · Em dissecação: '+labWorkers.filter(w=>w.phase==='work').length+'</small></div></div><div class="shop-item"><div><b>Registro de atividades</b><small>'+(labLog.slice(0,10).map(x=>x.time+' — '+x.message).join('<br>')||'Aguardando a primeira entrega.')+'</small></div></div><div class="shop-item"><div><b>Destino dos materiais</b><small>Todos os materiais obtidos são enviados automaticamente para o Cofre da Vila.</small></div></div>'+
 '<div class="shop-item"><div><b>Melhorar laboratório</b><small>Ferramentas melhores, análise mais rápida e chance extra de materiais. Custo: '+(100*labUpgrade)+' ouro.</small></div><button data-lab-upgrade>Melhorar</button></div>'+
 '<div class="shop-item"><div><b>Receitas de fabricação</b><small>Adaga de presa (2 Presas + 2 Couros); Armadura de pele (5 Peles + 3 Couros); Tônico (2 Essências + 2 Géis).</small></div><button data-craft="dagger">Adaga</button></div>'+
 '<div class="shop-item"><div><b>Armadura de pele</b><small>5 Peles de lobo + 3 Couros grossos.</small></div><button data-craft="armor">Fabricar</button></div>'+
 '<div class="shop-item"><div><b>Tônico de essência</b><small>2 Essências + 2 Géis (receita de criaturas especiais).</small></div><button data-craft="tonic">Fabricar</button></div>';
}
function craftLab(kind){
 const recipes={dagger:{cost:{'Presa':2,'Couro':2},name:'Adaga de presa'},armor:{cost:{'Pele de lobo':5,'Couro grosso':3},name:'Armadura de pele'},tonic:{cost:{'Essência':2,'Gel':2},name:'Tônico de essência'}},r=recipes[kind];if(!r)return;
 for(const [n,q] of Object.entries(r.cost)){if((vaultStock[n]||0)<q){showToast('Materiais insuficientes para '+r.name+'.');return}}
 for(const [n,q] of Object.entries(r.cost))vaultStock[n]-=q;
 player.inventory.push({name:r.name,type:'crafted',sell:35});if(kind==='dagger')player.damage+=5;if(kind==='armor')player.maxHp+=25;showToast(r.name+' fabricada!');addLabLog('Fabricação: '+r.name+'. Materiais retirados do Cofre da Vila.');save();renderLabPanel();updateHud();
}
function drawPlayerCarry(now,x,y){
 if(!player.carrying)return;const b=carcasses.find(c=>c.id===player.carrying);if(!b)return;
 ctx.fillStyle=b.type==='wolf'?'#92969a':b.type==='boar'?'#936044':'#76513d';ctx.save();ctx.translate(x,y-54);ctx.rotate(Math.sin(now/160)*.06);ctx.fillRect(-17,-7,34,13);ctx.fillStyle='#d4c1a5';ctx.fillRect(11,-6,8,8);ctx.restore();
}

function statsFor(c){return ({'Guardião':{maxHp:140,maxMana:55,damage:18,speed:175},'Arcanista':{maxHp:90,maxMana:120,damage:27,speed:185},'Rastreador':{maxHp:105,maxMana:75,damage:22,speed:215},'Druida':{maxHp:120,maxMana:100,damage:20,speed:185}})[c]||{maxHp:100,maxMana:70,damage:20,speed:180}}
function makeMobs(){mobs=[];makeWildlife();for(let i=0;i<105;i++){let x,y,tries=0;do{x=100+rand()*(W-200);y=100+rand()*(H-200);tries++}while(tries<50&&(Math.hypot(x-1600,y-1230)<520||lakes.some(l=>((x-l.x)/l.rx)**2+((y-l.y)/l.ry)**2<1)));mobs.push({id:i,x,y,hp:34,maxHp:34,dir:rand()*6.28,alive:true,hit:0,nextHit:0})}}
function start(){const name=$('player-name').value.trim().slice(0,16)||'Aventureiro',cls=$('player-class').value,s=statsFor(cls);let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE)||localStorage.getItem('reinos-eter-solo-v1')||'null')}catch{}
 player={name,className:cls,x:1600,y:1170,direction:'down',carrying:null,hp:s.maxHp,maxHp:s.maxHp,mana:s.maxMana,maxMana:s.maxMana,damage:s.damage,speed:s.speed,xp:0,level:1,gold:0,potions:3,inventory:[]};if(saved&&saved.className===cls){player={...player,...saved,name};player.maxHp=s.maxHp;player.maxMana=s.maxMana;player.damage=s.damage;player.speed=s.speed;player.hp=Math.min(player.hp,player.maxHp);player.mana=Math.min(player.mana??player.maxMana,player.maxMana);player.potions=player.potions??3;player.inventory=player.inventory||[];player.carrying=player.carrying||null}
 capturedCreatures=Array.isArray(player.capturedCreatures)?player.capturedCreatures:[];$('login-panel').classList.add('hidden');$('game-panel').classList.remove('hidden');$('hero-name').textContent=player.name;makeMobs();resetDefenders();updateHud();running=true;last=performance.now();requestAnimationFrame(loop);showToast('Você chegou à Vila de Éter!')}
function save(){if(!player)return;try{player.capturedCreatures=capturedCreatures;localStorage.setItem(SAVE,JSON.stringify(player));showToast('Progresso salvo!')}catch{showToast('Não foi possível salvar neste aparelho.')}}
function showToast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
function updateHud(){renderCharacterMenu();$('hp-label').textContent=Math.ceil(player.hp)+' / '+player.maxHp;$('hp-fill').style.width=(player.hp/player.maxHp*100)+'%';$('mana-label').textContent=Math.floor(player.mana)+' / '+player.maxMana;$('mana-fill').style.width=(player.mana/player.maxMana*100)+'%';const need=player.level*30;$('xp-label').textContent=player.xp+' / '+need+' XP';$('xp-fill').style.width=(player.xp/need*100)+'%';$('gold-label').textContent=player.gold;$('level-label').textContent='Nível '+player.level;$('hero-class').textContent=player.className+' · Nível '+player.level;$('potion-count').textContent=player.potions}

function renderCharacterMenu(tab='status'){
 const panel=$('character-menu'); if(!panel||!player)return;
 const active=panel.dataset.tab||tab,content=$('menu-content');
 $('menu-title').textContent=active==='status'?'Status':active==='attributes'?'Atributos':'Habilidades';
 document.querySelectorAll('.menu-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===active));
 const need=player.level*30;
 if(active==='status')content.innerHTML='<div class="menu-row"><span>Personagem</span><b>'+player.name+'</b></div><div class="menu-row"><span>Classe</span><b>'+player.className+'</b></div><div class="menu-row"><span>Nível</span><b>'+player.level+'</b></div><div class="menu-row"><span>Experiência</span><b>'+player.xp+' / '+need+'</b></div><div class="menu-row"><span>Vida</span><b>'+Math.ceil(player.hp)+' / '+player.maxHp+'</b></div><div class="menu-row"><span>Mana</span><b>'+Math.floor(player.mana)+' / '+player.maxMana+'</b></div><div class="menu-row"><span>Ouro</span><b>'+player.gold+'</b></div><div class="menu-row"><span>Poções</span><b>'+player.potions+'</b></div>';
 else if(active==='attributes')content.innerHTML='<div class="menu-row"><span>Força</span><b>'+player.damage+'</b></div><div class="menu-row"><span>Vitalidade</span><b>'+player.maxHp+'</b></div><div class="menu-row"><span>Energia</span><b>'+player.maxMana+'</b></div><div class="menu-row"><span>Agilidade</span><b>'+Math.round(player.speed)+'</b></div><p class="menu-note">Os atributos aumentam conforme você evolui de nível.</p>';
 else content.innerHTML='<div class="skill-row"><b>⚔ Ataque básico</b><small>Dano: '+player.damage+' · Sem custo de mana</small></div><div class="skill-row"><b>✦ Explosão arcana</b><small>Dano em área: '+Math.round(player.damage*1.6)+' · Custo: 25 mana · Tecla 3</small></div><div class="skill-row"><b>♥ Poção de vida</b><small>Recupera 55 de vida · Tecla 2</small></div><div class="skill-row"><b>🛡 Defesa</b><small>Resistência atual: '+Math.round(player.maxHp/10)+' pontos</small></div>';
}
function openCharacterMenu(tab='status'){const p=$('character-menu');p.dataset.tab=tab;p.classList.remove('hidden');renderCharacterMenu(tab)}
function gainXp(n){player.xp+=n;while(player.xp>=player.level*30){player.xp-=player.level*30;player.level++;player.maxHp+=10;player.maxMana+=6;player.hp=player.maxHp;player.mana=player.maxMana;player.damage+=3;showToast('Nível '+player.level+' alcançado!')}updateHud()}
function attack(){if(!player||!running||player.carrying||performance.now()<attackUntil)return;attackUntil=performance.now()+360;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player.direction];for(const m of mobs){if(!m.alive)continue;const dx=m.x-player.x,dy=m.y-player.y,dist=Math.hypot(dx,dy);if(dist<78&&(dx*d[0]+dy*d[1])>-20){m.hp-=player.damage;m.hit=performance.now()+180;if(m.hp<=0){m.alive=false;player.gold+=3+Math.floor(rand()*6);gainXp(12);spawnWildCarcass({...m,type:'slime'});showToast('Monstro derrotado! +12 XP')}}}for(const m of wildlife){if(!m.alive)continue;const dx=m.x-player.x,dy=m.y-player.y,dist=Math.hypot(dx,dy);if(dist<190)m.aggro=true;if(m.aggro&&dist>30){m.x-=dx/(dist||1)*wildTypes[m.type].speed*.7*(1/60);m.y-=dy/(dist||1)*wildTypes[m.type].speed*.7*(1/60)}if(dist<78&&(dx*d[0]+dy*d[1])>-20){m.hp-=player.damage;m.hit=performance.now()+180;if(m.hp<=0){m.alive=false;player.gold+=wildTypes[m.type].gold;gainXp(wildTypes[m.type].xp);spawnWildCarcass(m);showToast(wildTypes[m.type].label+' derrotado!')}}}}
function potion(){if(!player||player.carrying||player.potions<=0){showToast('Você não tem poções!');return}if(player.hp>=player.maxHp){showToast('Sua vida já está cheia.');return}player.potions--;player.hp=Math.min(player.maxHp,player.hp+55);updateHud();showToast('Poção usada: +55 de vida');save()}
function magic(){if(!player||player.carrying||player.mana<25){showToast('Mana insuficiente!');return}player.mana-=25;let hit=0;for(const m of mobs){if(!m.alive)continue;if(Math.hypot(m.x-player.x,m.y-player.y)<145){m.hp-=player.damage*1.6;m.hit=performance.now()+220;hit++;if(m.hp<=0){m.alive=false;player.gold+=4;gainXp(15)}}}updateHud();showToast(hit?'Explosão arcana atingiu '+hit+' inimigo(s)!':'A magia não encontrou inimigos.');save()}
const shopCatalog={
 'Taverna':{desc:'Descanse, recupere suas forças e converse com os viajantes.',items:[['Refeição do viajante','Recupera 35 de vida',12,'food'],['Quarto na taverna','Recupera vida e mana',25,'rest']]},
 'Casa do Ferreiro':{desc:'Armas e equipamentos preparados pelo ferreiro da vila.',items:[['Espada de ferro','Aumenta o dano em +4',85,'sword'],['Escudo de madeira','Aumenta a resistência',60,'shield']]},
 'Mercado':{desc:'Suprimentos úteis para sua jornada.',items:[['Poção de vida','Recupera 55 de vida',20,'potion'],['Poção de mana','Recupera 40 de mana',22,'mana'],['Tocha','Item para explorar lugares escuros',10,'torch']]},
 'Botica':{desc:'Poções e preparados alquímicos.',items:[['Poção de vida','Recupera 55 de vida',18,'potion'],['Poção de mana','Recupera 40 de mana',20,'mana'],['Antídoto','Remove efeitos negativos',15,'antidote']]},
 'Alfaiataria':{desc:'Roupas resistentes para aventureiros.',items:[['Manto simples','Roupa leve de viagem',45,'robe'],['Capuz de tecido','Proteção básica',35,'hood']]},
 'Armazém':{desc:'Materiais e itens diversos.',items:[['Madeira','Material de construção',8,'wood'],['Pedra','Material de construção',8,'stone']]},
 'Salão da Vila':{desc:'O centro de avisos e serviços da vila.',items:[['Quadro de missões','Em breve: missões da vila',0,'notice']]}
};
function openBuilding(h){if(!h)return;if(h===lab){openLabPanel();return}nearHouse=h;const modal=$('building-modal');modal.classList.remove('hidden');$('building-title').textContent=h.name;$('building-description').textContent=shopCatalog[h.name]?.desc||'Entre e conheça este lugar.';modal.dataset.tab='buy';renderBuildingItems('buy');}
function renderBuildingItems(tab){const h=nearHouse;if(!h)return;const box=$('building-items'),catalog=shopCatalog[h.name]?.items||[];$('building-footer').textContent='Ouro: '+player.gold;document.querySelectorAll('[data-shop-tab]').forEach(b=>b.classList.toggle('active',b.dataset.shopTab===tab));if(tab==='buy'){box.innerHTML=catalog.map((it,i)=>'<article class="shop-item"><div><b>'+it[0]+'</b><small>'+it[1]+'</small></div><button data-buy="'+i+'">'+(it[2]?'Comprar · '+it[2]+' ouro':'Em breve')+'</button></article>').join('')}else{const goods=(player.inventory||[]);box.innerHTML=goods.length?goods.map((it,i)=>'<article class="shop-item"><div><b>'+it.name+'</b><small>Valor de venda: '+it.sell+' ouro</small></div><button data-sell="'+i+'">Vender</button></article>').join(''):'<p class="shop-empty">Você ainda não tem itens para vender.</p>'}}
function buyItem(i){const it=shopCatalog[nearHouse.name].items[i];if(!it||!it[2]){showToast('Este serviço estará disponível em breve.');return}if(player.gold<it[2]){showToast('Ouro insuficiente!');return}player.gold-=it[2];if(it[3]==='potion')player.potions++;else if(it[3]==='mana')player.inventory.push({name:it[0],sell:Math.floor(it[2]*.5),type:it[3]});else if(it[3]==='food'){player.hp=Math.min(player.maxHp,player.hp+35)}else if(it[3]==='rest'){player.hp=player.maxHp;player.mana=player.maxMana}else player.inventory.push({name:it[0],sell:Math.floor(it[2]*.5),type:it[3]});updateHud();renderBuildingItems('buy');save();showToast('Compra realizada!')}
function sellItem(i){const it=player.inventory.splice(i,1)[0];if(!it)return;player.gold+=it.sell||1;updateHud();renderBuildingItems('sell');save();showToast(it.name+' vendido!')}
function updateBuildingPrompt(){let found=null,best=105;for(const h of houses){const d=Math.hypot(player.x-(h.x+h.w/2),player.y-(h.y+h.h+28));if(d<best){best=d;found=h}}nearHouse=found;if(found){$('interact-button').classList.remove('hidden');$('interact-button').textContent='ENTRAR · '+found.name}else $('interact-button').classList.add('hidden')}
function interact(){if(interactLabSystems())return;if($('building-modal')&&!$('building-modal').classList.contains('hidden'))return;if(nearHouse){if(nearHouse===lab)openLabPanel();else if(nearHouse===vault)openVaultPanel();else if(nearHouse===soulmix)openSoulmix();else openBuilding(nearHouse);return}talk()}
function talk(){let nearest=null,dist=95;for(const g of guards){const d=Math.hypot(g.x-player.x,g.y-player.y);if(d<dist){dist=d;nearest=g}}if(nearest)showToast(nearest.name+': '+nearest.talk);else showToast('Aproxime-se de um guarda para conversar.')}
function blocked(x,y){if(fenceBlocked(x,y))return true;for(const h of houses){if(x>h.x-22&&x<h.x+h.w+22&&y>h.y-18&&y<h.y+h.h+20)return true}for(const l of lakes){if(((x-l.x)/(l.rx*.92))**2+((y-l.y)/(l.ry*.92))**2<1)return true}return false}
function movePlayer(dx,dy,dt){const len=Math.hypot(dx,dy)||1,nx=player.x+dx/len*player.speed*dt,ny=player.y+dy/len*player.speed*dt;if(!blocked(nx,player.y))player.x=Math.max(24,Math.min(W-24,nx));if(!blocked(player.x,ny))player.y=Math.max(24,Math.min(H-24,ny))}
function loop(now){if(!running)return;const dt=Math.min((now-last)/1000,.04);last=now;if(! $('building-modal').classList.contains('hidden')){draw(now);drawMini();requestAnimationFrame(loop);return}if(deathAt){camera.x=Math.max(0,Math.min(W-VIEW.w,player.x-VIEW.w/2));camera.y=Math.max(0,Math.min(H-VIEW.h,player.y-VIEW.h/2));draw(now);drawMini();requestAnimationFrame(loop);return}let dx=joyX,dy=joyY;if(keys.has('a')||keys.has('ArrowLeft'))dx--;if(keys.has('d')||keys.has('ArrowRight'))dx++;if(keys.has('w')||keys.has('ArrowUp'))dy--;if(keys.has('s')||keys.has('ArrowDown'))dy++;if(Math.abs(dx)>0.12||Math.abs(dy)>0.12){if(Math.abs(dx)>Math.abs(dy))player.direction=dx<0?'left':'right';else player.direction=dy<0?'up':'down'}movePlayer(dx,dy,dt);if(player.carrying)player.speed= Math.max(65,statsFor(player.className).speed*.58);else player.speed=statsFor(player.className).speed;movingNow=dx!==0||dy!==0;updateBuildingPrompt();player.mana=Math.min(player.maxMana,player.mana+dt*2.2);
 updateRaidBattle(now,dt);updateCollectors(now,dt);processLabBodies(now,dt);updateWildlife(now,dt);if(player.carrying){const b=carcasses.find(c=>c.id===player.carrying);if(b){b.x=player.x;b.y=player.y-35}}for(const m of mobs){if(!m.alive)continue;const dist=Math.hypot(player.x-m.x,player.y-m.y);if(dist<250){const d=dist||1;m.x+=(player.x-m.x)/d*58*dt;m.y+=(player.y-m.y)/d*58*dt;if(dist<29&&now>m.nextHit){m.nextHit=now+1000;player.hp=Math.max(0,player.hp-6);hurtUntil=now+320;if(player.hp<=0&&!deathAt){deathAt=now;keys.clear();showToast(player.name+' morreu! Retornará à vila em alguns segundos.');updateHud()}updateHud()}}else if(rand()<.025){m.dir=rand()*Math.PI*2;m.x+=Math.cos(m.dir)*24*dt;m.y+=Math.sin(m.dir)*24*dt}}
 camera.x=Math.max(0,Math.min(W-VIEW.w,player.x-VIEW.w/2));camera.y=Math.max(0,Math.min(H-VIEW.h,player.y-VIEW.h/2));draw(now);drawMini();requestAnimationFrame(loop)}
function drawPath(){ctx.strokeStyle='#755b3c';ctx.lineWidth=54;ctx.beginPath();for(let x=0;x<=W;x+=70){const y=H*.52+Math.sin(x/300)*105;if(!x)ctx.moveTo(x-camera.x,y-camera.y);else ctx.lineTo(x-camera.x,y-camera.y)}ctx.stroke();ctx.strokeStyle='#b39465';ctx.lineWidth=3;ctx.stroke()}
function drawLake(l){const x=l.x-camera.x,y=l.y-camera.y;ctx.fillStyle='#314c35';ctx.beginPath();ctx.ellipse(x,y,l.rx+13,l.ry+13,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#397e9a';ctx.beginPath();ctx.ellipse(x,y,l.rx,l.ry,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#75b5c0';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#a5d3d2';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x-30,y-15,l.rx*.48,l.ry*.35,-.2,0,Math.PI*2);ctx.stroke()}
function drawHouse(h){const x=h.x-camera.x,y=h.y-camera.y;
 const sprite=buildingSprites[h.name];
 if(sprite&&sprite.complete&&sprite.naturalWidth>0){const dw=Math.round(h.w*.88),dh=Math.round(h.h*.90);ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,x+(h.w-dw)/2,y+h.h-dh+12,dw,dh);ctx.fillStyle='#f4e1ae';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(h.name,x+h.w/2,y-15);return;}ctx.fillStyle='#30271e';ctx.fillRect(x-7,y+h.h-3,h.w+14,17);ctx.fillStyle='#d5c09a';ctx.fillRect(x,y+25,h.w,h.h-25);ctx.fillStyle=h.color;ctx.beginPath();ctx.moveTo(x-12,y+29);ctx.lineTo(x+h.w/2,y-35);ctx.lineTo(x+h.w+12,y+29);ctx.closePath();ctx.fill();if(h.shop){const awnY=y+31;ctx.fillStyle=h.sign;ctx.fillRect(x+7,awnY,h.w-14,17);const stripeW=(h.w-14)/6;for(let i=0;i<6;i++){ctx.fillStyle=i%2?'#f0d8a6':'#f7eee0';ctx.fillRect(x+7+i*stripeW,awnY,stripeW-1,17)}ctx.fillStyle=h.sign;ctx.fillRect(x+12,y+53,h.w-24,22);ctx.strokeStyle='#e6cf9d';ctx.lineWidth=2;ctx.strokeRect(x+12,y+53,h.w-24,22);ctx.fillStyle='#fff1cf';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(h.shop.toUpperCase(),x+h.w/2,y+68);ctx.fillStyle='#49372b';ctx.fillRect(x+h.w*.40,y+h.h-42,h.w*.20,42);ctx.fillStyle='#8fc1c4';ctx.fillRect(x+17,y+82,20,21);ctx.fillRect(x+h.w-37,y+82,20,21);ctx.fillStyle='#6c5138';ctx.fillRect(x+4,y+24,h.w-8,7)}else{ctx.fillStyle='#50372c';ctx.fillRect(x+h.w*.42,y+h.h-42,h.w*.18,42);ctx.fillStyle='#8fc1c4';ctx.fillRect(x+18,y+48,25,23);ctx.fillRect(x+h.w-43,y+48,25,23)}ctx.fillStyle='#f4e1ae';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(h.name,x+h.w/2,y-43)}

let selectedGuardIndex=0;
function openSoldierPanel(index=selectedGuardIndex){selectedGuardIndex=Math.max(0,Math.min(gateGuards.length-1,index));$('soldier-panel').classList.remove('hidden');renderSoldierPanel()}
function renderSoldierPanel(){
 const g=gateGuards[selectedGuardIndex],hp=Math.max(0,g.hp),skills=(g.skills||[]);
 const orderNames={patrol:'Patrulhar a vila',defend:'Defender posição',follow:'Seguir aventureiro',hold:'Manter posição'};
 $('soldier-content').innerHTML='<div class="soldier-card selected"><b>'+g.name+'</b><small>Nível '+g.level+' · XP '+(g.totalXp||g.xp||0)+' · Vida '+hp+'/'+g.maxHp+' · Dano '+g.damage+'<br>Estado: '+(hp<=0?'Fora de combate':g.respawnAt?'Aguardando retorno':g.order==='patrol'?'Em patrulha':g.order==='defend'?'Defendendo':'Sob ordens')+'<br>Habilidades: '+skills.length+'/5</small></div><div class="soldier-card"><b>Habilidades adquiridas</b><small>'+(skills.map((s,i)=>(i+1)+'. '+s.name+' — '+s.desc).join('<br>')||'Ainda não aprendeu habilidades. Lute ao lado da guarda para evoluir.')+'</small></div><div class="soldier-card"><b>Dar ordem</b><div class="orders"><button data-order="patrol">Patrulhar</button><button data-order="defend">Defender posição</button><button data-order="follow">Seguir aventureiro</button><button data-order="hold">Manter posição</button></div><small>Ordem atual: '+orderNames[g.order||'patrol']+'</small></div><div class="soldier-card"><b>Selecionar soldado</b><div class="orders">'+gateGuards.map((x,i)=>'<button data-guard="'+i+'" '+(i===selectedGuardIndex?'disabled':'')+'>'+x.name.replace('Guarda ','')+'</button>').join('')+'</div></div>';
}
function setGuardOrder(order){const g=gateGuards[selectedGuardIndex];g.order=order;if(order==='patrol'){g.patrolIndex=selectedGuardIndex;g.routeWait=0}else if(order==='defend'){g.baseX=g.x;g.baseY=g.y}saveDefenders();renderSoldierPanel();showToast(g.name+': ordem recebida.')}
function drawGuard(g){const x=g.x-camera.x,y=g.y-camera.y;ctx.fillStyle='#283b30';ctx.fillRect(x-10,y+10,20,5);ctx.fillStyle='#c2a05a';ctx.fillRect(x-9,y-13,18,24);ctx.fillStyle='#d6b18b';ctx.fillRect(x-7,y-22,14,11);ctx.fillStyle='#526b7a';ctx.fillRect(x-9,y-25,18,6);ctx.fillStyle='#e9e0c8';ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillText(g.name,x,y-31);ctx.fillStyle='#f2d37b';ctx.font='15px system-ui';ctx.fillText('!',x+15,y-23)}
function draw(now){ctx.fillStyle='#477d48';ctx.fillRect(0,0,VIEW.w,VIEW.h);for(let y=0;y<VIEW.h;y+=32)for(let x=0;x<VIEW.w;x+=32){const wx=Math.floor((x+camera.x)/32),wy=Math.floor((y+camera.y)/32);if((wx*17+wy*31)%7===0){ctx.fillStyle='#52864d';ctx.fillRect(x+7,y+9,3,3)}}drawPath();for(const l of lakes)drawLake(l);
 // Ponte de madeira sobre o riacho do sul
 const bx=1600-camera.x,by=1840-camera.y;ctx.fillStyle='#55402c';ctx.fillRect(bx-95,by-18,190,36);ctx.fillStyle='#a47b4d';for(let i=0;i<9;i++)ctx.fillRect(bx-88+i*22,by-16,17,32);ctx.strokeStyle='#d0ad73';ctx.lineWidth=4;ctx.strokeRect(bx-95,by-18,190,36);
 for(const r of rocks){const x=r.x-camera.x,y=r.y-camera.y;if(x<-20||y<-20||x>VIEW.w+20||y>VIEW.h+20)continue;ctx.fillStyle='#777d78';ctx.fillRect(x-r.s,y-r.s/2,r.s*2,r.s);ctx.fillStyle='#a2aaa1';ctx.fillRect(x-r.s/2,y-r.s/2,5,3)}
 for(const t of trees){const x=t.x-camera.x,y=t.y-camera.y;if(x<-45||y<-50||x>VIEW.w+45||y>VIEW.h+50)continue;if(houses.some(h=>x+camera.x>h.x-35&&x+camera.x<h.x+h.w+35&&y+camera.y>h.y-45&&y+camera.y<h.y+h.h+35))continue;ctx.fillStyle='#493a2b';ctx.fillRect(x-5,y+4,10,19);ctx.fillStyle='#245535';ctx.fillRect(x-t.s,y-t.s/2,t.s*2,t.s*1.5);ctx.fillStyle='#347344';ctx.fillRect(x-t.s+5,y-t.s/2+4,t.s*2-10,t.s)}
 drawMonsterCamp();drawFence();for(const h of houses)drawHouse(h);for(const g of guards)drawGuard(g);for(const g of gateGuards){drawGuard(g);const gx=g.x-camera.x,gy=g.y-camera.y;if(g.hp>0){ctx.fillStyle='#182019';ctx.fillRect(gx-17,gy-39,34,4);ctx.fillStyle='#61bd69';ctx.fillRect(gx-17,gy-39,34*g.hp/g.maxHp,4);ctx.fillStyle='#f4e3b6';ctx.font='9px system-ui';ctx.textAlign='center';ctx.fillText('Nv.'+g.level+' · '+g.xp+' XP · '+(g.skills||[]).length+'/5',gx,gy-48)}else{ctx.fillStyle='#ffb4a5';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText('Retornando...',gx,gy-30)}}drawRaiders(now);drawWildlife();for(const b of carcasses)if(!b.loaded&&!b.carried&&!b.inside)drawCarcass(b);drawCart();drawCollectors(now);drawLabWorkers(now);
 for(const m of mobs){if(!m.alive)continue;const x=m.x-camera.x,y=m.y-camera.y;if(x<-40||y<-40||x>VIEW.w+40||y>VIEW.h+40)continue;ctx.fillStyle='#183326';ctx.fillRect(x-13,y+8,26,5);ctx.fillStyle=now<m.hit?'#e5f4a3':'#70c96b';ctx.beginPath();ctx.ellipse(x,y,14,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#244c31';ctx.fillRect(x-7,y-3,3,3);ctx.fillRect(x+4,y-3,3,3);ctx.fillStyle='#263b2b';ctx.fillRect(x-12,y-21,24,4);ctx.fillStyle='#d45c52';ctx.fillRect(x-12,y-21,24*Math.max(0,m.hp/m.maxHp),4)}
 const x=player.x-camera.x,y=player.y-camera.y;
 const moving=movingNow;
 if(deathAt){const elapsed=now-deathAt,fall=Math.min(1,elapsed/620),settle=Math.max(0,1-(elapsed-620)/2200),angle=(Math.PI/2)*fall,fade=Math.max(.25,1-elapsed/3200);ctx.save();ctx.globalAlpha=.35;ctx.fillStyle='#142016';ctx.beginPath();ctx.ellipse(x,y+28,25+fall*18,8,0,0,Math.PI*2);ctx.fill();ctx.restore();ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y+34+fall*5);ctx.rotate(angle*(player.direction==='left'?-1:1));ctx.scale(1-.12*fall,1-.18*fall);const deadSprite=blueSprites.dano||blueSprites.parado;if(deadSprite&&deadSprite.complete&&deadSprite.naturalWidth>=512&&deadSprite.naturalHeight>=128){ctx.imageSmoothingEnabled=false;ctx.drawImage(deadSprite,0,0,128,128,-60,-120,120,120)}else{ctx.fillStyle='#168de0';ctx.fillRect(-12,-85,24,65);ctx.fillStyle='#e7bd8b';ctx.fillRect(-7,-105,14,20)}ctx.restore();if(elapsed>360){const dust=Math.min(1,(elapsed-360)/300);ctx.save();ctx.globalAlpha=(1-dust)*.7;ctx.fillStyle='#d8c69a';for(let i=0;i<5;i++){const a=i*Math.PI*2/5+elapsed*.001;ctx.beginPath();ctx.arc(x+Math.cos(a)*(24+dust*25),y+22+Math.sin(a)*(7+dust*8),5+dust*3,0,Math.PI*2);ctx.fill()}ctx.restore()}ctx.fillStyle='rgba(5,10,9,.68)';ctx.fillRect(0,0,VIEW.w,VIEW.h);const panelW=430,panelH=190,px=(VIEW.w-panelW)/2,py=(VIEW.h-panelH)/2;ctx.fillStyle='rgba(20,32,26,.96)';ctx.strokeStyle='#bd6255';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(px,py,panelW,panelH,14);ctx.fill();ctx.stroke();ctx.textAlign='center';ctx.fillStyle='#ff7770';ctx.font='bold 36px system-ui';ctx.fillText('VOCÊ MORREU',VIEW.w/2,py+48);ctx.fillStyle='#fff0d0';ctx.font='bold 17px system-ui';ctx.fillText(player.name+' foi derrotado',VIEW.w/2,py+80);ctx.font='15px system-ui';ctx.fillText('Você foi derrotado por um monstro.',VIEW.w/2,py+108);const bx=px+115,by=py+128,bw=200,bh=46;ctx.fillStyle='#bd9145';ctx.beginPath();ctx.roundRect(bx,by,bw,bh,9);ctx.fill();ctx.fillStyle='#17150e';ctx.font='bold 19px system-ui';ctx.fillText('CONTINUAR',VIEW.w/2,by+30);return}
 const spriteName=now<hurtUntil?'dano':now<attackUntil?'ataque':moving?({down:'andar_baixo',up:'andar_cima',left:'andar_esquerda',right:'andar_direita'}[player.direction]||'parado'):'parado';
 const sprite=blueSprites[spriteName];
 if(sprite&&sprite.complete&&sprite.naturalWidth>=512&&sprite.naturalHeight>=128){
   const frame=spriteName==='parado'?Math.floor(now/280)%4:Math.min(3,Math.floor((now%320)/80));
   ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,frame*128,0,128,128,x-34,y-46,68,68);
 }else{
   ctx.fillStyle='#17231a';ctx.fillRect(x-11,y+10,22,5);
   ctx.fillStyle=player.className==='Guardião'?'#b58b48':player.className==='Druida'?'#4b9b69':player.className==='Rastreador'?'#c49b45':'#168de0';ctx.fillRect(x-9,y-13,18,25);
   ctx.fillStyle='#e7bd8b';ctx.fillRect(x-7,y-22,14,12);ctx.fillStyle='#33251f';ctx.fillRect(x-8,y-24,16,5);
 }
 drawPlayerCarry(now,x,y);ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(player.name,x,y-58);
 if(now<attackUntil){ctx.strokeStyle='#fff0a0';ctx.lineWidth=5;ctx.beginPath();const a={up:-Math.PI/2,down:Math.PI/2,left:Math.PI,right:0}[player.direction];ctx.arc(x,y,30,a-.8,a+.8);ctx.stroke()}ctx.fillStyle='#15241bcc';ctx.fillRect(12,12,178,38);ctx.fillStyle='#f1e6c5';ctx.font='14px system-ui';ctx.textAlign='left';ctx.fillText('REINOS DE ÉTER',22,29);ctx.font='11px system-ui';ctx.fillText('Vila de Éter e arredores',22,44)}
function drawMini(){mctx.fillStyle='#244b34';mctx.fillRect(0,0,mini.width,mini.height);mctx.fillStyle='#806544';mctx.fillRect(0,mini.height*.52-2,mini.width,4);for(const l of lakes){mctx.fillStyle='#4389a4';mctx.beginPath();mctx.ellipse(l.x/W*mini.width,l.y/H*mini.height,l.rx/W*mini.width,l.ry/H*mini.height,0,0,Math.PI*2);mctx.fill()}mctx.strokeStyle='#c49a64';mctx.lineWidth=2;mctx.strokeRect(villageFence.x/W*mini.width,villageFence.y/H*mini.height,villageFence.w/W*mini.width,villageFence.h/H*mini.height);mctx.fillStyle='#d6b47a';for(const h of houses)mctx.fillRect(h.x/W*mini.width-3,h.y/H*mini.height-3,6,6);mctx.fillStyle='#fff';mctx.fillRect(player.x/W*mini.width-3,player.y/H*mini.height-3,6,6);mctx.strokeStyle='#fff';mctx.strokeRect(camera.x/W*mini.width,camera.y/H*mini.height,VIEW.w/W*mini.width,VIEW.h/H*mini.height)}
function continueAfterDeath(){if(!deathAt||!player)return;player.carrying=null;deathAt=0;player.hp=player.maxHp;player.mana=player.maxMana;player.x=1600;player.y=1170;camera.x=player.x-VIEW.w/2;camera.y=player.y-VIEW.h/2;keys.clear();updateHud();showToast('Você renasceu na Vila de Éter.');save()}
canvas.addEventListener('pointerdown',e=>{if(!deathAt)return;const r=canvas.getBoundingClientRect(),sx=canvas.width/r.width,sy=canvas.height/r.height,px=(VIEW.w-430)/2,py=(VIEW.h-190)/2,bx=px+115,by=py+128;if((e.clientX-r.left)*sx>=bx&&(e.clientX-r.left)*sx<=bx+200&&(e.clientY-r.top)*sy>=by&&(e.clientY-r.top)*sy<=by+46)continueAfterDeath()});
const joystick=$('joystick'),stick=$('joystick-stick');
function resetJoystick(){joyX=0;joyY=0;joyPointer=null;stick.style.transform='translate(-50%,-50%)'}
function moveJoystick(e){const r=joystick.querySelector('.joystick-ring').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,max=r.width*.34;let dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max}joyX=dx/max;joyY=dy/max;stick.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))'}
joystick.addEventListener('pointerdown',e=>{if(deathAt)return;e.preventDefault();joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoystick(e)});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer){e.preventDefault();moveJoystick(e)}});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>joystick.addEventListener(t,resetJoystick));
$('join-button').addEventListener('click',start);$('game').addEventListener('click',e=>{if($('soldier-panel').classList.contains('hidden')){const r=$('game').getBoundingClientRect(),x=(e.clientX-r.left)*$('game').width/r.width+camera.x,y=(e.clientY-r.top)*$('game').height/r.height+camera.y;let best=58,idx=-1;gateGuards.forEach((g,i)=>{const d=Math.hypot(g.x-x,g.y-y);if(d<best){best=d;idx=i}});if(idx>=0)openSoldierPanel(idx)}});
$('interact-button').addEventListener('click',()=>{if(nearHouse===lab)openLabPanel();else if(nearHouse===vault)openVaultPanel();else if(nearHouse===soulmix)openSoulmix();else if(nearHouse)openBuilding(nearHouse)});
$('building-close').addEventListener('click',()=>$('building-modal').classList.add('hidden'));
document.querySelectorAll('[data-shop-tab]').forEach(b=>b.addEventListener('click',()=>{ $('building-modal').dataset.tab=b.dataset.shopTab;renderBuildingItems(b.dataset.shopTab)}));
$('building-items').addEventListener('click',e=>{const buy=e.target.closest('[data-buy]'),sell=e.target.closest('[data-sell]');if(buy)buyItem(Number(buy.dataset.buy));if(sell)sellItem(Number(sell.dataset.sell));if(e.target.closest('[data-soulmix-combine]'))combineSoulmix();if(e.target.closest('[data-lab-upgrade]')){const cost=100*labUpgrade;if(player.gold>=cost){player.gold-=cost;labUpgrade++;showToast('Laboratório melhorado para nível '+labUpgrade);renderLabPanel();updateHud();save()}else showToast('Ouro insuficiente!')}const craft=e.target.closest('[data-craft]');if(craft)craftLab(craft.dataset.craft)});
$('open-soldiers').addEventListener('click',()=>openSoldierPanel());$('soldier-close').addEventListener('click',()=>$('soldier-panel').classList.add('hidden'));$('soldier-content').addEventListener('click',e=>{const g=e.target.closest('[data-guard]'),o=e.target.closest('[data-order]');if(g)openSoldierPanel(Number(g.dataset.guard));if(o)setGuardOrder(o.dataset.order)});$('open-menu').addEventListener('click',()=>openCharacterMenu('status'));$('close-menu').addEventListener('click',()=>$('character-menu').classList.add('hidden'));document.querySelectorAll('.menu-tabs button').forEach(b=>b.addEventListener('click',()=>{$('character-menu').dataset.tab=b.dataset.tab;renderCharacterMenu(b.dataset.tab)}));$('save-button').addEventListener('click',save);$('mobile-attack').addEventListener('pointerdown',e=>{e.preventDefault();attack()});$('mobile-potion').addEventListener('pointerdown',e=>{e.preventDefault();potion()});$('hotbar-attack').addEventListener('click',attack);$('hotbar-potion').addEventListener('click',potion);$('hotbar-magic').addEventListener('click',magic);$('hotbar-capture').addEventListener('click',captureWeapon);
window.addEventListener('keydown',e=>{if(deathAt&&e.key==='Enter'){continueAfterDeath();return}if(deathAt)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','1','2','3','e','E'].includes(e.key))e.preventDefault();if(e.key===' ')attack();if(e.key==='1')attack();if(e.key==='2')potion();if(e.key==='3')magic();if(e.key==='4')captureWeapon();if(e.key==='e'||e.key==='E')interact();keys.add(e.key===' '?' ':e.key)});window.addEventListener('keyup',e=>keys.delete(e.key===' '?' ':e.key));document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);b.setPointerCapture?.(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>keys.delete(k)))});window.addEventListener('beforeunload',()=>{if(player)try{localStorage.setItem(SAVE,JSON.stringify(player))}catch{}});
})();