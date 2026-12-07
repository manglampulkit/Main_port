(() => {
  const R = document.documentElement;
  R.classList.add('js');
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tb = document.querySelector('#tb');
  try {
    const saved = localStorage.getItem('portfolio_theme');
    if (saved === 'dark' || saved === 'light') R.dataset.theme = saved;
  } catch {}
  tb?.addEventListener('click', () => {
    const dark = R.dataset.theme === 'dark' || (!R.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    R.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('portfolio_theme', R.dataset.theme); } catch {}
  });
  const prog = document.querySelector('#prog');
  const onScroll = () => {
    const remaining = R.scrollHeight - innerHeight;
    prog?.style.setProperty('--p', remaining > 0 ? Math.min(1, scrollY / remaining).toFixed(4) : 0);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    }), { threshold: 0.08 });
    document.querySelectorAll('.rv').forEach((el) => io.observe(el));
  } else document.querySelectorAll('.rv').forEach((el) => el.classList.add('in'));
  if (!rm) {
    const canvas = document.createElement('canvas');
    canvas.className = 'constellation';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d');
    const cursor = document.createElement('div');
    cursor.className = 'cursor-orbit';
    cursor.setAttribute('aria-hidden', 'true');
    document.body.append(cursor);

    const mouse = { x: -1000, y: -1000 };
    let dots = [];

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const height = innerHeight;
      canvas.width = innerWidth * dpr;
      canvas.height = height * dpr;
      canvas.style.width = innerWidth + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dots = [];
      const count = innerWidth < 700 ? 40 : 92;
      const clusterCount = innerWidth < 700 ? 7 : 10;
      for (let i = 0; i < count; i++) {
        const cluster = i % clusterCount;
        const cx = innerWidth * (0.06 + (cluster * (0.88 / (clusterCount - 1))));
        const cy = height * (0.05 + ((i * 0.087) % 0.82));
        const spread = innerWidth < 700 ? 78 : 125;
        dots.push({
          ox: cx + (Math.random() - 0.5) * spread,
          oy: cy + (Math.random() - 0.5) * spread,
          x: 0,
          y: 0,
          r: 1.05 + Math.random() * 1.25,
          cluster,
          vx: (Math.random() - 0.5) * 0.08,
          vy: (Math.random() - 0.5) * 0.08,
          floatPhase: Math.random() * Math.PI * 2
        });
        dots[i].x = dots[i].ox;
        dots[i].y = dots[i].oy;
      }
    };

    addEventListener('resize', resize);
    resize();

    addEventListener('pointermove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      cursor.style.transform = `translate3d(${e.clientX - 20}px, ${e.clientY - 20}px, 0)`;
      cursor.classList.add('active');
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => {
      mouse.x = mouse.y = -1000;
      cursor.classList.remove('active');
    });

    document.addEventListener('pointerover', (e) => {
      cursor.classList.toggle('over-link', !!e.target.closest?.('a, button, .card, .cap > div, .tl li'));
    });

    const draw = (time = 0) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const color = getComputedStyle(R).getPropertyValue('--fg').trim() || '#9099b0';

      dots.forEach((d) => {
        const dx = d.x - mouse.x;
        const dy = d.y - mouse.y;
        const md = Math.hypot(dx, dy);
        if (md > 0 && md < 170) {
          const force = (170 - md) / 170;
          d.vx += (dx / md) * force * 2.2;
          d.vy += (dy / md) * force * 2.2;
        }
        d.vx *= 0.94;
        d.vy *= 0.94;
        d.vx += Math.cos(time * 0.00018 + d.floatPhase) * 0.004;
        d.vy += Math.sin(time * 0.00016 + d.floatPhase) * 0.004;
        d.vx *= 0.985;
        d.vy *= 0.985;
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < -20 || d.x > innerWidth + 20 || d.y < -20 || d.y > innerHeight + 20) {
          const clusterCount = innerWidth < 700 ? 7 : 10;
          const cluster = d.cluster % clusterCount;
          const cx = innerWidth * (0.06 + (cluster * (0.88 / (clusterCount - 1))));
          const cy = Math.random() * innerHeight;
          const spread = innerWidth < 700 ? 78 : 125;
          d.vx = (Math.random() - 0.5) * 0.12;
          d.vy = (Math.random() - 0.5) * 0.12;
          d.x = cx + (Math.random() - 0.5) * spread;
          d.y = cy + (Math.random() - 0.5) * spread;
          d.x = Math.max(8, Math.min(innerWidth - 8, d.x));
          d.y = Math.max(8, Math.min(innerHeight - 8, d.y));
        }
      });

      ctx.lineWidth = 0.65;
      ctx.strokeStyle = color;
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const a = dots[i];
          const b = dots[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          const midpointX = (a.x + b.x) / 2;
          const midpointY = (a.y + b.y) / 2;
          const nearCursor = Math.hypot(midpointX - mouse.x, midpointY - mouse.y) < 180;

          const sameClusterRange = dist < 118;
          const crossClusterRange = dist < 92;
          if ((a.cluster === b.cluster && sameClusterRange) || (crossClusterRange && nearCursor)) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.globalAlpha = nearCursor ? 0.38 : 0.18;
            ctx.stroke();
          }
        }
      }

      dots.forEach((d) => {
        const md = Math.hypot(d.x - mouse.x, d.y - mouse.y);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = md < 145 ? 'hsl(165 80% var(--l))' : color;
        ctx.globalAlpha = md < 170 ? 0.78 : 0.38;
        ctx.fill();
      });

      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };

    requestAnimationFrame(draw);
  }
})();
