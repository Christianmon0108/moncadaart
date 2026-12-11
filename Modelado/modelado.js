(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Tema: misma preferencia que el resto del sitio */
  function pintarTema(t) {
    root.setAttribute('data-theme', t);
    $('meta[name="theme-color"]').content = t === 'dark' ? '#10100e' : '#f6efe5';
    $('#themeIcon').textContent = t === 'dark' ? '☀' : '☾';
    $('#themeText').textContent = t === 'dark' ? 'Claro' : 'Oscuro';
  }
  pintarTema(root.getAttribute('data-theme'));
  $('#themeToggle').addEventListener('click', () => {
    const t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    sessionStorage.setItem('moncada-theme', t);
    pintarTema(t);
  });

  /* Menú móvil */
  const menu = $('#menuToggle'), nav = $('#mainNav');
  const abrir = v => {
    nav.classList.toggle('open', v);
    menu.classList.toggle('active', v);
    menu.setAttribute('aria-expanded', v);
  };
  menu.addEventListener('click', () => abrir(!nav.classList.contains('open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => abrir(false)));
  $('#currentYear').textContent = new Date().getFullYear();

  /* Comparador arcilla / color */
  $$('.compara').forEach(c => $('input', c).addEventListener('input', e => c.style.setProperty('--x', e.target.value + '%')));

  /* Cambio de luz: empieza de noche si la página está en modo oscuro */
  $$('.luces').forEach(l => {
    const botones = $$('.pastillas button', l), fotos = $$('.vista img', l);
    const ver = i => {
      botones.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
      fotos.forEach((f, j) => f.classList.toggle('activa', i === j));
    };
    botones.forEach((b, i) => b.addEventListener('click', () => ver(i)));
    ver(root.getAttribute('data-theme') === 'dark' ? fotos.length - 1 : 0);
  });

  /* Clips: se reproducen en silencio al verse en pantalla */
  if (!quieto) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.muted = true; e.target.play().catch(() => {}); } else e.target.pause();
    }), { threshold: .4 });
    $$('video[data-auto]').forEach(v => io.observe(v));
  }

  /* Visor 3D bajo demanda */
  $$('.visor').forEach(v => $('.btn', v).addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = v.dataset.src;
    f.title = v.dataset.titulo;
    v.replaceChildren(f);
    if (v.requestFullscreen) {
      const p = document.createElement('button');
      p.className = 'btn pantalla';
      p.type = 'button';
      p.textContent = 'Pantalla completa';
      p.onclick = () => document.fullscreenElement ? document.exitFullscreen() : v.requestFullscreen();
      v.append(p);
    }
    f.focus();
  }));

  /* Giro 360° por fotogramas */
  $$('.giro').forEach(g => {
    const n = +g.dataset.n, img = $('img', g);
    const url = k => g.dataset.dir + String(k + 1).padStart(2, '0') + '.webp';
    let i = 0, x0 = null, i0 = 0;
    const ver = k => { i = ((k % n) + n) % n; img.src = url(i); g.setAttribute('aria-valuenow', Math.round(i * 360 / n)); };
    const previas = [];
    new IntersectionObserver((e, o) => {
      if (!e[0].isIntersecting) return;
      o.disconnect();
      for (let k = 0; k < n; k++) { previas[k] = new Image(); previas[k].src = url(k); }
    }, { rootMargin: '300px' }).observe(g);
    g.addEventListener('pointerdown', e => { x0 = e.clientX; i0 = i; g.setPointerCapture(e.pointerId); g.classList.add('usado'); });
    g.addEventListener('pointermove', e => { if (x0 !== null) ver(i0 + Math.round((e.clientX - x0) / g.clientWidth * n)); });
    ['pointerup', 'pointercancel'].forEach(t => g.addEventListener(t, () => { x0 = null; }));
    g.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); g.classList.add('usado'); ver(i + d); }
    });
  });

  /* Ampliar imágenes */
  const todas = $$('.zoom');
  if (!todas.length) return;
  const d = document.createElement('dialog');
  d.className = 'ampliar';
  d.setAttribute('aria-label', 'Imagen ampliada');
  d.innerHTML = '<img alt=""><p></p><button class="cerrar" type="button" aria-label="Cerrar">✕</button><button class="ant" type="button" aria-label="Anterior">←</button><button class="sig" type="button" aria-label="Siguiente">→</button>';
  document.body.append(d);
  let a = 0;
  const ver = k => {
    a = (k + todas.length) % todas.length;
    const alt = $('img', todas[a]).alt;
    $('img', d).src = todas[a].dataset.full;
    $('img', d).alt = alt;
    $('p', d).textContent = alt;
  };
  todas.forEach((z, k) => z.addEventListener('click', () => { ver(k); d.showModal(); document.body.style.overflow = 'hidden'; }));
  d.addEventListener('close', () => { document.body.style.overflow = ''; });
  d.addEventListener('click', e => { if (e.target === d || e.target.tagName === 'IMG' || e.target.className === 'cerrar') d.close(); });
  $('.ant', d).onclick = () => ver(a - 1);
  $('.sig', d).onclick = () => ver(a + 1);
  d.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') ver(a - 1); if (e.key === 'ArrowRight') ver(a + 1); });
})();
