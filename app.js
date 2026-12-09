const app = document.querySelector('#app');

const trophy = `<svg class="trophy" viewBox="0 0 90 120" aria-hidden="true"><defs><linearGradient id="g"><stop stop-color="#90642a"/><stop offset=".5" stop-color="#ffe6a8"/><stop offset="1" stop-color="#b68b42"/></linearGradient></defs><g fill="url(#g)"><circle cx="45" cy="13" r="10"/><path d="M33 27 Q45 22 57 27 L60 48 51 68 51 99 39 99 39 68 30 48Z"/><rect x="43" y="32" width="4" height="65" fill="#916b32"/><ellipse cx="45" cy="100" rx="25" ry="6"/><rect x="20" y="100" width="50" height="10"/><ellipse cx="45" cy="110" rx="25" ry="5"/></g></svg>`;

function render() {
  const route = location.hash.slice(1) || 'inicio';

  if (route === 'admin') {
    renderAdmin();
    return;
    }
    
    if (route === 'votar') {
    renderVoting();
    return;
    }

    if (route === 'ceremonia') {
    renderCeremony();
    return;
    }

  if (route === 'votar' || route === 'admin' || route === 'ceremonia') {
    const titles = {
      votar: 'Acceso a votaciones',
      admin: 'Administración',
      ceremonia: 'La gran ceremonia'
    };

    app.innerHTML = `<section class="panel"><div class="eyebrow">Papu Awards 2026</div><h2>${titles[route]}</h2><p class="notice">${route === 'ceremonia' ? 'La ceremonia todavía no está disponible.' : 'Esta sección se conectará a Supabase en la siguiente fase. Por ahora no solicita ni guarda credenciales.'}</p><a class="back" href="#inicio">← Volver al inicio</a></section>`;
    return;
  }

  app.innerHTML = `<section class="hero">${trophy}<div class="eyebrow">Premiación anual</div><h1>THE PAPU<br>AWARDS</h1><div class="year">2026</div><div class="rule"></div><p>Un año de historias. Una noche de ganadores.</p><div class="actions"><a class="button" href="#votar">Entrar a votar</a><button class="secondary" disabled>🔒 Ver ceremonia</button></div><div class="status">Próximamente · Votaciones aún no habilitadas</div></section>`;
}

window.addEventListener('hashchange', render);
render();

const canvas = document.querySelector('#dust');
const ctx = canvas.getContext('2d');

let w;
let h;
let particles = [];

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);

  w = innerWidth;
  h = innerHeight;
  canvas.width = w * d;
  canvas.height = h * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  particles = Array.from({ length: 65 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.4 + Math.random() * 1.5,
    s: 0.1 + Math.random() * 0.35,
    a: Math.random() * 0.5
  }));

  if (reduced) draw();
}

function draw() {
  ctx.clearRect(0, 0, w, h);

  for (const p of particles) {
    ctx.fillStyle = `rgba(232,193,116,${p.a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();

    if (!reduced) {
      p.y -= p.s;
      if (p.y < 0) p.y = h;
    }
  }

  if (!reduced) requestAnimationFrame(draw);
}

addEventListener('resize', resize);
resize();

if (!reduced) draw();
