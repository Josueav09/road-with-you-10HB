# La Ruta de Diciembre — Anita & Josué ♥

Mini simulación web interactiva en 2D ilustrado con colores pastel, hecha para recorrer juntos los planes especiales de diciembre y lista para publicarse directamente en **GitHub Pages** (100% estática, sin servidores ni dependencias externas).

## Paradas incluidas
- **09/12 — *El Cascanueces* (Ballet)** *(Fecha destacada)* + opción interactiva **"¿Si sales temprano?"** (plan extra de cafecito/paseo previo).
- **10/12 — Cumpleaños de Anita + Almuerzo en *Seoul Garden El Original*** *(Fecha principal)* con parrilla interactiva, globos, coronita de cumpleaños, cartita dedicatoria y opción extra **"¿Y después de almorzar?"**.
- **13/12 — Celebración del Cumpleaños** con pastel interactivo (sopla las velas para activar fuegos artificiales pastel, confeti y melodía de cumpleaños) y regalitos que se abren al tocarlos.
- **17/12 y 20/12 — Cine: *Doomsday*** con pantalla, cartelera, palomitas animadas y cierre ilustrado *"Continuará… ♥"*.

## Cómo subirlo a GitHub Pages
1. Crea un repositorio nuevo en GitHub (por ejemplo `ruta-anita`).
2. Sube los archivos `index.html`, `styles.css`, `audio.js` y `app.js` a la rama `main`.
3. Entra a **Settings → Pages** en tu repositorio.
4. En **Build and deployment → Source**, elige **Deploy from a branch**, selecciona `main` y carpeta `/ (root)`, y dale a **Save**.
5. En ~1 minuto tendrás tu enlace público listo para compartirlo con Anita.

## Cómo personalizar la cartita de cumpleaños
Abre `index.html`, busca la sección `<!-- Secret Birthday Dedication Modal (10/12) -->` y edita el texto dentro de `<div class="letter-body">`.

---

## Versión 3D — `3d/index.html` (rama `feature/ruta-diciembre-3d`)

Mundo 3D tipo diorama en colores pastel, hecho con **Three.js** (se carga desde CDN; no requiere instalar nada). Anita y Josué caminan tomados de la mano por un camino serpenteante y, en cada parada, se reproduce una pequeña escena animada con botones para interactuar.

| Fecha | Parada | Qué pasa |
|---|---|---|
| — | Inicio | Salen de casa, saludan, abrazo, una flor para ella |
| 09/12 ✨ | Antes del ballet *(plan flexible)* | Carrito de café, banca bajo los cerezos, lluvia de pétalos |
| **09/12 ★** | **El Cascanueces** | Teatro con telón que se abre, bailarina y Cascanueces bailando, nieve mágica, pirueta de Anita |
| **10/12 🎂** | **Cumpleaños · Seoul Garden El Original** | Restaurante coreano, parrilla con humo, coronita para Anita, regalo, cartita, globos |
| 10/12 ✨ | Después del almuerzo *(plan flexible)* | Heladitos, arco de flores, patitos, **foto del recuerdo** descargable |
| **13/12 🎉** | **Celebración** | Se encienden las luces, arco de globos, confeti, baile, **soplar las velas** → fuegos artificiales |
| 17/12 🍿 | Doomsday (función 1) | Marquesina con luces, boletería, canchita |
| 20/12 🎬 | Doomsday (función 2) | Butacas, pantalla animada, proyector |
| ♥ | Continuará… | Abrazo final |

**Cómo usarla:** abre `3d/index.html` en el navegador (doble clic funciona; necesita internet para cargar Three.js y las fuentes). Arrastra para girar la cámara, rueda/pellizco para acercar, toca a Anita, a Josué y los objetos. El botón **▶ Recorrido** recorre todas las paradas solo.

**Personalizar:**
- Cartita de cumpleaños: `3d/index.html`, bloque `<div class="letter-body">`.
- Ropa, pelo y piel de los personajes: `R.LOOKS` al inicio de `3d/js/characters.js`.
- Textos, diálogos y animaciones de cada parada: `3d/js/stops.js`.

Archivos: `js/core.js` (materiales y utilidades), `js/world.js` (isla, camino, árboles), `js/characters.js` (personajes y animaciones), `js/stops.js` (paradas), `js/fx.js` (partículas), `js/main.js` (cámara, recorrido, interfaz). Reutiliza `audio.js` de la raíz para la música.
