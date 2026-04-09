
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    injectDOM();
    cursor();
    particles();
    navbar();
    mobileMenu();
    typewriter();
    counters();
    reveals();
    ripples();
    activeNav();
    hoverCursor();
    clickBurst();
    accordion();
    easterEggs();
  }

  function injectDOM() {
    const svgCorner = `<svg viewBox="0 0 48 48" fill="none"><polyline points="48,0 0,0 0,48" stroke="#d42b31" stroke-width="1.5" opacity=".8"/><polyline points="40,0 0,0 0,40" stroke="#d42b31" stroke-width=".5" opacity=".35"/></svg>`;
    const els = `
      <div id="cursor"></div>
      <div id="cursor-ring"></div>
      <canvas id="particle-canvas"></canvas>
      <div class="scanlines"></div>
      <div class="scan-beam"></div>
      <div class="corner-deco tl">${svgCorner}</div>
      <div class="corner-deco br">${svgCorner}</div>
      <div class="corner-deco tr">${svgCorner}</div>
      <div class="corner-deco bl">${svgCorner}</div>`;
    const w = document.createElement('div');
    w.innerHTML = els;
    while (w.firstChild) document.body.insertBefore(w.firstChild, document.body.firstChild);
  }

  function cursor() {
    const dot = document.getElementById('cursor');
    const ring = document.getElementById('cursor-ring');
    if (!dot || !ring) return;
    let mx = 0, my = 0, rx = 0, ry = 0;
    document.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.left = mx + 'px'; dot.style.top = my + 'px';
    });
    document.addEventListener('mousedown', () => document.body.classList.add('cursor-click'));
    document.addEventListener('mouseup', () => document.body.classList.remove('cursor-click'));
    (function anim() {
      rx += (mx - rx) * .11; ry += (my - ry) * .11;
      ring.style.left = Math.round(rx) + 'px'; ring.style.top = Math.round(ry) + 'px';
      requestAnimationFrame(anim);
    })();
  }

  function hoverCursor() {
    document.addEventListener('mouseover', e => {
      const t = e.target.closest('a,button,.btn,.info-card,.rule-btn,.supporter-card,.nav-link,.scroll-btn,.card-icon');
      document.body.classList.toggle('cursor-hover', !!t);
    });
  }

  function particles() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, pts = [], mx = -999, my = -999;

    function resize() { W = canvas.width = innerWidth; H = canvas.height = innerHeight; build(); }

    function build() {
      pts = [];
      const N = Math.min(Math.floor(W * H / 8000), 95);
      for (let i = 0; i < N; i++) pts.push(mkPt());
    }

    function mkPt() {
      return {
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .42, vy: (Math.random() - .5) * .42,
        r: Math.random() * 1.3 + .3,
        a: Math.random() * .65 + .12,
        red: Math.random() > .78,
        ph: Math.random() * Math.PI * 2,
        ps: Math.random() * .018 + .004
      };
    }

    document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

    function draw() {
      ctx.fillStyle = 'rgba(6,4,12,.13)'; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 108) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(212,43,49,${(1 - d / 108) * .1})`;
            ctx.lineWidth = .4;
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
        const dx2 = pts[i].x - mx, dy2 = pts[i].y - my;
        const d2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
        if (d2 < 145) {
          const f = .26 * (1 - d2 / 145);
          pts[i].vx -= (dx2 / d2) * f; pts[i].vy -= (dy2 / d2) * f;
        }
        pts[i].ph += pts[i].ps;
        const a = pts[i].a * (.35 + .65 * Math.sin(pts[i].ph));
        ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, pts[i].r, 0, Math.PI * 2);
        ctx.fillStyle = pts[i].red ? `rgba(212,43,49,${a})` : `rgba(244,240,255,${a * .45})`;
        ctx.fill();
        pts[i].x += pts[i].vx; pts[i].y += pts[i].vy;
        pts[i].vx *= .993; pts[i].vy *= .993;
        if (pts[i].x < 0 || pts[i].x > W) pts[i].vx *= -1;
        if (pts[i].y < 0 || pts[i].y > H) pts[i].vy *= -1;
      }
      requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize);
    resize(); draw();
  }

  function navbar() {
    const nav = document.getElementById('mainNav');
    if (!nav) return;
    window.addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 40), { passive: true });
  }

  function mobileMenu() {
    const tog = document.getElementById('navToggler');
    const nav = document.getElementById('navbarNav');
    if (!tog || !nav) return;
    tog.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      const sp = tog.querySelectorAll('span');
      sp[0].style.transform = open ? 'translateY(7px) rotate(45deg)' : '';
      sp[1].style.opacity   = open ? '0' : '';
      sp[2].style.transform = open ? 'translateY(-7px) rotate(-45deg)' : '';
    });
    document.addEventListener('click', e => {
      if (!document.getElementById('mainNav')?.contains(e.target)) {
        nav.classList.remove('open');
        tog.querySelectorAll('span').forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
      }
    });
  }
  function typewriter() {
    const el = document.getElementById('typed');
    if (!el) return;
    const phrases = [
      'عيش حياتك كما تريد ...',
      'ابنِ شخصيتك من الصفر ...',
      'أفضل تجربة رول بلاي ...',
      'مجتمع يستحق الانضمام ...'
    ];
    let pi = 0, ci = 0, del = false;
    function type() {
      const ph = phrases[pi];
      if (!del) {
        el.textContent = ph.slice(0, ++ci);
        if (ci === ph.length) { del = true; setTimeout(type, 1900); return; }
        setTimeout(type, 62 + Math.random() * 36);
      } else {
        el.textContent = ph.slice(0, --ci);
        if (ci === 0) { del = false; pi = (pi + 1) % phrases.length; setTimeout(type, 380); return; }
        setTimeout(type, 26);
      }
    }
    setTimeout(type, 900);
  }

  function counters() {
    document.querySelectorAll('.stat-num[data-count]').forEach(el => {
      const io = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const target = +el.dataset.count;
        const suffix = el.dataset.suffix || '';
        let cur = 0;
        const step = target / 58;
        const t = setInterval(() => {
          cur = Math.min(cur + step, target);
          el.textContent = Math.floor(cur) + (cur >= target ? suffix : '');
          if (cur >= target) clearInterval(t);
        }, 17);
      }, { threshold: .5 });
      io.observe(el);
    });
  }

  function reveals() {
    const io = new IntersectionObserver(entries => {
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          setTimeout(() => e.target.classList.add('visible'), i * 75);
          io.unobserve(e.target);
        }
      });
    }, { threshold: .1 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }

  function ripples() {
    document.addEventListener('click', e => {
      const btn = e.target.closest('.btn');
      if (!btn) return;
      const r = document.createElement('span');
      r.className = 'ripple-el';
      const d = Math.max(btn.clientWidth, btn.clientHeight);
      const rect = btn.getBoundingClientRect();
      r.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX-rect.left-d/2}px;top:${e.clientY-rect.top-d/2}px`;
      btn.appendChild(r);
      setTimeout(() => r.remove(), 600);
    });
  }

  function activeNav() {
    const path = location.pathname;
    document.querySelectorAll('.nav-link').forEach(a => {
      if (a.getAttribute('href') === path) a.classList.add('active');
    });
  }

  function clickBurst() {
    document.addEventListener('click', e => {
      if (e.target.closest('.btn,.rule-btn,a,button')) return;
      for (let i = 0; i < 5; i++) {
        const d = document.createElement('div');
        const angle = Math.random() * Math.PI * 2;
        const dist  = 26 + Math.random() * 34;
        d.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px;width:3px;height:3px;border-radius:50%;background:#d42b31;pointer-events:none;z-index:9996;transition:all .55s cubic-bezier(.2,1,.3,1)`;
        document.body.appendChild(d);
        requestAnimationFrame(() => {
          d.style.transform = `translate(${Math.cos(angle)*dist}px,${Math.sin(angle)*dist}px)`;
          d.style.opacity = '0';
        });
        setTimeout(() => d.remove(), 580);
      }
    });
  }

  function accordion() {
    document.addEventListener('click', e => {
      const btn = e.target.closest('.rule-btn');
      if (!btn) return;
      const body   = btn.nextElementSibling;
      const isOpen = body && body.classList.contains('open');
      document.querySelectorAll('.rule-body.open').forEach(b => {
        b.classList.remove('open');
        b.previousElementSibling?.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen && body) {
        body.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        setTimeout(() => body.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
      }
    });
  }

  
  function easterEggs() {
    konamiCode();
    titleClickEgg();
    typeSecret();
  }

  function konamiCode() {
    const seq = [38,38,40,40,37,39,37,39,66,65];
    let idx = 0;
    document.addEventListener('keydown', e => {
      idx = e.keyCode === seq[idx] ? idx + 1 : 0;
      if (idx === seq.length) { idx = 0; showAsciiEgg(); }
    });
  }

  function titleClickEgg() {
    const title = document.querySelector('.hero-title');
    if (!title) return;
    let n = 0, t;
    title.addEventListener('click', () => {
      n++; clearTimeout(t); t = setTimeout(() => n = 0, 1400);
      if (n >= 5) { n = 0; startMatrix(); }
    });
  }

  function typeSecret() {
    let buf = '';
    document.addEventListener('keypress', e => {
      buf = (buf + e.key.toLowerCase()).slice(-5);
      if (buf === 'trust') { buf = ''; startMatrix(); }
    });
  }

  const ASCII = `
████████╗██████╗ ██╗   ██╗███████╗████████╗
╚══██╔══╝██╔══██╗██║   ██║██╔════╝╚══██╔══╝
   ██║   ██████╔╝██║   ██║███████╗   ██║   
   ██║   ██╔══██╗██║   ██║╚════██║   ██║   
   ██║   ██║  ██║╚██████╔╝███████║   ██║   
   ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝   ╚═╝  
       C F W  ·  R O L E P L A Y  ·  سر`;

  function showAsciiEgg() {
    let ov = document.getElementById('trust-egg');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'trust-egg';
      ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(6,4,12,.97);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .4s;cursor:pointer';
      ov.innerHTML = `<div style="text-align:center;padding:40px">
        <pre style="font-family:'Share Tech Mono',monospace;font-size:12px;line-height:1.55;color:#d42b31;text-shadow:0 0 14px rgba(212,43,49,.7);white-space:pre">${ASCII}</pre>
        <p style="color:rgba(244,240,255,.3);margin-top:28px;font-size:10px;letter-spacing:3px;text-transform:uppercase">لقد وجدت السر المخفي 🎮  ·  انقر للإغلاق</p>
      </div>`;
      ov.addEventListener('click', () => { ov.style.opacity = '0'; setTimeout(() => ov.remove(), 400); });
      document.body.appendChild(ov);
    }
    requestAnimationFrame(() => ov.style.opacity = '1');
  }

  let matrixRunning = false;
  function startMatrix() {
    if (matrixRunning) return;
    matrixRunning = true;
    const mc = document.createElement('canvas');
    mc.style.cssText = 'position:fixed;inset:0;z-index:9995;pointer-events:none;opacity:0;transition:opacity .5s';
    document.body.appendChild(mc);
    mc.width = innerWidth; mc.height = innerHeight;
    const mctx = mc.getContext('2d');
    const cols = Math.floor(mc.width / 14);
    const drops = Array(cols).fill(1);
    const chars = 'TRUSTCFW01アラビック信頼ترست'.split('');
    mctx.fillStyle = 'rgba(6,4,12,1)'; mctx.fillRect(0, 0, mc.width, mc.height);
    requestAnimationFrame(() => mc.style.opacity = '1');
    const loop = () => {
      if (!matrixRunning) return;
      mctx.fillStyle = 'rgba(6,4,12,.06)'; mctx.fillRect(0, 0, mc.width, mc.height);
      mctx.fillStyle = '#d42b31'; mctx.font = '13px monospace';
      drops.forEach((y, i) => {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        mctx.fillText(ch, i * 14, y * 14);
        if (y * 14 > mc.height && Math.random() > .97) drops[i] = 0;
        drops[i]++;
      });
      requestAnimationFrame(loop);
    };
    loop();
    setTimeout(() => {
      matrixRunning = false;
      mc.style.opacity = '0';
      setTimeout(() => mc.remove(), 500);
    }, 4500);
  }

})();
