/* TEAM RDM — ciel de feux d'artifice et passages du loup */
(() => {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.getElementById('rdm-sky-effects')) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'rdm-sky-effects'; canvas.setAttribute('aria-hidden','true');
  const wolf = document.createElement('img');
  wolf.id = 'rdm-wolf-apparition'; wolf.src = 'assets/wolf-logo.png';
  wolf.alt = ''; wolf.setAttribute('aria-hidden','true');
  document.body.append(canvas, wolf);
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  let w=0,h=0,particles=[],last=0,raf=0;
  const palette=['#4bd5ff','#168cff','#b58cff','#ffffff','#62f5ff','#ffdb8a'];
  function resize(){const d=Math.min(devicePixelRatio||1,1.7);w=innerWidth;h=innerHeight;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0)}
  function burst(x,y){const color=palette[Math.floor(Math.random()*palette.length)];const count=42+Math.floor(Math.random()*24);for(let i=0;i<count;i++){const a=Math.PI*2*i/count+Math.random()*.12,s=1.1+Math.random()*3.1;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:55+Math.random()*30,max:85,size:1+Math.random()*1.8,color})}}
  function frame(t){ctx.clearRect(0,0,w,h);if(t-last>1450){burst(w*(.12+Math.random()*.76),h*(.12+Math.random()*.52));last=t}particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.018;p.vx*=.991;p.life--;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.shadowBlur=12;ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;raf=requestAnimationFrame(frame)}
  resize();addEventListener('resize',resize,{passive:true});raf=requestAnimationFrame(frame);
  function wolfPass(){wolf.classList.remove('rdm-wolf-show');void wolf.offsetWidth;wolf.classList.add('rdm-wolf-show')}
  setTimeout(wolfPass,1800);setInterval(wolfPass,14500);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf)}else{last=performance.now();raf=requestAnimationFrame(frame)}});
})();
