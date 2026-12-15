(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Cada filtro reúne categorías tal como están en el manifiesto */
  const FILTROS = [
    ['todos', 'Todos'],
    ['motion-graphics', 'Motion graphics', ['Motion Graphics', 'Entrevista + Motion Graphics']],
    ['edicion-de-video', 'Edición de video', ['Edición de Video']],
    ['reels-y-redes', 'Reels y redes', ['Reel', 'Redes Sociales']],
    ['cinematicas', 'Cinemáticas', ['Cinemáticas']],
    ['publicidad', 'Publicidad', ['Publicidad']],
    ['video-institucional', 'Video institucional', ['Video Institucional']],
    ['animacion', 'Animación', ['Animación', 'Animación 2D']],
    ['composicion-vfx', 'Composición / VFX', ['Composición / VFX']]
  ];

  /* Acomodo de «Todos»: título, columnas del bloque, columnas de cada pieza horizontal (de 12) y piezas */
  const BLOQUES = [
    ['Distrito Comercial 2·17', 12, 4, 'pregunta-ingeniera-ep3 navidad dos-regalos compra-contado compra-credito explicado-plumon'],
    ['Radwell', 12, 6, 'radwell-animado radwell-redes-sociales radwell-campana radwell-contenido-comercial'],
    ['Gamini TV', 12, 4, 'gamini-palabra-magica gamini-bienvenida gamini-juego-virtual'],
    ['IXT Dental', 6, 6, 'ixt-reel-publicitario ixt-redes-sociales ixt-publicidad-digital'],
    ['Somos Uno', 6, 6, 'somos-uno'],
    ['Cinemáticas y VFX', 12, 4, 'cinematic-unreal nuke-composicion-cinematica cinematic-test espada-en-la-roca nuke-composicion-avanzada cinematicas-unreal'],
    ['Chem Trend', 8, 4, 'chem-trend-institucional cumpleanos-chem-trend'],
    ['Cámara Brasil-México', 4, 4, 'camara-brasil-mexico'],
    ['Spots, mapas y felicitaciones', 12, 3, 'speedway seguros-crmi mapa-san-juan-del-rio cumpleanos-kluber']
  ].map(([titulo, c, h, ids]) => ({ titulo, c, h, ids: ids.split(' ') }));
  const ORDEN = BLOQUES.flatMap(b => b.ids);

  const grid = $('#grid'), busca = $('#q'), sala = $('#sala'), pantalla = $('.pantalla', sala);
  let obras = [], visibles = [], filtro = 'todos';
  let lista = [], actual = 0, origen = null, propia = false;

  const limpio = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, '');
  const el = (tag, clase, texto) => {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  };
  const youtube = u => ((u || '').match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/)([\w-]{11})/) || [])[1];
  const gif = o => (o.gallery || []).find(g => /\.gif$/i.test(g));
  const vertical = o => o.formato === 'vertical';
  const ficha = o => [o.empresa, o.categoria].filter(Boolean).join(' · ');

  /* La tarjeta ya dice el cliente: el título corto no lo repite. El completo está en la vista del proyecto */
  const corto = o => !o.empresa ? o.title :
    o.title.split(/ — | \| /).filter(t => t !== o.empresa).join(' — ') || o.title;

  /* ---------- Galería ---------- */
  function pieza(o) {
    const b = el('button', 'pieza ' + o.formato);
    b.type = 'button';
    b.dataset.obra = o.id;
    b.setAttribute('aria-label', `${o.duracion ? 'Reproducir' : 'Ver'}: ${o.title}. ${ficha(o)}`);
    const m = el('span', 'marco'), i = el('img'), r = el('span', 'rotulo');
    i.loading = 'lazy';
    i.decoding = 'async';
    i.alt = '';
    i.width = vertical(o) ? 720 : 1280;
    i.height = vertical(o) ? 1280 : 720;
    i.src = o.poster;
    m.append(i);
    const quien = el('span', 'quien');
    quien.append(...[o.empresa, o.categoria].filter(Boolean).map(t => el('span', '', t)));
    r.append(el('span', 'nombre', corto(o)), quien);
    if (o.duracion) r.append(el('span', 'reproducir'));
    b.append(m, r);
    b.addEventListener('click', () => abrir(o, visibles, b));
    return b;
  }
  function bloque(titulo, c, h, piezas) {
    const s = el('div', 'bloque');
    s.style.setProperty('--c', c);
    s.style.setProperty('--h', h);
    if (titulo) s.append(el('h3', '', titulo));
    const botones = piezas.map(pieza);
    const altas = botones.filter((b, i) => vertical(piezas[i])), anchas = botones.filter((b, i) => !vertical(piezas[i]));
    if (altas.length % 2) altas[altas.length - 1].classList.add('sola');
    if (anchas.length % 2) anchas[0].classList.add('grande');
    s.append(...botones);
    grid.append(s);
  }
  function galeria() {
    const palabras = limpio(busca.value).split(/\s+/).filter(Boolean);
    const cats = FILTROS.find(f => f[0] === filtro)[2];
    const pasa = o => (!cats || cats.includes(o.categoria)) &&
      palabras.every(p => limpio([o.title, o.empresa, o.categoria].join(' ')).includes(p));
    const por = id => obras.find(o => o.id === id);
    /* Una pieza nueva en el manifiesto aparece al final aunque no tenga bloque */
    const resto = obras.filter(o => !ORDEN.includes(o.id));
    visibles = [...ORDEN.map(por).filter(Boolean), ...resto].filter(pasa);
    grid.replaceChildren();
    if (!cats && !palabras.length) {
      BLOQUES.forEach(b => bloque(b.titulo, b.c, b.h, b.ids.map(por).filter(Boolean)));
      if (resto.length) bloque('Más trabajos', 12, 4, resto);
    } else if (visibles.length) {
      const altas = visibles.filter(vertical), anchas = visibles.filter(o => !vertical(o));
      visibles = [...altas, ...anchas];
      if (altas.length) bloque('', 12, 4, altas);
      if (anchas.length) bloque('', 12, 4, anchas);
    } else {
      const v = el('div', 'vacio', 'Ningún trabajo coincide con esa búsqueda.'), b = el('button', '', `Ver los ${obras.length} trabajos`);
      b.type = 'button';
      b.addEventListener('click', () => { busca.value = ''; filtrar('todos'); busca.focus(); });
      v.append(b);
      grid.append(v);
    }
    $('#projectCount').textContent = visibles.length === 1 ? '1 trabajo' : visibles.length + ' trabajos';
    /* El filtro y la búsqueda quedan en la dirección: sobreviven a recargar y se pueden compartir */
    const u = new URLSearchParams(location.search);
    filtro === 'todos' ? u.delete('categoria') : u.set('categoria', filtro);
    busca.value.trim() ? u.set('q', busca.value.trim()) : u.delete('q');
    const s = u.toString() ? '?' + u : '';
    if (s !== location.search) history.replaceState(history.state, '', location.pathname + s + location.hash);
  }
  function filtrar(f) {
    const fija = $('.barra').getBoundingClientRect().top <= 0;
    filtro = f;
    $$('.filtros button').forEach(b => b.setAttribute('aria-pressed', b.dataset.filtro === f));
    galeria();
    if (fija) $('#galeria').scrollIntoView({ behavior: 'instant' });
  }

  /* ---------- Vista del proyecto: el video se carga hasta que se abre ---------- */
  function proyectar(o, iniciar) {
    const yt = youtube(o.video);
    let m;
    if (yt) {
      m = el('iframe');
      m.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; web-share';
      m.referrerPolicy = 'strict-origin-when-cross-origin';
      m.allowFullscreen = true;
      m.title = o.title;
      m.src = `https://www.youtube.com/embed/${yt}?rel=0&playsinline=1${iniciar ? '&autoplay=1' : ''}`;
    } else if (o.video) {
      m = el('video');
      m.controls = true;
      m.playsInline = true;
      m.poster = o.poster;
      m.src = o.video;
    } else {
      m = el('img');
      m.src = gif(o) || o.poster;
      m.alt = o.title;
    }
    $('video', pantalla)?.pause();
    pantalla.replaceChildren(m);
    sala.classList.toggle('vertical', vertical(o));
    $('.kicker', sala).textContent = [ficha(o), o.duracion].filter(Boolean).join(' · ');
    $('h2', sala).textContent = o.title;
    $('.texto', sala).textContent = o.desc;
    $('.cuenta', sala).textContent = `${actual + 1} de ${lista.length}`;
    $('nav', sala).hidden = lista.length < 2;
    sala.scrollTop = 0;
    if (iniciar && m.play) m.play().catch(() => {}); /* si el navegador lo impide, quedan los controles */
  }
  function mostrar(o, conjunto, boton, iniciar) {
    lista = conjunto.includes(o) ? conjunto : [o];
    actual = lista.indexOf(o);
    origen = boton;
    if (!sala.open) sala.showModal();
    document.documentElement.style.overflow = 'hidden';
    proyectar(o, iniciar);
  }
  /* Abrir suma un paso al historial: el botón Atrás del celular cierra el video y no la página */
  function abrir(o, conjunto, boton) {
    history.pushState({ sala: true }, '', '#' + o.id);
    propia = true;
    mostrar(o, conjunto, boton, true);
  }
  function mover(d) {
    actual = (actual + d + lista.length) % lista.length;
    history.replaceState(history.state, '', '#' + lista[actual].id);
    proyectar(lista[actual], true);
  }
  function cerrar() {
    if (!sala.open) return;
    const atras = propia;
    sala.close();
    if (atras) history.back();
    else history.replaceState(null, '', location.pathname + location.search);
  }
  $('.ant', sala).addEventListener('click', () => mover(-1));
  $('.sig', sala).addEventListener('click', () => mover(1));
  $('.cerrar', sala).addEventListener('click', cerrar);
  sala.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
  sala.addEventListener('click', e => { if (e.target === sala || e.target === pantalla) cerrar(); });
  sala.addEventListener('close', () => {
    pantalla.replaceChildren();
    document.documentElement.style.overflow = '';
    propia = false;
    origen?.focus({ preventScroll: true });
  });

  /* Enlaces directos: edicion.html#navidad abre esa pieza */
  function porEnlace() {
    const o = obras.find(x => x.id === decodeURIComponent(location.hash.slice(1)));
    if (!o) { if (sala.open) sala.close(); return; }
    if (sala.open && lista[actual] === o) return;
    const b = $(`#grid [data-obra="${o.id}"]`);
    if (!sala.open) b?.scrollIntoView({ block: 'center', behavior: 'instant' });
    propia = !!history.state?.sala;
    mostrar(o, visibles, b, false);
  }

  fetch('Edicion/manifest.json?v=' + Date.now(), { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(d => {
      obras = d.projects;
      FILTROS.forEach(([id, nombre, cats]) => {
        const b = el('button', '', nombre);
        b.type = 'button';
        b.dataset.filtro = id;
        b.append(el('span', '', String(cats ? obras.filter(o => cats.includes(o.categoria)).length : obras.length)));
        b.addEventListener('click', () => filtrar(id));
        $('.filtros').append(b);
      });
      const u = new URLSearchParams(location.search), f = u.get('categoria');
      busca.value = u.get('q') || '';
      filtro = FILTROS.some(x => x[0] === f) ? f : 'todos';
      $$('.filtros button').forEach(b => b.setAttribute('aria-pressed', b.dataset.filtro === filtro));
      galeria();
      busca.addEventListener('input', galeria);
      new IntersectionObserver(([e]) => e.target.classList.toggle('fija', !e.isIntersecting && e.boundingClientRect.top < 1),
        { rootMargin: '-1px 0px 0px', threshold: 1 }).observe($('.barra'));
      const tomas = $$('.toma'), seleccion = tomas.map(t => obras.find(o => o.id === t.dataset.obra));
      tomas.forEach((t, i) => t.addEventListener('click', () => abrir(seleccion[i], seleccion, t)));
      if (location.hash === '#reels') $('#galeria').scrollIntoView({ behavior: 'instant' });
      porEnlace();
      addEventListener('popstate', porEnlace);
    })
    .catch(e => {
      console.error('No se pudo cargar Edicion/manifest.json:', e);
      grid.replaceChildren(el('p', 'vacio', 'No se pudieron cargar los trabajos. Recarga la página para intentarlo de nuevo.'));
    });
})();
