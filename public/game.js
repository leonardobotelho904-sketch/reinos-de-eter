(()=>{
'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),mini=$('minimap'),mctx=mini.getContext('2d');
const blueSprites={};
for(const file of ['parado','andar_baixo','andar_cima','andar_esquerda','andar_direita','ataque','dano']){
 const img=new Image();
 img.src='/assets/characters/'+file+'.png';
 blueSprites[file]=img;
}
const W=3200,H=2400,VIEW={w:canvas.width,h:canvas.height},SAVE='reinos-eter-solo-v2';
let player=null,mobs=[],keys=new Set(),camera={x:0,y:0},last=0,attackUntil=0,hurtUntil=0,toastTimer=0,running=false,movingNow=false;let deathAt=0,joyX=0,joyY=0,joyPointer=null,nearHouse=null,inventory=[];
let seed=8421;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const trees=Array.from({length:300},()=>({x:35+rand()*(W-70),y:35+rand()*(H-70),s:13+rand()*15}));
const rocks=Array.from({length:100},()=>({x:35+rand()*(W-70),y:35+rand()*(H-70),s:5+rand()*9}));
const houses=[
{x:1450,y:1030,w:150,h:110,name:'Taverna',color:'#9c6743',shop:'TAVERNA',sign:'#6f392b'},
{x:1660,y:1010,w:145,h:125,name:'Casa do Ferreiro',color:'#7e5542',shop:'FERREIRO',sign:'#514b43'},
{x:1430,y:1250,w:135,h:105,name:'Casa',color:'#936847'},
{x:1690,y:1260,w:155,h:110,name:'Mercado',color:'#a17a4c',shop:'MERCADO',sign:'#547744'},
{x:1535,y:1445,w:170,h:105,name:'Salão da Vila',color:'#76513f'},
{x:1240,y:1320,w:145,h:112,name:'Botica',color:'#8b6848',shop:'BOTICA',sign:'#4b8060'},
{x:1935,y:1335,w:155,h:115,name:'Armazém',color:'#987044',shop:'ARMazém',sign:'#80613c'},
{x:1790,y:1515,w:150,h:108,name:'Alfaiataria',color:'#956a68',shop:'ROUPAS',sign:'#80505a'}
];


const villageFence={x:1120,y:820,w:1100,h:950,gateWidth:190};
const gateGuards=[
 {x:1620,y:865,name:'Guarda Norte 1',dir:'down',talk:'O portão norte está protegido.'},
 {x:1720,y:865,name:'Guarda Norte 2',dir:'down',talk:'Fique atento aos Raiders que vêm da floresta.'},
 {x:1620,y:1725,name:'Guarda Sul 1',dir:'up',talk:'Estamos vigiando a estrada sul.'},
 {x:1720,y:1725,name:'Guarda Sul 2',dir:'up',talk:'Nenhum invasor passará por aqui.'},
 {x:1165,y:1250,name:'Guarda Oeste 1',dir:'right',talk:'O portão oeste está sob vigilância.'},
 {x:1165,y:1340,name:'Guarda Oeste 2',dir:'right',talk:'Avise se avistar Raiders.'},
 {x:2175,y:1250,name:'Guarda Leste 1',dir:'left',talk:'Estamos protegendo a entrada leste.'},
 {x:2175,y:1340,name:'Guarda Leste 2',dir:'left',talk:'A vila está segura enquanto estivermos aqui.'}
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


const lakes=[{x:540,y:600,rx:180,ry:120},{x:2580,y:1660,rx:230,ry:145},{x:850,y:1960,rx:150,ry:95}];
const guards=[{x:1390,y:1190,name:'Guarda Arven',dir:'right',talk:'A estrada ao norte leva às florestas. Tome cuidado com os slimes!'},{x:1850,y:1190,name:'Guarda Lysa',dir:'left',talk:'A vila é um lugar seguro. Use poções quando sua vida estiver baixa.'},{x:1600,y:940,name:'Sentinela',dir:'down',talk:'Bem-vindo a Vila de Éter, aventureiro!'}];

let raiders=[],raidSpawnAt=0;
function resetDefenders(){
 for(const g of gateGuards){g.level=1;g.xp=0;g.maxHp=100;g.hp=100;g.damage=9;g.attackAt=0;g.respawnAt=0;g.baseX=g.x;g.baseY=g.y}
 raiders=[];raidSpawnAt=0;
}
function spawnRaiders(now){
 const gates=[
 {x:1620,y:760,tx:1620,ty:865},{x:1720,y:760,tx:1720,ty:865},
 {x:1620,y:1830,tx:1620,ty:1725},{x:1720,y:1830,tx:1720,ty:1725},
 {x:1040,y:1250,tx:1165,ty:1250},{x:1040,y:1340,tx:1165,ty:1340},
 {x:2300,y:1250,tx:2175,ty:1250},{x:2300,y:1340,tx:2175,ty:1340}
 ];
 gates.forEach((p,i)=>raiders.push({id:now+i,x:p.x+(rand()-.5)*36,y:p.y+(rand()-.5)*36,hp:65,maxHp:65,damage:6,level:1,speed:38,attackAt:0,alive:true,targetX:p.tx,targetY:p.ty,gate:i}));
 showToast('Raiders estão atacando os portões!');
}
function guardLevelUp(g){
 while(g.xp>=g.level*25){g.xp-=g.level*25;g.level++;g.maxHp+=18;g.hp=g.maxHp;g.damage+=3;showToast(g.name+' alcançou o nível '+g.level+'!')}
}
function updateRaidBattle(now,dt){
 if(now>=raidSpawnAt){spawnRaiders(now);raidSpawnAt=now+30000}
 for(const g of gateGuards){
  if(g.respawnAt&&now>=g.respawnAt){g.hp=g.maxHp;g.respawnAt=0;g.x=g.baseX;g.y=g.baseY;showToast(g.name+' voltou à defesa!')}
  if(g.hp<=0)continue;
  let target=null,best=185;
  for(const r of raiders){if(!r.alive)continue;const d=Math.hypot(r.x-g.x,r.y-g.y);if(d<best){best=d;target=r}}
  if(target){
   if(best>34){const d=best||1,step=Math.min(best-30,65*dt);g.x+=(target.x-g.x)/d*step;g.y+=(target.y-g.y)/d*step}
   else if(now>=g.attackAt){g.attackAt=now+850;target.hp-=g.damage;target.hit=now+180;if(target.hp<=0&&target.alive){target.alive=false;g.xp+=12;g.gold=(g.gold||0)+2;guardLevelUp(g)}}
  }else{const d=Math.hypot(g.baseX-g.x,g.baseY-g.y);if(d>2){g.x+=(g.baseX-g.x)/d*Math.min(d,45*dt);g.y+=(g.baseY-g.y)/d*Math.min(d,45*dt)}}
 }
 for(const r of raiders){
  if(!r.alive)continue;
  let target=null,best=170;
  for(const g of gateGuards){if(g.hp<=0)continue;const d=Math.hypot(g.x-r.x,g.y-r.y);if(d<best){best=d;target=g}}
  if(target){
   if(best>31){const d=best||1;r.x+=(target.x-r.x)/d*r.speed*dt;r.y+=(target.y-r.y)/d*r.speed*dt}
   else if(now>=r.attackAt){r.attackAt=now+1100;target.hp=Math.max(0,target.hp-r.damage);if(target.hp<=0){target.respawnAt=now+9000;showToast(target.name+' caiu em combate!')}}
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
function statsFor(c){return ({'Guardião':{maxHp:140,maxMana:55,damage:18,speed:175},'Arcanista':{maxHp:90,maxMana:120,damage:27,speed:185},'Rastreador':{maxHp:105,maxMana:75,damage:22,speed:215},'Druida':{maxHp:120,maxMana:100,damage:20,speed:185}})[c]||{maxHp:100,maxMana:70,damage:20,speed:180}}
function makeMobs(){mobs=[];for(let i=0;i<30;i++){let x,y,tries=0;do{x=100+rand()*(W-200);y=100+rand()*(H-200);tries++}while(tries<30&&(Math.hypot(x-1600,y-1230)<430||lakes.some(l=>((x-l.x)/l.rx)**2+((y-l.y)/l.ry)**2<1)));mobs.push({id:i,x,y,hp:34,maxHp:34,dir:rand()*6.28,alive:true,hit:0,nextHit:0})}}
function start(){const name=$('player-name').value.trim().slice(0,16)||'Aventureiro',cls=$('player-class').value,s=statsFor(cls);let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE)||localStorage.getItem('reinos-eter-solo-v1')||'null')}catch{}
 player={name,className:cls,x:1600,y:1170,direction:'down',hp:s.maxHp,maxHp:s.maxHp,mana:s.maxMana,maxMana:s.maxMana,damage:s.damage,speed:s.speed,xp:0,level:1,gold:0,potions:3,inventory:[]};if(saved&&saved.className===cls){player={...player,...saved,name};player.maxHp=s.maxHp;player.maxMana=s.maxMana;player.damage=s.damage;player.speed=s.speed;player.hp=Math.min(player.hp,player.maxHp);player.mana=Math.min(player.mana??player.maxMana,player.maxMana);player.potions=player.potions??3;player.inventory=player.inventory||[]}
 $('login-panel').classList.add('hidden');$('game-panel').classList.remove('hidden');$('hero-name').textContent=player.name;makeMobs();resetDefenders();updateHud();running=true;last=performance.now();requestAnimationFrame(loop);showToast('Você chegou à Vila de Éter!')}
function save(){if(!player)return;try{localStorage.setItem(SAVE,JSON.stringify(player));showToast('Progresso salvo!')}catch{showToast('Não foi possível salvar neste aparelho.')}}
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
function attack(){if(!player||!running||performance.now()<attackUntil)return;attackUntil=performance.now()+360;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player.direction];for(const m of mobs){if(!m.alive)continue;const dx=m.x-player.x,dy=m.y-player.y,dist=Math.hypot(dx,dy);if(dist<78&&(dx*d[0]+dy*d[1])>-20){m.hp-=player.damage;m.hit=performance.now()+180;if(m.hp<=0){m.alive=false;player.gold+=3+Math.floor(rand()*6);gainXp(12);showToast('Monstro derrotado! +12 XP')}}}}
function potion(){if(!player||player.potions<=0){showToast('Você não tem poções!');return}if(player.hp>=player.maxHp){showToast('Sua vida já está cheia.');return}player.potions--;player.hp=Math.min(player.maxHp,player.hp+55);updateHud();showToast('Poção usada: +55 de vida');save()}
function magic(){if(!player||player.mana<25){showToast('Mana insuficiente!');return}player.mana-=25;let hit=0;for(const m of mobs){if(!m.alive)continue;if(Math.hypot(m.x-player.x,m.y-player.y)<145){m.hp-=player.damage*1.6;m.hit=performance.now()+220;hit++;if(m.hp<=0){m.alive=false;player.gold+=4;gainXp(15)}}}updateHud();showToast(hit?'Explosão arcana atingiu '+hit+' inimigo(s)!':'A magia não encontrou inimigos.');save()}
const shopCatalog={
 'Taverna':{desc:'Descanse, recupere suas forças e converse com os viajantes.',items:[['Refeição do viajante','Recupera 35 de vida',12,'food'],['Quarto na taverna','Recupera vida e mana',25,'rest']]},
 'Casa do Ferreiro':{desc:'Armas e equipamentos preparados pelo ferreiro da vila.',items:[['Espada de ferro','Aumenta o dano em +4',85,'sword'],['Escudo de madeira','Aumenta a resistência',60,'shield']]},
 'Mercado':{desc:'Suprimentos úteis para sua jornada.',items:[['Poção de vida','Recupera 55 de vida',20,'potion'],['Poção de mana','Recupera 40 de mana',22,'mana'],['Tocha','Item para explorar lugares escuros',10,'torch']]},
 'Botica':{desc:'Poções e preparados alquímicos.',items:[['Poção de vida','Recupera 55 de vida',18,'potion'],['Poção de mana','Recupera 40 de mana',20,'mana'],['Antídoto','Remove efeitos negativos',15,'antidote']]},
 'Alfaiataria':{desc:'Roupas resistentes para aventureiros.',items:[['Manto simples','Roupa leve de viagem',45,'robe'],['Capuz de tecido','Proteção básica',35,'hood']]},
 'Armazém':{desc:'Materiais e itens diversos.',items:[['Madeira','Material de construção',8,'wood'],['Pedra','Material de construção',8,'stone']]},
 'Salão da Vila':{desc:'O centro de avisos e serviços da vila.',items:[['Quadro de missões','Em breve: missões da vila',0,'notice']]}
};
function openBuilding(h){if(!h)return;nearHouse=h;const modal=$('building-modal');modal.classList.remove('hidden');$('building-title').textContent=h.name;$('building-description').textContent=shopCatalog[h.name]?.desc||'Entre e conheça este lugar.';modal.dataset.tab='buy';renderBuildingItems('buy');}
function renderBuildingItems(tab){const h=nearHouse;if(!h)return;const box=$('building-items'),catalog=shopCatalog[h.name]?.items||[];$('building-footer').textContent='Ouro: '+player.gold;document.querySelectorAll('[data-shop-tab]').forEach(b=>b.classList.toggle('active',b.dataset.shopTab===tab));if(tab==='buy'){box.innerHTML=catalog.map((it,i)=>'<article class="shop-item"><div><b>'+it[0]+'</b><small>'+it[1]+'</small></div><button data-buy="'+i+'">'+(it[2]?'Comprar · '+it[2]+' ouro':'Em breve')+'</button></article>').join('')}else{const goods=(player.inventory||[]);box.innerHTML=goods.length?goods.map((it,i)=>'<article class="shop-item"><div><b>'+it.name+'</b><small>Valor de venda: '+it.sell+' ouro</small></div><button data-sell="'+i+'">Vender</button></article>').join(''):'<p class="shop-empty">Você ainda não tem itens para vender.</p>'}}
function buyItem(i){const it=shopCatalog[nearHouse.name].items[i];if(!it||!it[2]){showToast('Este serviço estará disponível em breve.');return}if(player.gold<it[2]){showToast('Ouro insuficiente!');return}player.gold-=it[2];if(it[3]==='potion')player.potions++;else if(it[3]==='mana')player.inventory.push({name:it[0],sell:Math.floor(it[2]*.5),type:it[3]});else if(it[3]==='food'){player.hp=Math.min(player.maxHp,player.hp+35)}else if(it[3]==='rest'){player.hp=player.maxHp;player.mana=player.maxMana}else player.inventory.push({name:it[0],sell:Math.floor(it[2]*.5),type:it[3]});updateHud();renderBuildingItems('buy');save();showToast('Compra realizada!')}
function sellItem(i){const it=player.inventory.splice(i,1)[0];if(!it)return;player.gold+=it.sell||1;updateHud();renderBuildingItems('sell');save();showToast(it.name+' vendido!')}
function updateBuildingPrompt(){let found=null,best=105;for(const h of houses){const d=Math.hypot(player.x-(h.x+h.w/2),player.y-(h.y+h.h+28));if(d<best){best=d;found=h}}nearHouse=found;if(found){$('interact-button').classList.remove('hidden');$('interact-button').textContent='ENTRAR · '+found.name}else $('interact-button').classList.add('hidden')}
function interact(){if($('building-modal')&&!$('building-modal').classList.contains('hidden'))return;if(nearHouse){openBuilding(nearHouse);return}talk()}
function talk(){let nearest=null,dist=95;for(const g of guards){const d=Math.hypot(g.x-player.x,g.y-player.y);if(d<dist){dist=d;nearest=g}}if(nearest)showToast(nearest.name+': '+nearest.talk);else showToast('Aproxime-se de um guarda para conversar.')}
function blocked(x,y){if(fenceBlocked(x,y))return true;for(const h of houses){if(x>h.x-22&&x<h.x+h.w+22&&y>h.y-18&&y<h.y+h.h+20)return true}for(const l of lakes){if(((x-l.x)/(l.rx*.92))**2+((y-l.y)/(l.ry*.92))**2<1)return true}return false}
function movePlayer(dx,dy,dt){const len=Math.hypot(dx,dy)||1,nx=player.x+dx/len*player.speed*dt,ny=player.y+dy/len*player.speed*dt;if(!blocked(nx,player.y))player.x=Math.max(24,Math.min(W-24,nx));if(!blocked(player.x,ny))player.y=Math.max(24,Math.min(H-24,ny))}
function loop(now){if(!running)return;const dt=Math.min((now-last)/1000,.04);last=now;if(! $('building-modal').classList.contains('hidden')){draw(now);drawMini();requestAnimationFrame(loop);return}if(deathAt){camera.x=Math.max(0,Math.min(W-VIEW.w,player.x-VIEW.w/2));camera.y=Math.max(0,Math.min(H-VIEW.h,player.y-VIEW.h/2));draw(now);drawMini();requestAnimationFrame(loop);return}let dx=joyX,dy=joyY;if(keys.has('a')||keys.has('ArrowLeft'))dx--;if(keys.has('d')||keys.has('ArrowRight'))dx++;if(keys.has('w')||keys.has('ArrowUp'))dy--;if(keys.has('s')||keys.has('ArrowDown'))dy++;if(Math.abs(dx)>0.12||Math.abs(dy)>0.12){if(Math.abs(dx)>Math.abs(dy))player.direction=dx<0?'left':'right';else player.direction=dy<0?'up':'down'}movePlayer(dx,dy,dt);movingNow=dx!==0||dy!==0;updateBuildingPrompt();player.mana=Math.min(player.maxMana,player.mana+dt*2.2);
 updateRaidBattle(now,dt);for(const m of mobs){if(!m.alive)continue;const dist=Math.hypot(player.x-m.x,player.y-m.y);if(dist<250){const d=dist||1;m.x+=(player.x-m.x)/d*58*dt;m.y+=(player.y-m.y)/d*58*dt;if(dist<29&&now>m.nextHit){m.nextHit=now+1000;player.hp=Math.max(0,player.hp-6);hurtUntil=now+320;if(player.hp<=0&&!deathAt){deathAt=now;keys.clear();showToast(player.name+' morreu! Retornará à vila em alguns segundos.');updateHud()}updateHud()}}else if(rand()<.025){m.dir=rand()*Math.PI*2;m.x+=Math.cos(m.dir)*24*dt;m.y+=Math.sin(m.dir)*24*dt}}
 camera.x=Math.max(0,Math.min(W-VIEW.w,player.x-VIEW.w/2));camera.y=Math.max(0,Math.min(H-VIEW.h,player.y-VIEW.h/2));draw(now);drawMini();requestAnimationFrame(loop)}
function drawPath(){ctx.strokeStyle='#755b3c';ctx.lineWidth=54;ctx.beginPath();for(let x=0;x<=W;x+=70){const y=H*.52+Math.sin(x/300)*105;if(!x)ctx.moveTo(x-camera.x,y-camera.y);else ctx.lineTo(x-camera.x,y-camera.y)}ctx.stroke();ctx.strokeStyle='#b39465';ctx.lineWidth=3;ctx.stroke()}
function drawLake(l){const x=l.x-camera.x,y=l.y-camera.y;ctx.fillStyle='#314c35';ctx.beginPath();ctx.ellipse(x,y,l.rx+13,l.ry+13,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#397e9a';ctx.beginPath();ctx.ellipse(x,y,l.rx,l.ry,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#75b5c0';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#a5d3d2';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x-30,y-15,l.rx*.48,l.ry*.35,-.2,0,Math.PI*2);ctx.stroke()}
function drawHouse(h){const x=h.x-camera.x,y=h.y-camera.y;ctx.fillStyle='#30271e';ctx.fillRect(x-7,y+h.h-3,h.w+14,17);ctx.fillStyle='#d5c09a';ctx.fillRect(x,y+25,h.w,h.h-25);ctx.fillStyle=h.color;ctx.beginPath();ctx.moveTo(x-12,y+29);ctx.lineTo(x+h.w/2,y-35);ctx.lineTo(x+h.w+12,y+29);ctx.closePath();ctx.fill();if(h.shop){const awnY=y+31;ctx.fillStyle=h.sign;ctx.fillRect(x+7,awnY,h.w-14,17);const stripeW=(h.w-14)/6;for(let i=0;i<6;i++){ctx.fillStyle=i%2?'#f0d8a6':'#f7eee0';ctx.fillRect(x+7+i*stripeW,awnY,stripeW-1,17)}ctx.fillStyle=h.sign;ctx.fillRect(x+12,y+53,h.w-24,22);ctx.strokeStyle='#e6cf9d';ctx.lineWidth=2;ctx.strokeRect(x+12,y+53,h.w-24,22);ctx.fillStyle='#fff1cf';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(h.shop.toUpperCase(),x+h.w/2,y+68);ctx.fillStyle='#49372b';ctx.fillRect(x+h.w*.40,y+h.h-42,h.w*.20,42);ctx.fillStyle='#8fc1c4';ctx.fillRect(x+17,y+82,20,21);ctx.fillRect(x+h.w-37,y+82,20,21);ctx.fillStyle='#6c5138';ctx.fillRect(x+4,y+24,h.w-8,7)}else{ctx.fillStyle='#50372c';ctx.fillRect(x+h.w*.42,y+h.h-42,h.w*.18,42);ctx.fillStyle='#8fc1c4';ctx.fillRect(x+18,y+48,25,23);ctx.fillRect(x+h.w-43,y+48,25,23)}ctx.fillStyle='#f4e1ae';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(h.name,x+h.w/2,y-43)}
function drawGuard(g){const x=g.x-camera.x,y=g.y-camera.y;ctx.fillStyle='#283b30';ctx.fillRect(x-10,y+10,20,5);ctx.fillStyle='#c2a05a';ctx.fillRect(x-9,y-13,18,24);ctx.fillStyle='#d6b18b';ctx.fillRect(x-7,y-22,14,11);ctx.fillStyle='#526b7a';ctx.fillRect(x-9,y-25,18,6);ctx.fillStyle='#e9e0c8';ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillText(g.name,x,y-31);ctx.fillStyle='#f2d37b';ctx.font='15px system-ui';ctx.fillText('!',x+15,y-23)}
function draw(now){ctx.fillStyle='#477d48';ctx.fillRect(0,0,VIEW.w,VIEW.h);for(let y=0;y<VIEW.h;y+=32)for(let x=0;x<VIEW.w;x+=32){const wx=Math.floor((x+camera.x)/32),wy=Math.floor((y+camera.y)/32);if((wx*17+wy*31)%7===0){ctx.fillStyle='#52864d';ctx.fillRect(x+7,y+9,3,3)}}drawPath();for(const l of lakes)drawLake(l);
 // Ponte de madeira sobre o riacho do sul
 const bx=1600-camera.x,by=1840-camera.y;ctx.fillStyle='#55402c';ctx.fillRect(bx-95,by-18,190,36);ctx.fillStyle='#a47b4d';for(let i=0;i<9;i++)ctx.fillRect(bx-88+i*22,by-16,17,32);ctx.strokeStyle='#d0ad73';ctx.lineWidth=4;ctx.strokeRect(bx-95,by-18,190,36);
 for(const r of rocks){const x=r.x-camera.x,y=r.y-camera.y;if(x<-20||y<-20||x>VIEW.w+20||y>VIEW.h+20)continue;ctx.fillStyle='#777d78';ctx.fillRect(x-r.s,y-r.s/2,r.s*2,r.s);ctx.fillStyle='#a2aaa1';ctx.fillRect(x-r.s/2,y-r.s/2,5,3)}
 for(const t of trees){const x=t.x-camera.x,y=t.y-camera.y;if(x<-45||y<-50||x>VIEW.w+45||y>VIEW.h+50)continue;if(houses.some(h=>x+camera.x>h.x-35&&x+camera.x<h.x+h.w+35&&y+camera.y>h.y-45&&y+camera.y<h.y+h.h+35))continue;ctx.fillStyle='#493a2b';ctx.fillRect(x-5,y+4,10,19);ctx.fillStyle='#245535';ctx.fillRect(x-t.s,y-t.s/2,t.s*2,t.s*1.5);ctx.fillStyle='#347344';ctx.fillRect(x-t.s+5,y-t.s/2+4,t.s*2-10,t.s)}
 drawFence();for(const h of houses)drawHouse(h);for(const g of guards)drawGuard(g);for(const g of gateGuards){drawGuard(g);const gx=g.x-camera.x,gy=g.y-camera.y;if(g.hp>0){ctx.fillStyle='#182019';ctx.fillRect(gx-17,gy-39,34,4);ctx.fillStyle='#61bd69';ctx.fillRect(gx-17,gy-39,34*g.hp/g.maxHp,4);ctx.fillStyle='#f4e3b6';ctx.font='9px system-ui';ctx.textAlign='center';ctx.fillText('Nv.'+g.level+' · '+g.xp+' XP',gx,gy-48)}else{ctx.fillStyle='#ffb4a5';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText('Retornando...',gx,gy-30)}}drawRaiders(now);
 for(const m of mobs){if(!m.alive)continue;const x=m.x-camera.x,y=m.y-camera.y;if(x<-40||y<-40||x>VIEW.w+40||y>VIEW.h+40)continue;ctx.fillStyle='#183326';ctx.fillRect(x-13,y+8,26,5);ctx.fillStyle=now<m.hit?'#e5f4a3':'#70c96b';ctx.beginPath();ctx.ellipse(x,y,14,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#244c31';ctx.fillRect(x-7,y-3,3,3);ctx.fillRect(x+4,y-3,3,3);ctx.fillStyle='#263b2b';ctx.fillRect(x-12,y-21,24,4);ctx.fillStyle='#d45c52';ctx.fillRect(x-12,y-21,24*Math.max(0,m.hp/m.maxHp),4)}
 const x=player.x-camera.x,y=player.y-camera.y;
 const moving=movingNow;
 if(deathAt){const elapsed=now-deathAt,fall=Math.min(1,elapsed/620),settle=Math.max(0,1-(elapsed-620)/2200),angle=(Math.PI/2)*fall,fade=Math.max(.25,1-elapsed/3200);ctx.save();ctx.globalAlpha=.35;ctx.fillStyle='#142016';ctx.beginPath();ctx.ellipse(x,y+28,25+fall*18,8,0,0,Math.PI*2);ctx.fill();ctx.restore();ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y+34+fall*5);ctx.rotate(angle*(player.direction==='left'?-1:1));ctx.scale(1-.12*fall,1-.18*fall);const deadSprite=blueSprites.dano||blueSprites.parado;if(deadSprite&&deadSprite.complete&&deadSprite.naturalWidth>=512&&deadSprite.naturalHeight>=128){ctx.imageSmoothingEnabled=false;ctx.drawImage(deadSprite,0,0,128,128,-60,-120,120,120)}else{ctx.fillStyle='#168de0';ctx.fillRect(-12,-85,24,65);ctx.fillStyle='#e7bd8b';ctx.fillRect(-7,-105,14,20)}ctx.restore();if(elapsed>360){const dust=Math.min(1,(elapsed-360)/300);ctx.save();ctx.globalAlpha=(1-dust)*.7;ctx.fillStyle='#d8c69a';for(let i=0;i<5;i++){const a=i*Math.PI*2/5+elapsed*.001;ctx.beginPath();ctx.arc(x+Math.cos(a)*(24+dust*25),y+22+Math.sin(a)*(7+dust*8),5+dust*3,0,Math.PI*2);ctx.fill()}ctx.restore()}ctx.fillStyle='rgba(5,10,9,.68)';ctx.fillRect(0,0,VIEW.w,VIEW.h);const panelW=430,panelH=190,px=(VIEW.w-panelW)/2,py=(VIEW.h-panelH)/2;ctx.fillStyle='rgba(20,32,26,.96)';ctx.strokeStyle='#bd6255';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(px,py,panelW,panelH,14);ctx.fill();ctx.stroke();ctx.textAlign='center';ctx.fillStyle='#ff7770';ctx.font='bold 36px system-ui';ctx.fillText('VOCÊ MORREU',VIEW.w/2,py+48);ctx.fillStyle='#fff0d0';ctx.font='bold 17px system-ui';ctx.fillText(player.name+' foi derrotado',VIEW.w/2,py+80);ctx.font='15px system-ui';ctx.fillText('Você foi derrotado por um monstro.',VIEW.w/2,py+108);const bx=px+115,by=py+128,bw=200,bh=46;ctx.fillStyle='#bd9145';ctx.beginPath();ctx.roundRect(bx,by,bw,bh,9);ctx.fill();ctx.fillStyle='#17150e';ctx.font='bold 19px system-ui';ctx.fillText('CONTINUAR',VIEW.w/2,by+30);return}
 const spriteName=now<hurtUntil?'dano':now<attackUntil?'ataque':moving?({down:'andar_baixo',up:'andar_cima',left:'andar_esquerda',right:'andar_direita'}[player.direction]||'parado'):'parado';
 const sprite=blueSprites[spriteName];
 if(sprite&&sprite.complete&&sprite.naturalWidth>=512&&sprite.naturalHeight>=128){
   const frame=spriteName==='parado'?Math.floor(now/280)%4:Math.min(3,Math.floor((now%320)/80));
   ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,frame*128,0,128,128,x-60,y-80,120,120);
 }else{
   ctx.fillStyle='#17231a';ctx.fillRect(x-11,y+10,22,5);
   ctx.fillStyle=player.className==='Guardião'?'#b58b48':player.className==='Druida'?'#4b9b69':player.className==='Rastreador'?'#c49b45':'#168de0';ctx.fillRect(x-9,y-13,18,25);
   ctx.fillStyle='#e7bd8b';ctx.fillRect(x-7,y-22,14,12);ctx.fillStyle='#33251f';ctx.fillRect(x-8,y-24,16,5);
 }
 ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(player.name,x,y-94);
 if(now<attackUntil){ctx.strokeStyle='#fff0a0';ctx.lineWidth=5;ctx.beginPath();const a={up:-Math.PI/2,down:Math.PI/2,left:Math.PI,right:0}[player.direction];ctx.arc(x,y,54,a-.8,a+.8);ctx.stroke()}ctx.fillStyle='#15241bcc';ctx.fillRect(12,12,178,38);ctx.fillStyle='#f1e6c5';ctx.font='14px system-ui';ctx.textAlign='left';ctx.fillText('REINOS DE ÉTER',22,29);ctx.font='11px system-ui';ctx.fillText('Vila de Éter e arredores',22,44)}
function drawMini(){mctx.fillStyle='#244b34';mctx.fillRect(0,0,mini.width,mini.height);mctx.fillStyle='#806544';mctx.fillRect(0,mini.height*.52-2,mini.width,4);for(const l of lakes){mctx.fillStyle='#4389a4';mctx.beginPath();mctx.ellipse(l.x/W*mini.width,l.y/H*mini.height,l.rx/W*mini.width,l.ry/H*mini.height,0,0,Math.PI*2);mctx.fill()}mctx.strokeStyle='#c49a64';mctx.lineWidth=2;mctx.strokeRect(villageFence.x/W*mini.width,villageFence.y/H*mini.height,villageFence.w/W*mini.width,villageFence.h/H*mini.height);mctx.fillStyle='#d6b47a';for(const h of houses)mctx.fillRect(h.x/W*mini.width-3,h.y/H*mini.height-3,6,6);mctx.fillStyle='#fff';mctx.fillRect(player.x/W*mini.width-3,player.y/H*mini.height-3,6,6);mctx.strokeStyle='#fff';mctx.strokeRect(camera.x/W*mini.width,camera.y/H*mini.height,VIEW.w/W*mini.width,VIEW.h/H*mini.height)}
function continueAfterDeath(){if(!deathAt||!player)return;deathAt=0;player.hp=player.maxHp;player.mana=player.maxMana;player.x=1600;player.y=1170;camera.x=player.x-VIEW.w/2;camera.y=player.y-VIEW.h/2;keys.clear();updateHud();showToast('Você renasceu na Vila de Éter.');save()}
canvas.addEventListener('pointerdown',e=>{if(!deathAt)return;const r=canvas.getBoundingClientRect(),sx=canvas.width/r.width,sy=canvas.height/r.height,px=(VIEW.w-430)/2,py=(VIEW.h-190)/2,bx=px+115,by=py+128;if((e.clientX-r.left)*sx>=bx&&(e.clientX-r.left)*sx<=bx+200&&(e.clientY-r.top)*sy>=by&&(e.clientY-r.top)*sy<=by+46)continueAfterDeath()});
const joystick=$('joystick'),stick=$('joystick-stick');
function resetJoystick(){joyX=0;joyY=0;joyPointer=null;stick.style.transform='translate(-50%,-50%)'}
function moveJoystick(e){const r=joystick.querySelector('.joystick-ring').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,max=r.width*.34;let dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max}joyX=dx/max;joyY=dy/max;stick.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))'}
joystick.addEventListener('pointerdown',e=>{if(deathAt)return;e.preventDefault();joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoystick(e)});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer){e.preventDefault();moveJoystick(e)}});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>joystick.addEventListener(t,resetJoystick));
$('join-button').addEventListener('click',start);
$('interact-button').addEventListener('click',()=>{if(nearHouse)openBuilding(nearHouse)});
$('building-close').addEventListener('click',()=>$('building-modal').classList.add('hidden'));
document.querySelectorAll('[data-shop-tab]').forEach(b=>b.addEventListener('click',()=>{ $('building-modal').dataset.tab=b.dataset.shopTab;renderBuildingItems(b.dataset.shopTab)}));
$('building-items').addEventListener('click',e=>{const buy=e.target.closest('[data-buy]'),sell=e.target.closest('[data-sell]');if(buy)buyItem(Number(buy.dataset.buy));if(sell)sellItem(Number(sell.dataset.sell))});
$('open-menu').addEventListener('click',()=>openCharacterMenu('status'));$('close-menu').addEventListener('click',()=>$('character-menu').classList.add('hidden'));document.querySelectorAll('.menu-tabs button').forEach(b=>b.addEventListener('click',()=>{$('character-menu').dataset.tab=b.dataset.tab;renderCharacterMenu(b.dataset.tab)}));$('save-button').addEventListener('click',save);$('mobile-attack').addEventListener('pointerdown',e=>{e.preventDefault();attack()});$('mobile-potion').addEventListener('pointerdown',e=>{e.preventDefault();potion()});$('hotbar-attack').addEventListener('click',attack);$('hotbar-potion').addEventListener('click',potion);$('hotbar-magic').addEventListener('click',magic);
window.addEventListener('keydown',e=>{if(deathAt&&e.key==='Enter'){continueAfterDeath();return}if(deathAt)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','1','2','3','e','E'].includes(e.key))e.preventDefault();if(e.key===' ')attack();if(e.key==='1')attack();if(e.key==='2')potion();if(e.key==='3')magic();if(e.key==='e'||e.key==='E')interact();keys.add(e.key===' '?' ':e.key)});window.addEventListener('keyup',e=>keys.delete(e.key===' '?' ':e.key));document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);b.setPointerCapture?.(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>keys.delete(k)))});window.addEventListener('beforeunload',()=>{if(player)try{localStorage.setItem(SAVE,JSON.stringify(player))}catch{}});
})();