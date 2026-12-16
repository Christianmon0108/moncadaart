# Rediseño del Inicio · registro de avance

Rama: `claude/inicio-rediseno` (desde `main` b310236). No fusionar sin autorización de Christian.

## Hecho
- Portada con Monky, nombre, identidad multidisciplinaria, «Ver proyectos», «Contacto» y accesos a Z-01, Una nave en París y Monky Run.
- Destacados: Fantasy Windmill (principal), Explicado con plumón, Tus Notas, Monky Run y Somos Uno.
- Explorar por área (6), Sobre mí y Contacto, en ese orden.
- `programacion.html#tus-notas` abre la ficha directamente (`id` nuevo en `Programacion/manifest.json`).
- Pruebas: 8 combinaciones de tamaño y tema; 20 enlaces en escritorio y en celular; botones, menú y cambio de tema.

## Archivos
`index.html`, `style.css` (solo lo usa el Inicio), `programacion.html`, `Programacion/manifest.json`, `assets/img/monky-suenos.webp` (derivada de `portada.jpeg`, que se conserva).
El Inicio reutiliza `Modelado/modelado.css` y `Modelado/modelado.js`. `script.js` se conserva, pero el Inicio nuevo ya no lo carga.

## Pendiente
- Marca de ropa e IA no tienen trabajos publicados con imagen: sus tarjetas usan texto hasta tener material propio.
- Instagram y Behance apuntan a `#` desde antes del rediseño: faltan las direcciones reales.
- El sitio usa DM Serif Display y Poppins; el encargo menciona Montserrat e Inter. Se mantuvo lo publicado por coherencia con las demás páginas.
