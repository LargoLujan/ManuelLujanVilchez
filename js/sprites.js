/* Anima el retrato pixel art en un canvas a partir de hojas de sprites (fotogramas de 192 px en fila). */
(function () {
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
  const HOJAS = {
    reposo: { src: (document.documentElement.dataset.raiz || "") + "assets/retrato/retrato-reposo.webp", fotogramas: 8, fps: 8 },
    saludo: { src: (document.documentElement.dataset.raiz || "") + "assets/retrato/retrato-saludo.webp", fotogramas: 10, fps: 9 },
  };
  const TAM = 192;
  const imagenes = {};
  const listas = Promise.all(Object.entries(HOJAS).map(([k, h]) => new Promise((ok) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { imagenes[k] = img; ok(); };
    img.onerror = () => ok();
    img.src = h.src;
  })));

  class Animador {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.anim = "reposo";
      this.cuadro = 0;
      this.ultimo = 0;
      this.visible = true;
      this.alTerminar = null;
      this.listo = false;
      listas.then(() => {
        if (!imagenes.reposo) return;
        this.listo = true;
        canvas.classList.add("listo");
        this.dibuja();
        this.bucle = this.bucle.bind(this);
        requestAnimationFrame(this.bucle);
      });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; }).observe(canvas);
      }
    }
    dibuja() {
      const img = imagenes[this.anim] || imagenes.reposo;
      if (!img) return;
      this.ctx.clearRect(0, 0, TAM, TAM);
      this.ctx.drawImage(img, this.cuadro * TAM, 0, TAM, TAM, 0, 0, TAM, TAM);
    }
    bucle(t) {
      requestAnimationFrame(this.bucle);
      if (reducir.matches || !this.visible || document.hidden) {
        if (this.anim !== "reposo" || this.cuadro !== 0) this.para();
        return;
      }
      const h = HOJAS[this.anim];
      if (t - this.ultimo < 1000 / h.fps) return;
      this.ultimo = t;
      this.cuadro++;
      if (this.cuadro >= h.fotogramas) {
        this.cuadro = 0;
        if (this.anim !== "reposo") {
          this.anim = "reposo";
          const f = this.alTerminar;
          this.alTerminar = null;
          if (f) f();
        }
      }
      this.dibuja();
    }
    para() {
      this.anim = "reposo";
      this.cuadro = 0;
      const f = this.alTerminar;
      this.alTerminar = null;
      this.dibuja();
      if (f) f();
    }
    /** Reproduce el saludo una vez y vuelve al reposo. Devuelve false si el movimiento está reducido. */
    saluda(alTerminar) {
      if (!this.listo || reducir.matches || !imagenes.saludo) {
        if (alTerminar) setTimeout(alTerminar, 1600);
        return false;
      }
      this.anim = "saludo";
      this.cuadro = 0;
      this.alTerminar = alTerminar || null;
      this.dibuja();
      return true;
    }
  }
  window.Animador = Animador;
})();
