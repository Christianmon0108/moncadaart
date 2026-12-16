/* =========================================================
   MONCADAART · PROYECTOS QUE CAMBIAN

   Cada hora toca otra selección, tomada de los manifest.json de las
   seis áreas. Dentro de una visita la selección no cambia: se
   conserva al recargar y al volver de una ficha, y solo se renueva
   tras media hora sin actividad.

   Las tarjetas escritas en index.html son el respaldo: se quedan si
   los manifiestos no cargan o el navegador no ejecuta JavaScript.
   ========================================================= */
(() => {
  'use strict';

  const AREAS = [
    { dir: 'Modelado', page: '3d.html', label: 'Modelado 3D', accion: 'Ver la ficha' },
    { dir: 'Programacion', page: 'programacion.html', label: 'Programación', accion: 'Ver la ficha' },
    { dir: 'Edicion', page: 'edicion.html', label: 'Edición' },
    { dir: 'Marca', page: 'marca.html', label: 'Marca de ropa', accion: 'Ver la ficha' },
    { dir: 'IA', page: 'ia.html', label: 'IA', accion: 'Ver la ficha' },
    { dir: 'Juegos', page: 'juegos.html', label: 'Juegos', accion: 'Jugar' }
  ];

  const ROTATE_WINDOW_MS = 60 * 60 * 1000;
  const VISITA_MS = 30 * 60 * 1000;
  const CLAVE = 'moncada-seleccion';
  const COMPACTAS = 4;

  /* Trabajos con portada para el espacio grande, por su enlace */
  const PRINCIPALES = [
    'Modelado/fantasy-windmill/',
    'edicion.html#nuke-composicion-cinematica',
    'Modelado/fantasy-guitar-house/',
    'edicion.html#espada-en-la-roca',
    'Modelado/z-01/',
    'edicion.html#somos-uno'
  ];

  /* Detalles que el manifiesto no trae: imagen grande, encuadre o nombre corto */
  const AJUSTES = {
    'Modelado/fantasy-windmill/': { grande: 'Modelado/fantasy-windmill/img/hero-golden-hour.webp' },
    'Modelado/fantasy-guitar-house/': { grande: 'Modelado/fantasy-guitar-house/img/portada-atardecer.webp', encuadre: '50% 82%' },
    'edicion.html#somos-uno': { title: 'Somos Uno' },
    'edicion.html#nuke-composicion-cinematica': { title: 'Una nave en París' },
    'edicion.html#espada-en-la-roca': { title: 'La Espada en la Roca' },
    'programacion.html#tus-notas': { title: 'Tus Notas', ventanas: ['Programacion/Notas/Notas_oscuro.png', 'Programacion/Notas/Notas.png'] },
    'Juegos/monky-dreams/index.html': { title: 'Monky Run: El Gran Borrador' }
  };

  const GRID = document.getElementById('project-grid');
  if (!GRID) return;

  /* ---------- Datos ---------- */

  async function loadCategory(area) {
    try {
      const r = await fetch(`${area.dir}/manifest.json`, { cache: 'no-cache' });
      if (!r.ok) return [];
      const data = await r.json();
      return (data.projects || []).map(p => {
        const href = p.href || (p.id ? `${area.page}#${p.id}` : area.page);
        return {
          area, href,
          title: p.title || 'Proyecto',
          desc: p.desc || '',
          img: p.poster || p.cover || '',
          vertical: p.formato === 'vertical',
          accion: area.accion || accion(p),
          ...AJUSTES[href]
        };
      });
    } catch {
      return [];
    }
  }

  /* El botón dice lo que abre la ficha: no todas las de Edición tienen video */
  function accion(p) {
    if (p.video) return 'Ver el video';
    return (p.gallery || []).some(g => /\.gif$/i.test(g)) ? 'Ver la animación' : 'Ver la imagen';
  }

  /* ---------- Rotación ---------- */

  const bucketActual = () => Math.floor(Date.now() / ROTATE_WINDOW_MS);

  function seededShuffle(array, seed) {
    const copy = array.slice();
    let s = seed >>> 0;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = (s >>> 8) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /* Recorre la lista completa antes de repetir: cada hora toca el siguiente */
  const turno = (lista, bucket, semilla) =>
    lista.length ? seededShuffle(lista, semilla)[bucket % lista.length] : null;

  function selectProjects(grupos, bucket) {
    const todos = grupos.flat();
    const usados = new Set();
    const tomar = p => { if (p) usados.add(p); return p; };
    const libres = lista => lista.filter(p => !usados.has(p) && !p.vertical);

    const candidatos = PRINCIPALES.map(h => todos.find(p => p.href === h)).filter(Boolean);
    const principal = tomar(candidatos[bucket % candidatos.length] || libres(todos)[0]);
    const alto = tomar(turno(todos.filter(p => p.vertical), bucket, 7919));

    /* Uno por cada área que falte; los lugares libres van al área con menos presencia */
    const compactas = [];
    grupos.forEach((g, i) => {
      if (g.some(p => usados.has(p))) return;
      const p = tomar(turno(libres(g), bucket, 104729 * (i + 1)));
      if (p) compactas.push(p);
    });
    while (compactas.length < COMPACTAS) {
      const g = grupos.filter(g => libres(g).length)
        .sort((a, b) => a.filter(p => usados.has(p)).length - b.filter(p => usados.has(p)).length)[0];
      if (!g) break;
      compactas.push(tomar(turno(libres(g), bucket, 99991)));
    }
    return { principal, alto, compactas: seededShuffle(compactas, bucket).slice(0, COMPACTAS) };
  }

  /* La hora elegida al llegar se mantiene mientras siga la visita */
  function leerVisita() {
    try {
      const v = JSON.parse(sessionStorage.getItem(CLAVE));
      return v && Date.now() - v.visto < VISITA_MS ? v.bucket : null;
    } catch { return null; }
  }
  function guardarVisita(bucket) {
    try { sessionStorage.setItem(CLAVE, JSON.stringify({ bucket, visto: Date.now() })); } catch { /* sin almacenamiento */ }
  }

  /* ---------- Tarjetas ---------- */

  const el = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto) n.textContent = texto;
    return n;
  };

  function imagen(src, alt) {
    const i = el('img');
    i.loading = 'lazy';
    i.decoding = 'async';
    i.alt = alt;
    i.src = src;
    return i;
  }

  function tarjeta(p, clase) {
    const a = el('a', `destacado ${clase}`.trim());
    a.href = p.href;
    const titulo = p.title.replace(/^[^\p{L}\p{N}¿¡]+/u, '');

    const marco = el('span', 'marco');
    if (p.ventanas) {
      const v = el('span', 'ventanas');
      v.append(...p.ventanas.map(src => imagen(src, '')));
      marco.append(v);
    } else {
      const i = imagen((clase === 'principal' && p.grande) || p.img, '');
      if (p.encuadre && clase === 'principal') i.style.objectPosition = p.encuadre;
      marco.append(i);
    }

    const datos = el('span', 'datos');
    datos.append(el('small', '', p.area.label), el('strong', '', titulo));
    if (clase) datos.append(el('span', 'que', p.desc));
    const em = el('em', '', `${p.accion} `);
    const flecha = el('i', '', '→');
    flecha.setAttribute('aria-hidden', 'true');
    em.append(flecha);
    datos.append(em);

    a.append(marco, datos);
    return a;
  }

  function render({ principal, alto, compactas }) {
    const pareja = el('div', 'pareja');
    pareja.append(tarjeta(principal, 'principal'), tarjeta(alto, 'alto'));
    GRID.replaceChildren(pareja, ...compactas.map(p => tarjeta(p, '')));
  }

  /* ---------- Inicio ---------- */

  GRID.classList.add('cargando');
  Promise.all(AREAS.map(loadCategory)).then(grupos => {
    let bucket = leerVisita() ?? bucketActual();
    const mostrar = () => {
      const s = selectProjects(grupos, bucket);
      if (s.principal && s.alto) render(s);
      guardarVisita(bucket);
    };
    mostrar();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return guardarVisita(bucket);
      /* Al volver tras una ausencia larga empieza otra visita */
      if (leerVisita() === null && bucket !== bucketActual()) {
        bucket = bucketActual();
        mostrar();
      }
    });
    addEventListener('pagehide', () => guardarVisita(bucket));
  }).finally(() => GRID.classList.remove('cargando'));
})();
