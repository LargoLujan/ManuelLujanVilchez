/* Fondo de la portada: la escena lakehouse con datos que fluyen por las tuberías, ventanas vivas y estrellas.
   Los píxeles a animar vienen precalculados en escena-datos.js (así funciona también con file://). */
(function () {
  const canvas = document.getElementById("escena");
  const D = window.ESCENA_DATOS;
  if (!canvas || !D) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fondo = new Image();
  let visible = true;
  let ultimo = 0;

  const tub = [];
  for (let i = 0; i < D.tuberias.length; i += 2) tub.push([D.tuberias[i], D.tuberias[i + 1]]);
  const ven = [];
  for (let i = 0; i < D.ventanas.length; i += 2) ven.push([D.ventanas[i], D.ventanas[i + 1]]);
  const est = [];
  for (let i = 0; i < D.estrellas.length; i += 2) est.push([D.estrellas[i], D.estrellas[i + 1], Math.random() * 6.28]);
  // Las ventanas parpadean por grupos (una casa = varias ventanas cercanas)
  const grupoVentana = ven.map(([x, y]) => Math.floor(x / 14) * 7 + Math.floor(y / 20));

  function pinta(t) {
    ctx.drawImage(fondo, 0, 0);
    if (reducir.matches) return;
    const s = t / 1000;
    // Estrellas que titilan
    for (const [x, y, f] of est) {
      const a = 0.25 + 0.75 * Math.max(0, Math.sin(s * 1.7 + f));
      ctx.fillStyle = `rgba(235,245,255,${a.toFixed(2)})`;
      ctx.fillRect(x, y, 1, 1);
    }
    // Paquetes de datos: tres ondas que recorren las tuberías de izquierda a derecha
    for (const [x, y] of tub) {
      const reflejo = y > 165;
      let brillo = 0;
      for (let k = 0; k < 3; k++) {
        const pos = ((s * 55 + k * 160) % 520) - 20;
        const d = Math.abs(x - pos);
        if (d < 9) brillo = Math.max(brillo, 1 - d / 9);
      }
      if (brillo > 0.05) {
        ctx.fillStyle = `rgba(190,255,230,${(brillo * (reflejo ? 0.35 : 0.9)).toFixed(2)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Ventanas: alguna se atenúa de vez en cuando
    const apagado = Math.floor(s / 3.2) % 11;
    for (let i = 0; i < ven.length; i++) {
      if (grupoVentana[i] % 11 === apagado) {
        ctx.fillStyle = "rgba(20,24,40,0.35)";
        ctx.fillRect(ven[i][0], ven[i][1], 1, 1);
      }
    }
  }

  function bucle(t) {
    requestAnimationFrame(bucle);
    if (!visible || document.hidden || reducir.matches) return;
    if (t - ultimo < 50) return; // ~20 fps sobran para pixel art
    ultimo = t;
    pinta(t);
  }

  fondo.onload = () => {
    canvas.classList.add("listo");
    pinta(0);
    requestAnimationFrame(bucle);
  };
  fondo.src = (document.documentElement.dataset.raiz || "") + "assets/escena/escena_lakehouse.png";
  reducir.addEventListener?.("change", () => pinta(performance.now()));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas);
  }
})();
