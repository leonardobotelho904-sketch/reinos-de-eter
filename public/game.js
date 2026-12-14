(() => {
  // Configure a URL do servidor multiplayer em public/config.js.
  // Exemplo: window.GAME_SERVER_URL = "https://seu-servidor.up.railway.app";
  const serverUrl = window.GAME_SERVER_URL || window.location.origin;
  const socket = io(serverUrl, { transports: ["websocket", "polling"] });
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const loginPanel = document.getElementById("login-panel");
  const gamePanel = document.getElementById("game-panel");
  const connection = document.getElementById("connection");
  const loginError = document.getElementById("login-error");
  const onlineCount = document.getElementById("online-count");

  const VIEW = { w: canvas.width, h: canvas.height };
  let world = { width: 2400, height: 1800 };
  let me = null;
  const players = new Map();
  const keys = new Set();
  let lastSent = 0;
  let lastAttack = 0;
  let attackFlash = 0;
  let camera = { x: 0, y: 0 };

  // Decorative map details are generated consistently on every browser.
  const trees = [];
  let seed = 8123;
  function rand(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
  for(let i=0;i<150;i++){
    trees.push({x:70+rand()*(world.width-140),y:70+rand()*(world.height-140),r:15+rand()*10});
  }
  const rocks = [];
  for(let i=0;i<45;i++) rocks.push({x:80+rand()*(world.width-160),y:80+rand()*(world.height-160)});

  socket.on("connect", () => { connection.textContent="Conectado ao servidor"; connection.classList.add("online"); });
  socket.on("disconnect", () => { connection.textContent="Conexão perdida"; connection.classList.remove("online"); });
  socket.on("world:init", data => {
    world=data.world;
    data.players.forEach(p=>players.set(p.id,p));
    updateCount(data.players.length);
  });
  socket.on("join:error", msg => { loginError.textContent=msg; });
  socket.on("player:joined", p => {
    me=p; players.set(p.id,p);
    loginPanel.classList.add("hidden"); gamePanel.classList.remove("hidden");
    document.getElementById("hero-name").textContent=p.name;
    document.getElementById("hero-class").textContent=p.className;
    requestAnimationFrame(loop);
  });
  socket.on("player:new", p => { players.set(p.id,p); addChat(`${p.name} entrou no mundo.`); });
  socket.on("player:moved", data => {
    const p=players.get(data.id); if(p) Object.assign(p,data);
  });
  socket.on("player:left", id => {
    const p=players.get(id); if(p) addChat(`${p.name} saiu do mundo.`);
    players.delete(id);
  });
  socket.on("world:count", updateCount);
  socket.on("chat:message", m => addChat(`${m.name}: ${m.text}`));
  socket.on("player:attacked", data => {
    const p=players.get(data.id); if(p) p.attackUntil=performance.now()+180;
  });

  function updateCount(n){ onlineCount.textContent=`${n} / 10 jogadores`; }
  function addChat(text){
    const log=document.getElementById("chat-log");
    const p=document.createElement("p"); p.textContent=text; log.appendChild(p); log.scrollTop=log.scrollHeight;
  }

  document.getElementById("join-button").addEventListener("click",()=>{
    const name=document.getElementById("player-name").value.trim()||"Aventureiro";
    const className=document.getElementById("player-class").value;
    loginError.textContent="";
    socket.emit("player:join",{name,className});
  });

  window.addEventListener("keydown",e=>{
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase()===" "?" ":e.key);
    if(e.key===" " && me) attack();
  });
  window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()===" "?" ":e.key));

  document.querySelectorAll("[data-key]").forEach(btn=>{
    const key=btn.dataset.key;
    btn.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(key);});
    ["pointerup","pointerleave","pointercancel"].forEach(type=>btn.addEventListener(type,()=>keys.delete(key)));
  });
  document.getElementById("mobile-attack").addEventListener("click",attack);

  function attack(){
    const now=performance.now();
    if(now-lastAttack<450)return;
    lastAttack=now; attackFlash=160; socket.emit("player:attack");
  }

  document.getElementById("chat-form").addEventListener("submit",e=>{
    e.preventDefault();
    const input=document.getElementById("chat-input");
    if(input.value.trim()) socket.emit("player:chat",input.value.trim());
    input.value="";
  });

  function loop(now){
    if(!me)return;
    const dt=Math.min((now-(loop.last||now))/1000,0.04); loop.last=now;
    let dx=0,dy=0,dir=me.direction||"down";
    if(keys.has("a")||keys.has("ArrowLeft")){dx--;dir="left";}
    if(keys.has("d")||keys.has("ArrowRight")){dx++;dir="right";}
    if(keys.has("w")||keys.has("ArrowUp")){dy--;dir="up";}
    if(keys.has("s")||keys.has("ArrowDown")){dy++;dir="down";}
    const len=Math.hypot(dx,dy)||1;
    me.x=Math.max(24,Math.min(world.width-24,me.x+dx/len*190*dt));
    me.y=Math.max(24,Math.min(world.height-24,me.y+dy/len*190*dt));
    me.direction=dir;

    if(now-lastSent>50 && (dx||dy)){
      socket.emit("player:move",{x:me.x,y:me.y,direction:dir});lastSent=now;
    }
    if(attackFlash>0)attackFlash-=dt*1000;
    camera.x=Math.max(0,Math.min(world.width-VIEW.w,me.x-VIEW.w/2));
    camera.y=Math.max(0,Math.min(world.height-VIEW.h,me.y-VIEW.h/2));
    draw(now);
    requestAnimationFrame(loop);
  }

  function draw(now){
    ctx.fillStyle="#477d48";ctx.fillRect(0,0,VIEW.w,VIEW.h);
    // Grass pixel texture
    for(let y=0;y<VIEW.h;y+=32)for(let x=0;x<VIEW.w;x+=32){
      const wx=Math.floor((x+camera.x)/32),wy=Math.floor((y+camera.y)/32);
      if((wx*17+wy*31)%7===0){ctx.fillStyle="#52864d";ctx.fillRect(x+7,y+9,3,3);}
    }
    // Dirt path
    ctx.fillStyle="#92764c";
    ctx.fillRect(0,VIEW.h*0.58-camera.y%VIEW.h,VIEW.w,38);
    // Trees and rocks
    for(const t of trees){
      const x=t.x-camera.x,y=t.y-camera.y;
      if(x<-40||y<-50||x>VIEW.w+40||y>VIEW.h+50)continue;
      ctx.fillStyle="#493a2b";ctx.fillRect(x-5,y+5,10,18);
      ctx.fillStyle="#245535";ctx.fillRect(x-t.r,y-t.r/2,t.r*2,t.r*1.5);
      ctx.fillStyle="#347344";ctx.fillRect(x-t.r+5,y-t.r/2+4,t.r*2-10,t.r);
    }
    for(const r of rocks){
      const x=r.x-camera.x,y=r.y-camera.y;
      if(x<0||y<0||x>VIEW.w||y>VIEW.h)continue;
      ctx.fillStyle="#777d78";ctx.fillRect(x-7,y-6,15,12);
      ctx.fillStyle="#a2aaa1";ctx.fillRect(x-4,y-5,6,3);
    }
    // Players
    for(const p of players.values()){
      const x=p.x-camera.x,y=p.y-camera.y;
      if(x<-40||y<-50||x>VIEW.w+40||y>VIEW.h+50)continue;
      ctx.fillStyle="#17231a";ctx.fillRect(x-11,y+9,22,5);
      ctx.fillStyle=p.color||"#65a9e8";ctx.fillRect(x-9,y-13,18,25);
      ctx.fillStyle="#e7bd8b";ctx.fillRect(x-7,y-22,14,12);
      ctx.fillStyle="#33251f";ctx.fillRect(x-8,y-24,16,5);
      if(p.id===me.id){ctx.strokeStyle="#f5df8b";ctx.lineWidth=2;ctx.strokeRect(x-12,y-26,24,40);}
      if(p.attackUntil>now){ctx.strokeStyle="#fff1a8";ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,25,0,Math.PI*2);ctx.stroke();}
      ctx.fillStyle="#fff";ctx.font="12px system-ui";ctx.textAlign="center";ctx.fillText(p.name,x,y-32);
      ctx.fillStyle="#d9c48b";ctx.font="10px system-ui";ctx.fillText(p.className,x,y+27);
    }
    if(attackFlash>0){
      const x=me.x-camera.x,y=me.y-camera.y;
      ctx.strokeStyle="#fff0a0";ctx.lineWidth=5;ctx.beginPath();
      const angles={up:-Math.PI/2,down:Math.PI/2,left:Math.PI,right:0};
      ctx.arc(x,y,34,angles[me.direction]-0.8,angles[me.direction]+0.8);ctx.stroke();
    }
    ctx.fillStyle="#15241bcc";ctx.fillRect(12,12,190,42);
    ctx.fillStyle="#f1e6c5";ctx.font="14px system-ui";ctx.textAlign="left";
    ctx.fillText("REINOS DE ÉTER",22,30);ctx.font="11px system-ui";ctx.fillText("Mundo compartilhado",22,46);
  }
})();
