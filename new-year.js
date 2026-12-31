/* TEAM RDM — compte à rebours du Nouvel An et feux d'artifice */
(() => {
  const target = new Date('2027-01-01T00:00:00+01:00').getTime();
  const ids = ['rdmDays','rdmHours','rdmMinutes','rdmSeconds'];
  const nodes = ids.map(id => document.getElementById(id));
  const finalPanel = document.getElementById('rdmNewYearFinal');
  const status = document.getElementById('rdmNewYearStatus');
  const canvas = document.getElementById('rdmFireworks');
  if (nodes.some(node => !node) || !finalPanel || !canvas) return;

  const pad = value => String(value).padStart(2,'0');
  let celebrated = false;
  let animationId = 0;
  let particles = [];
  const ctx = canvas.getContext('2d');
  const colors = ['#7dd3fc','#38bdf8','#ffffff','#a78bfa','#f9a8d4','#fbbf24'];
  function resize(){ canvas.width = window.innerWidth * devicePixelRatio; canvas.height = window.innerHeight * devicePixelRatio; ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0); }
  resize(); window.addEventListener('resize',resize,{passive:true});
  function burst(x,y){
    const color = colors[Math.floor(Math.random()*colors.length)];
    const count = 64;
    for(let i=0;i<count;i++){
      const angle = Math.PI*2*i/count + Math.random()*.08;
      const speed = 1.4 + Math.random()*4.1;
      particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:65+Math.random()*35,max:100,size:1.2+Math.random()*2.2,color,trail:Math.random()>.45});
    }
  }
  let lastBurst = 0;
  function draw(now){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    if(now-lastBurst>720){
      burst(innerWidth*(.14+Math.random()*.72),innerHeight*(.12+Math.random()*.48));
      if(Math.random()>.45) burst(innerWidth*(.15+Math.random()*.7),innerHeight*(.1+Math.random()*.5));
      lastBurst=now;
    }
    particles = particles.filter(p=>p.life>0);
    for(const p of particles){
      p.x+=p.vx; p.y+=p.vy; p.vy+=.018; p.vx*=.992; p.vy*=.992; p.life--;
      ctx.globalAlpha=Math.max(0,p.life/p.max);
      ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill();
      if(p.trail){ctx.globalAlpha*=.25;ctx.fillRect(p.x-p.vx*2,p.y-p.vy*2,1.5,1.5);}
    }
    ctx.globalAlpha=1;
    animationId=requestAnimationFrame(draw);
  }
  function celebrate(){
    if(celebrated) return; celebrated=true;
    finalPanel.hidden=false;
    finalPanel.classList.add('is-revealed');
    status.textContent='Minuit est arrivé ! La meute RDM vous souhaite une excellente année 2027 !';
    canvas.classList.add('is-active');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) animationId=requestAnimationFrame(draw);
  }
  function update(){
    const remaining=Math.max(0,target-Date.now());
    const total=Math.floor(remaining/1000);
    const days=Math.floor(total/86400);
    const hours=Math.floor((total%86400)/3600);
    const minutes=Math.floor((total%3600)/60);
    const seconds=total%60;
    [days,hours,minutes,seconds].forEach((value,index)=>nodes[index].textContent=pad(value));
    if(remaining<=0){celebrate();clearInterval(timer);}
  }
  const timer=setInterval(update,250); update();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) update();});
})();
