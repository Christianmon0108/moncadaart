/* Comparador «Del concepto al volumen».
   Para sumar una obra, agrega en manifest.json, dentro de su proyecto:
     "comparador": { "arcilla": "ruta.webp", "final": "ruta.webp", "texto": "…" }
   Las dos imágenes deben salir de la misma cámara. No hace falta tocar nada más. */
(() => {
  const caja = document.querySelector('[data-comparador]');
  if (!caja) return;

  const ESPERA = 10000;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const visor = caja.querySelector('.compara');
  const barra = visor.querySelector('input');
  const texto = caja.querySelector('[data-texto]');
  const menu = caja.querySelector('[data-modelos]');
  const raiz = caja.dataset.raiz || '';
  let obras = [], actual = 0, turno = 0, detenido = quieto.matches, visible = false, reloj = 0;

  const cargar = src => new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = raiz + src;
  });

  fetch(raiz + 'Modelado/manifest.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => {
      obras = d.projects.filter(p => p.comparador && p.comparador.arcilla && p.comparador.final);
      actual = Math.max(0, obras.findIndex(o => o.title === caja.dataset.inicio));
      if (obras.length > 1) armar();
    })
    .catch(e => console.warn('Comparador: se queda la obra inicial.', e));

  function armar() {
    const anterior = boton('←', 'Modelo anterior', () => elegir(actual - 1));
    const siguiente = boton('→', 'Modelo siguiente', () => elegir(actual + 1));
    const pausa = boton('', '', () => (detenido ? reanudar() : detener()));
    anterior.className = siguiente.className = 'redondo';
    pausa.className = 'redondo pausa';
    const nombres = document.createElement('div');
    nombres.className = 'nombres';
    nombres.setAttribute('role', 'group');
    nombres.setAttribute('aria-label', 'Elegir modelo');
    obras.forEach((o, i) => nombres.append(boton(o.title, '', () => elegir(i))));
    menu.append(nombres, anterior, siguiente, pausa);
    menu.hidden = false;
    pausa.hidden = quieto.matches;

    marcar();
    estado();

    barra.addEventListener('input', detener);
    barra.addEventListener('keydown', detener);
    barra.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') detener(); });
    quieto.addEventListener('change', () => { pausa.hidden = quieto.matches; if (quieto.matches) detener(); });
    document.addEventListener('visibilitychange', estado);
    new IntersectionObserver(e => { visible = e[0].isIntersecting; estado(); }, { threshold: .35 }).observe(caja);
  }

  function boton(rotulo, nombre, accion) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = rotulo;
    if (nombre) b.setAttribute('aria-label', nombre);
    b.addEventListener('click', accion);
    return b;
  }

  function elegir(i) { detener(); mostrar(i); }
  function detener() { detenido = true; estado(); }
  function reanudar() { detenido = false; estado(); }

  /* Enciende o apaga el reloj según lo que el visitante esté viendo */
  function estado() {
    const anda = !detenido && visible && !document.hidden;
    clearTimeout(reloj);
    caja.classList.remove('anda');
    if (anda) {
      void caja.offsetWidth; // reinicia la línea de avance
      caja.classList.add('anda');
      reloj = setTimeout(() => mostrar(actual + 1), ESPERA);
    }
    texto.setAttribute('aria-live', detenido ? 'polite' : 'off');
    const pausa = menu.querySelector('.pausa');
    if (pausa) {
      pausa.textContent = detenido ? '▶' : '❚❚';
      pausa.setAttribute('aria-label', detenido ? 'Reanudar el cambio automático' : 'Pausar el cambio automático');
    }
  }

  function marcar() {
    menu.querySelectorAll('.nombres button').forEach((b, i) => b.setAttribute('aria-pressed', i === actual));
  }

  async function mostrar(i) {
    const n = (i + obras.length) % obras.length, mio = ++turno, o = obras[n];
    if (n === actual) { estado(); return; }
    let par;
    try {
      par = await Promise.all([cargar(o.comparador.arcilla), cargar(o.comparador.final)]);
    } catch (e) {
      console.warn('Comparador: no cargó', o.title);
      if (mio === turno) estado();
      return;
    }
    if (mio !== turno) return;
    actual = n;

    const nuevo = document.createElement('div');
    nuevo.className = 'par entra';
    par[0].alt = o.title + ', modelo en arcilla';
    par[1].alt = o.title + ', resultado final';
    nuevo.append(par[0], par[1]);
    const viejos = visor.querySelectorAll('.par');
    viejos[viejos.length - 1].after(nuevo);
    nuevo.getBoundingClientRect();
    nuevo.classList.remove('entra');
    setTimeout(() => viejos.forEach(v => v.remove()), quieto.matches ? 0 : 950);

    barra.setAttribute('aria-label', o.title + ': deslizar entre la arcilla y el resultado final');
    marcar();
    texto.classList.add('cambia');
    setTimeout(() => {
      texto.textContent = obras[actual].comparador.texto;
      texto.classList.remove('cambia');
    }, quieto.matches ? 0 : 320);
    estado();
  }
})();
