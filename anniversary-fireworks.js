(() => {
  const canvas = document.getElementById("anniversaryFireworks");
  const section = document.getElementById("anniversaireRDM");
  if (!canvas || !section) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0, height = 0, particles = [], lastBurst = 0;
  const colors = ["#55cfff", "#168cff", "#b8efff", "#ffffff", "#2878ff"];

  function resize() {
    const rect = section.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(x, y) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    const count = 34 + Math.floor(Math.random() * 18);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.1 + Math.random() * 3.2;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 48 + Math.random() * 25,
        maxLife: 73,
        size: 1 + Math.random() * 2,
        color
      });
    }
  }

  function frame(time) {
    ctx.clearRect(0, 0, width, height);
    if (time - lastBurst > 850) {
      burst(width * (.16 + Math.random() * .68), height * (.15 + Math.random() * .48));
      lastBurst = time;
    }
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += .025;
      p.vx *= .99;
      p.life--;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });
  requestAnimationFrame(frame);
})();
