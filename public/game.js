(()=>{
'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),mini=$('minimap'),mctx=mini.getContext('2d');
const guardianSprite=new Image();guardianSprite.src='https://raw.githubusercontent.com/leonardobotelho904-sketch/reinos-de-eter/main/assets/characters/guardiao.png';
const blueSprites={};
for(const file of ['parado','andar_baixo','andar_cima','andar_esquerda','andar_direita','ataque','dano']){
 const img=new Image();
 img.src='/assets/characters/'+file+'.png';
 blueSprites[file]=img;
}
const W=3200,H=2400,VIEW={w:canvas.width,h:canvas.height},SAVE='reinos-eter-solo-v2';
let player=null,mobs=[],keys=new Set(),camera={x:0,y:0},last=0,attackUntil=0,hurtUntil=0,toastTimer=0,running=false,movingNow=false;
let seed=8421;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const trees=Array.from({length:300},()=>({x:35+rand()*(W-70),y:35+rand()*(H-70),s:13+rand()*15}));
const rocks=Array.from({length:100},()=>({x:35+rand()*(W-70),y:35+rand()*(H-70),s:5+rand()*9}));
const houses=[
{x:1450,y:1030,w:150,h:110,name:'Taverna',color:'#9c6743'},
{x:1660,y:1010,w:145,h:125,name:'Casa do Ferreiro',color:'#7e5542'},
{x:1430,y:1250,w:135,h:105,name:'Casa',color:'#936847'},
{x:1690,y:1260,w:155,h:110,name:'Mercado',color:'#a17a4c'},
{x:1535,y:1445,w:170,h:105,name:'Salão da Vila',color:'#76513f'}
];
const lakes=[{x:540,y:600,rx:180,ry:120},{x:2580,y:1660,rx:230,ry:145},{x:850,y:1960,rx:150,ry:95}];
const guards=[{x:1390,y:1190,name:'Guarda Arven',dir:'right',talk:'A estrada ao norte leva às florestas. Tome cuidado com os slimes!'},{x:1850,y:1190,name:'Guarda Lysa',dir:'left',talk:'A vila é um lugar seguro. Use poções quando sua vida estiver baixa.'},{x:1600,y:940,name:'Sentinela',dir:'down',talk:'Bem-vindo a Vila de Éter, aventureiro!'}];
function statsFor(c){return ({'Guardião':{maxHp:140,maxMana:55,damage:18,speed:175},'Arcanista':{maxHp:90,maxMana:120,damage:27,speed:185},'Rastreador':{maxHp:105,maxMana:75,damage:22,speed:215},'Druida':{maxHp:120,maxMana:100,damage:20,speed:185}})[c]||{maxHp:100,maxMana:70,damage:20,speed:180}}
function makeMobs(){mobs=[];for(let i=0;i<30;i++){let x,y,tries=0;do{x=100+rand()*(W-200);y=100+rand()*(H-200);tries++}while(tries<30&&(Math.hypot(x-1600,y-1230)<430||lakes.some(l=>((x-l.x)/l.rx)**2+((y-l.y)/l.ry)**2<1)));mobs.push({id:i,x,y,hp:34,maxHp:34,dir:rand()*6.28,alive:true,hit:0,nextHit:0})}}
function start(){const name=$('player-name').value.trim().slice(0,16)||'Aventureiro',cls=$('player-class').value,s=statsFor(cls);let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE)||localStorage.getItem('reinos-eter-solo-v1')||'null')}catch{}
 player={name,className:cls,x:1600,y:1170,direction:'down',hp:s.maxHp,maxHp:s.maxHp,mana:s.maxMana,maxMana:s.maxMana,damage:s.damage,speed:s.speed,xp:0,level:1,gold:0,potions:3};if(saved&&saved.className===cls){player={...player,...saved,name};player.maxHp=s.maxHp;player.maxMana=s.maxMana;player.damage=s.damage;player.speed=s.speed;player.hp=Math.min(player.hp,player.maxHp);player.mana=Math.min(player.mana??player.maxMana,player.maxMana);player.potions=player.potions??3}
 $('login-panel').classList.add('hidden');$('game-panel').classList.remove('hidden');$('hero-name').textContent=player.name;makeMobs();updateHud();running=true;last=performance.now();requestAnimationFrame(loop);showToast('Você chegou à Vila de Éter!')}
function save(){if(!player)return;try{localStorage.setItem(SAVE,JSON.stringify(player));showToast('Progresso salvo!')}catch{showToast('Não foi possível salvar neste aparelho.')}}
function showToast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
function updateHud(){$('hp-label').textContent=Math.ceil(player.hp)+' / '+player.maxHp;$('hp-fill').style.width=(player.hp/player.maxHp*100)+'%';$('mana-label').textContent=Math.floor(player.mana)+' / '+player.maxMana;$('mana-fill').style.width=(player.mana/player.maxMana*100)+'%';const need=player.level*30;$('xp-label').textContent=player.xp+' / '+need+' XP';$('xp-fill').style.width=(player.xp/need*100)+'%';$('gold-label').textContent=player.gold;$('level-label').textContent='Nível '+player.level;$('hero-class').textContent=player.className+' · Nível '+player.level;$('potion-count').textContent=player.potions}
function gainXp(n){player.xp+=n;while(player.xp>=player.level*30){player.xp-=player.level*30;player.level++;player.maxHp+=10;player.maxMana+=6;player.hp=player.maxHp;player.mana=player.maxMana;player.damage+=3;showToast('Nível '+player.level+' alcançado!')}updateHud()}
function attack(){if(!player||!running||performance.now()<attackUntil)return;attackUntil=performance.now()+360;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player.direction];for(const m of mobs){if(!m.alive)continue;const dx=m.x-player.x,dy=m.y-player.y,dist=Math.hypot(dx,dy);if(dist<78&&(dx*d[0]+dy*d[1])>-20){m.hp-=player.damage;m.hit=performance.now()+180;if(m.hp<=0){m.alive=false;player.gold+=3+Math.floor(rand()*6);gainXp(12);showToast('Monstro derrotado! +12 XP')}}}}
function potion(){if(!player||player.potions<=0){showToast('Você não tem poções!');return}if(player.hp>=player.maxHp){showToast('Sua vida já está cheia.');return}player.potions--;player.hp=Math.min(player.maxHp,player.hp+55);updateHud();showToast('Poção usada: +55 de vida');save()}
function magic(){if(!player||player.mana<25){showToast('Mana insuficiente!');return}player.mana-=25;let hit=0;for(const m of mobs){if(!m.alive)continue;if(Math.hypot(m.x-player.x,m.y-player.y)<145){m.hp-=player.damage*1.6;m.hit=performance.now()+220;hit++;if(m.hp<=0){m.alive=false;player.gold+=4;gainXp(15)}}}updateHud();showToast(hit?'Explosão arcana atingiu '+hit+' inimigo(s)!':'A magia não encontrou inimigos.');save()}
function talk(){let nearest=null,dist=95;for(const g of guards){const d=Math.hypot(g.x-player.x,g.y-player.y);if(d<dist){dist=d;nearest=g}}if(nearest)showToast(nearest.name+': '+nearest.talk);else showToast('Aproxime-se de um guarda para conversar.')}
function blocked(x,y){for(const h of houses){if(x>h.x-22&&x<h.x+h.w+22&&y>h.y-18&&y<h.y+h.h+20)return true}for(const l of lakes){if(((x-l.x)/(l.rx*.92))**2+((y-l.y)/(l.ry*.92))**2<1)return true}return false}
function movePlayer(dx,dy,dt){const len=Math.hypot(dx,dy)||1,nx=player.x+dx/len*player.speed*dt,ny=player.y+dy/len*player.speed*dt;if(!blocked(nx,player.y))player.x=Math.max(24,Math.min(W-24,nx));if(!blocked(player.x,ny))player.y=Math.max(24,Math.min(H-24,ny))}
function loop(now){if(!running)return;const dt=Math.min((now-last)/1000,.04);last=now;let dx=0,dy=0;if(keys.has('a')||keys.has('ArrowLeft')){dx--;player.direction='left'}if(keys.has('d')||keys.has('ArrowRight')){dx++;player.direction='right'}if(keys.has('w')||keys.has('ArrowUp')){dy--;player.direction='up'}if(keys.has('s')||keys.has('ArrowDown')){dy++;player.direction='down'}movePlayer(dx,dy,dt);movingNow=dx!==0||dy!==0;player.mana=Math.min(player.maxMana,player.mana+dt*2.2);
 for(const m of mobs){if(!m.alive)continue;const dist=Math.hypot(player.x-m.x,player.y-m.y);if(dist<250){const d=dist||1;m.x+=(player.x-m.x)/d*58*dt;m.y+=(player.y-m.y)/d*58*dt;if(dist<29&&now>m.nextHit){m.nextHit=now+1000;player.hp=Math.max(0,player.hp-6);hurtUntil=now+320;if(player.hp<=0){player.hp=player.maxHp;player.mana=player.maxMana;player.x=1600;player.y=1170;showToast('Você voltou à Vila de Éter.');save()}updateHud()}}else if(rand()<.025){m.dir=rand()*Math.PI*2;m.x+=Math.cos(m.dir)*24*dt;m.y+=Math.sin(m.dir)*24*dt}}
 camera.x=Math.max(0,Math.min(W-VIEW.w,player.x-VIEW.w/2));camera.y=Math.max(0,Math.min(H-VIEW.h,player.y-VIEW.h/2));draw(now);drawMini();requestAnimationFrame(loop)}
function drawPath(){ctx.strokeStyle='#755b3c';ctx.lineWidth=54;ctx.beginPath();for(let x=0;x<=W;x+=70){const y=H*.52+Math.sin(x/300)*105;if(!x)ctx.moveTo(x-camera.x,y-camera.y);else ctx.lineTo(x-camera.x,y-camera.y)}ctx.stroke();ctx.strokeStyle='#b39465';ctx.lineWidth=3;ctx.stroke()}
function drawLake(l){const x=l.x-camera.x,y=l.y-camera.y;ctx.fillStyle='#314c35';ctx.beginPath();ctx.ellipse(x,y,l.rx+13,l.ry+13,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#397e9a';ctx.beginPath();ctx.ellipse(x,y,l.rx,l.ry,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#75b5c0';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#a5d3d2';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x-30,y-15,l.rx*.48,l.ry*.35,-.2,0,Math.PI*2);ctx.stroke()}
function drawHouse(h){const x=h.x-camera.x,y=h.y-camera.y;ctx.fillStyle='#30271e';ctx.fillRect(x-7,y+h.h-3,h.w+14,17);ctx.fillStyle='#d5c09a';ctx.fillRect(x,y+25,h.w,h.h-25);ctx.fillStyle=h.color;ctx.beginPath();ctx.moveTo(x-12,y+29);ctx.lineTo(x+h.w/2,y-35);ctx.lineTo(x+h.w+12,y+29);ctx.closePath();ctx.fill();ctx.fillStyle='#50372c';ctx.fillRect(x+h.w*.42,y+h.h-42,h.w*.18,42);ctx.fillStyle='#8fc1c4';ctx.fillRect(x+18,y+48,25,23);ctx.fillRect(x+h.w-43,y+48,25,23);ctx.fillStyle='#f4e1ae';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(h.name,x+h.w/2,y-43)}
function drawGuard(g){const x=g.x-camera.x,y=g.y-camera.y;ctx.fillStyle='#283b30';ctx.fillRect(x-10,y+10,20,5);ctx.fillStyle='#c2a05a';ctx.fillRect(x-9,y-13,18,24);ctx.fillStyle='#d6b18b';ctx.fillRect(x-7,y-22,14,11);ctx.fillStyle='#526b7a';ctx.fillRect(x-9,y-25,18,6);ctx.fillStyle='#e9e0c8';ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillText(g.name,x,y-31);ctx.fillStyle='#f2d37b';ctx.font='15px system-ui';ctx.fillText('!',x+15,y-23)}
function draw(now){ctx.fillStyle='#477d48';ctx.fillRect(0,0,VIEW.w,VIEW.h);for(let y=0;y<VIEW.h;y+=32)for(let x=0;x<VIEW.w;x+=32){const wx=Math.floor((x+camera.x)/32),wy=Math.floor((y+camera.y)/32);if((wx*17+wy*31)%7===0){ctx.fillStyle='#52864d';ctx.fillRect(x+7,y+9,3,3)}}drawPath();for(const l of lakes)drawLake(l);
 // Ponte de madeira sobre o riacho do sul
 const bx=1600-camera.x,by=1840-camera.y;ctx.fillStyle='#55402c';ctx.fillRect(bx-95,by-18,190,36);ctx.fillStyle='#a47b4d';for(let i=0;i<9;i++)ctx.fillRect(bx-88+i*22,by-16,17,32);ctx.strokeStyle='#d0ad73';ctx.lineWidth=4;ctx.strokeRect(bx-95,by-18,190,36);
 for(const r of rocks){const x=r.x-camera.x,y=r.y-camera.y;if(x<-20||y<-20||x>VIEW.w+20||y>VIEW.h+20)continue;ctx.fillStyle='#777d78';ctx.fillRect(x-r.s,y-r.s/2,r.s*2,r.s);ctx.fillStyle='#a2aaa1';ctx.fillRect(x-r.s/2,y-r.s/2,5,3)}
 for(const t of trees){const x=t.x-camera.x,y=t.y-camera.y;if(x<-45||y<-50||x>VIEW.w+45||y>VIEW.h+50)continue;if(houses.some(h=>x+camera.x>h.x-35&&x+camera.x<h.x+h.w+35&&y+camera.y>h.y-45&&y+camera.y<h.y+h.h+35))continue;ctx.fillStyle='#493a2b';ctx.fillRect(x-5,y+4,10,19);ctx.fillStyle='#245535';ctx.fillRect(x-t.s,y-t.s/2,t.s*2,t.s*1.5);ctx.fillStyle='#347344';ctx.fillRect(x-t.s+5,y-t.s/2+4,t.s*2-10,t.s)}
 for(const h of houses)drawHouse(h);for(const g of guards)drawGuard(g);
 for(const m of mobs){if(!m.alive)continue;const x=m.x-camera.x,y=m.y-camera.y;if(x<-40||y<-40||x>VIEW.w+40||y>VIEW.h+40)continue;ctx.fillStyle='#183326';ctx.fillRect(x-13,y+8,26,5);ctx.fillStyle=now<m.hit?'#e5f4a3':'#70c96b';ctx.beginPath();ctx.ellipse(x,y,14,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#244c31';ctx.fillRect(x-7,y-3,3,3);ctx.fillRect(x+4,y-3,3,3);ctx.fillStyle='#263b2b';ctx.fillRect(x-12,y-21,24,4);ctx.fillStyle='#d45c52';ctx.fillRect(x-12,y-21,24*Math.max(0,m.hp/m.maxHp),4)}
 const x=player.x-camera.x,y=player.y-camera.y;
 const moving=movingNow;
 if(player.className==='Arcanista'){
   const spriteName=now<hurtUntil?'dano':now<attackUntil?'ataque':moving?({down:'andar_baixo',up:'andar_cima',left:'andar_esquerda',right:'andar_direita'}[player.direction]||'parado'):'parado';
   const sprite=blueSprites[spriteName];
   if(sprite&&sprite.complete&&sprite.naturalWidth>=512){
     const frame=(spriteName==='parado')?0:Math.floor(now/105)%4;
     ctx.drawImage(sprite,frame*128,0,128,128,x-48,y-65,96,96);
   }else{
     ctx.fillStyle='#17231a';ctx.fillRect(x-11,y+10,22,5);
     ctx.fillStyle='#168de0';ctx.fillRect(x-9,y-13,18,25);
     ctx.fillStyle='#b8eaff';ctx.fillRect(x-7,y-22,14,12);
   }
 }else if(player.className==='Guardião'&&guardianSprite.complete&&guardianSprite.naturalWidth>=1536){
   const frame=moving?Math.floor(now/115)%6:0;
   const row={down:0,left:1,right:2,up:3}[player.direction]??0;
   ctx.drawImage(guardianSprite,frame*256,row*256,256,256,x-42,y-75,84,84);
 }else{
   ctx.fillStyle='#17231a';ctx.fillRect(x-11,y+10,22,5);
   ctx.fillStyle=player.className==='Rastreador'?'#c49b45':player.className==='Druida'?'#4b9b69':'#65a9e8';ctx.fillRect(x-9,y-13,18,25);
   ctx.fillStyle='#e7bd8b';ctx.fillRect(x-7,y-22,14,12);ctx.fillStyle='#33251f';ctx.fillRect(x-8,y-24,16,5);
 }
 ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(player.name,x,y-79);
 if(now<attackUntil){ctx.strokeStyle='#fff0a0';ctx.lineWidth=5;ctx.beginPath();const a={up:-Math.PI/2,down:Math.PI/2,left:Math.PI,right:0}[player.direction];ctx.arc(x,y,45,a-.8,a+.8);ctx.stroke()}ctx.fillStyle='#15241bcc';ctx.fillRect(12,12,178,38);ctx.fillStyle='#f1e6c5';ctx.font='14px system-ui';ctx.textAlign='left';ctx.fillText('REINOS DE ÉTER',22,29);ctx.font='11px system-ui';ctx.fillText('Vila de Éter e arredores',22,44)}
function drawMini(){mctx.fillStyle='#244b34';mctx.fillRect(0,0,mini.width,mini.height);mctx.fillStyle='#806544';mctx.fillRect(0,mini.height*.52-2,mini.width,4);for(const l of lakes){mctx.fillStyle='#4389a4';mctx.beginPath();mctx.ellipse(l.x/W*mini.width,l.y/H*mini.height,l.rx/W*mini.width,l.ry/H*mini.height,0,0,Math.PI*2);mctx.fill()}mctx.fillStyle='#d6b47a';for(const h of houses)mctx.fillRect(h.x/W*mini.width-3,h.y/H*mini.height-3,6,6);mctx.fillStyle='#fff';mctx.fillRect(player.x/W*mini.width-3,player.y/H*mini.height-3,6,6);mctx.strokeStyle='#fff';mctx.strokeRect(camera.x/W*mini.width,camera.y/H*mini.height,VIEW.w/W*mini.width,VIEW.h/H*mini.height)}
$('join-button').addEventListener('click',start);$('save-button').addEventListener('click',save);$('mobile-attack').addEventListener('pointerdown',e=>{e.preventDefault();attack()});$('mobile-potion').addEventListener('pointerdown',e=>{e.preventDefault();potion()});$('hotbar-attack').addEventListener('click',attack);$('hotbar-potion').addEventListener('click',potion);$('hotbar-magic').addEventListener('click',magic);
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','1','2','3','e','E'].includes(e.key))e.preventDefault();if(e.key===' ')attack();if(e.key==='1')attack();if(e.key==='2')potion();if(e.key==='3')magic();if(e.key==='e'||e.key==='E')talk();keys.add(e.key===' '?' ':e.key)});window.addEventListener('keyup',e=>keys.delete(e.key===' '?' ':e.key));document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);b.setPointerCapture?.(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>keys.delete(k)))});window.addEventListener('beforeunload',()=>{if(player)try{localStorage.setItem(SAVE,JSON.stringify(player))}catch{}});
})();