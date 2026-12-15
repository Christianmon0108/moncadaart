(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const GRUPOS = [
    ['narrativa', 'Historias y entrevistas'],
    ['reels', 'Reels y comerciales'],
    ['motion', 'Motion graphics'],
    ['cine', 'Cinemáticas y VFX']
  ];
  const TOPE = 12;
  const abiertos = new Set();
  let obras = [], filtro = 'todo', lista = [], actual = 0, origen = null;

  const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const el = (tag, clase, texto) => {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  };
  const youtube = u => (u.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/)([\w-]{11})/) || [])[1];

  /* Portada con nombre: la misma pieza en las fichas y en la galería */
  function pieza(o, grupo) {
    const b = el('button', 'pieza ' + o.formato);
    b.type = 'button';
    b.dataset.obra = o.id;
    b.setAttribute('aria-label', (o.video ? 'Reproducir: ' : 'Ver: ') + o.title);
    const m = el('span', 'marco'), i = el('img');
    i.loading = 'lazy';
    i.decoding = 'async';
    i.alt = '';
    i.width = o.formato === 'vertical' ? 720 : 1280;
    i.height = o.formato === 'vertical' ? 1280 : 720;
    i.src = o.poster;
    m.append(i, el('span', 'tiempo' + (o.video ? '' : ' fija'), o.video ? o.duracion : 'Imagen'));
    b.append(m, el('span', 'nombre', o.title), el('span', 'quien', o.empresa || o.categoria));
    b.addEventListener('click', () => abrir(o, grupo, b));
    return b;
  }

  /* Galería */
  function galeria() {
    const q = limpio($('#q').value.trim());
    const ver = obras.filter(o => (filtro === 'todo' || o.grupo === filtro) &&
      (!q || limpio([o.title, o.desc, o.categoria, o.empresa].join(' ')).includes(q)));
    const caja = $('#grid');
    caja.replaceChildren();
    $('#projectCount').textContent = ver.length === 1 ? '1 trabajo' : ver.length + ' trabajos';
    GRUPOS.forEach(([id, nombre]) => {
      const g = ver.filter(o => o.grupo === id);
      if (!g.length) return;
      const s = el('div', 'grupo'), t = el('div', 'titulo');
      t.append(el('h2', '', nombre), el('span', '', String(g.length)));
      s.append(t);
      const todo = q || filtro !== 'todo' || abiertos.has(id);
      const altas = g.filter(o => o.formato === 'vertical'), anchas = g.filter(o => o.formato !== 'vertical');
      const orden = id === 'motion' || id === 'reels' ? [altas, anchas] : [anchas, altas];
      let ocultas = 0;
      orden.forEach(l => {
        if (!l.length) return;
        const r = el('div', l === altas ? 'altas' : 'anchas');
        const n = todo ? l.length : Math.min(l.length, l === altas ? TOPE : 6);
        ocultas += l.length - n;
        r.append(...l.slice(0, n).map(o => pieza(o, g)));
        s.append(r);
      });
      if (ocultas) {
        const b = el('button', 'mas', `Ver ${ocultas} más`);
        b.type = 'button';
        b.addEventListener('click', () => {
          const antes = $$('.pieza', s).map(p => p.dataset.obra);
          abiertos.add(id);
          galeria();
          $$('#grid .pieza').find(p => g.some(o => o.id === p.dataset.obra) && !antes.includes(p.dataset.obra))?.focus({ preventScroll: true });
        });
        s.append(b);
      }
      caja.append(s);
    });
    if (!ver.length) caja.append(el('p', 'vacio', 'No hay trabajos con esa búsqueda. Prueba con una empresa o con otra palabra.'));
  }
  function filtrar(f) {
    filtro = f;
    $$('.filtros button').forEach(b => b.setAttribute('aria-pressed', b.dataset.filtro === f));
    galeria();
  }

  /* Sala de proyección */
  const sala = $('#sala'), pantalla = $('.pantalla', sala);
  function proyectar(o, iniciar) {
    const yt = youtube(o.video);
    let m;
    if (yt) {
      m = el('iframe');
      m.src = `https://www.youtube.com/embed/${yt}?rel=0&playsinline=1${iniciar ? '&autoplay=1' : ''}`;
      m.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; web-share';
      m.referrerPolicy = 'strict-origin-when-cross-origin';
      m.allowFullscreen = true;
      m.title = o.title;
    } else if (o.video) {
      m = el('video');
      m.controls = true;
      m.playsInline = true;
      m.poster = o.poster;
      m.src = o.video;
    } else {
      m = el('img');
      m.src = o.poster;
      m.alt = o.title;
    }
    $('video', pantalla)?.pause();
    pantalla.replaceChildren(m);
    sala.classList.toggle('vertical', o.formato === 'vertical');
    $('.kicker', sala).textContent = [o.empresa, o.categoria].filter(Boolean).join(' · ');
    $('h2', sala).textContent = o.title;
    $('.texto', sala).textContent = o.desc;
    $('.cuenta', sala).textContent = `${actual + 1} de ${lista.length}`;
    $('nav', sala).hidden = lista.length < 2;
    sala.scrollTop = 0;
    history.replaceState(null, '', '#' + o.id);
    /* Si el navegador no deja iniciar solo, quedan los controles */
    if (iniciar && m.play) m.play().catch(() => {});
  }
  function abrir(o, grupo, boton, iniciar = true) {
    lista = grupo && grupo.length ? grupo : [o];
    actual = Math.max(0, lista.indexOf(o));
    origen = boton || null;
    if (!sala.open) sala.showModal();
    document.body.style.overflow = 'hidden';
    proyectar(lista[actual], iniciar);
  }
  const mover = d => { actual = (actual + d + lista.length) % lista.length; proyectar(lista[actual], true); };
  $('.ant', sala).addEventListener('click', () => mover(-1));
  $('.sig', sala).addEventListener('click', () => mover(1));
  $('.cerrar', sala).addEventListener('click', () => sala.close());
  sala.addEventListener('click', e => { if (e.target === sala || e.target === pantalla) sala.close(); });
  sala.addEventListener('close', () => {
    pantalla.replaceChildren();
    document.body.style.overflow = '';
    history.replaceState(null, '', location.pathname + location.search);
    origen?.focus({ preventScroll: true });
  });

  /* Enlaces directos: edicion.html#navidad abre esa pieza */
  function porEnlace() {
    const o = obras.find(x => x.id === decodeURIComponent(location.hash.slice(1)));
    if (!o) return;
    const b = $(`[data-obra="${o.id}"]`);
    b?.scrollIntoView({ block: 'center', behavior: 'instant' });
    abrir(o, obras.filter(x => x.grupo === o.grupo), b, false);
  }

  fetch('Edicion/manifest.json?v=' + Date.now(), { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(d => {
      obras = d.projects;
      const de = ids => ids.split(' ').map(id => obras.find(o => o.id === id)).filter(Boolean);
      $$('[data-piezas]').forEach(c => { const g = de(c.dataset.piezas); c.append(...g.map(o => pieza(o, g))); });
      $$('.toma').forEach(t => {
        const g = de(t.dataset.lista || t.dataset.obra), o = g.find(x => x.id === t.dataset.obra);
        t.addEventListener('click', () => abrir(o, g, t));
      });
      $$('[data-buscar]').forEach(a => {
        const n = obras.filter(o => o.empresa === a.dataset.buscar).length;
        a.textContent = `Ver los ${n} videos`;
        a.addEventListener('click', () => { $('#q').value = a.dataset.buscar; filtrar('todo'); });
      });
      $$('.filtros button').forEach(b => b.addEventListener('click', () => filtrar(b.dataset.filtro)));
      $('#q').addEventListener('input', galeria);
      galeria();
      if (location.hash === '#reels') $('#reels').scrollIntoView();
      porEnlace();
      addEventListener('hashchange', porEnlace);
    })
    .catch(e => {
      console.error('No se pudo cargar Edicion/manifest.json:', e);
      $('#grid').replaceChildren(el('p', 'vacio', 'No se pudieron cargar los trabajos. Recarga la página para intentarlo de nuevo.'));
    });
})();
